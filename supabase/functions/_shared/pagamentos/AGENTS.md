# Central de Pagamentos

- **Central de Pagamentos:** edge functions `create-pix-payment`, `check-payment-status`, `mercadopago-webhook`, `reconcile-pending-payments`, `payments-admin` + `supabase/functions/_shared/pagamentos`. Financial status changes only through `payment_registrar_estado` (row lock, out-of-order guard, confirm-once + `payment_ao_confirmar` hook for origin modules); status always comes from an authenticated Orders API read, never from the webhook body or the browser. Admin screens read only via `payments-admin` (scope derived server-side); the reconciliation cron is armed on charge creation and unscheduled when nothing is pending, to avoid permanent polling.
- Production is blocked by `PRODUCAO_LIBERADA` in `regras.ts`; flip it only when the Regional Director validates the test phase, so real charges cannot start by just adding the production secrets.
- Never estimate fees: `tarifa_centavos`/`liquido_centavos` stay null unless Mercado Pago returns them.
