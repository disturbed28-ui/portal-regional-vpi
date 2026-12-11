# Loja Virtual

- All reads and writes go through the authenticated `loja-virtual` function and service-only `store_*` database functions; tables have no browser access, so scope cannot be widened from the client.
- Prices, totals and lot progress are derived server-side from confirmed payments only; pending orders never count toward the lot.
- Real-money sales have two database gates: `store_config.vendas_reais_liberadas` (campaign opening and each real charge) and the production branch of `payment_validar_primeira_real`, which accepts a store charge only for an open production campaign with amount = quantity × campaign price; the Director's new-charge switch still stops everything. The order owner may generate the real Pix only for store orders (`podeGerarPixReal`).
- Shared rules: `regras.ts` here and `src/lib/lojaRegras.ts`; keep both in step.
