// Regras do aviso de fichas de Expansão em aberto para o Diretor Regional.

export type AbaExpansao = "candidatos" | "efetivados" | "historico";

/** Uma ficha só encerra quando é reportada à Expansão ou cancelada. */
export const STATUS_EXPANSAO_EM_ABERTO = ["pendente", "enviado", "efetivado", "desistente"] as const;

const ETAPAS: Record<string, { etapa: string; aba: AbaExpansao }> = {
  pendente: { etapa: "Aguardando envio à divisão", aba: "candidatos" },
  enviado: { etapa: "Com o Diretor de Divisão, aguardando baixa", aba: "candidatos" },
  efetivado: { etapa: "Efetivado — falta reportar à Expansão", aba: "efetivados" },
  desistente: { etapa: "Desistente — falta reportar à Expansão", aba: "historico" },
};

export const fichaExpansaoEmAberto = (status: string | null | undefined): boolean =>
  !!status && (STATUS_EXPANSAO_EM_ABERTO as readonly string[]).includes(status);

export const etapaFichaExpansao = (status: string) => ETAPAS[status] ?? null;

/** Somente o Diretor Regional titular recebe o aviso (não Sub, Adm., Operacional ou Social). */
export const ehDiretorRegionalTitular = (cargoGrauTexto: string | null | undefined): boolean => {
  const t = String(cargoGrauTexto || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  return /^diretor\s+regional\b/.test(t);
};

/** Data em que a ficha entrou na etapa atual. */
export const dataEtapaFichaExpansao = (f: {
  status: string; created_at: string; enviado_em?: string | null; baixa_em?: string | null;
}): string => {
  if (f.status === "enviado") return f.enviado_em || f.created_at;
  if (f.status === "efetivado" || f.status === "desistente") return f.baixa_em || f.enviado_em || f.created_at;
  return f.created_at;
};

export const diasDesde = (iso: string, agora: Date = new Date()): number => {
  const ms = agora.getTime() - new Date(iso).getTime();
  return Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 86400000) : 0;
};

export const linkFichaExpansao = (candidatoId: string, status: string): string =>
  `/expansao?aba=${etapaFichaExpansao(status)?.aba ?? "historico"}&ficha=${candidatoId}`;
