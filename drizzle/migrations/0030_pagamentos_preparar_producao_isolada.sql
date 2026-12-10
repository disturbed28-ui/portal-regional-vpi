CREATE TABLE public.payment_environment_config (
 ambiente text PRIMARY KEY CHECK (ambiente IN ('teste','producao')),
 novas_cobrancas_habilitadas boolean NOT NULL DEFAULT false,
 producao_autorizada boolean NOT NULL DEFAULT false,
 ultima_comunicacao_em timestamptz, ultimo_webhook_em timestamptz,
 ultimo_teste_em timestamptz, ultimo_teste_ok boolean, ultimo_teste_mensagem text,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.payment_environment_config TO service_role;
ALTER TABLE public.payment_environment_config ENABLE ROW LEVEL SECURITY;
INSERT INTO public.payment_environment_config (ambiente,novas_cobrancas_habilitadas,ultima_comunicacao_em,ultimo_webhook_em,ultimo_teste_em,ultimo_teste_ok,ultimo_teste_mensagem)
SELECT 'teste',true,ultima_comunicacao_em,ultimo_webhook_em,ultimo_teste_em,ultimo_teste_ok,ultimo_teste_mensagem FROM public.payment_config;
INSERT INTO public.payment_environment_config (ambiente) VALUES ('producao');
CREATE TABLE public.payment_config_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ambiente text NOT NULL REFERENCES public.payment_environment_config(ambiente),
 admin_user_id uuid NOT NULL, novas_cobrancas_habilitadas boolean NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.payment_config_events TO service_role;
ALTER TABLE public.payment_config_events ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.payment_validar_primeira_real() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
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
    SELECT 1 FROM public.profiles p WHERE p.id=NEW.user_id AND p.regional_id=regional AND p.profile_status='Ativo'
     AND public.has_role(p.id,'diretor_regional') AND public.user_has_screen_permission(p.id,'/gestao-adm-pagamentos')
  ) THEN RAISE EXCEPTION 'primeira_real_nao_autorizada'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.payment_validar_primeira_real() FROM public,anon,authenticated;
CREATE TRIGGER payment_requests_primeira_real BEFORE INSERT OR UPDATE ON public.payment_requests FOR EACH ROW EXECUTE FUNCTION public.payment_validar_primeira_real();
CREATE OR REPLACE FUNCTION public.payment_controlar_producao(_user_id uuid,_habilitar boolean) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.payment_environment_config; regional uuid;
BEGIN
 SELECT regional_id INTO regional FROM public.payment_config WHERE id=true;
 IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id=_user_id AND p.regional_id=regional AND p.profile_status='Ativo' AND public.has_role(p.id,'diretor_regional') AND public.user_has_screen_permission(p.id,'/gestao-adm-pagamentos')) THEN RAISE EXCEPTION 'sem_permissao'; END IF;
 SELECT * INTO c FROM public.payment_environment_config WHERE ambiente='producao' FOR UPDATE;
 IF _habilitar AND NOT c.producao_autorizada THEN RAISE EXCEPTION 'producao_bloqueada'; END IF;
 UPDATE public.payment_environment_config SET novas_cobrancas_habilitadas=_habilitar,updated_at=now() WHERE ambiente='producao';
 INSERT INTO public.payment_config_events(ambiente,admin_user_id,novas_cobrancas_habilitadas) VALUES('producao',_user_id,_habilitar);
 RETURN _habilitar;
END $$;
REVOKE ALL ON FUNCTION public.payment_controlar_producao(uuid,boolean) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.payment_controlar_producao(uuid,boolean) TO service_role;
COMMENT ON COLUMN public.payment_config.ultima_comunicacao_em IS 'DEPRECATED: replaced by payment_environment_config.ultima_comunicacao_em';
COMMENT ON COLUMN public.payment_config.ultimo_webhook_em IS 'DEPRECATED: replaced by payment_environment_config.ultimo_webhook_em';
COMMENT ON COLUMN public.payment_config.ultimo_teste_em IS 'DEPRECATED: replaced by payment_environment_config.ultimo_teste_em';
COMMENT ON COLUMN public.payment_config.ultimo_teste_ok IS 'DEPRECATED: replaced by payment_environment_config.ultimo_teste_ok';
COMMENT ON COLUMN public.payment_config.ultimo_teste_mensagem IS 'DEPRECATED: replaced by payment_environment_config.ultimo_teste_mensagem';