// @ts-expect-error bun test runtime
import { describe, expect, test } from "bun:test";
import { montarTextoFichaIntegrante } from "./fichaIntegranteCompartilhamento";

const ficha = {
  registro_id: 101,
  nome_colete: "FABIÃO",
  comando_texto: "COMANDO VP1",
  regional_texto: "REGIONAL VALE",
  divisao_texto: "DIVISÃO LITORAL",
  cargo_grau_texto: "VII - INTEGRANTE",
  ativo: true,
  motivo_inativacao: null,
  data_inativacao: null,
  data_entrada: "2026-01-15",
  observacoes: "Apto para atividades.",
  vinculado: true,
  profiles: { email: "fabiao@example.com", telefone: "(12) 99999-0000" },
};

describe("Compartilhamento individual da ficha", () => {
  test("homônimos geram fichas separadas, identificadas pelo próprio ID", () => {
    const primeiro = montarTextoFichaIntegrante(ficha);
    const segundo = montarTextoFichaIntegrante({
      ...ficha,
      registro_id: 202,
      divisao_texto: "DIVISÃO SERRA",
      profiles: { email: "outro@example.com", telefone: null },
    });

    expect(primeiro).toContain("*ID:* 101");
    expect(primeiro).toContain("DIVISAO LITORAL");
    expect(primeiro).not.toContain("*ID:* 202");
    expect(primeiro).not.toContain("DIVISAO SERRA");
    expect(segundo).toContain("*ID:* 202");
    expect(segundo).toContain("DIVISAO SERRA");
    expect(segundo).not.toContain("fabiao@example.com");
  });

  test("inclui os dados visíveis e omite campos sem valor", () => {
    const texto = montarTextoFichaIntegrante(ficha);

    expect(texto).toContain("*Nome de colete:* FABIAO");
    expect(texto).toContain("*Entrada:* 15/01/2026");
    expect(texto).toContain("*Telefone:* (12) 99999-0000");
    expect(texto).toContain("*E-mail:* fabiao@example.com");
    expect(texto).toContain("*Observações:* Apto para atividades.");
    expect(texto).not.toContain("Desligamento");
    expect(texto).not.toContain("undefined");
    expect(texto).not.toContain("null");
  });

  test("ficha inativa informa motivo e data da saída", () => {
    const texto = montarTextoFichaIntegrante({
      ...ficha,
      ativo: false,
      motivo_inativacao: "transferido",
      data_inativacao: "2026-12-20",
      observacoes: null,
      profiles: null,
    });

    expect(texto).toContain("*Status:* Inativo");
    expect(texto).toContain("*Motivo:* Transferido");
    expect(texto).toContain("*Desligamento:* 20/12/2026");
    expect(texto).not.toContain("Telefone");
    expect(texto).not.toContain("Observações");
  });
});
