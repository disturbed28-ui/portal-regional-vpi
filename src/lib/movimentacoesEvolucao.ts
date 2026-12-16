import { endOfMonth, isWithinInterval, parseISO, startOfDay, startOfMonth, subMonths } from 'date-fns';
import { normalizarDivisao, normalizarRegional } from './normalizeText';
import type { MovimentoHistorico } from './historicoMovimentacoes';

export type PeriodoEvolucao = 'todos' | 'mes_atual' | 'ultimos_3' | 'ultimos_6' | 'ultimos_12' | 'personalizado';

export interface ItemMovimentacaoEvolucao {
  id: string;
  data: string;
  direcao: 'entrada' | 'saida';
  nome_colete: string;
  registro_id: number;
  divisao: string;
  motivo: string;
  detalhes?: string | null;
}

export interface OpcoesMovimentacoesEvolucao {
  periodo: PeriodoEvolucao;
  dataInicio?: Date;
  dataFim?: Date;
  visualizacao: string;
  nivelAcesso: 'comando' | 'regional' | 'divisao';
  divisoesRegional: string[];
  regionalUsuario?: string;
  referencia?: Date;
}

export interface ResultadoMovimentacoesEvolucao {
  itens: ItemMovimentacaoEvolucao[];
  totalEntradas: number;
  totalSaidas: number;
  saldo: number;
}

const TIPOS_IGNORADOS = new Set([
  'SAIDA_AFASTAMENTO',
  'AFASTAMENTO_NOVO',
  'ENTRADA_RETORNO_AFASTAMENTO',
  'AFASTAMENTO_RETORNO',
  'OUTRO',
]);

const TIPOS_SAIDA_DIRETA: Record<string, string> = {
  INATIVACAO: 'Inativação',
  SAIDA_DESLIGAMENTO: 'Desligamento',
  SAIDA_EXPULSAO: 'Expulsão',
  AFASTAMENTO_SAIDA: 'Desligamento',
};

export function intervaloPeriodoEvolucao(
  periodo: PeriodoEvolucao,
  dataInicio?: Date,
  dataFim?: Date,
  referencia: Date = new Date()
): { inicio: Date; fim: Date } | null {
  if (periodo === 'todos') return null;
  if (periodo === 'mes_atual') return { inicio: startOfMonth(referencia), fim: endOfMonth(referencia) };
  if (periodo === 'ultimos_3') return { inicio: startOfMonth(subMonths(referencia, 2)), fim: endOfMonth(referencia) };
  if (periodo === 'ultimos_6') return { inicio: startOfMonth(subMonths(referencia, 5)), fim: endOfMonth(referencia) };
  if (periodo === 'ultimos_12') return { inicio: startOfMonth(subMonths(referencia, 11)), fim: endOfMonth(referencia) };
  if (periodo === 'personalizado') {
    if (!dataInicio || !dataFim) return null;
    return { inicio: startOfDay(dataInicio), fim: endOfMonth(dataFim) };
  }
  return null;
}

function parseDataMovimento(valor: string): Date | null {
  if (!valor) return null;
  const data = valor.length === 10 ? parseISO(`${valor}T12:00:00`) : parseISO(valor);
  return Number.isFinite(data.getTime()) ? data : null;
}

function chaveDiaPessoa(m: MovimentoHistorico): string {
  const data = parseDataMovimento(m.data_movimentacao);
  const dia = data ? data.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) : m.data_movimentacao.slice(0, 10);
  return `${m.registro_id || m.nome_colete}|${dia}`;
}

export function classificarMovimentacoesEvolucao(
  movimentos: MovimentoHistorico[],
  opcoes: OpcoesMovimentacoesEvolucao
): ResultadoMovimentacoesEvolucao {
  const intervalo = intervaloPeriodoEvolucao(opcoes.periodo, opcoes.dataInicio, opcoes.dataFim, opcoes.referencia);
  const divFiltro = opcoes.visualizacao !== 'total' ? normalizarDivisao(opcoes.visualizacao) : null;
  const divsRegional = new Set(opcoes.divisoesRegional.map(normalizarDivisao).filter(Boolean));
  const regUsuario = opcoes.regionalUsuario ? normalizarRegional(opcoes.regionalUsuario) : '';

  const diasComMudancaDivisao = new Set(
    movimentos.filter(m => m.tipo_movimentacao === 'MUDANCA_DIVISAO').map(chaveDiaPessoa)
  );

  const itens: ItemMovimentacaoEvolucao[] = [];

  for (const m of movimentos) {
    if (TIPOS_IGNORADOS.has(m.tipo_movimentacao)) continue;
    const dataObj = parseDataMovimento(m.data_movimentacao);
    if (!dataObj) continue;
    if (intervalo && !isWithinInterval(dataObj, { start: intervalo.inicio, end: intervalo.fim })) continue;

    const base = {
      id: m.id,
      data: m.data_movimentacao,
      nome_colete: m.nome_colete,
      registro_id: m.registro_id,
    };

    const divAtual = m.divisao_atual || m.divisao_destino || m.divisao_origem || '';
    const divAtualNorm = normalizarDivisao(divAtual);

    if (m.tipo_movimentacao === 'ENTRADA_NOVO') {
      if (divFiltro && divAtualNorm !== divFiltro) continue;
      itens.push({ ...base, direcao: 'entrada', divisao: divAtual, motivo: 'Novo integrante', detalhes: m.detalhes });
      continue;
    }

    if (m.tipo_movimentacao === 'REATIVACAO') {
      if (divFiltro && divAtualNorm !== divFiltro) continue;
      itens.push({ ...base, direcao: 'entrada', divisao: divAtual, motivo: 'Reativação', detalhes: m.detalhes });
      continue;
    }

    if (m.tipo_movimentacao === 'ENTRADA_TRANSFERENCIA') {
      const dest = m.divisao_destino || divAtual;
      if (divFiltro && normalizarDivisao(dest) !== divFiltro) continue;
      itens.push({ ...base, direcao: 'entrada', divisao: dest, motivo: 'Transferência (Entrada)', detalhes: m.detalhes });
      continue;
    }

    if (m.tipo_movimentacao === 'SAIDA_TRANSFERENCIA') {
      const orig = m.divisao_origem || divAtual;
      if (divFiltro && normalizarDivisao(orig) !== divFiltro) continue;
      itens.push({ ...base, direcao: 'saida', divisao: orig, motivo: 'Transferência (Saída)', detalhes: m.detalhes });
      continue;
    }

    if (m.tipo_movimentacao in TIPOS_SAIDA_DIRETA) {
      if (divFiltro && divAtualNorm !== divFiltro) continue;
      itens.push({
        ...base,
        direcao: 'saida',
        divisao: divAtual,
        motivo: TIPOS_SAIDA_DIRETA[m.tipo_movimentacao],
        detalhes: m.detalhes,
      });
      continue;
    }

    if (m.tipo_movimentacao === 'MUDANCA_DIVISAO') {
      const origem = m.divisao_origem || m.valor_anterior || '';
      const destino = m.divisao_destino || m.valor_novo || '';
      const origNorm = normalizarDivisao(origem);
      const destNorm = normalizarDivisao(destino);
      if (!origNorm && !destNorm) continue;
      if (origNorm === destNorm) continue;

      if (divFiltro) {
        if (destNorm === divFiltro) {
          itens.push({ ...base, direcao: 'entrada', divisao: destino, motivo: 'Transferência', detalhes: `Veio de: ${origem}` });
        } else if (origNorm === divFiltro) {
          itens.push({ ...base, direcao: 'saida', divisao: origem, motivo: 'Transferência', detalhes: `Foi para: ${destino}` });
        }
      } else if (opcoes.nivelAcesso !== 'comando' && divsRegional.size > 0) {
        const origNaRegional = divsRegional.has(origNorm);
        const destNaRegional = divsRegional.has(destNorm);
        if (!origNaRegional && destNaRegional) {
          itens.push({ ...base, direcao: 'entrada', divisao: destino, motivo: 'Transferência de outra regional', detalhes: `Veio de: ${origem}` });
        } else if (origNaRegional && !destNaRegional) {
          itens.push({ ...base, direcao: 'saida', divisao: origem, motivo: 'Transferência para outra regional', detalhes: `Foi para: ${destino}` });
        }
      }
      continue;
    }

    if (m.tipo_movimentacao === 'MUDANCA_REGIONAL') {
      if (diasComMudancaDivisao.has(chaveDiaPessoa(m))) continue;
      if (divFiltro || opcoes.nivelAcesso === 'comando' || !regUsuario) continue;
      const origReg = normalizarRegional(m.regional_origem || m.valor_anterior || '');
      const destReg = normalizarRegional(m.regional_destino || m.valor_novo || '');
      if (destReg === regUsuario && origReg !== regUsuario) {
        itens.push({ ...base, direcao: 'entrada', divisao: divAtual, motivo: 'Transferência de outra regional', detalhes: `Veio de: ${m.valor_anterior || m.regional_origem || ''}` });
      } else if (origReg === regUsuario && destReg !== regUsuario) {
        itens.push({ ...base, direcao: 'saida', divisao: divAtual, motivo: 'Transferência para outra regional', detalhes: `Foi para: ${m.valor_novo || m.regional_destino || ''}` });
      }
    }
  }

  itens.sort((a, b) => Date.parse(b.data) - Date.parse(a.data));
  const totalEntradas = itens.filter(i => i.direcao === 'entrada').length;
  const totalSaidas = itens.filter(i => i.direcao === 'saida').length;

  return { itens, totalEntradas, totalSaidas, saldo: totalEntradas - totalSaidas };
}