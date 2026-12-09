// Rótulos, formatos e tipos da Central de Pagamentos (sem rede), usados pelas telas e pelos testes.

export type StatusPagamento =
  | "aguardando" | "processando" | "confirmado" | "expirado" | "cancelado" | "rejeitado"
  | "reembolsado" | "reembolso_parcial" | "divergencia" | "erro_integracao";

export type AmbientePagamento = "teste" | "producao";

export const STATUS_PAGAMENTO: Record<StatusPagamento, { label: string; classe: string }> = {
  aguardando: { label: "Aguardando pagamento", classe: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30" },
  processando: { label: "Em processamento", classe: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30" },
  confirmado: { label: "Pagamento confirmado", classe: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/30" },
  expirado: { label: "Pagamento expirado", classe: "bg-muted text-muted-foreground border-border" },
  cancelado: { label: "Pagamento cancelado", classe: "bg-muted text-muted-foreground border-border" },
  rejeitado: { label: "Pagamento rejeitado", classe: "bg-destructive/15 text-destructive border-destructive/30" },
  reembolsado: { label: "Pagamento reembolsado", classe: "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30" },
  reembolso_parcial: { label: "Reembolso parcial", classe: "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30" },
  divergencia: { label: "Divergência financeira", classe: "bg-destructive/15 text-destructive border-destructive/30" },
  erro_integracao: { label: "Erro de integração", classe: "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30" },
};

export const statusPagamento = (s: string) =>
  STATUS_PAGAMENTO[s as StatusPagamento] ?? { label: s, classe: "bg-muted text-muted-foreground border-border" };

/** Status em que ainda vale acompanhar a cobrança automaticamente. */
export const pagamentoEmAberto = (s: string) => s === "aguardando" || s === "processando";

export const formatarCentavos = (centavos: number | null | undefined) =>
  centavos == null ? "—" : (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** "25", "25,5", "1.250,00" ou "R$ 25,50" -> centavos; texto inválido -> null. */
export function reaisParaCentavos(texto: string): number | null {
  const limpo = texto.replace(/R\$/i, "").replace(/\s/g, "");
  const m = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(limpo);
  if (!m) return null;
  const centavos = Number(m[1].replace(/\./g, "")) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(centavos) ? centavos : null;
}

export interface CobrancaPix {
  request_id: string;
  codigo: string;
  descricao: string;
  valor_centavos: number;
  ambiente: AmbientePagamento;
  status: StatusPagamento;
  confirmado_em: string | null;
  pix_copia_cola: string | null;
  qr_code_base64: string | null;
  expira_em: string | null;
  reutilizada?: boolean;
  consultado?: boolean;
  aviso?: string | null;
  tem_pix?: boolean;
}
