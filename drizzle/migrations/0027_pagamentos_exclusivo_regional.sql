ALTER TABLE public.payment_config ADD COLUMN regional_id uuid REFERENCES public.regionais(id);
UPDATE public.payment_config SET regional_id = (SELECT id FROM public.regionais WHERE sigla = 'VP1') WHERE regional_id IS NULL;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.payment_config WHERE regional_id IS NULL) THEN
    RAISE EXCEPTION 'regional VP1 nao encontrada';
  END IF;
END $$;
ALTER TABLE public.payment_config ALTER COLUMN regional_id SET NOT NULL;
COMMENT ON COLUMN public.payment_config.regional_id IS 'Regional dona da conta do Mercado Pago; unica que pode usar a integracao.';

UPDATE public.payment_requests SET regional_id = (SELECT regional_id FROM public.payment_config)
 WHERE regional_id IS DISTINCT FROM (SELECT regional_id FROM public.payment_config);

CREATE OR REPLACE FUNCTION public.payment_exigir_regional_da_conta()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.regional_id IS DISTINCT FROM (SELECT regional_id FROM public.payment_config) THEN
    RAISE EXCEPTION 'regional_nao_autorizada' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.payment_exigir_regional_da_conta() FROM public, anon, authenticated;

CREATE TRIGGER payment_requests_regional_da_conta
BEFORE INSERT OR UPDATE OF regional_id ON public.payment_requests
FOR EACH ROW EXECUTE FUNCTION public.payment_exigir_regional_da_conta();

DROP POLICY IF EXISTS "Usuario le as proprias solicitacoes de pagamento" ON public.payment_requests;