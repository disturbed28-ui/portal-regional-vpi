// Contingência do webhook: reprocessa avisos com falha e consulta cobranças
// pendentes. Só é chamada pela rotina agendada do banco, que se identifica com
// um token interno guardado em payment_config (nunca exposto ao navegador).
import { clienteServidor } from '../_shared/pagamentos/acesso.ts';
import { conciliarTentativa, processarNotificacao, type CobrancaLocal, type TentativaLocal } from '../_shared/pagamentos/conciliacao.ts';
import { MAX_TENTATIVAS_CONSULTA, MAX_TENTATIVAS_WEBHOOK } from '../_shared/pagamentos/regras.ts';

const LOTE = 20;
const responder = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });

function iguais(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return responder({ error: 'method_not_allowed' }, 405);
  try {
    const admin = clienteServidor();
    const { data: config } = await admin.from('payment_config').select('cron_token').eq('id', true).single();
    const recebido = req.headers.get('x-cron-token') ?? '';
    if (!config?.cron_token || !iguais(recebido, config.cron_token)) return responder({ error: 'unauthorized' }, 401);

    const agora = new Date().toISOString();
    const resumo = { avisos: 0, avisos_ok: 0, cobrancas: 0, cobrancas_ok: 0, desligada: false };

    const { data: avisos } = await admin.from('payment_webhook_inbox')
      .select('id, mp_order_id, ambiente, tentativas, recebido_em')
      .in('status', ['pendente', 'falha']).lt('tentativas', MAX_TENTATIVAS_WEBHOOK)
      .lte('proxima_tentativa_em', agora).order('proxima_tentativa_em').limit(LOTE);
    for (const aviso of avisos ?? []) {
      resumo.avisos++;
      if (await processarNotificacao(admin, aviso as any) !== 'falha') resumo.avisos_ok++;
    }

    const { data: tentativas } = await admin.from('payment_attempts')
      .select('id, request_id, ativa, mp_order_id, mp_status, external_reference, tentativas_consulta, expira_em, cobranca:payment_requests!inner(id, valor_centavos, ambiente, status)')
      .not('mp_order_id', 'is', null)
      .lt('tentativas_consulta', MAX_TENTATIVAS_CONSULTA)
      .lte('proxima_consulta_em', agora)
      .in('cobranca.status', ['aguardando', 'processando', 'erro_integracao'])
      .order('proxima_consulta_em').limit(LOTE * 2);
    const abertas = (tentativas ?? [])
      .filter((t) => t.ativa || ['created', 'action_required', 'processing'].includes(t.mp_status ?? ''))
      .slice(0, LOTE);
    for (const t of abertas) {
      resumo.cobrancas++;
      const r = await conciliarTentativa(admin, t as unknown as TentativaLocal, t.cobranca as unknown as CobrancaLocal, 'conciliacao');
      if (r.ok) resumo.cobrancas_ok++;
    }

    const { data: desligou } = await admin.rpc('payment_desarmar_conciliacao');
    resumo.desligada = desligou === true;
    return responder(resumo);
  } catch (e) {
    console.error('[reconcile-pending-payments] erro', (e as Error)?.message);
    return responder({ error: 'internal' }, 500);
  }
});
