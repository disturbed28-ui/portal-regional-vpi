import { receberWebhook } from '../_shared/pagamentos/webhook.ts';
// Confirma cobranças existentes mesmo com novas cobranças desabilitadas.
Deno.serve((req) => receberWebhook(req, 'producao'));
