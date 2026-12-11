// @ts-expect-error bun test runtime
import { describe, expect, test } from "bun:test";
import { ambienteDosFiltros, filtrosParaServidor } from "./tipos";

describe("Filtros da Visão geral e Transações", () => {
  test("abre com pagamentos reais sem seleção na URL", () => {
    expect(ambienteDosFiltros(null)).toBe("producao");
  });
  test("preserva a seleção explícita de teste", () => {
    expect(ambienteDosFiltros("teste")).toBe("teste");
  });
  test("envia apenas o ambiente escolhido para os indicadores", () => {
    const filtros = { de: "", ate: "", divisaoId: "", modulo: "", status: "" };
    expect(filtrosParaServidor({ ...filtros, ambiente: ambienteDosFiltros(null) })).toEqual({ ambiente: "producao" });
    expect(filtrosParaServidor({ ...filtros, ambiente: ambienteDosFiltros("teste") })).toEqual({ ambiente: "teste" });
  });
});