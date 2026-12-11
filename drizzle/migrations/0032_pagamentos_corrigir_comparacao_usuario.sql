CREATE OR REPLACE FUNCTION public.payment_controlar_producao(_user_id uuid, _habilitar boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.payment_environment_config; regional uuid;
BEGIN
 SELECT regional_id INTO regional FROM public.payment_config WHERE id=true;
 IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id=_user_id::text AND p.regional_id=regional AND p.profile_status='Ativo' AND public.has_role(p.id,'diretor_regional'::public.app_role) AND public.user_has_screen_permission(p.id,'/gestao-adm-pagamentos'::text)) THEN RAISE EXCEPTION 'sem_permissao'; END IF;
 SELECT * INTO c FROM public.payment_environment_config WHERE ambiente='producao' FOR UPDATE;
 IF _habilitar AND NOT c.producao_autorizada THEN RAISE EXCEPTION 'producao_bloqueada'; END IF;
 UPDATE public.payment_environment_config SET novas_cobrancas_habilitadas=_habilitar,updated_at=now() WHERE ambiente='producao';
 INSERT INTO public.payment_config_events(ambiente,admin_user_id,novas_cobrancas_habilitadas) VALUES('producao',_user_id,_habilitar);
 RETURN _habilitar;
END $function$;

CREATE OR REPLACE FUNCTION public.payment_validar_primeira_real()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.payment_environment_config; regional uuid;
BEGIN
 IF TG_OP='UPDATE' AND (NEW.ambiente IS DISTINCT FROM OLD.ambiente OR NEW.valor_centavos IS DISTINCT FROM OLD.valor_centavos OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.modulo_origem IS DISTINCT FROM OLD.modulo_origem OR NEW.origem_id IS DISTINCT FROM OLD.origem_id) THEN
  RAISE EXCEPTION 'identidade_financeira_imutavel';
 END IF;
 IF TG_OP='INSERT' AND NEW.ambiente='producao' THEN
  SELECT * INTO c FROM public.payment_environment_config WHERE ambiente='producao' FOR SHARE;
  IF NOT FOUND OR NOT c.producao_autorizada OR NOT c.novas_cobrancas_habilitadas THEN RAISE EXCEPTION 'producao_bloqueada'; END IF;
  SELECT regional_id INTO regional FROM public.payment_config WHERE id=true;
  IF NEW.valor_centavos<>100 OR NEW.modulo_origem<>'validacao_producao' OR NEW.origem_id<>'primeira_cobranca_real' OR NEW.regional_id IS DISTINCT FROM regional OR NOT EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id=NEW.user_id::text AND p.regional_id=regional AND p.profile_status='Ativo'
     AND public.has_role(p.id,'diretor_regional'::public.app_role) AND public.user_has_screen_permission(p.id,'/gestao-adm-pagamentos'::text)
  ) THEN RAISE EXCEPTION 'primeira_real_nao_autorizada'; END IF;
 END IF;
 RETURN NEW;
END $function$;