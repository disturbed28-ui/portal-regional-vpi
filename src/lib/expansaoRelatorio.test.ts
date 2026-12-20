// @ts-expect-error bun test runtime
import { describe, it, expect } from 'bun:test';
import { fichaExpansaoNoPeriodo, linhaExpansaoRelatorio, diaLocalExpansao } from '../../supabase/functions/_shared/expansao-relatorio';

const lelis = {
  nome_colete: 'Lelis', telefone: '12999990000', status: 'desistente_reportado', data_recebimento: '2026-12-02',
  created_at: '2026-12-02T19:28:32Z', enviado_em: '2026-12-02T19:28:50Z', contato_em: '2026-12-16',
  baixa_em: '2026-12-17T13:14:41Z', reportado_em: '2026-12-17T13:15:01Z', baixa_observacao: 'Sem interesse', divisoes: { nome: 'DIVISAO X' },
};

describe('Expansão no relatório do comando', () => {
  it('ficha encerrada entra no período em que teve desistência e reporte, mesmo recebida antes', () => {
    expect(fichaExpansaoNoPeriodo(lelis, '2026-12-11', '2026-12-20')).toBe(true);
    expect(fichaExpansaoNoPeriodo(lelis, '2026-12-21', '2026-12-31')).toBe(false);
  });
  it('ficha ainda não reportada continua aparecendo em qualquer período', () => {
    expect(fichaExpansaoNoPeriodo({ ...lelis, status: 'enviado', baixa_em: null, reportado_em: null }, '2027-01-01', '2027-01-10')).toBe(true);
    expect(fichaExpansaoNoPeriodo({ ...lelis, status: 'efetivado', reportado_em: null }, '2027-01-01', '2027-01-10')).toBe(true);
  });
  it('a linha traz as datas de recebimento, cadastro, envio, contato, resultado e reporte', () => {
    expect(linhaExpansaoRelatorio(lelis)).toEqual(['Lelis', '12999990000', 'DIVISAO X', '02/12/2026', '02/12/2026', '02/12/2026', '16/12/2026', 'Desistente', '17/12/2026', '17/12/2026', 'Sem interesse']);
  });
  it('datas gravadas à noite usam o dia de São Paulo', () => {
    expect(diaLocalExpansao('2026-12-02T01:30:00Z')).toBe('2026-12-01');
  });
});
