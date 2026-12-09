// Recebe as notificações do Mercado Pago (evento "Order"). É chamado pelo
// Mercado Pago, então não usa login de usuário: a autenticidade vem da
// assinatura (x-signature + x-request-id, HMAC-SHA256). O conteúdo do aviso é
// só um gatilho — o status vem sempre da consulta autenticada à API.
import { clienteServidor } from '../_shared/pagamentos/acesso.ts';
import { armarConciliacao, processarNotificacao } from '../_shared/pagamentos/conciliacao.ts';
import { segredoWebhookDoAmbiente } from '../_shared/pagamentos/mp.ts';
import { assinarManifesto, ORDER_ID_VALIDO, PRODUCAO_LIBERADA, validarAssinaturaWebhook, type Ambiente } from '../_shared/pagamentos/regras.ts';

const responder = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return responder({ error: 'method_not_allowed' }, 405);

  try {
    const url = new URL(req.url);
    const dataId = url.searchParams.get('data.id');
    const tipo = url.searchParams.get('type');
    const xSignature = req.headers.get('x-signature');
    const xRequestId = req.headers.get('x-request-id');
    if (!dataId || !xSignature || !xRequestId || dataId.length > 80 || xRequestId.length > 120) {
      return responder({ error: 'invalid_request' }, 400);
    }

    // A assinatura diz de qual ambiente (teste ou produção) o aviso veio.
    let ambiente: Ambiente | null = null;
    for (const candidato of ['teste', 'producao'] as Ambiente[]) {
      const valida = await validarAssinaturaWebhook({
        xSignature, xRequestId, dataId, segredo: segredoWebhookDoAmbiente(candidato),
      });
      if (valida) { ambiente = candidato; break; }
    }
    if (!ambiente) {
      console.warn('[mercadopago-webhook] assinatura inválida');
      // DIAGNOSTICO TEMPORARIO: formato do aviso (sem segredo e sem assinatura).
      try {
        const bruto = await req.text();
        let c: any = {}; try { c = JSON.parse(bruto); } catch { /* */ }
        const ts = /ts=([^,]+)/.exec(xSignature)?.[1]?.trim() ?? '';
        const v1 = /v1=([^,]+)/.exec(xSignature)?.[1]?.trim().toLowerCase() ?? '';
        const seg = (segredoWebhookDoAmbiente('teste') ?? '').trim();
        const corpoId = String(c?.data?.id ?? '');
        const variantes: Record<string, string> = {
          minusculo: `id:${dataId.toLowerCase()};request-id:${xRequestId};ts:${ts};`,
          original: `id:${dataId};request-id:${xRequestId};ts:${ts};`,
          corpo: `id:${corpoId};request-id:${xRequestId};ts:${ts};`,
          corpo_min: `id:${corpoId.toLowerCase()};request-id:${xRequestId};ts:${ts};`,
          sem_request: `id:${dataId.toLowerCase()};ts:${ts};`,
        };
        const bateu: string[] = [];
        for (const [nome, m] of Object.entries(variantes)) if (seg && (await assinarManifesto(m, seg)) === v1) bateu.push(nome);
        console.warn('[mercadopago-webhook] diag', JSON.stringify({
          parametros: [...url.searchParams.keys()], tipo, dataId, corpoId, acao: c?.action, tipoCorpo: c?.type,
          chavesCorpo: Object.keys(c ?? {}), live_mode: c?.live_mode, formatoAssinatura: xSignature.replace(/=[^,]+/g, '=…'),
          tsLen: ts.length, v1Len: v1.length, segredoCadastrado: !!seg, variantesQueBatem: bateu,
          agente: req.headers.get('user-agent')?.slice(0, 60),
        }));
      } catch (e) { console.warn('[mercadopago-webhook] diag falhou', (e as Error)?.message); }
      return responder({ error: 'invalid_signature' }, 401);
    }

    const admin = clienteServidor();
    await admin.from('payment_config').update({ ultimo_webhook_em: new Date().toISOString() }).eq('id', true);

    if (tipo !== 'order' || !ORDER_ID_VALIDO.test(dataId)) return responder({ received: true, ignored: 'topic' });

    const corpo = await req.json().catch(() => ({})) as Record<string, unknown>;
    const acao = typeof corpo.action === 'string' ? corpo.action.slice(0, 60) : null;
    const quando = typeof corpo.date_created === 'string' ? corpo.date_created.slice(0, 40) : xRequestId;
    const orderId = dataId.toUpperCase();
    const eventKey = `${orderId}:${acao ?? 'sem_acao'}:${quando}`;
    const bloqueado = ambiente === 'producao' && !PRODUCAO_LIBERADA;

    // Guarda o aviso antes de qualquer processamento (entrega durável).
    const { data: novo, error: erroInsert } = await admin.from('payment_webhook_inbox')
      .insert({
        event_key: eventKey, mp_order_id: orderId, acao, ambiente,
        ...(bloqueado ? { status: 'ignorado', erro: 'producao_bloqueada', processado_em: new Date().toISOString() } : {}),
      })
      .select('id, mp_order_id, ambiente, tentativas, recebido_em, status').single();

    let aviso = novo;
    if (erroInsert) {
      if (erroInsert.code !== '23505') {
        console.error('[mercadopago-webhook] falha ao guardar', erroInsert.code);
        return responder({ error: 'storage_failed' }, 500); // o Mercado Pago reenviará
      }
      const { data: existente } = await admin.from('payment_webhook_inbox')
        .select('id, mp_order_id, ambiente, tentativas, recebido_em, status').eq('event_key', eventKey).single();
      if (!existente || existente.status === 'processado' || existente.status === 'ignorado') {
        return responder({ received: true, duplicate: true });
      }
      aviso = existente;
    }
    if (bloqueado || !aviso) return responder({ received: true, ignored: 'environment' });

    const resultado = await processarNotificacao(admin, aviso as any);
    if (resultado === 'falha') await armarConciliacao(admin);
    return responder({ received: true, result: resultado });
  } catch (e) {
    console.error('[mercadopago-webhook] erro', (e as Error)?.message);
    return responder({ error: 'internal' }, 500);
  }
});
