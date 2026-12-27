import { format } from "date-fns";
import { removeAccents } from "./utils";

export interface FichaIntegranteCompartilhamento {
  registro_id: number;
  nome_colete: string;
  comando_texto: string | null;
  regional_texto: string | null;
  divisao_texto: string | null;
  cargo_grau_texto: string | null;
  ativo: boolean;
  motivo_inativacao: string | null;
  data_inativacao: string | null;
  data_entrada: string | null;
  observacoes: string | null;
  vinculado: boolean;
  profiles?: { email: string | null; telefone: string | null } | null;
}

const motivoLabel: Record<string, string> = {
  desligado: "Desligado",
  expulso: "Expulso",
  transferido: "Transferido",
  falecido: "Falecido",
  afastado: "Afastado",
  promovido: "Promovido",
  outro: "Outro",
};

const fmtData = (data: string | null) =>
  data ? format(new Date(data), "dd/MM/yyyy") : null;

/** Monta somente a ficha recebida, sem consultar ou incluir outros resultados. */
export function montarTextoFichaIntegrante(integrante: FichaIntegranteCompartilhamento): string {
  const linhas = [
    "*FICHA DO INTEGRANTE — PORTAL VP1*",
    "",
    `*Nome de colete:* ${removeAccents(integrante.nome_colete)}`,
    `*ID:* ${integrante.registro_id}`,
    `*Status:* ${integrante.ativo ? "Ativo" : "Inativo"}`,
  ];

  const adicionar = (rotulo: string, valor: string | null | undefined) => {
    if (valor?.trim()) linhas.push(`*${rotulo}:* ${valor.trim()}`);
  };

  if (!integrante.ativo) {
    adicionar(
      "Motivo",
      integrante.motivo_inativacao
        ? motivoLabel[integrante.motivo_inativacao] || integrante.motivo_inativacao
        : null,
    );
  }

  adicionar("Cargo/Grau", integrante.cargo_grau_texto && removeAccents(integrante.cargo_grau_texto));
  adicionar("Divisão", integrante.divisao_texto && removeAccents(integrante.divisao_texto));
  adicionar("Regional", integrante.regional_texto && removeAccents(integrante.regional_texto));
  adicionar("Comando", integrante.comando_texto && removeAccents(integrante.comando_texto));
  adicionar("Entrada", fmtData(integrante.data_entrada));
  if (!integrante.ativo) adicionar("Desligamento", fmtData(integrante.data_inativacao));
  adicionar("Telefone", integrante.profiles?.telefone);
  adicionar("E-mail", integrante.profiles?.email);
  if (integrante.vinculado) adicionar("Cadastro no portal", "Vinculado");
  adicionar("Observações", integrante.observacoes);

  linhas.push("", "_Compartilhado pelo Portal Regional VP1_");
  return linhas.join("\n");
}
