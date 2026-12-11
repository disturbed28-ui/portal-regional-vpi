ALTER TABLE public.store_campaigns ADD COLUMN IF NOT EXISTS arquivada_em timestamptz;
UPDATE public.store_campaigns SET arquivada_em = now() WHERE ambiente = 'teste' AND arquivada_em IS NULL;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM public.store_campaigns WHERE ambiente='teste' AND arquivada_em IS NULL)
  OR EXISTS (SELECT 1 FROM public.store_campaigns WHERE ambiente='producao' AND arquivada_em IS NOT NULL) THEN
  RAISE EXCEPTION 'arquivamento inesperado';
 END IF;
END $$;