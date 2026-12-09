-- lovable-cron-fallback-reviewed: contingencia do webhook do Mercado Pago; armada so enquanto ha cobranca Pix pendente e desarmada ao esvaziar
CREATE TABLE public.payment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL UNIQUE DEFAULT ('PG' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))),
  user_id uuid NOT NULL,
  integrante_id uuid REFERENCES public.integrantes_portal(id) ON DELETE SET NULL,
  divisao_id uuid REFERENCES public.divisoes(id) ON DELETE SET NULL,
  regional_id uuid REFERENCES public.regionais(id) ON DELETE SET NULL,
  modulo_origem text NOT NULL CHECK (modulo_origem ~ '^[a-z0-9_]{2,40}$'),
  origem_id text NOT NULL CHECK (char_length(origem_id) BETWEEN 1 AND 80),
  descricao text NOT NULL CHECK (char_length(descricao) BETWEEN 3 AND 200),
  valor_centavos integer NOT NULL CHECK (valor_centavos BETWEEN 1 AND 10000000),
  moeda text NOT NULL DEFAULT 'BRL' CHECK (moeda = 'BRL'),
  ambiente text NOT NULL DEFAULT 'teste' CHECK (ambiente IN ('teste', 'producao')),
  status text NOT NULL DEFAULT 'aguardando' CHECK (status IN (
    'aguardando', 'processando', 'confirmado', 'expirado', 'cancelado', 'rejeitado',
    'reembolsado', 'reembolso_parcial', 'divergencia', 'erro_integracao')),
  metadados jsonb NOT NULL DEFAULT '{}'::jsonb,
  tentativa_confirmada_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  confirmado_em timestamptz,
  UNIQUE (ambiente, modulo_origem, origem_id)
);
CREATE INDEX payment_requests_user_idx ON public.payment_requests (user_id, created_at DESC);
CREATE INDEX payment_requests_regional_idx ON public.payment_requests (regional_id, created_at DESC);
CREATE INDEX payment_requests_divisao_idx ON public.payment_requests (divisao_id);
CREATE INDEX payment_requests_integrante_idx ON public.payment_requests (integrante_id);
CREATE INDEX payment_requests_filtro_idx ON public.payment_requests (ambiente, status, created_at DESC);

CREATE TABLE public.payment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.payment_requests(id) ON DELETE RESTRICT,
  numero integer NOT NULL,
  ativa boolean NOT NULL DEFAULT true,
  mp_order_id text UNIQUE,
  mp_payment_id text UNIQUE,
  external_reference text NOT NULL UNIQUE,
  idempotency_key uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  mp_status text,
  mp_status_detail text,
  mp_payment_status text,
  mp_payment_status_detail text,
  qr_code_base64 text,
  pix_copia_cola text,
  ticket_url text,
  expira_em timestamptz,
  valor_confirmado_centavos integer,
  tarifa_centavos integer,
  liquido_centavos integer,
  ultima_consulta_em timestamptz,
  tentativas_consulta integer NOT NULL DEFAULT 0,
  proxima_consulta_em timestamptz NOT NULL DEFAULT now(),
  erro text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (request_id, numero)
);
CREATE UNIQUE INDEX payment_attempts_uma_ativa_idx ON public.payment_attempts (request_id) WHERE ativa;
CREATE INDEX payment_attempts_conciliacao_idx ON public.payment_attempts (proxima_consulta_em) WHERE mp_order_id IS NOT NULL;

CREATE TABLE public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid REFERENCES public.payment_requests(id) ON DELETE RESTRICT,
  attempt_id uuid REFERENCES public.payment_attempts(id) ON DELETE RESTRICT,
  mp_order_id text,
  origem text NOT NULL CHECK (origem IN ('criacao', 'webhook', 'consulta', 'conciliacao', 'admin', 'sistema')),
  tipo text NOT NULL,
  status_anterior text,
  status_novo text,
  resultado text NOT NULL DEFAULT 'aplicado',
  detalhe text,
  admin_user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payment_events_request_idx ON public.payment_events (request_id, created_at DESC);
CREATE INDEX payment_events_attempt_idx ON public.payment_events (attempt_id);
CREATE INDEX payment_events_data_idx ON public.payment_events (created_at DESC);

CREATE TABLE public.payment_webhook_inbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key text NOT NULL UNIQUE,
  mp_order_id text NOT NULL,
  acao text,
  ambiente text NOT NULL CHECK (ambiente IN ('teste', 'producao')),
  recebido_em timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'processado', 'falha', 'ignorado')),
  tentativas integer NOT NULL DEFAULT 0,
  proxima_tentativa_em timestamptz NOT NULL DEFAULT now(),
  processado_em timestamptz,
  erro text
);
CREATE INDEX payment_webhook_inbox_order_idx ON public.payment_webhook_inbox (mp_order_id);
CREATE INDEX payment_webhook_inbox_pendentes_idx ON public.payment_webhook_inbox (proxima_tentativa_em) WHERE status IN ('pendente', 'falha');
CREATE INDEX payment_webhook_inbox_data_idx ON public.payment_webhook_inbox (recebido_em DESC);

CREATE TABLE public.payment_config (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  ambiente_ativo text NOT NULL DEFAULT 'teste' CHECK (ambiente_ativo IN ('teste', 'producao')),
  cron_token text NOT NULL DEFAULT (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
  ultima_comunicacao_em timestamptz,
  ultimo_webhook_em timestamptz,
  ultimo_teste_em timestamptz,
  ultimo_teste_ok boolean,
  ultimo_teste_mensagem text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.payment_config (id) VALUES (true);

GRANT SELECT ON public.payment_requests TO authenticated;
GRANT ALL ON public.payment_requests, public.payment_attempts, public.payment_events,
  public.payment_webhook_inbox, public.payment_config TO service_role;

ALTER TABLE public.payment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_inbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuario le as proprias solicitacoes de pagamento"
  ON public.payment_requests FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE TRIGGER payment_requests_updated_at BEFORE UPDATE ON public.payment_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER payment_attempts_updated_at BEFORE UPDATE ON public.payment_attempts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER payment_config_updated_at BEFORE UPDATE ON public.payment_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Ponto único de aviso aos módulos de origem. Roda uma única vez por cobrança,
-- dentro da mesma transação que confirma o pagamento. Módulos futuros entram aqui:
--   IF r.modulo_origem = 'venda_bones' THEN PERFORM public.venda_bones_pagamento_confirmado(r.origem_id); END IF;
CREATE OR REPLACE FUNCTION public.payment_ao_confirmar(_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r public.payment_requests;
BEGIN
  SELECT * INTO r FROM public.payment_requests WHERE id = _request_id;
  RETURN;
END;
$$;

-- Única porta de mudança do status financeiro.
CREATE OR REPLACE FUNCTION public.payment_registrar_estado(
  _request_id uuid,
  _attempt_id uuid,
  _novo_status text,
  _origem text,
  _tipo text DEFAULT 'mudanca_status',
  _detalhe text DEFAULT NULL,
  _admin_user_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r public.payment_requests;
  a public.payment_attempts;
  v_novo text := _novo_status;
  v_tipo text := _tipo;
  v_pendentes text[] := ARRAY['aguardando', 'processando', 'expirado', 'cancelado', 'rejeitado', 'erro_integracao'];
  v_confirmou boolean := false;
BEGIN
  SELECT * INTO r FROM public.payment_requests WHERE id = _request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'solicitacao_inexistente';
  END IF;

  IF _attempt_id IS NOT NULL THEN
    SELECT * INTO a FROM public.payment_attempts WHERE id = _attempt_id AND request_id = _request_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'tentativa_inexistente';
    END IF;
    -- Uma tentativa antiga só altera a cobrança quando traz dinheiro (ou devolução).
    IF NOT a.ativa AND v_novo = ANY (v_pendentes) THEN
      RETURN jsonb_build_object('aplicado', false, 'motivo', 'tentativa_inativa',
        'status_anterior', r.status, 'status_atual', r.status, 'confirmou_agora', false);
    END IF;
  END IF;

  -- Segundo pagamento da mesma cobrança, por outra tentativa.
  IF v_novo = 'confirmado' AND r.tentativa_confirmada_id IS NOT NULL
     AND r.tentativa_confirmada_id IS DISTINCT FROM _attempt_id THEN
    v_novo := 'divergencia';
    v_tipo := 'pagamento_em_duplicidade';
  END IF;

  IF v_novo = r.status THEN
    RETURN jsonb_build_object('aplicado', false, 'motivo', 'sem_mudanca',
      'status_anterior', r.status, 'status_atual', r.status, 'confirmou_agora', false);
  END IF;

  -- Eventos fora de ordem: quem já recebeu dinheiro não volta a "pendente".
  IF (r.status IN ('confirmado', 'reembolso_parcial', 'reembolsado', 'divergencia') AND v_novo = ANY (v_pendentes))
     OR r.status = 'reembolsado'
     OR (r.status IN ('reembolso_parcial', 'divergencia') AND v_novo = 'confirmado') THEN
    INSERT INTO public.payment_events (request_id, attempt_id, mp_order_id, origem, tipo, status_anterior, status_novo, resultado, detalhe, admin_user_id)
    VALUES (_request_id, _attempt_id, a.mp_order_id, _origem, 'fora_de_ordem', r.status, v_novo, 'ignorado', left(_detalhe, 300), _admin_user_id);
    RETURN jsonb_build_object('aplicado', false, 'motivo', 'fora_de_ordem',
      'status_anterior', r.status, 'status_atual', r.status, 'confirmou_agora', false);
  END IF;

  v_confirmou := (v_novo = 'confirmado' AND r.confirmado_em IS NULL);

  UPDATE public.payment_requests
     SET status = v_novo,
         confirmado_em = CASE WHEN v_confirmou THEN now() ELSE confirmado_em END,
         tentativa_confirmada_id = CASE WHEN v_novo = 'confirmado' THEN _attempt_id ELSE tentativa_confirmada_id END
   WHERE id = _request_id;

  INSERT INTO public.payment_events (request_id, attempt_id, mp_order_id, origem, tipo, status_anterior, status_novo, resultado, detalhe, admin_user_id)
  VALUES (_request_id, _attempt_id, a.mp_order_id, _origem, v_tipo, r.status, v_novo, 'aplicado', left(_detalhe, 300), _admin_user_id);

  IF v_confirmou THEN
    PERFORM public.payment_ao_confirmar(_request_id);
    INSERT INTO public.payment_events (request_id, attempt_id, mp_order_id, origem, tipo, status_anterior, status_novo, resultado)
    VALUES (_request_id, _attempt_id, a.mp_order_id, 'sistema', 'origem_avisada', v_novo, v_novo, 'aplicado');
  END IF;

  RETURN jsonb_build_object('aplicado', true, 'status_anterior', r.status, 'status_atual', v_novo, 'confirmou_agora', v_confirmou);
END;
$$;

-- Interface para módulos futuros (somente servidor) pedirem uma cobrança.
CREATE OR REPLACE FUNCTION public.payment_criar_solicitacao(
  _user_id uuid,
  _modulo_origem text,
  _origem_id text,
  _descricao text,
  _valor_centavos integer,
  _integrante_id uuid DEFAULT NULL,
  _divisao_id uuid DEFAULT NULL,
  _regional_id uuid DEFAULT NULL,
  _metadados jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ambiente text;
  v_id uuid;
  v_valor integer;
BEGIN
  SELECT ambiente_ativo INTO v_ambiente FROM public.payment_config;

  INSERT INTO public.payment_requests (user_id, modulo_origem, origem_id, descricao, valor_centavos,
    integrante_id, divisao_id, regional_id, ambiente, metadados)
  VALUES (_user_id, _modulo_origem, _origem_id, _descricao, _valor_centavos,
    _integrante_id, _divisao_id, _regional_id, v_ambiente, coalesce(_metadados, '{}'::jsonb))
  ON CONFLICT (ambiente, modulo_origem, origem_id) DO NOTHING
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    SELECT id, valor_centavos INTO v_id, v_valor FROM public.payment_requests
     WHERE ambiente = v_ambiente AND modulo_origem = _modulo_origem AND origem_id = _origem_id;
    IF v_valor IS DISTINCT FROM _valor_centavos THEN
      RAISE EXCEPTION 'cobranca_existente_com_outro_valor';
    END IF;
  ELSE
    INSERT INTO public.payment_events (request_id, origem, tipo, status_novo, resultado)
    VALUES (v_id, 'criacao', 'solicitacao_criada', 'aguardando', 'aplicado');
  END IF;

  RETURN v_id;
END;
$$;

-- Contingência do aviso do Mercado Pago: ligada quando nasce uma cobrança,
-- desligada quando não há mais nada pendente.
CREATE OR REPLACE FUNCTION public.payment_armar_conciliacao()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'reconcile-pending-payments') THEN
    PERFORM cron.schedule(
      'reconcile-pending-payments',
      '3-59/10 * * * *',
      $cron$
      SELECT net.http_post(
        url := 'https://bnkbnpiuzpftflfmnsge.supabase.co/functions/v1/reconcile-pending-payments',
        headers := jsonb_build_object('Content-Type', 'application/json',
          'x-cron-token', (SELECT cron_token FROM public.payment_config)),
        body := '{}'::jsonb
      );
      $cron$
    );
  END IF;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.payment_desarmar_conciliacao()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.payment_attempts a
    JOIN public.payment_requests r ON r.id = a.request_id
    WHERE a.mp_order_id IS NOT NULL
      AND r.status IN ('aguardando', 'processando', 'erro_integracao')
      AND a.tentativas_consulta < 40
      AND (a.ativa OR a.mp_status IN ('created', 'action_required', 'processing'))
  ) OR EXISTS (
    SELECT 1 FROM public.payment_webhook_inbox
    WHERE status IN ('pendente', 'falha') AND tentativas < 8
  ) THEN
    RETURN false;
  END IF;

  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'reconcile-pending-payments') THEN
    PERFORM cron.unschedule('reconcile-pending-payments');
  END IF;
  RETURN true;
END;
$fn$;

REVOKE EXECUTE ON FUNCTION public.payment_ao_confirmar(uuid) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.payment_registrar_estado(uuid, uuid, text, text, text, text, uuid) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.payment_criar_solicitacao(uuid, text, text, text, integer, uuid, uuid, uuid, jsonb) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.payment_armar_conciliacao() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.payment_desarmar_conciliacao() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.payment_ao_confirmar(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.payment_registrar_estado(uuid, uuid, text, text, text, text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.payment_criar_solicitacao(uuid, text, text, text, integer, uuid, uuid, uuid, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.payment_armar_conciliacao() TO service_role;
GRANT EXECUTE ON FUNCTION public.payment_desarmar_conciliacao() TO service_role;

-- Tela na matriz de permissões: só Administrador e Diretor Regional no início.
INSERT INTO public.system_screens (nome, descricao, rota, icone, ordem, ativo)
SELECT 'Gestão ADM - Pagamentos', 'Central de pagamentos (Mercado Pago / Pix)', '/gestao-adm-pagamentos', 'CreditCard', 89, true
WHERE NOT EXISTS (SELECT 1 FROM public.system_screens WHERE rota = '/gestao-adm-pagamentos');

INSERT INTO public.screen_permissions (screen_id, role)
SELECT s.id, x.role::public.app_role
FROM public.system_screens s
CROSS JOIN (VALUES ('admin'), ('diretor_regional')) AS x(role)
WHERE s.rota = '/gestao-adm-pagamentos'
  AND NOT EXISTS (SELECT 1 FROM public.screen_permissions sp WHERE sp.screen_id = s.id AND sp.role::text = x.role);