CREATE OR REPLACE FUNCTION public.payment_validar_primeira_real()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE _c public.payment_environment_config; _regional_conta uuid;
BEGIN
 IF TG_OP='UPDATE' AND (NEW.ambiente IS DISTINCT FROM OLD.ambiente OR NEW.valor_centavos IS DISTINCT FROM OLD.valor_centavos OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.modulo_origem IS DISTINCT FROM OLD.modulo_origem OR NEW.origem_id IS DISTINCT FROM OLD.origem_id) THEN
  RAISE EXCEPTION 'identidade_financeira_imutavel';
 END IF;
 IF TG_OP='INSERT' AND NEW.ambiente='producao' THEN
  SELECT e.* INTO _c FROM public.payment_environment_config e WHERE e.ambiente='producao' FOR SHARE;
  IF NOT FOUND OR NOT _c.producao_autorizada OR NOT _c.novas_cobrancas_habilitadas THEN RAISE EXCEPTION 'producao_bloqueada'; END IF;
  SELECT pc.regional_id INTO _regional_conta FROM public.payment_config pc WHERE pc.id=true;
  IF NEW.modulo_origem='loja_virtual' THEN
   -- Pedido real da Loja Virtual: só com vendas liberadas, campanha real aberta e valor = quantidade x preço.
   IF NOT COALESCE((SELECT sc.vendas_reais_liberadas FROM public.store_config sc WHERE sc.id=true), false) THEN
    RAISE EXCEPTION 'vendas_reais_nao_liberadas';
   END IF;
   IF NEW.regional_id IS DISTINCT FROM _regional_conta
    OR NOT EXISTS (
     SELECT 1 FROM public.store_campaigns sc
      WHERE sc.codigo = NEW.metadados->>'campanha' AND sc.ambiente='producao' AND sc.status='aberta'
        AND sc.regional_id = _regional_conta
        AND (NEW.metadados->>'quantidade') ~ '^[0-9]{1,2}$'
        AND (NEW.metadados->>'quantidade')::int >= 1
        AND NEW.valor_centavos = (NEW.metadados->>'quantidade')::int * sc.preco_centavos)
    OR NOT EXISTS (
     SELECT 1 FROM public.integrantes_portal ip JOIN public.profiles p ON p.id = ip.profile_id
      WHERE ip.profile_id = NEW.user_id::text AND ip.ativo = true AND ip.regional_id = _regional_conta
        AND p.profile_status='Ativo')
   THEN RAISE EXCEPTION 'pedido_real_nao_autorizado'; END IF;
  ELSIF NEW.valor_centavos<>100 OR NEW.modulo_origem<>'validacao_producao' OR NEW.origem_id<>'primeira_cobranca_real' OR NEW.regional_id IS DISTINCT FROM _regional_conta OR NOT EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id=NEW.user_id::text AND p.regional_id=_regional_conta AND p.profile_status='Ativo'
     AND public.has_role(p.id,'diretor_regional'::public.app_role) AND public.user_has_screen_permission(p.id,'/gestao-adm-pagamentos'::text)
  ) THEN RAISE EXCEPTION 'primeira_real_nao_autorizada'; END IF;
 END IF;
 RETURN NEW;
END $function$;

UPDATE public.store_config SET vendas_reais_liberadas = true, updated_at = now() WHERE id = true;