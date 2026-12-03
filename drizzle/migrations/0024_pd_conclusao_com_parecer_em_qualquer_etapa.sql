ALTER TABLE public.processos_disciplinares
 ADD COLUMN conclusao_parecer text,
 ADD COLUMN conclusao_por_profile_id text,
 ADD COLUMN conclusao_por_nome text,
 ADD COLUMN conclusao_etapa text;

DO $migration$
DECLARE
 definicao text;
 trecho_antigo text := $old$      IF pd.status <> 'aguardando_cmd' OR pd.devolutiva_decisao IS NULL THEN RAISE EXCEPTION 'Registre a devolutiva antes de concluir'; END IF;
      UPDATE public.processos_disciplinares SET status = 'concluido', concluido_em = now() WHERE id = _id RETURNING * INTO pd;
      descr := 'PD concluído';$old$;
 trecho_novo text := $new$      IF pd.status NOT IN ('emitido','em_analise','versao_regional','aguardando_cmd') THEN
        RAISE EXCEPTION 'PD não está em andamento';
      END IF;
      IF COALESCE(trim(_dados->>'parecer'),'') = '' THEN
        RAISE EXCEPTION 'Parecer de conclusão obrigatório';
      END IF;
      UPDATE public.processos_disciplinares SET
        conclusao_etapa = pd.status,
        conclusao_parecer = trim(_dados->>'parecer'),
        conclusao_por_profile_id = uid, conclusao_por_nome = nome,
        status = 'concluido', concluido_em = now()
        WHERE id = _id RETURNING * INTO pd;
      descr := 'PD concluído com parecer: ' || pd.conclusao_parecer;$new$;
BEGIN
 SELECT pg_get_functiondef('public.pd_acao(uuid,text,jsonb)'::regprocedure) INTO definicao;
 IF position(trecho_antigo IN definicao) = 0 THEN
   RAISE EXCEPTION 'Trecho de conclusão não encontrado; nenhuma alteração aplicada';
 END IF;
 EXECUTE replace(definicao, trecho_antigo, trecho_novo);
END $migration$;