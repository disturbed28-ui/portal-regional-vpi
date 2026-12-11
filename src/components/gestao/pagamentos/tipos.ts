import { endOfDay, startOfDay } from "date-fns";
import { useSearchParams } from "react-router-dom";
import type { AmbientePagamento } from "@/lib/pagamentos";

export interface FiltrosPagamentos {
  ambiente: AmbientePagamento;
  de: string;
  ate: string;
  divisaoId: string;
  modulo: string;
  status: string;
}

export interface ResumoPagamentos {
  resumo: {
    total_cobrancas: number; confirmados: number; bruto_centavos: number;
    tarifas_centavos: number; confirmados_com_tarifa: number;
    liquido_centavos: number; confirmados_com_liquido: number;
    pendente_centavos: number; pendentes: number; divergencias: number;
  };
  divisoes: { id: string; nome: string }[];
  modulos: string[];
}

export interface TransacaoPagamento {
  id: string; codigo: string; descricao: string; valor_centavos: number; ambiente: AmbientePagamento;
  status: string; modulo_origem: string; created_at: string; confirmado_em: string | null;
  divisao: { nome: string } | null;
}

export interface EventoPagamento {
  id: string; origem: string; tipo: string; status_anterior: string | null; status_novo: string | null;
  resultado: string; detalhe: string | null; mp_order_id: string | null; created_at: string;
  codigo?: string | null; ambiente?: string | null;
}

export interface DetalhePagamento {
  cobranca: TransacaoPagamento & { moeda: string; origem_id: string; updated_at: string; solicitante: string | null };
  tentativas: Array<{
    id: string; numero: number; ativa: boolean; mp_order_id: string | null; mp_payment_id: string | null;
    external_reference: string; mp_status: string | null; mp_status_detail: string | null;
    mp_payment_status: string | null; mp_payment_status_detail: string | null; expira_em: string | null;
    valor_confirmado_centavos: number | null; tarifa_centavos: number | null; liquido_centavos: number | null;
    ultima_consulta_em: string | null; tentativas_consulta: number; erro: string | null; created_at: string;
  }>;
  eventos: EventoPagamento[];
}

export const NOMES_MODULO: Record<string, string> = { teste_integracao: "Teste de integração", validacao_producao: "Primeira cobrança real" };
export const nomeModulo = (m: string) => NOMES_MODULO[m] ?? m.replace(/_/g, " ");

export const NOMES_ORIGEM: Record<string, string> = {
  criacao: "Criação", webhook: "Aviso do Mercado Pago", consulta: "Consulta manual",
  conciliacao: "Conferência automática", admin: "Administração", sistema: "Sistema",
};

export const NOMES_EVENTO: Record<string, string> = {
  solicitacao_criada: "Cobrança criada", tentativa_criada: "Pix solicitado", mudanca_status: "Mudança de status",
  falha_criacao: "Falha ao criar o Pix", expirado_localmente: "Validade vencida", fora_de_ordem: "Evento fora de ordem (ignorado)",
  pagamento_em_duplicidade: "Pagamento em duplicidade", origem_avisada: "Módulo de origem avisado",
  ambiente_divergente: "Ambiente divergente", transacao_ja_vinculada: "Transação já vinculada a outra cobrança",
  falha_gravacao: "Falha ao gravar",
};

/** Filtros da área de pagamentos guardados na URL. */
export const ambienteDosFiltros = (valor: string | null): AmbientePagamento =>
  valor === "teste" ? "teste" : "producao";

export function useFiltrosPagamentos(): [FiltrosPagamentos, (p: Partial<FiltrosPagamentos>) => void] {
  const [params, setParams] = useSearchParams();
  const filtros: FiltrosPagamentos = {
    ambiente: ambienteDosFiltros(params.get("pgAmb")),
    de: params.get("pgDe") ?? "",
    ate: params.get("pgAte") ?? "",
    divisaoId: params.get("pgDiv") ?? "",
    modulo: params.get("pgMod") ?? "",
    status: params.get("pgSt") ?? "",
  };
  const chaves: Record<keyof FiltrosPagamentos, string> = {
    ambiente: "pgAmb", de: "pgDe", ate: "pgAte", divisaoId: "pgDiv", modulo: "pgMod", status: "pgSt",
  };
  const alterar = (p: Partial<FiltrosPagamentos>) => {
    const novo = new URLSearchParams(params);
    for (const [k, v] of Object.entries(p)) {
      if (v) novo.set(chaves[k as keyof FiltrosPagamentos], v);
      else novo.delete(chaves[k as keyof FiltrosPagamentos]);
    }
    novo.set("mainTab", "loja");
    novo.set("lojaTab", "pagamentos");
    setParams(novo, { replace: true });
  };
  return [filtros, alterar];
}

export function filtrosParaServidor(f: FiltrosPagamentos) {
  return {
    ambiente: f.ambiente,
    ...(f.de ? { inicio: startOfDay(new Date(`${f.de}T12:00:00`)).toISOString() } : {}),
    ...(f.ate ? { fim: endOfDay(new Date(`${f.ate}T12:00:00`)).toISOString() } : {}),
    ...(f.divisaoId ? { divisao_id: f.divisaoId } : {}),
    ...(f.modulo ? { modulo: f.modulo } : {}),
    ...(f.status ? { status: f.status } : {}),
  };
}

export const dataHora = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";
