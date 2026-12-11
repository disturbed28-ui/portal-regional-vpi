DO $$
DECLARE r text := ''; v jsonb; n int; camp uuid := '64f39ec6-3712-4d0c-b79c-2b8098273a07'; cod text; reg uuid;
BEGIN
 SELECT codigo INTO cod FROM public.store_campaigns WHERE id = camp;
 SELECT regional_id INTO reg FROM public.payment_config WHERE id = true;
 BEGIN
  v := public.store_criar_pedido('42acd240-8713-4a1b-a749-170d9a2bd15e', camp, 2, gen_random_uuid());
  SELECT pr.valor_centavos INTO n FROM public.payment_requests pr WHERE pr.id = (v->>'payment_request_id')::uuid AND pr.ambiente='producao' AND pr.status='aguardando';
  r := r || 'ok:' || coalesce(n::text,'null') || ':' || (v->>'codigo') || ';';
  BEGIN PERFORM public.store_criar_pedido('2bf8413e-049b-4a93-95c2-efd23e54ceae', camp, 1, gen_random_uuid()); r := r || 'outra:ACEITO;';
  EXCEPTION WHEN OTHERS THEN r := r || 'outra:' || SQLERRM || ';'; END;
  BEGIN INSERT INTO public.payment_requests (user_id, modulo_origem, origem_id, descricao, valor_centavos, regional_id, ambiente, metadados)
    VALUES ('42acd240-8713-4a1b-a749-170d9a2bd15e','loja_virtual','ensaio-x','valor errado',100,reg,'producao', jsonb_build_object('campanha',cod,'quantidade',1)); r := r || 'valor:ACEITO;';
  EXCEPTION WHEN OTHERS THEN r := r || 'valor:' || SQLERRM || ';'; END;
  BEGIN INSERT INTO public.payment_requests (user_id, modulo_origem, origem_id, descricao, valor_centavos, regional_id, ambiente, metadados)
    VALUES ('42acd240-8713-4a1b-a749-170d9a2bd15e','outro_modulo','ensaio-y','outro',5800,reg,'producao','{}'); r := r || 'modulo:ACEITO;';
  EXCEPTION WHEN OTHERS THEN r := r || 'modulo:' || SQLERRM || ';'; END;
  BEGIN UPDATE public.payment_environment_config SET novas_cobrancas_habilitadas=false WHERE ambiente='producao';
    PERFORM public.store_criar_pedido('42acd240-8713-4a1b-a749-170d9a2bd15e', camp, 1, gen_random_uuid()); r := r || 'freio:ACEITO;';
  EXCEPTION WHEN OTHERS THEN r := r || 'freio:' || SQLERRM || ';'; END;
  RAISE EXCEPTION 'ENSAIO_DESFEITO';
 EXCEPTION WHEN OTHERS THEN
  IF SQLERRM <> 'ENSAIO_DESFEITO' THEN RAISE EXCEPTION 'ensaio falhou cedo: % | %', SQLERRM, r; END IF;
 END;
 IF r <> 'ok:11600:BON-000001;outra:integrante_fora_da_regional;valor:pedido_real_nao_autorizado;modulo:primeira_real_nao_autorizada;freio:producao_bloqueada;' THEN
  RAISE EXCEPTION 'ensaio com resultado inesperado: %', r;
 END IF;
END $$;