CREATE OR REPLACE FUNCTION public.integrantes_inativar_cadastro_desligado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.profile_id IS NOT NULL
     AND COALESCE(NEW.ativo, true) = false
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
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.integrantes_inativar_cadastro_desligado() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tr_inativar_cadastro_desligado ON public.integrantes_portal;
CREATE TRIGGER tr_inativar_cadastro_desligado
AFTER INSERT OR UPDATE OF ativo, motivo_inativacao, profile_id
ON public.integrantes_portal
FOR EACH ROW
EXECUTE FUNCTION public.integrantes_inativar_cadastro_desligado();