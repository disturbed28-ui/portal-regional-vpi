CREATE OR REPLACE FUNCTION public.payment_controlar_producao(_user_id uuid, _habilitar boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE _c public.payment_environment_config; _regional_conta uuid;
BEGIN
 SELECT pc.regional_id INTO _regional_conta FROM public.payment_config pc WHERE pc.id=true;
 IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id=_user_id::text AND p.regional_id=_regional_conta AND p.profile_status='Ativo' AND public.has_role(p.id,'diretor_regional'::public.app_role) AND public.user_has_screen_permission(p.id,'/gestao-adm-pagamentos'::text)) THEN RAISE EXCEPTION 'sem_permissao'; END IF;
 SELECT e.* INTO _c FROM public.payment_environment_config e WHERE e.ambiente='producao' FOR UPDATE;
 IF _habilitar AND NOT _c.producao_autorizada THEN RAISE EXCEPTION 'producao_bloqueada'; END IF;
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
DECLARE _c public.payment_environment_config; _regional_conta uuid;
BEGIN
 IF TG_OP='UPDATE' AND (NEW.ambiente IS DISTINCT FROM OLD.ambiente OR NEW.valor_centavos IS DISTINCT FROM OLD.valor_centavos OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.modulo_origem IS DISTINCT FROM OLD.modulo_origem OR NEW.origem_id IS DISTINCT FROM OLD.origem_id) THEN
  RAISE EXCEPTION 'identidade_financeira_imutavel';
 END IF;
 IF TG_OP='INSERT' AND NEW.ambiente='producao' THEN
  SELECT e.* INTO _c FROM public.payment_environment_config e WHERE e.ambiente='producao' FOR SHARE;
  IF NOT FOUND OR NOT _c.producao_autorizada OR NOT _c.novas_cobrancas_habilitadas THEN RAISE EXCEPTION 'producao_bloqueada'; END IF;
  SELECT pc.regional_id INTO _regional_conta FROM public.payment_config pc WHERE pc.id=true;
  IF NEW.valor_centavos<>100 OR NEW.modulo_origem<>'validacao_producao' OR NEW.origem_id<>'primeira_cobranca_real' OR NEW.regional_id IS DISTINCT FROM _regional_conta OR NOT EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id=NEW.user_id::text AND p.regional_id=_regional_conta AND p.profile_status='Ativo'
     AND public.has_role(p.id,'diretor_regional'::public.app_role) AND public.user_has_screen_permission(p.id,'/gestao-adm-pagamentos'::text)
  ) THEN RAISE EXCEPTION 'primeira_real_nao_autorizada'; END IF;
 END IF;
 RETURN NEW;
END $function$;

-- Ensaio: executa os dois passos e desfaz tudo (subtransação revertida).
DO $ensaio$
DECLARE _dr uuid; _conta uuid;
BEGIN
 SELECT pc.regional_id INTO _conta FROM public.payment_config pc WHERE pc.id=true;
 SELECT p.id::uuid INTO _dr FROM public.profiles p
  WHERE p.regional_id=_conta AND p.profile_status='Ativo' AND public.has_role(p.id,'diretor_regional'::public.app_role)
    AND public.user_has_screen_permission(p.id,'/gestao-adm-pagamentos'::text) LIMIT 1;
 IF _dr IS NULL THEN RAISE EXCEPTION 'ensaio_sem_diretor_regional'; END IF;
 BEGIN
  PERFORM public.payment_controlar_producao(_dr, true);
  INSERT INTO public.payment_requests(user_id, regional_id, modulo_origem, origem_id, descricao, valor_centavos, ambiente)
   VALUES(_dr, _conta, 'validacao_producao', 'primeira_cobranca_real', 'ensaio', 100, 'producao');
  RAISE EXCEPTION 'ensaio_ok_desfazer';
 EXCEPTION WHEN OTHERS THEN
  IF SQLERRM <> 'ensaio_ok_desfazer' THEN RAISE; END IF;
 END;
END $ensaio$;