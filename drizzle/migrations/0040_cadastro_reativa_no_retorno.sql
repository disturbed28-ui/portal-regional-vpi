CREATE OR REPLACE FUNCTION public.integrantes_inativar_cadastro_desligado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_texto text;
  v_grau text;
  v_role text;
BEGIN
  IF NEW.profile_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Saída: desligado ou transferido perde o acesso
  IF COALESCE(NEW.ativo, true) = false
     AND NEW.motivo_inativacao::text IN ('desligado', 'transferido')
     AND (
       TG_OP = 'INSERT'
       OR OLD.ativo IS DISTINCT FROM NEW.ativo
       OR OLD.motivo_inativacao IS DISTINCT FROM NEW.motivo_inativacao
       OR OLD.profile_id IS DISTINCT FROM NEW.profile_id
     )
     AND NOT EXISTS (
       SELECT 1 FROM public.integrantes_portal o
       WHERE o.profile_id = NEW.profile_id
         AND o.id <> NEW.id
         AND COALESCE(o.ativo, true)
     )
  THEN
    UPDATE public.profiles
    SET profile_status = 'Inativo',
        observacao = 'Inativado automaticamente em '
          || to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY')
          || ': integrante ' || NEW.motivo_inativacao::text || ' na carga',
        updated_at = now()
    WHERE id = NEW.profile_id
      AND profile_status = 'Ativo';

    IF FOUND THEN
      DELETE FROM public.user_roles
      WHERE user_id = NEW.profile_id
        AND role::text NOT IN ('user', 'app.authenticated', 'admin');
    END IF;

  -- Retorno: volta ativo só com o acesso básico e o papel do cargo atual
  ELSIF COALESCE(NEW.ativo, true)
     AND (
       TG_OP = 'INSERT'
       OR OLD.ativo IS DISTINCT FROM NEW.ativo
       OR OLD.profile_id IS DISTINCT FROM NEW.profile_id
     )
  THEN
    UPDATE public.profiles
    SET profile_status = 'Ativo',
        observacao = 'Reativado automaticamente em '
          || to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY')
          || ': integrante voltou a ficar ativo; acesso refeito pelo cargo atual',
        updated_at = now()
    WHERE id = NEW.profile_id
      AND profile_status = 'Inativo'
      AND observacao LIKE '%Inativado % integrante % na carga%';

    IF FOUND THEN
      DELETE FROM public.user_roles
      WHERE user_id = NEW.profile_id
        AND role::text NOT IN ('user', 'app.authenticated', 'admin');

      INSERT INTO public.user_roles (user_id, role)
      VALUES (NEW.profile_id, 'user')
      ON CONFLICT (user_id, role) DO NOTHING;

      v_texto := lower(COALESCE(NEW.cargo_grau_texto, '') || ' ' || COALESCE(NEW.cargo_nome, ''));
      v_grau := upper(btrim(COALESCE(NEW.grau, '')));
      v_role := NULL;

      IF v_grau = 'V' THEN
        v_role := CASE WHEN v_texto LIKE '%diretor%' THEN 'diretor_regional' ELSE 'regional' END;
      ELSIF v_grau = 'VI' THEN
        v_role := CASE
          WHEN v_texto LIKE '%diretor%' THEN 'diretor_divisao'
          WHEN v_texto LIKE '%social%' THEN 'social_divisao'
          WHEN v_texto LIKE '%adm%' THEN 'adm_divisao'
          ELSE 'moderator'
        END;
      END IF;

      IF v_role IS NOT NULL THEN
        INSERT INTO public.user_roles (user_id, role)
        VALUES (NEW.profile_id, v_role::public.app_role)
        ON CONFLICT (user_id, role) DO NOTHING;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.integrantes_inativar_cadastro_desligado() FROM PUBLIC, anon, authenticated;