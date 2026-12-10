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
  retorno_dd_em?: string | null;
}): string => {
  if (f.status === "enviado") return f.retorno_dd_em || f.enviado_em || f.created_at;
  if (f.status === "efetivado" || f.status === "desistente") return f.baixa_em || f.enviado_em || f.created_at;
  return f.created_at;
};

export const diasDesde = (iso: string, agora: Date = new Date()): number => {
  const ms = agora.getTime() - new Date(iso).getTime();
  return Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 86400000) : 0;
};

export const linkFichaExpansao = (candidatoId: string, status: string): string =>
  `/expansao?aba=${etapaFichaExpansao(status)?.aba ?? "historico"}&ficha=${candidatoId}`;

/* ---------- Retorno do Diretor de Divisão ao Diretor Regional ---------- */

export type RetornoDivisao = "efetivado" | "desistente" | "em_contato";

export const RETORNOS_DIVISAO: Record<RetornoDivisao, { label: string; resultado: string; descricao: string }> = {
  efetivado: { label: "Efetivou", resultado: "EFETIVOU", descricao: "O candidato foi efetivado na divisão." },
  desistente: { label: "Desistiu", resultado: "DESISTIU", descricao: "O candidato desistiu do processo." },
  em_contato: { label: "Ainda em contato", resultado: "AINDA EM CONTATO", descricao: "O contato com o candidato segue em andamento." },
};

export const OBSERVACAO_RETORNO_MAX = 500;

/**
 * A ficha fica na caixa do Diretor de Divisão enquanto estiver com ele sem um retorno
 * conclusivo. "Ainda em contato" não conclui: ele precisará voltar com o resultado.
 */
export const fichaAguardaRetornoDivisao = (f: { status: string; retorno_dd_status?: string | null }): boolean =>
  f.status === "enviado" && f.retorno_dd_status !== "efetivado" && f.retorno_dd_status !== "desistente";

/** Etapa mostrada ao Diretor Regional, considerando o retorno já recebido da divisão. */
export const etapaComRetorno = (status: string, retorno?: string | null): string => {
  if (status === "enviado" && retorno && retorno in RETORNOS_DIVISAO) {
    return retorno === "em_contato"
      ? "Divisão informou: ainda em contato com o candidato"
      : `Divisão informou: ${RETORNOS_DIVISAO[retorno as RetornoDivisao].label.toLowerCase()} — falta dar a baixa`;
  }
  return etapaFichaExpansao(status)?.etapa ?? status;
};

export const mensagemRetornoDivisao = (d: {
  diretorRegional?: string | null; diretorDivisao?: string | null; divisao?: string | null;
  candidatoNome?: string | null; candidatoColete?: string | null;
  retorno: RetornoDivisao; observacao?: string | null; link: string;
}): string => {
  const candidato = [d.candidatoNome, d.candidatoColete ? `(${d.candidatoColete})` : ""].filter(Boolean).join(" ") || "Candidato";
  const obs = (d.observacao || "").trim();
  return [
    `Diretor${d.diretorRegional ? ` ${d.diretorRegional}` : ""}, segue o retorno da ficha de Expansão:`,
    "",
    `Candidato: ${candidato}`,
    d.divisao ? `Divisão: ${d.divisao}` : null,
    `Resultado: ${RETORNOS_DIVISAO[d.retorno].resultado}`,
    obs ? `Observação: ${obs}` : null,
    "",
    d.diretorDivisao ? `Enviado por: ${d.diretorDivisao}` : null,
    `Abrir a ficha: ${d.link}`,
  ].filter((l) => l !== null).join("\n");
};
