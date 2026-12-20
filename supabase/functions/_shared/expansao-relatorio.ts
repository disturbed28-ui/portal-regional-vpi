// Expansão block of the CMD report: every step of a candidate file carries its date.
export interface FichaExpansaoRelatorio {
  nome_colete: string | null;
  nome_completo?: string | null;
  telefone: string | null;
  status: string | null;
  data_recebimento: string | null;
  created_at: string | null;
  enviado_em: string | null;
  contato_em: string | null;
  baixa_em: string | null;
  reportado_em: string | null;
  baixa_observacao: string | null;
  divisoes?: { nome: string | null } | null;
}

const STATUS_ENCERRADOS = ['efetivado_reportado', 'desistente_reportado', 'cancelado'];

// Timestamps are stored in UTC; the report speaks in São Paulo calendar days.
export function diaLocalExpansao(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const texto = String(valor);
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto;
  const data = new Date(texto);
  if (!Number.isFinite(data.getTime())) return null;
  return new Date(data.getTime() - 3 * 3600000).toISOString().slice(0, 10);
}

const formatar = (valor: string | null | undefined) => {
  const dia = diaLocalExpansao(valor);
  return dia ? dia.split('-').reverse().join('/') : '-';
};

export function situacaoExpansao(status: string | null): string {
  if (status === 'pendente') return 'Aguardando envio à divisão';
  if (status === 'enviado') return 'Com o Diretor de Divisão';
  if (status === 'efetivado' || status === 'efetivado_reportado') return 'Efetivado';
  if (status === 'desistente' || status === 'desistente_reportado') return 'Desistente';
  if (status === 'cancelado') return 'Cancelado';
  return status || '-';
}

// A file belongs to the period while it is still open, or when any of its
// steps (receipt, registration, sending, contact, result, report) happened in it.
export function fichaExpansaoNoPeriodo(c: FichaExpansaoRelatorio, inicio: string, fim: string): boolean {
  if (!STATUS_ENCERRADOS.includes(c.status || '')) return true;
  return [c.data_recebimento, c.created_at, c.enviado_em, c.contato_em, c.baixa_em, c.reportado_em]
    .map(diaLocalExpansao).some(dia => !!dia && dia >= inicio && dia <= fim);
}

export const CABECALHO_EXPANSAO = [
  'Nome de colete', 'Telefone', 'Divisão', 'Recebimento da ficha', 'Cadastro no portal',
  'Envio ao Diretor de Divisão', 'Contato com o candidato', 'Situação', 'Data da situação',
  'Reportado à Expansão', 'Motivo/Observação',
];

export function linhaExpansaoRelatorio(c: FichaExpansaoRelatorio): string[] {
  const temResultado = !['pendente', 'enviado'].includes(c.status || '');
  return [
    c.nome_colete || c.nome_completo || '-',
    c.telefone || '-',
    c.divisoes?.nome || '-',
    formatar(c.data_recebimento),
    formatar(c.created_at),
    formatar(c.enviado_em),
    formatar(c.contato_em),
    situacaoExpansao(c.status),
    temResultado ? formatar(c.baixa_em) : '-',
    formatar(c.reportado_em),
    c.baixa_observacao || '-',
  ];
}
