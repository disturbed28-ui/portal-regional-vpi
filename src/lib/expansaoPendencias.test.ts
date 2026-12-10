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

// @ts-expect-error bun test runtime
import { describe as describeRetorno, expect as expectRetorno, it as itRetorno } from "bun:test";
import { etapaComRetorno, fichaAguardaRetornoDivisao, mensagemRetornoDivisao } from "./expansaoPendencias";

describeRetorno("retorno do Diretor de Divisão ao Diretor Regional", () => {
  itRetorno("a ficha sai da caixa da divisão depois do retorno final, mas não com 'ainda em contato'", () => {
    expectRetorno(fichaAguardaRetornoDivisao({ status: "enviado", retorno_dd_status: null })).toBe(true);
    expectRetorno(fichaAguardaRetornoDivisao({ status: "enviado", retorno_dd_status: "em_contato" })).toBe(true);
    expectRetorno(fichaAguardaRetornoDivisao({ status: "enviado", retorno_dd_status: "efetivado" })).toBe(false);
    expectRetorno(fichaAguardaRetornoDivisao({ status: "enviado", retorno_dd_status: "desistente" })).toBe(false);
    expectRetorno(fichaAguardaRetornoDivisao({ status: "efetivado", retorno_dd_status: null })).toBe(false);
    expectRetorno(fichaAguardaRetornoDivisao({ status: "pendente" })).toBe(false);
  });

  itRetorno("a observação é opcional na mensagem ao Diretor Regional", () => {
    const base = { candidatoNome: "João Silva", candidatoColete: "Jota", divisao: "DIVISAO X - SP", link: "https://vp1.app.br/expansao?aba=candidatos&ficha=1" };
    const sem = mensagemRetornoDivisao({ ...base, retorno: "desistente", observacao: "  " });
    expectRetorno(sem).toContain("Resultado: DESISTIU");
    expectRetorno(sem).not.toContain("Observação");
    const com = mensagemRetornoDivisao({ ...base, retorno: "efetivado", observacao: "Já subiu a ficha" });
    expectRetorno(com).toContain("Resultado: EFETIVOU");
    expectRetorno(com).toContain("Observação: Já subiu a ficha");
    expectRetorno(com).toContain(base.link);
  });

  itRetorno("o Diretor Regional vê o retorno recebido na etapa da ficha", () => {
    expectRetorno(etapaComRetorno("enviado", "efetivado")).toContain("efetivou");
    expectRetorno(etapaComRetorno("enviado", null)).toBe("Com o Diretor de Divisão, aguardando baixa");
    expectRetorno(etapaComRetorno("efetivado", "efetivado")).toBe("Efetivado — falta reportar à Expansão");
  });
});
