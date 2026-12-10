ALTER TABLE public.expansao_candidatos
  ADD COLUMN IF NOT EXISTS retorno_dd_status text,
  ADD COLUMN IF NOT EXISTS retorno_dd_observacao text,
  ADD COLUMN IF NOT EXISTS retorno_dd_em timestamptz,
  ADD COLUMN IF NOT EXISTS retorno_dd_por text,
  ADD COLUMN IF NOT EXISTS retorno_dd_por_nome text;

ALTER TABLE public.expansao_candidatos
  ADD CONSTRAINT expansao_retorno_dd_status_chk
  CHECK (retorno_dd_status IS NULL OR retorno_dd_status IN ('efetivado','desistente','em_contato'));

ALTER TABLE public.expansao_candidatos
  ADD CONSTRAINT expansao_retorno_dd_obs_chk
  CHECK (retorno_dd_observacao IS NULL OR char_length(retorno_dd_observacao) <= 500);