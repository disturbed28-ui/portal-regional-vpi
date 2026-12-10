import { receberWebhook } from '../_shared/pagamentos/webhook.ts';
// Endereço legado: preserva o ambiente de teste e sua configuração no Mercado Pago.
Deno.serve((req) => receberWebhook(req, 'teste'));
