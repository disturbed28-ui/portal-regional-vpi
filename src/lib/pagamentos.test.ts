// @ts-expect-error bun test runtime
import { describe, expect, test } from "bun:test";
import { pagamentoEmAberto, reaisParaCentavos } from "./pagamentosRegras";

describe("Pagamentos: valor digitado vira centavos inteiros", () => {
  test("aceita os formatos usuais em reais", () => {
    expect(reaisParaCentavos("25")).toBe(2500);
    expect(reaisParaCentavos("25,5")).toBe(2550);
    expect(reaisParaCentavos("0,01")).toBe(1);
    expect(reaisParaCentavos("1.250,00")).toBe(125000);
    expect(reaisParaCentavos("R$ 19,99")).toBe(1999);
  });
  test("recusa texto que não é valor", () => {
    expect(reaisParaCentavos("")).toBeNull();
    expect(reaisParaCentavos("19.99")).toBeNull();
    expect(reaisParaCentavos("abc")).toBeNull();
    expect(reaisParaCentavos("10,999")).toBeNull();
    expect(reaisParaCentavos("-5")).toBeNull();
  });
});

describe("Pagamentos: acompanhamento automático", () => {
  test("só acompanha cobranças ainda em aberto", () => {
    expect(pagamentoEmAberto("aguardando")).toBe(true);
    expect(pagamentoEmAberto("processando")).toBe(true);
    expect(pagamentoEmAberto("confirmado")).toBe(false);
    expect(pagamentoEmAberto("expirado")).toBe(false);
  });
});
