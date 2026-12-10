import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ehDiretorRegionalTitular } from "@/lib/expansaoPendencias";

export interface DiretorRegionalContato {
  nome: string | null;
  telefone: string | null;
  profileId: string | null;
}

/** Diretor Regional TITULAR ativo de uma regional, com o telefone do perfil vinculado. */
export const useDiretorRegionalContato = (regionalId: string | null | undefined) =>
  useQuery({
    queryKey: ["diretor-regional-contato", regionalId],
    enabled: !!regionalId,
    queryFn: async (): Promise<DiretorRegionalContato | null> => {
      if (!regionalId) return null;
      const { data, error } = await supabase
        .from("integrantes_portal")
        .select("nome_colete, cargo_grau_texto, profile_id")
        .eq("regional_id", regionalId)
        .eq("ativo", true)
        .ilike("cargo_grau_texto", "%diretor%regional%");
      if (error) throw error;
      const titulares = (data ?? []).filter((r) => ehDiretorRegionalTitular(r.cargo_grau_texto));
      if (titulares.length === 0) return null;

      const ids = titulares.map((r) => r.profile_id).filter((v): v is string => !!v);
      const telefones = new Map<string, string | null>();
      if (ids.length > 0) {
        const { data: perfis } = await supabase.from("profiles").select("id, telefone").in("id", ids);
        (perfis ?? []).forEach((p) => telefones.set(p.id, p.telefone ?? null));
      }
      const escolhido = titulares.find((r) => r.profile_id && telefones.get(r.profile_id)) || titulares[0];
      return {
        nome: escolhido.nome_colete ?? null,
        telefone: escolhido.profile_id ? telefones.get(escolhido.profile_id) ?? null : null,
        profileId: escolhido.profile_id ?? null,
      };
    },
  });
