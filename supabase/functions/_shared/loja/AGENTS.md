# Loja Virtual

- All reads and writes go through the authenticated `loja-virtual` function and service-only `store_*` database functions; tables have no browser access, so scope cannot be widened from the client.
- Prices, totals and lot progress are derived server-side from confirmed payments only; pending orders never count toward the lot.
- Opening a real-money campaign is vetoed in the database by `store_config.vendas_reais_liberadas`, so a UI or function change alone cannot start real sales.
- Shared rules: `regras.ts` here and `src/lib/lojaRegras.ts`; keep both in step.
