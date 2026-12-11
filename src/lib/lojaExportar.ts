// Exportações da Loja Virtual para Excel. Usam exatamente os pedidos que o
// servidor entregou para quem está na tela (já limitados ao escopo de acesso).
import * as XLSX from "xlsx";
import {
  consolidarPorDivisao, dataHoraBr, SITUACAO_PEDIDO, statusLogisticoPedido, type CampanhaLoja, type PedidoAdmin,
} from "./lojaRegras";

const reais = (centavos: number) => Number((centavos / 100).toFixed(2));
const nomeArquivo = (prefixo: string, campanha: CampanhaLoja) =>
  `${prefixo}-${campanha.codigo}-${new Date().toISOString().slice(0, 10)}.xlsx`;

export function linhasConsolidado(pedidos: PedidoAdmin[], campanha: CampanhaLoja) {
  const { linhas, total } = consolidarPorDivisao(pedidos, !!campanha.lote);
  const linha = (l: (typeof linhas)[number]) => ({
    "Divisão": l.divisao,
    "Solicitada": l.solicitada,
    "Paga": l.paga,
    "Pendente": l.pendente,
    "Cancelada": l.cancelada,
    "Para fabricação": l.fabricacao,
    "Entregue": l.entregue,
    "Aguardando entrega": l.aguardando_entrega,
    "Valor bruto arrecadado (R$)": reais(l.bruto_centavos),
  });
  const saida = [...linhas.map(linha), linha(total)];
  const reserva = campanha.lote ? campanha.lote.total_reserva : campanha.progresso.complementadas;
  if (reserva > 0) {
    saida.push({ ...linha({ ...total, divisao: "Reserva Regional (complementação, fora dos pedidos)", solicitada: 0, paga: 0, pendente: 0, cancelada: 0, fabricacao: reserva, entregue: 0, aguardando_entrega: 0, bruto_centavos: 0 }) });
  }
  return saida;
}

export function linhasPedidos(pedidos: PedidoAdmin[], campanha: CampanhaLoja) {
  return pedidos.map((p) => ({
    "Pedido": p.codigo,
    "Nome de colete": p.nome_colete,
    "ID do integrante": p.registro_id ?? "",
    "Divisão (na compra)": p.divisao_texto ?? "",
    "Quantidade": p.quantidade,
    "Preço unitário (R$)": reais(p.preco_unitario_centavos),
    "Valor total (R$)": reais(p.valor_total_centavos),
    "Data do pedido": dataHoraBr(p.created_at),
    "Status financeiro": SITUACAO_PEDIDO[p.situacao].label,
    "Pagamento confirmado em": p.pago_em ? dataHoraBr(p.pago_em) : "",
    "Fabricação e entrega": statusLogisticoPedido(p, campanha) ?? "",
    "No lote enviado ao fabricante": p.no_lote ? "Sim" : "Não",
    "Entregue": p.entregue,
    "Cobrança": p.cobranca_codigo ?? "",
  }));
}

export function linhasDistribuicao(pedidos: PedidoAdmin[]) {
  return pedidos
    .filter((p) => p.situacao === "pago" && p.no_lote)
    .sort((a, b) => (a.divisao_texto ?? "").localeCompare(b.divisao_texto ?? "", "pt-BR") || a.nome_colete.localeCompare(b.nome_colete, "pt-BR"))
    .map((p) => ({
      "Divisão": p.divisao_texto ?? "",
      "Nome de colete": p.nome_colete,
      "Pedido": p.codigo,
      "Quantidade adquirida": p.quantidade,
      "Quantidade entregue": p.entregue,
      "Quantidade restante": p.quantidade - p.entregue,
      "Status da entrega": p.entregue >= p.quantidade ? "Entregue" : p.entregue > 0 ? "Entrega parcial" : "Aguardando entrega",
      "Recebido por (assinatura)": "",
    }));
}

function salvar(planilhas: Array<{ nome: string; linhas: Record<string, unknown>[] }>, arquivo: string) {
  const livro = XLSX.utils.book_new();
  for (const p of planilhas) XLSX.utils.book_append_sheet(livro, XLSX.utils.json_to_sheet(p.linhas), p.nome);
  XLSX.writeFile(livro, arquivo);
}

export const exportarVendas = (pedidos: PedidoAdmin[], campanha: CampanhaLoja) =>
  salvar([
    { nome: "Por divisão", linhas: linhasConsolidado(pedidos, campanha) },
    { nome: "Pedidos", linhas: linhasPedidos(pedidos, campanha) },
  ], nomeArquivo("loja-vendas", campanha));

export const exportarDistribuicao = (pedidos: PedidoAdmin[], campanha: CampanhaLoja) =>
  salvar([{ nome: "Distribuição", linhas: linhasDistribuicao(pedidos) }], nomeArquivo("loja-distribuicao", campanha));
