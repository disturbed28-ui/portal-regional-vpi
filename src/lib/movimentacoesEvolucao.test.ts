// @ts-expect-error bun test runtime
import { describe, it, expect } from 'bun:test';
import { classificarMovimentacoesEvolucao, intervaloPeriodoEvolucao } from './movimentacoesEvolucao';
import type { MovimentoHistorico } from './historicoMovimentacoes';

const DIV_LESTE = 'DIVISAO SAO JOSE DOS CAMPOS LESTE - SP';
const DIV_SUL = 'DIVISAO SAO JOSE DOS CAMPOS SUL - SP';
const DIV_TAUBATE = 'DIVISAO TAUBATE - SP';
const DIVISOES_VP1 = [DIV_LESTE, DIV_SUL];
const REF = new Date(2026, 11, 16, 12, 0, 0); // 16/12/2026

const mov = (tipo: string, extra: Partial<MovimentoHistorico> = {}): MovimentoHistorico => ({
  id: `${tipo}_${extra.registro_id || 1}`,
  registro_id: 1,
  nome_colete: 'Integrante',
  tipo_movimentacao: tipo,
  data_movimentacao: '2026-12-10T12:00:00Z',
  divisao_atual: DIV_LESTE,
  origem: 'carga',
  ...extra,
});

describe('movimentações na aba Evolução', () => {
  it('filtra entradas e saídas efetivas na visão Total Regional (inclui novo, reativação, transferência externa e inativação; exclui interna e afastamento)', () => {
    const movimentos: MovimentoHistorico[] = [
      mov('ENTRADA_NOVO', { registro_id: 1, nome_colete: 'Elias' }),
      mov('REATIVACAO', { registro_id: 2, nome_colete: 'Pereira' }),
      mov('MUDANCA_DIVISAO', { registro_id: 3, nome_colete: 'Muçulmano', divisao_origem: DIV_TAUBATE, divisao_destino: DIV_LESTE }),
      mov('MUDANCA_REGIONAL', { registro_id: 3, nome_colete: 'Muçulmano', regional_origem: 'VP2', regional_destino: 'VALE DO PARAIBA I - SP' }),
      mov('MUDANCA_DIVISAO', { registro_id: 4, nome_colete: 'Interno', divisao_origem: DIV_LESTE, divisao_destino: DIV_SUL }),
      mov('INATIVACAO', { registro_id: 5, nome_colete: 'Tadeu' }),
      mov('SAIDA_AFASTAMENTO', { registro_id: 6, nome_colete: 'Albano' }),
      mov('ENTRADA_RETORNO_AFASTAMENTO', { registro_id: 7, nome_colete: 'Retorno' }),
    ];

    const res = classificarMovimentacoesEvolucao(movimentos, {
      periodo: 'mes_atual',
      visualizacao: 'total',
      nivelAcesso: 'regional',
      divisoesRegional: DIVISOES_VP1,
      regionalUsuario: 'REGIONAL VALE DO PARAIBA I - SP',
      referencia: REF,
    });

    expect(res.totalEntradas).toBe(3);
    expect(res.totalSaidas).toBe(1);
    expect(res.saldo).toBe(2);
    expect(res.itens.map(i => `${i.nome_colete}:${i.direcao}`).sort()).toEqual([
      'Elias:entrada',
      'Muçulmano:entrada',
      'Pereira:entrada',
      'Tadeu:saida',
    ]);
  });

  it('mostra transferência interna como entrada/saída quando uma divisão específica está selecionada', () => {
    const movimentos: MovimentoHistorico[] = [
      mov('MUDANCA_DIVISAO', { registro_id: 4, nome_colete: 'Interno', divisao_origem: DIV_LESTE, divisao_destino: DIV_SUL }),
    ];

    const sul = classificarMovimentacoesEvolucao(movimentos, {
      periodo: 'mes_atual',
      visualizacao: DIV_SUL,
      nivelAcesso: 'regional',
      divisoesRegional: DIVISOES_VP1,
      referencia: REF,
    });
    expect(sul.totalEntradas).toBe(1);
    expect(sul.totalSaidas).toBe(0);

    const leste = classificarMovimentacoesEvolucao(movimentos, {
      periodo: 'mes_atual',
      visualizacao: DIV_LESTE,
      nivelAcesso: 'regional',
      divisoesRegional: DIVISOES_VP1,
      referencia: REF,
    });
    expect(leste.totalEntradas).toBe(0);
    expect(leste.totalSaidas).toBe(1);
  });

  it('respeita os períodos do filtro (mês atual, 3 meses, 12 meses, todo histórico)', () => {
    const movimentos: MovimentoHistorico[] = [
      mov('ENTRADA_NOVO', { registro_id: 1, nome_colete: 'Dez26', data_movimentacao: '2026-12-05T12:00:00Z' }),
      mov('ENTRADA_NOVO', { registro_id: 2, nome_colete: 'Out26', data_movimentacao: '2026-10-15T12:00:00Z' }),
      mov('ENTRADA_NOVO', { registro_id: 3, nome_colete: 'Jan26', data_movimentacao: '2026-01-10T12:00:00Z' }),
      mov('ENTRADA_NOVO', { registro_id: 4, nome_colete: 'Nov25', data_movimentacao: '2025-11-20T12:00:00Z' }),
    ];
    const base = { visualizacao: 'total', nivelAcesso: 'regional' as const, divisoesRegional: DIVISOES_VP1, referencia: REF };

    expect(classificarMovimentacoesEvolucao(movimentos, { ...base, periodo: 'mes_atual' }).itens.map(i => i.nome_colete)).toEqual(['Dez26']);
    expect(classificarMovimentacoesEvolucao(movimentos, { ...base, periodo: 'ultimos_3' }).itens.map(i => i.nome_colete)).toEqual(['Dez26', 'Out26']);
    expect(classificarMovimentacoesEvolucao(movimentos, { ...base, periodo: 'ultimos_12' }).itens.map(i => i.nome_colete)).toEqual(['Dez26', 'Out26', 'Jan26']);
    expect(classificarMovimentacoesEvolucao(movimentos, { ...base, periodo: 'todos' }).itens.map(i => i.nome_colete)).toEqual(['Dez26', 'Out26', 'Jan26', 'Nov25']);
    expect(intervaloPeriodoEvolucao('todos', undefined, undefined, REF)).toBeNull();
  });
});