import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { loja, type CampanhaLoja, type NivelLoja, type PedidoAdmin, type ProdutoLoja } from "@/lib/lojaVirtual";

export interface PainelLoja {
  nivel: NivelLoja;
  entregar: boolean;
  vendas_reais_liberadas: boolean;
  campanhas: CampanhaLoja[];
  produtos: ProdutoLoja[];
}

export interface EntregaLoja { id: string; order_id: string; quantidade: number; observacao: string | null; registrado_por_nome: string | null; created_at: string; estornado_em: string | null }
export interface ComplementacaoLoja { id: string; quantidade: number; valor_destinado_centavos: number; justificativa: string; status: "registrada" | "confirmada" | "cancelada"; criado_por_nome: string | null; confirmado_em: string | null; cancelado_em: string | null; created_at: string }
export interface EventoLoja { id: string; tipo: string; detalhe: Record<string, unknown>; user_nome: string | null; created_at: string; order_id: string | null }

export interface DetalheCampanha {
  nivel: NivelLoja;
  entregar: boolean;
  campanha: CampanhaLoja;
  pedidos: PedidoAdmin[];
  entregas: EntregaLoja[];
  complementacoes: ComplementacaoLoja[];
  eventos: EventoLoja[];
  divisoes: Array<{ id: string; nome: string }>;
  financeiro: { tarifas_centavos: number; pagos_com_tarifa: number; liquido_centavos: number; pagos_com_liquido: number; pagos: number } | null;
}

export const usePainelLoja = () =>
  useQuery({ queryKey: ["loja", "admin-painel"], queryFn: () => loja<PainelLoja>("admin_painel"), retry: false });

export const useDetalheCampanha = (campaignId: string | null) =>
  useQuery({
    queryKey: ["loja", "admin-campanha", campaignId],
    enabled: !!campaignId,
    retry: false,
    queryFn: () => loja<DetalheCampanha>("admin_campanha", { campaign_id: campaignId }),
  });

/** Ação administrativa da loja: chama o servidor, avisa o resultado e recarrega as leituras. */
export function useAcaoLoja<T = unknown>(mensagem?: string | ((r: T) => string), aoConcluir?: (r: T) => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ acao, ...extra }: { acao: string } & Record<string, unknown>) => loja<T>(acao, extra),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["loja"] });
      const texto = typeof mensagem === "function" ? mensagem(r) : mensagem;
      if (texto) toast({ title: texto });
      aoConcluir?.(r);
    },
    onError: (e: Error) => toast({ title: "Não foi possível concluir", description: e.message, variant: "destructive" }),
  });
}

/** Filtro guardado no endereço da página (sobrevive a recarregar e a compartilhar o link). */
export function useFiltroUrl(chave: string, padrao = ""): [string, (valor: string) => void] {
  const [params, setParams] = useSearchParams();
  const valor = params.get(chave) ?? padrao;
  const definir = useCallback((novo: string) => {
    setParams((antes) => {
      const p = new URLSearchParams(antes);
      if (!novo || novo === padrao) p.delete(chave); else p.set(chave, novo);
      return p;
    }, { replace: true });
  }, [chave, padrao, setParams]);
  return [valor, definir];
}

export const EVENTOS_LOJA: Record<string, string> = {
  campanha_criada: "Campanha criada",
  campanha_alterada: "Campanha alterada",
  campanha_aberta: "Campanha aberta",
  campanha_reaberta: "Campanha reaberta",
  campanha_encerrada: "Campanha encerrada",
  campanha_cancelada: "Campanha cancelada",
  prazos_definidos: "Prazos alterados",
  pedido_criado: "Pedido criado",
  pedido_cancelado: "Pedido cancelado",
  pagamento_confirmado: "Pagamento confirmado",
  analise_resolvida: "Análise administrativa registrada",
  complementacao_registrada: "Complementação da Regional registrada",
  complementacao_confirmada: "Complementação da Regional confirmada",
  complementacao_cancelada: "Complementação da Regional cancelada",
  lote_consolidado: "Lote consolidado e enviado ao fabricante",
  fabricacao_atualizada: "Andamento da fabricação atualizado",
  entrega_registrada: "Entrega registrada",
  entrega_estornada: "Registro de entrega desfeito",
};
