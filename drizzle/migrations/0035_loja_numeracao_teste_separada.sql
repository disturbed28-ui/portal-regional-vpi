ALTER TABLE public.store_products ADD COLUMN proximo_numero_teste integer NOT NULL DEFAULT 1;

CREATE OR REPLACE FUNCTION public.store_criar_pedido(_user_id uuid, _campaign_id uuid, _quantidade integer, _chave uuid)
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

  -- Pedidos de teste têm numeração própria: a real começa em 000001.
  IF c.ambiente = 'teste' THEN
    UPDATE public.store_products sp SET proximo_numero_teste = sp.proximo_numero_teste + 1 WHERE sp.id = c.product_id RETURNING * INTO p;
    v_codigo := p.prefixo_pedido || '-T' || lpad((p.proximo_numero_teste - 1)::text, 6, '0');
  ELSE
    UPDATE public.store_products sp SET proximo_numero = sp.proximo_numero + 1 WHERE sp.id = c.product_id RETURNING * INTO p;
    v_codigo := p.prefixo_pedido || '-' || lpad((p.proximo_numero - 1)::text, 6, '0');
  END IF;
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
REVOKE ALL ON FUNCTION public.store_criar_pedido(uuid, uuid, integer, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_criar_pedido(uuid, uuid, integer, uuid) TO service_role;