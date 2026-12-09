// Rotina central de conciliação: consulta a order no Mercado Pago e aplica o
// resultado na cobrança local. Webhook, consulta manual e rotina agendada usam
// exatamente este caminho.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { codigoDaFalha, mpFetch } from './mp.ts';
import {
  interpretarOrder, MAX_TENTATIVAS_WEBHOOK, minutosAteProximaConsulta, resumirErroMp,
  type Ambiente, type OrderMp,
} from './regras.ts';

export type OrigemEvento = 'criacao' | 'webhook' | 'consulta' | 'conciliacao' | 'admin' | 'sistema';

export interface TentativaLocal {
  id: string;
  request_id: string;
  ativa: boolean;
  mp_order_id: string | null;
  external_reference: string;
  tentativas_consulta: number;
  expira_em: string | null;
}

export interface CobrancaLocal {
  id: string;
  valor_centavos: number;
  ambiente: Ambiente;
  status: string;
}

const emMinutos = (min: number) => new Date(Date.now() + min * 60_000).toISOString();

export async function marcarComunicacao(admin: SupabaseClient) {
  await admin.from('payment_config').update({ ultima_comunicacao_em: new Date().toISOString() }).eq('id', true);
}

/** Grava o retrato da order na tentativa e pede a mudança de status da cobrança. */
export async function aplicarOrder(
  admin: SupabaseClient,
  tentativa: TentativaLocal,
  cobranca: CobrancaLocal,
  order: OrderMp,
  origem: OrigemEvento,
  extra: Record<string, unknown> = {},
) {
  const i = interpretarOrder(order, {
    externalReference: tentativa.external_reference,
    valorCentavos: cobranca.valor_centavos,
  });
  const pagamento = order.transactions?.payments?.[0];
  const metodo = pagamento?.payment_method;
  const validade = pagamento?.date_of_expiration ?? (extra.expira_em as string | undefined) ?? tentativa.expira_em;

  const patch: Record<string, unknown> = {
    ...extra,
    mp_status: i.mpStatus,
    mp_status_detail: i.mpStatusDetail,
    mp_payment_status: i.pagamentoStatus,
    mp_payment_status_detail: i.pagamentoStatusDetail,
    ultima_consulta_em: new Date().toISOString(),
    erro: i.motivo,
  };
  if (order.id) patch.mp_order_id = order.id;
  if (i.pagamentoId) patch.mp_payment_id = i.pagamentoId;
  if (metodo?.qr_code) patch.pix_copia_cola = metodo.qr_code;
  if (metodo?.qr_code_base64) patch.qr_code_base64 = metodo.qr_code_base64;
  if (metodo?.ticket_url) patch.ticket_url = metodo.ticket_url;
  if (validade) patch.expira_em = validade;
  if (i.valorPagoCentavos !== null) patch.valor_confirmado_centavos = i.valorPagoCentavos;

  const { error: erroTentativa } = await admin.from('payment_attempts').update(patch).eq('id', tentativa.id);
  if (erroTentativa) {
    // 23505: a mesma order ou transação já pertence a outra cobrança.
    const motivo = erroTentativa.code === '23505' ? 'transacao_ja_vinculada' : 'falha_gravacao';
    await admin.from('payment_events').insert({
      request_id: cobranca.id, attempt_id: tentativa.id, mp_order_id: order.id ?? tentativa.mp_order_id,
      origem, tipo: motivo, status_anterior: cobranca.status, resultado: 'falha',
    });
    throw new Error(motivo);
  }

  let novo = i.status;
  let tipo = 'mudanca_status';
  // Validade local vencida e o Mercado Pago ainda não encerrou a order.
  if (novo === 'aguardando' && validade && new Date(validade).getTime() <= Date.now()) {
    novo = 'expirado';
    tipo = 'expirado_localmente';
  }
  if (!novo) return { interpretacao: i, statusAtual: cobranca.status, confirmouAgora: false };

  const { data: resultado, error } = await admin.rpc('payment_registrar_estado', {
    _request_id: cobranca.id,
    _attempt_id: tentativa.id,
    _novo_status: novo,
    _origem: origem,
    _tipo: tipo,
    _detalhe: [i.mpStatus, i.mpStatusDetail, i.motivo].filter(Boolean).join(' / '),
  });
  if (error) throw error;
  return {
    interpretacao: i,
    statusAtual: (resultado?.status_atual as string) ?? cobranca.status,
    confirmouAgora: resultado?.confirmou_agora === true,
  };
}

/** Consulta GET /v1/orders/{id} e aplica. Nunca lança: devolve o que aconteceu. */
export async function conciliarTentativa(
  admin: SupabaseClient,
  tentativa: TentativaLocal,
  cobranca: CobrancaLocal,
  origem: OrigemEvento,
): Promise<{ ok: boolean; codigo?: string; status?: string }> {
  if (!tentativa.mp_order_id) return { ok: false, codigo: 'sem_order' };
  const feitas = tentativa.tentativas_consulta + 1;
  const controle = {
    tentativas_consulta: feitas,
    proxima_consulta_em: emMinutos(minutosAteProximaConsulta(feitas)),
  };

  const r = await mpFetch(cobranca.ambiente, `/v1/orders/${encodeURIComponent(tentativa.mp_order_id)}`, { timeoutMs: 10000 });
  if (!r.ok) {
    const codigo = codigoDaFalha(r);
    await admin.from('payment_attempts').update({
      ...controle,
      ultima_consulta_em: new Date().toISOString(),
      erro: `${codigo}: ${resumirErroMp(r.status, r.corpo)}`,
    }).eq('id', tentativa.id);
    return { ok: false, codigo };
  }

  await marcarComunicacao(admin);
  try {
    const { statusAtual } = await aplicarOrder(admin, tentativa, cobranca, r.corpo as OrderMp, origem, controle);
    return { ok: true, status: statusAtual };
  } catch (e) {
    return { ok: false, codigo: (e as Error).message?.slice(0, 80) || 'falha_gravacao' };
  }
}

export async function armarConciliacao(admin: SupabaseClient) {
  const { error } = await admin.rpc('payment_armar_conciliacao');
  if (error) console.error('[pagamentos] não foi possível ligar a conciliação', error.code);
}

/** Processa uma notificação já guardada na caixa de entrada. */
export async function processarNotificacao(
  admin: SupabaseClient,
  aviso: { id: string; mp_order_id: string; ambiente: Ambiente; tentativas: number; recebido_em: string },
): Promise<'processado' | 'ignorado' | 'falha'> {
  const feitas = aviso.tentativas + 1;
  const finalizar = async (status: 'processado' | 'ignorado' | 'falha', erro: string | null) => {
    const esgotou = status === 'falha' && feitas >= MAX_TENTATIVAS_WEBHOOK;
    await admin.from('payment_webhook_inbox').update({
      status,
      tentativas: feitas,
      erro: esgotou ? `${erro} (tentativas esgotadas)` : erro,
      processado_em: status === 'falha' ? null : new Date().toISOString(),
      proxima_tentativa_em: emMinutos(minutosAteProximaConsulta(feitas)),
    }).eq('id', aviso.id);
    return status;
  };

  const { data: tentativa, error } = await admin
    .from('payment_attempts')
    .select('id, request_id, ativa, mp_order_id, external_reference, tentativas_consulta, expira_em, cobranca:payment_requests!inner(id, valor_centavos, ambiente, status)')
    .eq('mp_order_id', aviso.mp_order_id)
    .maybeSingle();
  if (error) return finalizar('falha', 'falha_leitura');

  if (!tentativa) {
    // O aviso pode chegar antes de a criação terminar de gravar a order.
    const recente = Date.now() - new Date(aviso.recebido_em).getTime() < 5 * 60_000;
    return recente && feitas < 3 ? finalizar('falha', 'order_ainda_nao_registrada') : finalizar('ignorado', 'order_desconhecida');
  }

  const cobranca = tentativa.cobranca as unknown as CobrancaLocal;
  if (cobranca.ambiente !== aviso.ambiente) {
    await admin.from('payment_events').insert({
      request_id: cobranca.id, attempt_id: tentativa.id, mp_order_id: aviso.mp_order_id,
      origem: 'webhook', tipo: 'ambiente_divergente', status_anterior: cobranca.status, resultado: 'ignorado',
    });
    return finalizar('ignorado', 'ambiente_divergente');
  }

  const r = await conciliarTentativa(admin, tentativa as TentativaLocal, cobranca, 'webhook');
  return r.ok ? finalizar('processado', null) : finalizar('falha', r.codigo ?? 'falha');
}
