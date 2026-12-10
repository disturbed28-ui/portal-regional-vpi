// @ts-expect-error bun test runtime
import { describe, expect, it } from "bun:test";
import { ehDiretorRegionalTitular, fichaExpansaoEmAberto, linkFichaExpansao, diasDesde } from "./expansaoPendencias";

describe("fichas de expansão nas pendências do Diretor Regional", () => {
  it("fica em aberto em qualquer etapa até ser reportada ou cancelada", () => {
    for (const s of ["pendente", "enviado", "efetivado", "desistente"]) expect(fichaExpansaoEmAberto(s)).toBe(true);
    for (const s of ["efetivado_reportado", "desistente_reportado", "cancelado"]) expect(fichaExpansaoEmAberto(s)).toBe(false);
  });

  it("só o Diretor Regional titular recebe o aviso", () => {
    expect(ehDiretorRegionalTitular("Diretor Regional (Grau V)")).toBe(true);
    expect(ehDiretorRegionalTitular("Diretor Regional (Grau V) V")).toBe(true);
    for (const c of ["Operacional Regional (Grau V)", "Adm. Regional (Grau V)", "Social Regional (Grau V)",
      "Sub Diretor Regional (Grau V)", "Diretor Divisão (Grau VI)", "CMD Regional (Grau III) III", null]) {
      expect(ehDiretorRegionalTitular(c)).toBe(false);
    }
  });

  it("o link leva à aba em que a ficha está", () => {
    expect(linkFichaExpansao("abc", "enviado")).toBe("/expansao?aba=candidatos&ficha=abc");
    expect(linkFichaExpansao("abc", "efetivado")).toBe("/expansao?aba=efetivados&ficha=abc");
    expect(linkFichaExpansao("abc", "desistente")).toBe("/expansao?aba=historico&ficha=abc");
  });

  it("conta os dias parados", () => {
    expect(diasDesde("2026-12-01T12:00:00Z", new Date("2026-12-10T12:00:00Z"))).toBe(9);
  });
});
