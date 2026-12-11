-- ===================== Loja Virtual por campanhas =====================
CREATE TABLE public.store_config (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  vendas_reais_liberadas boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.store_config DEFAULT VALUES;

CREATE TABLE public.store_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  regional_id uuid NOT NULL REFERENCES public.regionais(id),
  nome text NOT NULL CHECK (char_length(nome) BETWEEN 3 AND 120),
  descricao text CHECK (char_length(descricao) <= 2000),
  modelo text CHECK (char_length(modelo) <= 80),
  cor text CHECK (char_length(cor) <= 80),
  tamanho text CHECK (char_length(tamanho) <= 80),
  logo text CHECK (char_length(logo) <= 120),
  prefixo_pedido text NOT NULL UNIQUE CHECK (prefixo_pedido ~ '^[A-Z]{2,5}$'),
  proximo_numero integer NOT NULL DEFAULT 1,
  ativo boolean NOT NULL DEFAULT true,
  criado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX store_products_regional_idx ON public.store_products (regional_id);

CREATE TABLE public.store_product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.store_products(id),
  url text,
  storage_path text,
  ordem integer NOT NULL DEFAULT 0,
  criado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (url IS NOT NULL OR storage_path IS NOT NULL)
);
CREATE INDEX store_product_images_product_idx ON public.store_product_images (product_id, ordem);

CREATE TABLE public.store_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL UNIQUE DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  regional_id uuid NOT NULL REFERENCES public.regionais(id),
  product_id uuid NOT NULL REFERENCES public.store_products(id),
  nome text NOT NULL CHECK (char_length(nome) BETWEEN 3 AND 120),
  descricao text CHECK (char_length(descricao) <= 2000),
  preco_centavos integer NOT NULL CHECK (preco_centavos BETWEEN 1 AND 10000000),
  lote_minimo integer NOT NULL CHECK (lote_minimo BETWEEN 1 AND 100000),
  ambiente text NOT NULL DEFAULT 'producao' CHECK (ambiente IN ('teste', 'producao')),
  status text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho', 'aberta', 'encerrada', 'cancelada')),
  status_fabricacao text NOT NULL DEFAULT 'nao_iniciada'
    CHECK (status_fabricacao IN ('nao_iniciada', 'enviado_fabricante', 'em_confeccao', 'recebido_regional', 'em_distribuicao', 'concluida')),
  abertura_em timestamptz,
  encerramento_previsto_em timestamptz,
  limite_pedidos_em timestamptz,
  limite_pagamento_em timestamptz,
  encerrada_em timestamptz,
  criado_por uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX store_campaigns_regional_idx ON public.store_campaigns (regional_id, status);
CREATE INDEX store_campaigns_product_idx ON public.store_campaigns (product_id);

CREATE TABLE public.store_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL UNIQUE,
  campaign_id uuid NOT NULL REFERENCES public.store_campaigns(id),
  product_id uuid NOT NULL REFERENCES public.store_products(id),
  user_id uuid NOT NULL,
  integrante_id uuid,
  registro_id integer,
  nome_colete text NOT NULL,
  divisao_id uuid,
  divisao_texto text,
  regional_id uuid NOT NULL,
  quantidade integer NOT NULL CHECK (quantidade BETWEEN 1 AND 99),
  preco_unitario_centavos integer NOT NULL CHECK (preco_unitario_centavos > 0),
  valor_total_centavos integer NOT NULL,
  payment_request_id uuid NOT NULL UNIQUE REFERENCES public.payment_requests(id),
  chave uuid NOT NULL,
  pago_em timestamptz,
  cancelado_em timestamptz,
  cancelado_por uuid,
  cancelado_motivo text,
  cancelamento_ciente_em timestamptz,
  analise_pendente boolean NOT NULL DEFAULT false,
  analise_motivo text,
  analise_resolvida_em timestamptz,
  analise_resolvida_por uuid,
  analise_nota text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, chave),
  CHECK (valor_total_centavos = quantidade * preco_unitario_centavos)
);
CREATE INDEX store_orders_campaign_idx ON public.store_orders (campaign_id, created_at DESC);
CREATE INDEX store_orders_user_idx ON public.store_orders (user_id, created_at DESC);
CREATE INDEX store_orders_product_idx ON public.store_orders (product_id);
CREATE INDEX store_orders_divisao_idx ON public.store_orders (divisao_id);

CREATE TABLE public.store_campaign_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.store_campaigns(id),
  quantidade integer NOT NULL CHECK (quantidade BETWEEN 1 AND 100000),
  valor_destinado_centavos integer NOT NULL CHECK (valor_destinado_centavos >= 0),
  justificativa text NOT NULL CHECK (char_length(justificativa) BETWEEN 5 AND 500),
  status text NOT NULL DEFAULT 'registrada' CHECK (status IN ('registrada', 'confirmada', 'cancelada')),
  criado_por uuid NOT NULL,
  criado_por_nome text,
  confirmado_em timestamptz,
  confirmado_por uuid,
  cancelado_em timestamptz,
  cancelado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX store_contributions_campaign_idx ON public.store_campaign_contributions (campaign_id);

CREATE TABLE public.store_campaign_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL UNIQUE REFERENCES public.store_campaigns(id),
  total_integrantes integer NOT NULL,
  total_reserva integer NOT NULL,
  total_fabricacao integer NOT NULL,
  criado_por uuid NOT NULL,
  criado_por_nome text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.store_campaign_batch_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES public.store_campaign_batches(id),
  order_id uuid UNIQUE REFERENCES public.store_orders(id),
  contribution_id uuid UNIQUE REFERENCES public.store_campaign_contributions(id),
  quantidade integer NOT NULL CHECK (quantidade > 0),
  CHECK ((order_id IS NOT NULL) <> (contribution_id IS NOT NULL))
);
CREATE INDEX store_batch_items_batch_idx ON public.store_campaign_batch_items (batch_id);

CREATE TABLE public.store_order_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.store_orders(id),
  quantidade integer NOT NULL CHECK (quantidade > 0),
  observacao text CHECK (char_length(observacao) <= 300),
  chave uuid NOT NULL UNIQUE,
  registrado_por uuid NOT NULL,
  registrado_por_nome text,
  estornado_em timestamptz,
  estornado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX store_deliveries_order_idx ON public.store_order_deliveries (order_id);

CREATE TABLE public.store_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES public.store_campaigns(id),
  order_id uuid REFERENCES public.store_orders(id),
  product_id uuid REFERENCES public.store_products(id),
  tipo text NOT NULL,
  detalhe jsonb NOT NULL DEFAULT '{}'::jsonb,
  user_id uuid,
  user_nome text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX store_events_campaign_idx ON public.store_events (campaign_id, created_at DESC);
CREATE INDEX store_events_order_idx ON public.store_events (order_id);
CREATE INDEX store_events_product_idx ON public.store_events (product_id);

-- Nada é lido ou gravado direto pelo navegador: só o servidor acessa.
ALTER TABLE public.store_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_campaign_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_campaign_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_campaign_batch_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_order_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.store_config, public.store_products, public.store_product_images, public.store_campaigns,
  public.store_orders, public.store_campaign_contributions, public.store_campaign_batches,
  public.store_campaign_batch_items, public.store_order_deliveries, public.store_events FROM anon, authenticated;

-- ---------- Guardas ----------
CREATE FUNCTION public.store_products_guardar() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.regional_id IS DISTINCT FROM (SELECT pc.regional_id FROM public.payment_config pc WHERE pc.id) THEN
    RAISE EXCEPTION 'regional_nao_autorizada';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.prefixo_pedido IS DISTINCT FROM OLD.prefixo_pedido
     AND EXISTS (SELECT 1 FROM public.store_orders o WHERE o.product_id = NEW.id) THEN
    RAISE EXCEPTION 'prefixo_travado';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER store_products_guardar BEFORE INSERT OR UPDATE ON public.store_products
  FOR EACH ROW EXECUTE FUNCTION public.store_products_guardar();

CREATE FUNCTION public.store_campaigns_guardar() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.regional_id IS DISTINCT FROM (SELECT pc.regional_id FROM public.payment_config pc WHERE pc.id)
     OR NEW.regional_id IS DISTINCT FROM (SELECT p.regional_id FROM public.store_products p WHERE p.id = NEW.product_id) THEN
    RAISE EXCEPTION 'regional_nao_autorizada';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF (NEW.preco_centavos IS DISTINCT FROM OLD.preco_centavos OR NEW.lote_minimo IS DISTINCT FROM OLD.lote_minimo
        OR NEW.product_id IS DISTINCT FROM OLD.product_id OR NEW.ambiente IS DISTINCT FROM OLD.ambiente
        OR NEW.regional_id IS DISTINCT FROM OLD.regional_id)
       AND EXISTS (SELECT 1 FROM public.store_orders o WHERE o.campaign_id = NEW.id) THEN
      RAISE EXCEPTION 'campanha_com_pedidos_valores_travados';
    END IF;
    IF NEW.codigo IS DISTINCT FROM OLD.codigo THEN RAISE EXCEPTION 'codigo_imutavel'; END IF;
    IF NEW.status_fabricacao <> 'nao_iniciada'
       AND NOT EXISTS (SELECT 1 FROM public.store_campaign_batches b WHERE b.campaign_id = NEW.id) THEN
      RAISE EXCEPTION 'lote_nao_consolidado';
    END IF;
  END IF;
  IF NEW.status = 'aberta' AND NEW.ambiente = 'producao' AND (TG_OP = 'INSERT' OR OLD.status <> 'aberta')
     AND NOT (SELECT sc.vendas_reais_liberadas FROM public.store_config sc WHERE sc.id) THEN
    RAISE EXCEPTION 'vendas_reais_nao_liberadas';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER store_campaigns_guardar BEFORE INSERT OR UPDATE ON public.store_campaigns
  FOR EACH ROW EXECUTE FUNCTION public.store_campaigns_guardar();

CREATE FUNCTION public.store_orders_impedir_exclusao() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.payment_attempts a WHERE a.request_id = OLD.payment_request_id) THEN
    RAISE EXCEPTION 'pedido_com_historico_financeiro';
  END IF;
  RETURN OLD;
END $$;
CREATE TRIGGER store_orders_impedir_exclusao BEFORE DELETE ON public.store_orders
  FOR EACH ROW EXECUTE FUNCTION public.store_orders_impedir_exclusao();

-- ---------- Situação de cada pedido (definição única) ----------
CREATE FUNCTION public.store_pedidos_situacao(_campaign_id uuid)
RETURNS TABLE (order_id uuid, situacao text, no_lote boolean, entregue integer, pagamento_status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT o.id,
    CASE
      WHEN pr.status = 'confirmado' AND o.cancelado_em IS NULL AND NOT o.analise_pendente THEN 'pago'
      WHEN pr.status IN ('confirmado', 'divergencia', 'reembolso_parcial') THEN 'divergencia'
      WHEN pr.status = 'reembolsado' THEN 'reembolsado'
      WHEN o.cancelado_em IS NOT NULL THEN 'cancelado'
      WHEN pr.status = 'processando' THEN 'processando'
      ELSE 'aguardando'
    END,
    EXISTS (SELECT 1 FROM public.store_campaign_batch_items bi WHERE bi.order_id = o.id),
    COALESCE((SELECT sum(d.quantidade) FROM public.store_order_deliveries d
               WHERE d.order_id = o.id AND d.estornado_em IS NULL), 0)::integer,
    pr.status
  FROM public.store_orders o
  JOIN public.payment_requests pr ON pr.id = o.payment_request_id
  WHERE o.campaign_id = _campaign_id
$$;

CREATE FUNCTION public.store_progresso(_campaign_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH s AS (
    SELECT o.quantidade AS q, o.valor_total_centavos AS v, st.situacao
    FROM public.store_pedidos_situacao(_campaign_id) st JOIN public.store_orders o ON o.id = st.order_id
  ), a AS (
    SELECT
      COALESCE(sum(q) FILTER (WHERE situacao = 'pago'), 0)::integer AS pagas,
      COALESCE(sum(q) FILTER (WHERE situacao IN ('aguardando', 'processando')), 0)::integer AS pendentes,
      COALESCE(sum(q) FILTER (WHERE situacao = 'divergencia'), 0)::integer AS divergentes,
      COALESCE(sum(q) FILTER (WHERE situacao = 'cancelado'), 0)::integer AS canceladas,
      COALESCE(sum(q) FILTER (WHERE situacao = 'reembolsado'), 0)::integer AS reembolsadas,
      COALESCE(sum(v) FILTER (WHERE situacao = 'pago'), 0)::bigint AS bruto_centavos,
      COALESCE(sum(v) FILTER (WHERE situacao IN ('aguardando', 'processando')), 0)::bigint AS pendente_centavos
    FROM s
  ), r AS (
    SELECT COALESCE(sum(quantidade), 0)::integer AS complementadas
    FROM public.store_campaign_contributions WHERE campaign_id = _campaign_id AND status = 'confirmada'
  )
  SELECT jsonb_build_object(
    'lote_minimo', c.lote_minimo,
    'solicitadas', a.pagas + a.pendentes + a.divergentes,
    'pagas', a.pagas, 'pendentes', a.pendentes, 'divergentes', a.divergentes,
    'canceladas', a.canceladas, 'reembolsadas', a.reembolsadas,
    'complementadas', r.complementadas,
    'garantidas', a.pagas + r.complementadas,
    'faltam', greatest(c.lote_minimo - a.pagas - r.complementadas, 0),
    'lote_atingido', (a.pagas + r.complementadas) >= c.lote_minimo,
    'bruto_centavos', a.bruto_centavos, 'pendente_centavos', a.pendente_centavos)
  FROM a, r, public.store_campaigns c WHERE c.id = _campaign_id
$$;

-- ---------- Criação do pedido (atômica, valor calculado aqui) ----------
CREATE FUNCTION public.store_criar_pedido(_user_id uuid, _campaign_id uuid, _quantidade integer, _chave uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  c public.store_campaigns; p public.store_products; i public.integrantes_portal; o public.store_orders;
  v_conta uuid; v_order uuid := gen_random_uuid(); v_req uuid; v_codigo text; v_total integer;
BEGIN
  IF _quantidade IS NULL OR _quantidade < 1 OR _quantidade > 99 THEN RAISE EXCEPTION 'quantidade_invalida'; END IF;
  SELECT * INTO c FROM public.store_campaigns WHERE id = _campaign_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'campanha_inexistente'; END IF;
  -- Clique repetido: devolve o mesmo pedido.
  SELECT * INTO o FROM public.store_orders so WHERE so.user_id = _user_id AND so.chave = _chave;
  IF FOUND THEN
    RETURN jsonb_build_object('order_id', o.id, 'payment_request_id', o.payment_request_id, 'codigo', o.codigo, 'repetido', true);
  END IF;
  IF c.status <> 'aberta' THEN RAISE EXCEPTION 'campanha_fechada'; END IF;
  IF c.limite_pedidos_em IS NOT NULL AND now() > c.limite_pedidos_em THEN RAISE EXCEPTION 'prazo_pedidos_encerrado'; END IF;
  IF c.limite_pagamento_em IS NOT NULL AND now() > c.limite_pagamento_em THEN RAISE EXCEPTION 'prazo_pagamento_encerrado'; END IF;
  IF EXISTS (SELECT 1 FROM public.store_campaign_batches b WHERE b.campaign_id = c.id) THEN RAISE EXCEPTION 'lote_fechado'; END IF;

  SELECT pc.regional_id INTO v_conta FROM public.payment_config pc WHERE pc.id;
  SELECT ip.* INTO i FROM public.integrantes_portal ip
    JOIN public.profiles pf ON pf.id = ip.profile_id
   WHERE ip.profile_id = _user_id::text AND ip.ativo = true AND ip.regional_id = c.regional_id
     AND pf.profile_status = 'Ativo' AND c.regional_id = v_conta
   LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'integrante_fora_da_regional'; END IF;

  UPDATE public.store_products sp SET proximo_numero = sp.proximo_numero + 1 WHERE sp.id = c.product_id RETURNING * INTO p;
  v_codigo := p.prefixo_pedido || '-' || lpad((p.proximo_numero - 1)::text, 6, '0');
  v_total := _quantidade * c.preco_centavos;

  INSERT INTO public.payment_requests (user_id, modulo_origem, origem_id, descricao, valor_centavos,
    integrante_id, divisao_id, regional_id, ambiente, metadados)
  VALUES (_user_id, 'loja_virtual', v_order::text,
    left(p.nome || ' — ' || _quantidade || ' un. — pedido ' || v_codigo, 120), v_total,
    i.id, i.divisao_id, c.regional_id, c.ambiente,
    jsonb_build_object('pedido', v_codigo, 'campanha', c.codigo, 'quantidade', _quantidade))
  RETURNING id INTO v_req;
  INSERT INTO public.payment_events (request_id, origem, tipo, status_novo, resultado)
  VALUES (v_req, 'criacao', 'solicitacao_criada', 'aguardando', 'aplicado');

  INSERT INTO public.store_orders (id, codigo, campaign_id, product_id, user_id, integrante_id, registro_id, nome_colete,
    divisao_id, divisao_texto, regional_id, quantidade, preco_unitario_centavos, valor_total_centavos, payment_request_id, chave)
  VALUES (v_order, v_codigo, c.id, c.product_id, _user_id, i.id, i.registro_id, i.nome_colete,
    i.divisao_id, i.divisao_texto, c.regional_id, _quantidade, c.preco_centavos, v_total, v_req, _chave);
  INSERT INTO public.store_events (campaign_id, order_id, tipo, detalhe, user_id, user_nome)
  VALUES (c.id, v_order, 'pedido_criado', jsonb_build_object('quantidade', _quantidade, 'valor_centavos', v_total), _user_id, i.nome_colete);

  RETURN jsonb_build_object('order_id', v_order, 'payment_request_id', v_req, 'codigo', v_codigo, 'repetido', false);
END $$;

-- ---------- Cancelamento (só com ausência de pagamento confirmada) ----------
CREATE FUNCTION public.store_cancelar_pedido(_order_id uuid, _user_id uuid, _user_nome text, _motivo text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE o public.store_orders; pr public.payment_requests; v_req uuid;
BEGIN
  SELECT so.payment_request_id INTO v_req FROM public.store_orders so WHERE so.id = _order_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'pedido_inexistente'; END IF;
  -- Mesma ordem de bloqueio da confirmação financeira: cobrança, depois pedido.
  SELECT * INTO pr FROM public.payment_requests WHERE id = v_req FOR UPDATE;
  SELECT * INTO o FROM public.store_orders WHERE id = _order_id FOR UPDATE;
  IF o.cancelado_em IS NOT NULL THEN RETURN 'ja_cancelado'; END IF;
  IF pr.status IN ('confirmado', 'processando', 'divergencia', 'reembolso_parcial', 'reembolsado') THEN
    RETURN 'pagamento_' || pr.status;
  END IF;
  IF pr.status = 'aguardando' AND EXISTS (
    SELECT 1 FROM public.payment_attempts a
     WHERE a.request_id = pr.id AND a.ativa AND a.mp_order_id IS NOT NULL
       AND (a.expira_em IS NULL OR a.expira_em > now())) THEN
    RETURN 'cobranca_ainda_pagavel';
  END IF;
  UPDATE public.store_orders SET cancelado_em = now(), cancelado_por = _user_id,
    cancelado_motivo = left(coalesce(nullif(btrim(_motivo), ''), 'Ausência de confirmação do pagamento dentro do prazo estabelecido.'), 300)
   WHERE id = o.id;
  INSERT INTO public.store_events (campaign_id, order_id, tipo, detalhe, user_id, user_nome)
  VALUES (o.campaign_id, o.id, 'pedido_cancelado', jsonb_build_object('pagamento_status', pr.status), _user_id, _user_nome);
  RETURN 'cancelado';
END $$;

-- ---------- Consolidação definitiva do lote ----------
CREATE FUNCTION public.store_consolidar_lote(_campaign_id uuid, _user_id uuid, _user_nome text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE c public.store_campaigns; v_batch uuid; v_int integer; v_res integer;
BEGIN
  SELECT * INTO c FROM public.store_campaigns WHERE id = _campaign_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'campanha_inexistente'; END IF;
  IF c.status <> 'encerrada' THEN RAISE EXCEPTION 'campanha_nao_encerrada'; END IF;
  IF EXISTS (SELECT 1 FROM public.store_campaign_batches b WHERE b.campaign_id = c.id) THEN RAISE EXCEPTION 'lote_ja_consolidado'; END IF;
  IF EXISTS (SELECT 1 FROM public.store_pedidos_situacao(c.id) s WHERE s.situacao IN ('aguardando', 'processando', 'divergencia')) THEN
    RAISE EXCEPTION 'pendencias_financeiras';
  END IF;
  IF EXISTS (SELECT 1 FROM public.store_campaign_contributions k WHERE k.campaign_id = c.id AND k.status = 'registrada') THEN
    RAISE EXCEPTION 'complementacao_pendente';
  END IF;
  SELECT COALESCE(sum(o.quantidade), 0) INTO v_int FROM public.store_pedidos_situacao(c.id) s
    JOIN public.store_orders o ON o.id = s.order_id WHERE s.situacao = 'pago';
  SELECT COALESCE(sum(k.quantidade), 0) INTO v_res FROM public.store_campaign_contributions k
   WHERE k.campaign_id = c.id AND k.status = 'confirmada';
  IF v_int + v_res < c.lote_minimo THEN RAISE EXCEPTION 'lote_minimo_nao_atingido'; END IF;

  INSERT INTO public.store_campaign_batches (campaign_id, total_integrantes, total_reserva, total_fabricacao, criado_por, criado_por_nome)
  VALUES (c.id, v_int, v_res, v_int + v_res, _user_id, _user_nome) RETURNING id INTO v_batch;
  INSERT INTO public.store_campaign_batch_items (batch_id, order_id, quantidade)
  SELECT v_batch, o.id, o.quantidade FROM public.store_pedidos_situacao(c.id) s
    JOIN public.store_orders o ON o.id = s.order_id WHERE s.situacao = 'pago';
  INSERT INTO public.store_campaign_batch_items (batch_id, contribution_id, quantidade)
  SELECT v_batch, k.id, k.quantidade FROM public.store_campaign_contributions k
   WHERE k.campaign_id = c.id AND k.status = 'confirmada';
  UPDATE public.store_campaigns SET status_fabricacao = 'enviado_fabricante' WHERE id = c.id;
  INSERT INTO public.store_events (campaign_id, tipo, detalhe, user_id, user_nome)
  VALUES (c.id, 'lote_consolidado',
    jsonb_build_object('integrantes', v_int, 'reserva_regional', v_res, 'total', v_int + v_res), _user_id, _user_nome);
  RETURN jsonb_build_object('batch_id', v_batch, 'integrantes', v_int, 'reserva_regional', v_res, 'total', v_int + v_res);
END $$;

-- ---------- Entrega presencial ----------
CREATE FUNCTION public.store_registrar_entrega(_order_id uuid, _quantidade integer, _observacao text, _chave uuid, _user_id uuid, _user_nome text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE o public.store_orders; c public.store_campaigns; v_ent integer; v_sit text; v_id uuid;
BEGIN
  SELECT * INTO o FROM public.store_orders WHERE id = _order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'pedido_inexistente'; END IF;
  SELECT d.id INTO v_id FROM public.store_order_deliveries d WHERE d.chave = _chave;
  IF FOUND THEN RETURN jsonb_build_object('delivery_id', v_id, 'repetido', true); END IF;
  SELECT * INTO c FROM public.store_campaigns WHERE id = o.campaign_id;
  IF c.status_fabricacao NOT IN ('recebido_regional', 'em_distribuicao', 'concluida') THEN RAISE EXCEPTION 'produtos_nao_recebidos'; END IF;
  SELECT s.situacao, s.entregue INTO v_sit, v_ent FROM public.store_pedidos_situacao(o.campaign_id) s WHERE s.order_id = o.id;
  IF v_sit <> 'pago' OR NOT EXISTS (SELECT 1 FROM public.store_campaign_batch_items bi WHERE bi.order_id = o.id) THEN
    RAISE EXCEPTION 'pedido_fora_do_lote';
  END IF;
  IF _quantidade IS NULL OR _quantidade < 1 OR v_ent + _quantidade > o.quantidade THEN RAISE EXCEPTION 'quantidade_acima_do_pedido'; END IF;
  INSERT INTO public.store_order_deliveries (order_id, quantidade, observacao, chave, registrado_por, registrado_por_nome)
  VALUES (o.id, _quantidade, nullif(btrim(left(_observacao, 300)), ''), _chave, _user_id, _user_nome) RETURNING id INTO v_id;
  INSERT INTO public.store_events (campaign_id, order_id, tipo, detalhe, user_id, user_nome)
  VALUES (o.campaign_id, o.id, 'entrega_registrada', jsonb_build_object('quantidade', _quantidade, 'entregue_total', v_ent + _quantidade), _user_id, _user_nome);
  RETURN jsonb_build_object('delivery_id', v_id, 'repetido', false, 'entregue', v_ent + _quantidade);
END $$;

-- ---------- Ligação com a Central de Pagamentos ----------
CREATE FUNCTION public.store_ao_confirmar_pagamento(_request_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE o public.store_orders; c public.store_campaigns; v_motivo text;
BEGIN
  SELECT * INTO o FROM public.store_orders WHERE payment_request_id = _request_id FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT * INTO c FROM public.store_campaigns WHERE id = o.campaign_id;
  IF o.cancelado_em IS NOT NULL THEN v_motivo := 'pago_apos_cancelamento';
  ELSIF EXISTS (SELECT 1 FROM public.store_campaign_batches b WHERE b.campaign_id = o.campaign_id) THEN v_motivo := 'pago_apos_fechamento_do_lote';
  ELSIF c.limite_pagamento_em IS NOT NULL AND now() > c.limite_pagamento_em THEN v_motivo := 'pago_apos_prazo';
  END IF;
  UPDATE public.store_orders SET pago_em = coalesce(pago_em, now()),
    analise_pendente = (v_motivo IS NOT NULL), analise_motivo = v_motivo WHERE id = o.id;
  INSERT INTO public.store_events (campaign_id, order_id, tipo, detalhe)
  VALUES (o.campaign_id, o.id, 'pagamento_confirmado', jsonb_build_object('analise', v_motivo));
END $$;

CREATE OR REPLACE FUNCTION public.payment_ao_confirmar(_request_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  r public.payment_requests;
BEGIN
  SELECT * INTO r FROM public.payment_requests WHERE id = _request_id;
  IF r.modulo_origem = 'loja_virtual' THEN
    PERFORM public.store_ao_confirmar_pagamento(_request_id);
  END IF;
  RETURN;
END;
$function$;

-- O módulo de origem pode vetar uma NOVA cobrança (nunca a confirmação de uma existente).
CREATE FUNCTION public.payment_pode_gerar(_request_id uuid) RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r public.payment_requests; o public.store_orders; c public.store_campaigns;
BEGIN
  SELECT * INTO r FROM public.payment_requests WHERE id = _request_id;
  IF NOT FOUND OR r.modulo_origem <> 'loja_virtual' THEN RETURN NULL; END IF;
  SELECT * INTO o FROM public.store_orders WHERE payment_request_id = _request_id;
  IF NOT FOUND THEN RETURN 'pedido_inexistente'; END IF;
  IF o.cancelado_em IS NOT NULL THEN RETURN 'pedido_cancelado'; END IF;
  SELECT * INTO c FROM public.store_campaigns WHERE id = o.campaign_id;
  IF c.status NOT IN ('aberta', 'encerrada') THEN RETURN 'campanha_indisponivel'; END IF;
  IF c.limite_pagamento_em IS NOT NULL AND now() > c.limite_pagamento_em THEN RETURN 'prazo_pagamento_encerrado'; END IF;
  IF EXISTS (SELECT 1 FROM public.store_campaign_batches b WHERE b.campaign_id = c.id) THEN RETURN 'lote_fechado'; END IF;
  RETURN NULL;
END $$;

-- ---------- Avisos do próprio integrante (página inicial) ----------
CREATE FUNCTION public.store_meus_alertas() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at), '[]'::jsonb) FROM (
    SELECT o.id AS order_id, o.codigo, p.nome AS produto, c.nome AS campanha, o.quantidade,
           o.valor_total_centavos, c.limite_pagamento_em, o.created_at, o.nome_colete, o.divisao_texto,
           CASE WHEN o.cancelado_em IS NOT NULL THEN 'cancelado' ELSE 'pendente' END AS tipo,
           o.cancelado_em, o.cancelado_motivo
    FROM public.store_orders o
    JOIN public.store_campaigns c ON c.id = o.campaign_id
    JOIN public.store_products p ON p.id = o.product_id
    JOIN public.payment_requests pr ON pr.id = o.payment_request_id
    WHERE o.user_id = (SELECT auth.uid())
      AND pr.status NOT IN ('confirmado', 'divergencia', 'reembolso_parcial', 'reembolsado')
      AND (
        (o.cancelado_em IS NULL AND pr.status <> 'processando' AND c.status IN ('aberta', 'encerrada')
          AND NOT EXISTS (SELECT 1 FROM public.store_campaign_batches b WHERE b.campaign_id = c.id))
        OR (o.cancelado_em IS NOT NULL AND o.cancelamento_ciente_em IS NULL)
      )
  ) x
$$;

REVOKE ALL ON FUNCTION public.store_pedidos_situacao(uuid), public.store_progresso(uuid),
  public.store_criar_pedido(uuid, uuid, integer, uuid), public.store_cancelar_pedido(uuid, uuid, text, text),
  public.store_consolidar_lote(uuid, uuid, text), public.store_registrar_entrega(uuid, integer, text, uuid, uuid, text),
  public.store_ao_confirmar_pagamento(uuid), public.payment_pode_gerar(uuid), public.store_meus_alertas(),
  public.store_products_guardar(), public.store_campaigns_guardar(), public.store_orders_impedir_exclusao()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_pedidos_situacao(uuid), public.store_progresso(uuid),
  public.store_criar_pedido(uuid, uuid, integer, uuid), public.store_cancelar_pedido(uuid, uuid, text, text),
  public.store_consolidar_lote(uuid, uuid, text), public.store_registrar_entrega(uuid, integer, text, uuid, uuid, text),
  public.store_ao_confirmar_pagamento(uuid), public.payment_pode_gerar(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.store_meus_alertas() TO authenticated, service_role;

-- ---------- Matriz de permissões ----------
INSERT INTO public.system_screens (nome, descricao, rota, icone, ordem, ativo) VALUES
  ('Loja Virtual', 'Campanhas de pedidos coletivos da Regional e Meus pedidos', '/formularios/loja-virtual', 'ShoppingBag', 200, true),
  ('Gestão ADM - Loja Virtual - Vendas', 'Campanhas, pedidos e consolidação por divisão', '/gestao-adm-loja-vendas', 'ShoppingBag', 201, true),
  ('Gestão ADM - Loja Virtual - Distribuição', 'Acompanhamento das entregas presenciais', '/gestao-adm-loja-distribuicao', 'PackageCheck', 202, true),
  ('Gestão ADM - Loja Virtual - Registrar entregas', 'Permite ao ADM Regional e aos Diretores de Divisão registrar entregas (desligado até autorização do Diretor Regional)', '/gestao-adm-loja-entregas', 'PackageCheck', 203, true);

INSERT INTO public.screen_permissions (screen_id, role)
SELECT s.id, r.role::public.app_role FROM public.system_screens s
CROSS JOIN (VALUES ('adm_divisao'), ('adm_regional'), ('admin'), ('comando'), ('diretor_divisao'), ('diretor_regional'),
                   ('moderator'), ('regional'), ('social_divisao'), ('user')) AS r(role)
WHERE s.rota = '/formularios/loja-virtual';

INSERT INTO public.screen_permissions (screen_id, role)
SELECT s.id, r.role::public.app_role FROM public.system_screens s
CROSS JOIN (VALUES ('diretor_regional'), ('adm_regional'), ('diretor_divisao')) AS r(role)
WHERE s.rota IN ('/gestao-adm-loja-vendas', '/gestao-adm-loja-distribuicao');

INSERT INTO public.formularios_catalogo (titulo, descricao, tipo, link_interno, regional_id, ativo, global)
SELECT 'Loja Virtual', 'Pedidos coletivos de produtos da Regional, por campanha.', 'link_interno', '/formularios/loja-virtual', pc.regional_id, true, false
FROM public.payment_config pc WHERE pc.id;

-- ---------- Produto inicial e primeira campanha (rascunho) ----------
WITH conta AS (SELECT regional_id FROM public.payment_config WHERE id),
dr AS (
  SELECT p.id::uuid AS id FROM public.profiles p, conta
   WHERE p.regional_id = conta.regional_id AND p.profile_status = 'Ativo'
     AND public.has_role(p.id, 'diretor_regional'::public.app_role) LIMIT 1
),
prod AS (
  INSERT INTO public.store_products (regional_id, nome, descricao, modelo, cor, tamanho, logo, prefixo_pedido, criado_por)
  SELECT conta.regional_id, 'Boné Oficial Regional VP1',
    'Boné oficial da Regional Vale do Paraíba I – SP. As fotos são referência visual do produto.',
    'Único', 'Única', 'Único', 'Regional Vale do Paraíba I – SP', 'BON', (SELECT id FROM dr)
  FROM conta RETURNING id, regional_id
),
imgs AS (
  INSERT INTO public.store_product_images (product_id, url, ordem)
  SELECT prod.id, v.url, v.ordem FROM prod CROSS JOIN (VALUES
    ('/__l5e/assets-v1/a6888af4-c06e-4f69-80ce-0bff90ade12e/bone-regional-vp1-1.jpg', 1),
    ('/__l5e/assets-v1/f6e21f39-c14d-42f1-a14f-932ff8cd7b6c/bone-regional-vp1-4.jpg', 2),
    ('/__l5e/assets-v1/8e3b1568-4cca-4f66-a9ae-f6c4dcdb9187/bone-regional-vp1-3.jpg', 3),
    ('/__l5e/assets-v1/f26f0637-6356-4aaf-9570-f1d937a49057/bone-regional-vp1-2.jpg', 4)) AS v(url, ordem)
  RETURNING id
)
INSERT INTO public.store_campaigns (regional_id, product_id, nome, descricao, preco_centavos, lote_minimo, ambiente, status, criado_por)
SELECT prod.regional_id, prod.id, 'Boné Oficial Regional VP1 — 1ª campanha',
  'Compra coletiva por lote. Pagamento exclusivamente via Pix. Entrega presencial.',
  5800, 30, 'producao', 'rascunho', (SELECT id FROM dr)
FROM prod;