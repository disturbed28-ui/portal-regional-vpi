// Recebe as notificações do Mercado Pago (evento "Order"). É chamado pelo
// Mercado Pago, então não usa login de usuário: a autenticidade vem da
// assinatura (x-signature + x-request-id, HMAC-SHA256). O conteúdo do aviso é
// só um gatilho — o status vem sempre da consulta autenticada à API.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { clienteServidor } from './acesso.ts';
import { armarConciliacao, processarNotificacao } from './conciliacao.ts';
import { segredoWebhookDoAmbiente } from './mp.ts';
import { ORDER_ID_VALIDO, validarAssinaturaWebhook, type Ambiente } from './regras.ts';

const responder = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

export async function receberWebhook(req: Request, destino: Ambiente): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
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

    // Cada endereço valida somente o segredo do seu ambiente.
    const valida = await validarAssinaturaWebhook({
      xSignature, xRequestId, dataId, segredo: segredoWebhookDoAmbiente(destino),
    });
    const ambiente = valida ? destino : null;
    if (!ambiente) {
      console.warn('[mercadopago-webhook] assinatura inválida');
      return responder({ error: 'invalid_signature' }, 401);
    }

    const admin = clienteServidor();
    const { error: erroConfig } = await admin.from('payment_environment_config')
      .update({ ultimo_webhook_em: new Date().toISOString() }).eq('ambiente', ambiente);
    if (erroConfig) throw erroConfig;

    if (tipo !== 'order' || !ORDER_ID_VALIDO.test(dataId)) return responder({ received: true, ignored: 'topic' });

    const corpo = await req.json().catch(() => ({})) as Record<string, unknown>;
    const acao = typeof corpo.action === 'string' ? corpo.action.slice(0, 60) : null;
    const quando = typeof corpo.date_created === 'string' ? corpo.date_created.slice(0, 40) : xRequestId;
    const orderId = dataId.toUpperCase();
    const eventKey = `${ambiente}:${orderId}:${acao ?? 'sem_acao'}:${quando}`;

    // Guarda o aviso antes de qualquer processamento (entrega durável).
    const { data: novo, error: erroInsert } = await admin.from('payment_webhook_inbox')
      .insert({
        event_key: eventKey, mp_order_id: orderId, acao, ambiente,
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
    if (!aviso) return responder({ error: 'storage_failed' }, 500);

    const resultado = await processarNotificacao(admin, aviso as any);
    if (resultado === 'falha') await armarConciliacao(admin);
    return responder({ received: true, result: resultado }, resultado === 'falha' ? 500 : 200);
  } catch (e) {
    console.error('[mercadopago-webhook] erro', (e as Error)?.message);
    return responder({ error: 'internal' }, 500);
  }
}
