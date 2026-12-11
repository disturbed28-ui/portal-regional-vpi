// Cria (ou reaproveita) a cobrança Pix de uma solicitação de pagamento.
// O valor vem sempre do banco; o navegador só informa qual solicitação.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { autenticar, carregarCobrancaAutorizada, json, visaoDaCobranca } from '../_shared/pagamentos/acesso.ts';
import { aplicarOrder, armarConciliacao, conciliarTentativa, marcarComunicacao, type CobrancaLocal, type TentativaLocal } from '../_shared/pagamentos/conciliacao.ts';
import { mensagemLoja } from '../_shared/loja/regras.ts';
import { codigoDaFalha, falhaTemporaria, mpFetch, tokenDoAmbiente, segredoWebhookDoAmbiente } from '../_shared/pagamentos/mp.ts';
import {
  centavosParaValorMp, mensagemAmigavel, podeCriarPrimeiraReal, PRODUCAO_LIBERADA, resumirErroMp, VALIDADE_PIX_MINUTOS, type OrderMp,
} from '../_shared/pagamentos/regras.ts';

const Corpo = z.object({ request_id: z.string().uuid() });

const NAO_GERA_NOVA: Record<string, string> = {
  confirmado: 'Este pagamento já foi confirmado.',
  processando: 'Este pagamento está em processamento. Aguarde a confirmação.',
  reembolsado: 'Esta cobrança foi reembolsada e não pode ser paga novamente.',
  reembolso_parcial: 'Esta cobrança já foi paga e teve reembolso parcial.',
  divergencia: 'Esta cobrança está com divergência financeira e precisa de análise da administração.',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405);

  try {
    const sessao = await autenticar(req);
    if (sessao instanceof Response) return sessao;
    const { admin, user } = sessao;

    const corpo = Corpo.safeParse(await req.json().catch(() => null));
    if (!corpo.success) return json({ error: 'Solicitação inválida', campos: corpo.error.flatten().fieldErrors }, 400);

    const carregada = await carregarCobrancaAutorizada(sessao, corpo.data.request_id, 'gerar');
    if (carregada.resposta) return carregada.resposta;
    const cobranca = carregada.cobranca;
    if (!cobranca) return json({ error: 'Cobrança não encontrada' }, 404);

    const { data: controle, error: erroControle } = await admin.from('payment_environment_config')
      .select('producao_autorizada, novas_cobrancas_habilitadas').eq('ambiente', cobranca.ambiente).single();
    if (erroControle) throw erroControle;
    if (cobranca.ambiente === 'producao' && !podeCriarPrimeiraReal({
      gestor: true, liberacaoExpressa: PRODUCAO_LIBERADA, autorizada: controle.producao_autorizada,
      habilitada: controle.novas_cobrancas_habilitadas,
      credenciaisProntas: !!tokenDoAmbiente('producao') && !!segredoWebhookDoAmbiente('producao'),
    })) {
      return json({ error: mensagemAmigavel('producao_bloqueada'), codigo: 'producao_bloqueada' }, 403);
    }
    if (cobranca.ambiente === 'producao' && cobranca.modulo_origem === 'loja_virtual') {
      const { data: lojaCfg, error: erroLoja } = await admin.from('store_config').select('vendas_reais_liberadas').eq('id', true).maybeSingle();
      if (erroLoja) throw erroLoja;
      if (lojaCfg?.vendas_reais_liberadas !== true) {
        return json({ error: mensagemLoja('vendas_reais_nao_liberadas', 'As vendas reais não estão liberadas.'), codigo: 'vendas_reais_nao_liberadas' }, 403);
      }
    }
    if (NAO_GERA_NOVA[cobranca.status]) {
      return json({ error: NAO_GERA_NOVA[cobranca.status], codigo: 'status_final', status: cobranca.status }, 409);
    }

    // O módulo de origem pode vetar uma nova cobrança (pedido cancelado, prazo encerrado).
    const { data: veto, error: erroVeto } = await admin.rpc('payment_pode_gerar', { _request_id: cobranca.id });
    if (erroVeto) throw erroVeto;
    if (typeof veto === 'string' && veto) {
      return json({ error: mensagemLoja(veto, 'Esta cobrança não está mais disponível para pagamento.'), codigo: veto }, 409);
    }

    // Pagador = dono da cobrança (e-mail da conta, nunca informado pela tela).
    let emailPagador = user.id === cobranca.user_id ? user.email : null;
    if (!emailPagador) {
      const { data } = await admin.auth.admin.getUserById(cobranca.user_id);
      emailPagador = data?.user?.email ?? null;
    }
    if (!emailPagador || !z.string().email().safeParse(emailPagador).success) {
      return json({ error: 'O solicitante não tem um e-mail válido cadastrado para gerar o Pix.' }, 422);
    }

    const buscarAtiva = async () => {
      const { data, error } = await admin.from('payment_attempts').select('*')
        .eq('request_id', cobranca.id).eq('ativa', true).maybeSingle();
      if (error) throw error;
      return data;
    };

    let tentativa = await buscarAtiva();

    if (tentativa?.mp_order_id) {
      const vencida = tentativa.expira_em && new Date(tentativa.expira_em).getTime() <= Date.now();
      const encerrada = ['canceled', 'failed', 'refunded'].includes(tentativa.mp_status ?? '');
      if (!vencida && !encerrada && cobranca.status === 'aguardando') {
        // Clique repetido: devolve o mesmo Pix, sem criar outra cobrança.
        return json(visaoDaCobranca(cobranca, tentativa, { reutilizada: true }));
      }
      // Antes de trocar o Pix, confirma no Mercado Pago que o anterior não foi pago.
      // Sem essa confirmação, nenhuma nova cobrança é gerada.
      const anterior = await conciliarTentativa(admin, tentativa as TentativaLocal, cobranca as CobrancaLocal, 'consulta');
      if (!anterior.ok) {
        return json({ error: 'Não foi possível confirmar a situação do Pix anterior. Tente novamente em instantes; nenhuma nova cobrança foi gerada.', codigo: 'anterior_nao_confirmado' }, 503);
      }
      if (anterior.status && NAO_GERA_NOVA[anterior.status]) {
        return json({ error: NAO_GERA_NOVA[anterior.status], codigo: 'status_final', status: anterior.status }, 409);
      }
      if (anterior.status) cobranca.status = anterior.status;
      await admin.from('payment_attempts').update({ ativa: false }).eq('id', tentativa.id);
      tentativa = null;
    }

    if (!tentativa) {
      const { data: ultima } = await admin.from('payment_attempts').select('numero')
        .eq('request_id', cobranca.id).order('numero', { ascending: false }).limit(1).maybeSingle();
      const numero = (ultima?.numero ?? 0) + 1;
      const { data: nova, error: erroNova } = await admin.from('payment_attempts')
        .insert({ request_id: cobranca.id, numero, external_reference: `${cobranca.codigo}-${numero}` })
        .select('*').single();
      if (erroNova) {
        if (erroNova.code !== '23505') throw erroNova;
        // Duas solicitações ao mesmo tempo: a outra já abriu a tentativa.
        tentativa = await buscarAtiva();
        if (!tentativa) return json({ error: 'Outra geração está em andamento. Tente novamente em instantes.' }, 409);
        if (tentativa.mp_order_id) return json(visaoDaCobranca(cobranca, tentativa, { reutilizada: true }));
      } else {
        tentativa = nova;
        await admin.from('payment_events').insert({
          request_id: cobranca.id, attempt_id: nova.id, origem: 'criacao', tipo: 'tentativa_criada',
          status_anterior: cobranca.status, status_novo: cobranca.status,
        });
      }
    }

    const valor = centavosParaValorMp(cobranca.valor_centavos);
    const simularAprovacao = cobranca.ambiente === 'teste' && cobranca.metadados?.simular_aprovacao === true;
    const pedido = {
      type: 'online',
      processing_mode: 'automatic',
      total_amount: valor,
      external_reference: tentativa.external_reference,
      payer: { email: emailPagador, ...(simularAprovacao ? { first_name: 'APRO' } : {}) },
      transactions: {
        payments: [{
          amount: valor,
          payment_method: { id: 'pix', type: 'bank_transfer' },
          expiration_time: `PT${VALIDADE_PIX_MINUTOS}M`,
        }],
      },
    };

    // A mesma chave de idempotência acompanha a tentativa em toda repetição.
    const enviar = () => mpFetch(cobranca.ambiente, '/v1/orders', {
      method: 'POST', body: pedido, idempotencyKey: tentativa.idempotency_key, timeoutMs: 12000,
    });
    let r = await enviar();
    if (!r.ok && falhaTemporaria(r) && r.status !== 429) r = await enviar();

    if (!r.ok) {
      const codigo = codigoDaFalha(r);
      const resumo = `${codigo}: ${resumirErroMp(r.status, r.corpo)}`;
      console.error('[create-pix-payment]', cobranca.codigo, resumo);
      await admin.rpc('payment_registrar_estado', {
        _request_id: cobranca.id, _attempt_id: tentativa.id, _novo_status: 'erro_integracao',
        _origem: 'criacao', _tipo: 'falha_criacao', _detalhe: resumo,
      });
      // Falha temporária: a tentativa continua ativa para repetir com a mesma chave.
      const manter = falhaTemporaria(r) || r.falha === 'credenciais_ausentes';
      await admin.from('payment_attempts').update({ erro: resumo, ativa: manter }).eq('id', tentativa.id);
      const status = codigo === 'timeout' || codigo === 'indisponivel' || codigo === 'limite' ? 503 : 502;
      return json({ error: mensagemAmigavel(codigo), codigo }, status);
    }

    await marcarComunicacao(admin, cobranca.ambiente);
    const validadeLocal = new Date(Date.now() + VALIDADE_PIX_MINUTOS * 60_000).toISOString();
    const { statusAtual } = await aplicarOrder(
      admin, tentativa as TentativaLocal, cobranca as CobrancaLocal, r.corpo as OrderMp, 'criacao',
      { expira_em: validadeLocal, proxima_consulta_em: new Date(Date.now() + 60_000).toISOString() },
    );
    await armarConciliacao(admin);

    const { data: atual } = await admin.from('payment_attempts').select('*').eq('id', tentativa.id).single();
    return json(visaoDaCobranca({ ...cobranca, status: statusAtual }, atual, { reutilizada: false }));
  } catch (e) {
    console.error('[create-pix-payment] erro', (e as Error)?.message);
    return json({ error: 'Não foi possível gerar o Pix agora. Tente novamente.' }, 500);
  }
});
