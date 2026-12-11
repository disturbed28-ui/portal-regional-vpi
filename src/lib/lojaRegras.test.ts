// @ts-expect-error bun test runtime
import { describe, expect, it } from "bun:test";
import {
  aceitaPagamento, aceitaPedidos, avisoCancelamento, avisoPrazoPagamento, consolidarPorDivisao, linkCampanha,
  resumoDoLote, situacaoCampanha, statusLogisticoPedido, textoDivulgacao, type ProgressoLote, type SituacaoPedido,
} from "./lojaRegras";

const pedido = (quantidade: number, situacao: SituacaoPedido, extra: Record<string, unknown> = {}) => ({
  quantidade, valor_total_centavos: quantidade * 5800, situacao, no_lote: false, entregue: 0, divisao_texto: "DIVISAO A", divisao_id: "a", ...extra,
});
const progresso = (pagas: number, complementadas = 0, lote = 30): ProgressoLote => ({
  lote_minimo: lote, solicitadas: pagas, pagas, pendentes: 0, divergentes: 0, canceladas: 0, reembolsadas: 0, complementadas,
  garantidas: pagas + complementadas, faltam: Math.max(lote - pagas - complementadas, 0), lote_atingido: pagas + complementadas >= lote,
  bruto_centavos: pagas * 5800, pendente_centavos: 0,
});
const AGORA = Date.parse("2026-12-11T12:00:00Z");

describe("cenários do lote", () => {
  it("A: 40 solicitadas, 25 pagas e 15 pendentes não atingem o lote", () => {
    const { total } = consolidarPorDivisao([pedido(25, "pago"), pedido(15, "aguardando")], false);
    expect(total).toMatchObject({ solicitada: 40, paga: 25, pendente: 15, fabricacao: 25 });
    expect(resumoDoLote(total.paga, 0, 30)).toMatchObject({ atingido: false, faltam: 5 });
  });
  it("B: 30 pagas e 10 pendentes atingem o lote, só com as pagas", () => {
    const { total } = consolidarPorDivisao([pedido(30, "pago"), pedido(10, "aguardando")], false);
    expect(total).toMatchObject({ solicitada: 40, paga: 30, pendente: 10 });
    expect(resumoDoLote(total.paga, 0, 30)).toMatchObject({ atingido: true, faltam: 0 });
  });
  it("C: 45 pagas permitem fabricar 45 e a barra para em 100%", () => {
    const { total } = consolidarPorDivisao([pedido(45, "pago")], false);
    expect(total.fabricacao).toBe(45);
    expect(resumoDoLote(45, 0, 30)).toMatchObject({ garantidas: 45, percentual: 100 });
  });
  it("D: 26 pagas mais 4 da Reserva Regional garantem 30, sem misturar os dois", () => {
    const { total } = consolidarPorDivisao([pedido(26, "pago")], false);
    expect(total.paga).toBe(26);
    expect(resumoDoLote(total.paga, 4, 30)).toMatchObject({ garantidas: 30, atingido: true });
  });
  it("cancelados, reembolsados e divergentes não contam como pagos nem para fabricação", () => {
    const { total } = consolidarPorDivisao([pedido(2, "pago"), pedido(3, "cancelado"), pedido(4, "reembolsado"), pedido(5, "divergencia")], false);
    expect(total).toMatchObject({ paga: 2, cancelada: 3, fabricacao: 2, bruto_centavos: 11600 });
  });
  it("depois do fechamento do lote, pago fora do lote não entra na fabricação", () => {
    const { total, linhas } = consolidarPorDivisao([
      pedido(3, "pago", { no_lote: true, entregue: 1 }), pedido(2, "pago"), pedido(1, "pago", { no_lote: true, divisao_id: "b", divisao_texto: "DIVISAO B" }),
    ], true);
    expect(total).toMatchObject({ paga: 6, fabricacao: 4, entregue: 1, aguardando_entrega: 3 });
    expect(linhas.map((l) => l.divisao)).toEqual(["DIVISAO A", "DIVISAO B"]);
  });
});

describe("prazos e situação", () => {
  const base = { status: "aberta" as const, limite_pedidos_em: null, limite_pagamento_em: null, lote: null };
  it("campanha aberta sem prazo aceita pedidos e pagamentos", () => {
    expect(aceitaPedidos(base, AGORA)).toBe(true);
    expect(aceitaPagamento(base, AGORA)).toBe(true);
  });
  it("depois do limite de novos pedidos, só o pagamento continua até o prazo financeiro", () => {
    const c = { ...base, limite_pedidos_em: "2026-12-10T12:00:00Z", limite_pagamento_em: "2026-12-15T12:00:00Z" };
    expect(aceitaPedidos(c, AGORA)).toBe(false);
    expect(aceitaPagamento(c, AGORA)).toBe(true);
    expect(aceitaPagamento({ ...c, limite_pagamento_em: "2026-12-11T11:00:00Z" }, AGORA)).toBe(false);
  });
  it("campanha encerrada não aceita pedido novo, mas aceita pagamento de pedido existente", () => {
    expect(aceitaPedidos({ ...base, status: "encerrada" }, AGORA)).toBe(false);
    expect(aceitaPagamento({ ...base, status: "encerrada" }, AGORA)).toBe(true);
  });
  it("atingir o lote não encerra a campanha", () => {
    const c = { status: "aberta" as const, status_fabricacao: "nao_iniciada" as const, limite_pedidos_em: null, encerramento_previsto_em: null, progresso: progresso(30) };
    expect(situacaoCampanha(c, AGORA)).toBe("Lote mínimo atingido");
    expect(situacaoCampanha({ ...c, progresso: progresso(29) }, AGORA)).toBe("Aguardando lote mínimo");
  });
  it("pedido não pago nunca aparece em confecção", () => {
    const c = { status: "encerrada" as const, status_fabricacao: "em_confeccao" as const, limite_pedidos_em: null, encerramento_previsto_em: null, progresso: progresso(30), lote: {} as never };
    expect(statusLogisticoPedido({ situacao: "aguardando", no_lote: false, entregue: 0, quantidade: 1 }, c)).toBeNull();
    expect(statusLogisticoPedido({ situacao: "pago", no_lote: true, entregue: 0, quantidade: 2 }, c)).toBe("Em confecção");
    expect(statusLogisticoPedido({ situacao: "pago", no_lote: true, entregue: 2, quantidade: 2 }, c)).toBe("Entregue ao integrante");
  });
});

describe("textos", () => {
  it("texto de divulgação usa negrito do WhatsApp, valor, lote e o link da campanha", () => {
    const t = textoDivulgacao({
      codigo: "abc123", nome: "Campanha", preco_centavos: 5800, lote_minimo: 30,
      produto: { id: "p", nome: "Boné Oficial Regional VP1", descricao: null, modelo: "Único", cor: "Única", tamanho: "Único", logo: null, prefixo_pedido: "BON", ativo: true },
    });
    expect(t.startsWith("*BONÉ OFICIAL REGIONAL VP1*")).toBe(true);
    expect(t).toContain("Valor unitário: R$ 58,00.");
    expect(t).toContain("lote mínimo de 30 unidades");
    expect(t).toContain(linkCampanha("abc123"));
    expect(t).not.toContain("**");
  });
  it("avisos do integrante citam prazo e código do pedido", () => {
    expect(avisoPrazoPagamento("boné", "2026-12-20T21:30:00Z")).toContain("até 20/12/2026 às 18:30");
    expect(avisoCancelamento("BON-000025")).toContain("BON-000025 foi cancelado");
  });
});
