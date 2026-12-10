CREATE OR REPLACE FUNCTION public.expansao_registrar_retorno(_candidato_id uuid, _resultado text, _observacao text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.expansao_candidatos; integrante public.integrantes_portal; usuario text := auth.uid()::text;
BEGIN
 IF usuario IS NULL THEN RAISE EXCEPTION 'Usuário não autenticado'; END IF;
 IF _resultado IS NULL OR _resultado NOT IN ('efetivado','desistente','em_contato') THEN RAISE EXCEPTION 'Resultado inválido'; END IF;
 IF char_length(coalesce(_observacao,'')) > 500 THEN RAISE EXCEPTION 'Observação muito longa'; END IF;
 SELECT * INTO c FROM public.expansao_candidatos WHERE id=_candidato_id FOR UPDATE;
 IF NOT FOUND OR c.status <> 'enviado' THEN RAISE EXCEPTION 'Ficha não disponível para retorno'; END IF;
 SELECT * INTO integrante FROM public.integrantes_portal i WHERE i.profile_id=usuario AND i.ativo=true AND i.divisao_id=c.divisao_id AND i.regional_id=c.regional_id AND public.unaccent(i.cargo_grau_texto) ~* '^Diretor\s+(de\s+)?Divisao\M' LIMIT 1;
 IF NOT FOUND OR NOT public.has_role(usuario,'diretor_divisao') THEN RAISE EXCEPTION 'Somente o Diretor titular desta divisão pode informar o retorno'; END IF;
 UPDATE public.expansao_candidatos SET retorno_dd_status=_resultado, retorno_dd_observacao=nullif(btrim(_observacao),''), retorno_dd_em=now(), retorno_dd_por=usuario, retorno_dd_por_nome=integrante.nome_colete WHERE id=c.id;
 RETURN c.id;
END $$;
REVOKE ALL ON FUNCTION public.expansao_registrar_retorno(uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.expansao_registrar_retorno(uuid,text,text) TO authenticated;
DROP POLICY expansao_update ON public.expansao_candidatos;
CREATE POLICY expansao_update ON public.expansao_candidatos FOR UPDATE TO authenticated USING (
 public.has_role(auth.uid()::text,'admin') OR public.has_role(auth.uid()::text,'comando') OR
 (public.has_role(auth.uid()::text,'diretor_regional') AND EXISTS (SELECT 1 FROM public.integrantes_portal i WHERE i.profile_id=auth.uid()::text AND i.ativo AND i.regional_id=expansao_candidatos.regional_id AND public.unaccent(i.cargo_grau_texto) ~* '^Diretor\s+Regional\M'))
) WITH CHECK (
 public.has_role(auth.uid()::text,'admin') OR public.has_role(auth.uid()::text,'comando') OR
 (public.has_role(auth.uid()::text,'diretor_regional') AND EXISTS (SELECT 1 FROM public.integrantes_portal i WHERE i.profile_id=auth.uid()::text AND i.ativo AND i.regional_id=expansao_candidatos.regional_id AND public.unaccent(i.cargo_grau_texto) ~* '^Diretor\s+Regional\M'))
);