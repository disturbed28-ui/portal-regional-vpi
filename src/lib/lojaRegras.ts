// Regras, rótulos e tipos da Loja Virtual por campanhas (sem rede), usados
// pelas telas e pelos testes. A situação financeira de cada pedido vem pronta
// do servidor; aqui só se agrupa e se traduz.

export type SituacaoPedido = "aguardando" | "processando" | "pago" | "divergencia" | "reembolsado" | "cancelado";
export type StatusCampanha = "rascunho" | "aberta" | "encerrada" | "cancelada";
export type StatusFabricacao = "nao_iniciada" | "enviado_fabricante" | "em_confeccao" | "recebido_regional" | "em_distribuicao" | "concluida";
export type NivelLoja = "gestor" | "regional" | "divisao" | null;

export interface ProgressoLote {
  lote_minimo: number;
  solicitadas: number;
  pagas: number;
  pendentes: number;
  divergentes: number;
  canceladas: number;
  reembolsadas: number;
  complementadas: number;
  garantidas: number;
  faltam: number;
  lote_atingido: boolean;
  bruto_centavos: number;
  pendente_centavos: number;
}

export interface ProdutoLoja {
  id: string;
  nome: string;
  descricao: string | null;
  modelo: string | null;
  cor: string | null;
  tamanho: string | null;
  logo: string | null;
  prefixo_pedido: string;
  ativo: boolean;
  imagens?: Array<{ id: string; url: string }>;
}

export interface LoteConsolidado {
  total_integrantes: number;
  total_reserva: number;
  total_fabricacao: number;
  criado_por_nome: string | null;
  created_at: string;
}

export interface CampanhaLoja {
  id: string;
  codigo: string;
  nome: string;
  descricao: string | null;
  preco_centavos: number;
  lote_minimo: number;
  ambiente: "teste" | "producao";
  status: StatusCampanha;
  status_fabricacao: StatusFabricacao;
  abertura_em: string | null;
  encerramento_previsto_em: string | null;
  limite_pedidos_em: string | null;
  limite_pagamento_em: string | null;
  encerrada_em: string | null;
  product_id: string;
  created_at: string;
  produto: ProdutoLoja | null;
  imagens: string[];
  progresso: ProgressoLote;
  lote: LoteConsolidado | null;
}

export interface PedidoBase {
  id: string;
  codigo: string;
  quantidade: number;
  valor_total_centavos: number;
  preco_unitario_centavos: number;
  created_at: string;
  situacao: SituacaoPedido;
  no_lote: boolean;
  entregue: number;
  cancelado_em: string | null;
  cancelado_motivo: string | null;
  divisao_texto: string | null;
}

export interface MeuPedido extends PedidoBase {
  campaign_id: string;
  payment_request_id: string;
  pago_em: string | null;
  cancelamento_ciente_em: string | null;
}

export interface PedidoAdmin extends PedidoBase {
  nome_colete: string;
  registro_id: number | null;
  divisao_id: string | null;
  pago_em: string | null;
  analise_pendente: boolean;
  analise_motivo: string | null;
  analise_nota: string | null;
  pagamento_status: string;
  cobranca_codigo: string | null;
}

export const SITUACAO_PEDIDO: Record<SituacaoPedido, { label: string; classe: string }> = {
  aguardando: { label: "Aguardando pagamento", classe: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30" },
  processando: { label: "Em processamento", classe: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30" },
  pago: { label: "Pagamento confirmado", classe: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/30" },
  divergencia: { label: "Divergência financeira", classe: "bg-destructive/15 text-destructive border-destructive/30" },
  reembolsado: { label: "Reembolsado", classe: "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/30" },
  cancelado: { label: "Cancelado", classe: "bg-muted text-muted-foreground border-border" },
};

export const FABRICACAO: Record<StatusFabricacao, string> = {
  nao_iniciada: "Não iniciada",
  enviado_fabricante: "Pedido enviado ao fabricante",
  em_confeccao: "Em confecção",
  recebido_regional: "Recebido pela Regional",
  em_distribuicao: "Em distribuição",
  concluida: "Campanha concluída",
};
export const FABRICACAO_POS_LOTE: StatusFabricacao[] = ["enviado_fabricante", "em_confeccao", "recebido_regional", "em_distribuicao", "concluida"];

export const MOTIVO_ANALISE: Record<string, string> = {
  pago_apos_cancelamento: "Pagamento recebido depois do cancelamento do pedido",
  pago_apos_fechamento_do_lote: "Pagamento recebido depois do fechamento do lote",
  pago_apos_prazo: "Pagamento recebido depois do prazo",
};

export const QUANTIDADE_MAXIMA = 99;
export const MENSAGEM_LOTE =
  "A fabricação será solicitada após atingir a quantidade mínima necessária de unidades pagas e após o encerramento da campanha.";

const futuro = (data: string | null, agora: number) => !data || new Date(data).getTime() > agora;

type CampanhaPrazos = Pick<CampanhaLoja, "status" | "limite_pedidos_em" | "limite_pagamento_em" | "lote">;

/** Novos pedidos: campanha aberta, lote não fechado e prazos em dia. */
export function aceitaPedidos(c: CampanhaPrazos, agora = Date.now()): boolean {
  return c.status === "aberta" && !c.lote && futuro(c.limite_pedidos_em, agora) && futuro(c.limite_pagamento_em, agora);
}

/** Pagamento de pedido existente: vale também depois do encerramento, até o prazo financeiro. */
export function aceitaPagamento(c: CampanhaPrazos, agora = Date.now()): boolean {
  return (c.status === "aberta" || c.status === "encerrada") && !c.lote && futuro(c.limite_pagamento_em, agora);
}

/** Situação coletiva da campanha: progresso calculado, fabricação informada pelo Diretor Regional. */
export function situacaoCampanha(
  c: Pick<CampanhaLoja, "status" | "status_fabricacao" | "limite_pedidos_em" | "encerramento_previsto_em" | "progresso">,
  agora = Date.now(),
): string {
  if (c.status === "rascunho") return "Rascunho";
  if (c.status === "cancelada") return "Campanha cancelada";
  if (c.status_fabricacao !== "nao_iniciada") return FABRICACAO[c.status_fabricacao];
  if (c.status === "encerrada") return "Campanha encerrada";
  const programado = [c.limite_pedidos_em, c.encerramento_previsto_em].some((d) => !!d && new Date(d).getTime() > agora);
  if (programado) return "Encerramento programado";
  return c.progresso.lote_atingido ? "Lote mínimo atingido" : "Aguardando lote mínimo";
}

/**
 * Andamento comercial e logístico de um pedido. Só existe para pedido com
 * pagamento confirmado e regular: pedido não pago nunca aparece "em confecção".
 */
export function statusLogisticoPedido(
  p: Pick<PedidoBase, "situacao" | "no_lote" | "entregue" | "quantidade">,
  c: Pick<CampanhaLoja, "status" | "status_fabricacao" | "limite_pedidos_em" | "encerramento_previsto_em" | "progresso" | "lote">,
): string | null {
  if (p.situacao !== "pago") return null;
  if (p.no_lote) {
    if (p.entregue >= p.quantidade) return "Entregue ao integrante";
    if (p.entregue > 0) return `Em distribuição — ${p.entregue} de ${p.quantidade} entregues`;
    if (c.status_fabricacao === "concluida") return "Em distribuição";
    return FABRICACAO[c.status_fabricacao];
  }
  if (c.lote) return "Fora do lote enviado ao fabricante — procure o Diretor Regional";
  if (!c.progresso.lote_atingido) return "Aguardando lote mínimo";
  const encerrando = c.status === "encerrada" || !!c.limite_pedidos_em || !!c.encerramento_previsto_em;
  return encerrando ? "Aguardando encerramento da campanha" : "Lote mínimo atingido";
}

export interface LinhaDivisao {
  divisao_id: string | null;
  divisao: string;
  solicitada: number;
  paga: number;
  pendente: number;
  cancelada: number;
  fabricacao: number;
  entregue: number;
  aguardando_entrega: number;
  bruto_centavos: number;
}

type PedidoConsolidavel = Pick<PedidoBase, "quantidade" | "valor_total_centavos" | "situacao" | "no_lote" | "entregue" | "divisao_texto"> & { divisao_id?: string | null };

const linhaVazia = (divisao_id: string | null, divisao: string): LinhaDivisao => ({
  divisao_id, divisao, solicitada: 0, paga: 0, pendente: 0, cancelada: 0, fabricacao: 0, entregue: 0, aguardando_entrega: 0, bruto_centavos: 0,
});

/**
 * Consolidação por divisão (a divisão registrada no pedido, no momento da
 * compra). Para fabricação contam só pedidos pagos e regulares; depois do
 * fechamento do lote, só os que entraram nele. A Reserva Regional fica fora.
 */
export function consolidarPorDivisao(pedidos: PedidoConsolidavel[], loteFechado: boolean): { linhas: LinhaDivisao[]; total: LinhaDivisao } {
  const mapa = new Map<string, LinhaDivisao>();
  const total = linhaVazia(null, "Total da Regional");
  for (const p of pedidos) {
    const chave = p.divisao_id ?? p.divisao_texto ?? "sem-divisao";
    const linha = mapa.get(chave) ?? linhaVazia(p.divisao_id ?? null, p.divisao_texto || "Sem divisão");
    mapa.set(chave, linha);
    for (const l of [linha, total]) {
      if (p.situacao === "cancelado") l.cancelada += p.quantidade;
      if (p.situacao === "aguardando" || p.situacao === "processando") l.pendente += p.quantidade;
      if (p.situacao === "pago") {
        l.paga += p.quantidade;
        l.bruto_centavos += p.valor_total_centavos;
        if (!loteFechado || p.no_lote) {
          l.fabricacao += p.quantidade;
          l.entregue += p.entregue;
        }
      }
      if (["pago", "aguardando", "processando", "divergencia"].includes(p.situacao)) l.solicitada += p.quantidade;
      l.aguardando_entrega = l.fabricacao - l.entregue;
    }
  }
  const linhas = [...mapa.values()].sort((a, b) => a.divisao.localeCompare(b.divisao, "pt-BR"));
  return { linhas, total };
}

/** Lote: só unidades pagas mais a complementação confirmada da Regional. */
export function resumoDoLote(pagas: number, complementadas: number, loteMinimo: number) {
  const garantidas = pagas + complementadas;
  return { garantidas, faltam: Math.max(loteMinimo - garantidas, 0), atingido: garantidas >= loteMinimo, percentual: Math.min(100, Math.round((garantidas / loteMinimo) * 100)) };
}

const FUSO = "America/Sao_Paulo";
export function dataHoraBr(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const data = d.toLocaleDateString("pt-BR", { timeZone: FUSO });
  const hora = d.toLocaleTimeString("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
  return `${data} às ${hora}`;
}

export function avisoPrazoPagamento(produto: string, limite: string | null): string {
  if (!limite) return `Seu pedido de ${produto} está aguardando pagamento. Conclua o Pix para garantir sua participação neste lote.`;
  return `Seu pedido de ${produto} está aguardando pagamento. Efetue o Pix até ${dataHoraBr(limite)} para garantir sua participação neste lote.`;
}

export const avisoCancelamento = (codigo: string) =>
  `Seu pedido ${codigo} foi cancelado devido à ausência de confirmação do pagamento dentro do prazo estabelecido.`;

export const DOMINIO_PORTAL = "https://vp1.app.br";
export const ROTA_LOJA = "/formularios/loja-virtual";
export const linkCampanha = (codigo: string) => `${DOMINIO_PORTAL}${ROTA_LOJA}?campanha=${encodeURIComponent(codigo)}`;
export const linkPedido = (orderId: string) => `${ROTA_LOJA}?aba=pedidos&pedido=${orderId}`;

const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\u00a0/g, " ");

/** Texto de divulgação para o WhatsApp (asterisco simples = negrito). */
export function textoDivulgacao(c: Pick<CampanhaLoja, "codigo" | "nome" | "preco_centavos" | "lote_minimo" | "produto">): string {
  const p = c.produto;
  const linhas = [
    `*${(p?.nome ?? c.nome).toUpperCase()}*`,
    "",
    `Valor unitário: ${reais(c.preco_centavos)}.`,
    p?.tamanho ? `Tamanho ${p.tamanho.toLowerCase()}.` : null,
    p?.modelo ? `Modelo ${p.modelo.toLowerCase()}.` : null,
    "",
    "Pagamento exclusivamente via Pix.",
    "",
    `Fabricação mediante atingimento do lote mínimo de ${c.lote_minimo} unidades.`,
    "",
    "Realize seu pedido pelo Portal VP1:",
    "",
    linkCampanha(c.codigo),
  ];
  return linhas.filter((l) => l !== null).join("\n");
}

/** "2026-12-20T18:30" (campo de data e hora da tela) -> ISO; vazio -> null. */
export function campoParaIso(valor: string): string | null {
  if (!valor) return null;
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function isoParaCampo(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
