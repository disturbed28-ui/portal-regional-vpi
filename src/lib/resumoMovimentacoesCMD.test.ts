// @ts-expect-error bun test runtime
import { describe, it, expect } from 'bun:test';
import { lerMovimentacoesCMD } from '../../supabase/functions/_shared/movimentacoes-cmd';
import { unirMovimentosMensaisCMD, totaisEfetivosRegionalCMD, filtrarMovimentosMesCMD, removerAutomaticosDeOutraDivisaoCMD } from '../../supabase/functions/_shared/resumo-movimentacoes-cmd';

describe('entradas mensais CMD Centro e Extremo Norte SJC', () => {
  const novos = [
    { id: 'minero', registro_id: 468630, nome_colete: 'Minero', divisao_texto: 'DIVISAO SAO JOSE DOS CAMPOS CENTRO - SP', created_at: '2026-10-21T10:33:45.422Z' },
    { id: 'helom', registro_id: 469971, nome_colete: 'Helom', divisao_texto: 'DIVISAO SAO JOSE DOS CAMPOS EXTREMO NORTE - SP', created_at: '2026-10-26T11:34:52.297Z' },
  ];
  const db = { from(tabela: string) {
    const query: any = {};
    for (const metodo of ['select', 'eq', 'gte', 'lte', 'order', 'in', 'or']) query[metodo] = () => query;
    query.range = async () => ({ data: tabela === 'integrantes_portal' ? novos : [], error: null });
    return query;
  } };
  for (const [divisao, nome] of [['DIVISAO SAO JOSE DOS CAMPOS CENTRO - SP', 'Minero'], ['DIVISAO SAO JOSE DOS CAMPOS EXTREMO NORTE - SP', 'Helom']]) {
    it(`detecta ${nome} mesmo sem relatório enviado pela divisão`, async () => {
      const movimentos = await lerMovimentacoesCMD(db, { divisao, dataInicio: new Date('2026-10-01T03:00:00Z'), dataFim: new Date('2026-11-01T02:59:59.999Z'), incluirAfastamentos: true });
      expect(movimentos.entradas.map(m => m.nome_colete)).toEqual([nome]);
    });
  }
  it('Helom preenchido à mão com outra data não duplica a entrada da carga', () => {
    const manual = { nome_colete: 'Helom', integrante_id: '', data_entrada: '2026-10-22', motivo_entrada: 'Novo', possui_moto: true };
    const detectado = { nome_colete: 'Helom', integrante_id: 'helom', data_entrada: '2026-10-26', motivo_entrada: 'Novo' };
    expect(unirMovimentosMensaisCMD([manual, manual], [detectado], 'data_entrada')).toEqual([manual]);
  });
  it('preserva dois retornos realmente diferentes no mesmo mês', () => {
    expect(unirMovimentosMensaisCMD([], [{ integrante_id: 'a', nome_colete: 'A', data_entrada: '2026-10-02', motivo_entrada: 'Retorno' }, { integrante_id: 'a', nome_colete: 'A', data_entrada: '2026-10-20', motivo_entrada: 'Retorno' }], 'data_entrada')).toHaveLength(2);
  });
  it('Caçapava para Caçapava dois gera saldo zero sem baixa regional', () => {
    const divisoes = [
      { entradas: [], saidas: [{ nome_colete: 'A', transferencia_interna: true }] },
      { entradas: [{ nome_colete: 'A', transferencia_interna: true }], saidas: [] },
    ];
    expect(totaisEfetivosRegionalCMD(divisoes)).toEqual({ entradas: 0, saidas: 0, saldo: 0 });
    expect(divisoes[0].saidas).toHaveLength(1);
    expect(divisoes[1].entradas).toHaveLength(1);
  });
  it('Painkiller transferido em 28/09 não é saída de outubro mesmo salvo no relatório de outubro', () => {
    const salvo = { nome_colete: 'Painkiller', data_saida: '2026-09-28', motivo_codigo: 'transferido' };
    expect(filtrarMovimentosMesCMD([salvo], 'data_saida', 2026, 10)).toEqual([]);
    expect(filtrarMovimentosMesCMD([salvo], 'data_saida', 2026, 9)).toEqual([salvo]);
  });
  it('preserva o desligamento de Júlio em outubro e lançamentos manuais ainda sem data', () => {
    const julio = { nome_colete: 'Júlio', data_saida: '2026-10-21' };
    const manual = { nome_colete: 'Outro' };
    expect(filtrarMovimentosMesCMD([julio, manual], 'data_saida', 2026, 10)).toEqual([julio, manual]);
  });
  it('transferência para outra regional é saída efetiva na origem e entrada no destino', () => {
    expect(totaisEfetivosRegionalCMD([{ entradas: [], saidas: [{ transferencia_interna: false }] }])).toEqual({ entradas: 0, saidas: 1, saldo: -1 });
    expect(totaisEfetivosRegionalCMD([{ entradas: [{ transferencia_interna: false }], saidas: [] }])).toEqual({ entradas: 1, saidas: 0, saldo: 1 });
  });
  it('saída manual do Júlio com data corrigida não duplica quando a carga detecta depois', () => {
    const manual = { nome_colete: 'Júlio', data_saida: '2026-10-20', motivo_codigo: 'DESLIGAMENTO', justificativa: 'Corrigido pelo diretor' };
    const automatico = { integrante_id: 'julio', nome_colete: 'Julio', data_saida: '2026-10-21', motivo_codigo: 'INATIVACAO', justificativa: 'Inativado', _chave_dedup: 'manual_julio' };
    const resultado = unirMovimentosMensaisCMD([manual], [automatico], 'data_saida');
    expect(resultado).toHaveLength(1);
    expect(resultado[0].data_saida).toBe('2026-10-20');
    expect(resultado[0].justificativa).toBe('Corrigido pelo diretor');
  });
  it('afastamento e retorno de afastamento não são perda ou ganho de efetivo regional', () => {
    expect(totaisEfetivosRegionalCMD([{ entradas: [{ tipo_movimentacao: 'RETORNO_AFASTAMENTO' }], saidas: [{ motivo_codigo: 'AFASTAMENTO' }] }])).toEqual({ entradas: 0, saidas: 0, saldo: 0 });
  });
  it('transferência manual de Painkiller entre Caçapava e Caçapava II não vira baixa regional sem flag', () => {
    const saida = { integrante_id: 'painkiller', nome_colete: 'Painkiller', data_saida: '2026-09-28', motivo_codigo: 'transferido' };
    const entrada = { integrante_id: 'painkiller', nome_colete: 'Painkiller', data_entrada: '2026-09-28', motivo_entrada: 'Transferido' };
    const divisoes = [{ entradas: [], saidas: [saida] }, { entradas: [entrada], saidas: [] }];
    expect(totaisEfetivosRegionalCMD(divisoes)).toEqual({ entradas: 0, saidas: 0, saldo: 0 });
    expect(divisoes[0].saidas).toEqual([saida]);
    expect(divisoes[1].entradas).toEqual([entrada]);
  });
  it('suspensão indevidamente representada como inativação não reduz efetivo regional', () => {
    expect(totaisEfetivosRegionalCMD([{ entradas: [], saidas: [{ motivo_codigo: 'INATIVACAO', motivo_inativacao: 'afastado' }] }])).toEqual({ entradas: 0, saidas: 0, saldo: 0 });
  });
  it('retorno de suspensão não aumenta efetivo regional e desligamento de afastado é baixa real', () => {
    expect(totaisEfetivosRegionalCMD([{ entradas: [{ motivo_entrada: 'Retorno de suspensão' }], saidas: [{ motivo_codigo: 'INATIVACAO', motivo_inativacao: 'desligado' }] }])).toEqual({ entradas: 0, saidas: 1, saldo: -1 });
  });
  it('captura desligamento manual de Júlio mesmo sem delta automático', async () => {
    const rows: Record<string, any[]> = {
      integrantes_portal: [{ id: 'julio', registro_id: 187453, nome_colete: 'Júlio', divisao_texto: 'DIVISAO SAO JOSE DOS CAMPOS EXTREMO NORTE - SP', created_at: '2025-10-30T00:00:00Z' }],
      integrantes_historico: [{ id: 'saida', integrante_id: 'julio', dados_anteriores: { ativo: true }, dados_novos: { ativo: false }, created_at: '2026-10-21T10:33:45Z', observacao: 'Solicitou desligamento' }],
    };
    const db = { from(tabela: string) {
      let data = rows[tabela] || [];
      const q: any = {};
      q.select = q.order = () => q;
      q.in = (campo: string, valores: unknown[]) => { data = data.filter(x => valores.includes(x[campo])); return q; };
      q.eq = (campo: string, valor: unknown) => { data = data.filter(x => x[campo] === valor); return q; };
      q.gte = (campo: string, valor: string) => { data = data.filter(x => x[campo] >= valor); return q; };
      q.lte = (campo: string, valor: string) => { data = data.filter(x => x[campo] <= valor); return q; };
      q.range = async (a: number, b: number) => ({ data: data.slice(a, b + 1), error: null });
      return q;
    } };
    const movimentos = await lerMovimentacoesCMD(db, { divisao: 'DIVISAO SAO JOSE DOS CAMPOS EXTREMO NORTE - SP', dataInicio: new Date('2026-10-01T03:00:00Z'), dataFim: new Date('2026-11-01T02:59:59.999Z') });
    expect(movimentos.saidas.map(m => m.nome_colete)).toEqual(['Júlio']);
    expect(movimentos.saidas[0].data_movimentacao).toBe('2026-10-21T10:33:45Z');
    expect(movimentos.entradas).toHaveLength(0);
  });
  it('Pereira reativado e com afastamento encerrado no mesmo retorno aparece uma única vez, como reativação', () => {
    const reativacao = { integrante_id: 'pereira', nome_colete: 'Pereira', data_entrada: '2026-12-02', motivo_entrada: 'Retorno', tipo_movimentacao: 'REATIVACAO', _chave_dedup: 'manual_1' };
    const retorno = { integrante_id: null, nome_colete: 'Pereira', data_entrada: '2026-12-02', motivo_entrada: 'Retorno', tipo_movimentacao: 'RETORNO_AFASTAMENTO', _chave_dedup: 'retorno_1' };
    expect(unirMovimentosMensaisCMD([reativacao, reativacao], [reativacao, retorno], 'data_entrada')).toEqual([reativacao]);
    expect(unirMovimentosMensaisCMD([], [retorno, reativacao], 'data_entrada')).toEqual([reativacao]);
    expect(totaisEfetivosRegionalCMD([{ entradas: unirMovimentosMensaisCMD([], [retorno, reativacao], 'data_entrada'), saidas: [] }]).entradas).toBe(1);
  });
  it('Albano lançado à mão como saída por afastamento e afastado no sistema aparece uma única vez e não é baixa regional', () => {
    const manual = { integrante_id: '', nome_colete: 'Albano ', data_saida: '2026-12-08', motivo_codigo: 'confirmar', justificativa: 'Afastamento por motivos financeiros e familiares' };
    const sistema = { integrante_id: null, nome_colete: 'Albano', data_saida: '2026-12-04', motivo_codigo: 'AFASTAMENTO', justificativa: 'Afastamento', tipo_movimentacao: 'AFASTAMENTO', _chave_dedup: 'afastamento_1' };
    const salvoAutomatico = { integrante_id: '', nome_colete: 'Albano', data_saida: '2026-12-04', motivo_codigo: 'afastado', justificativa: 'Afastamento', tipo_movimentacao: 'AFASTAMENTO', _chave_dedup: 'afastamento_1' };
    const resultado = unirMovimentosMensaisCMD([salvoAutomatico, manual], [sistema], 'data_saida');
    expect(resultado).toHaveLength(1);
    expect(resultado[0].justificativa).toBe('Afastamento por motivos financeiros e familiares');
    expect(totaisEfetivosRegionalCMD([{ entradas: [], saidas: resultado }])).toEqual({ entradas: 0, saidas: 0, saldo: 0 });
  });
  it('saída manual por desligamento não é confundida com o afastamento do mesmo integrante', () => {
    const manual = { nome_colete: 'Albano', data_saida: '2026-12-20', motivo_codigo: 'saiu', justificativa: 'Pediu desligamento' };
    const sistema = { nome_colete: 'Albano', data_saida: '2026-12-04', motivo_codigo: 'AFASTAMENTO', tipo_movimentacao: 'AFASTAMENTO', _chave_dedup: 'afastamento_1' };
    expect(unirMovimentosMensaisCMD([manual], [sistema], 'data_saida')).toHaveLength(2);
  });
  it('Cainan e Vargas, da SJC Leste, salvos por engano no relatório da Regional não aparecem na Regional', () => {
    const cainan = { nome_colete: 'Cainan', _chave_dedup: 'novo_cainan' };
    const vargas = { nome_colete: 'Vargas', _chave_dedup: 'novo_vargas' };
    const digitado = { nome_colete: 'Outro' };
    const antigo = { nome_colete: 'Antigo', _chave_dedup: 'novo_antigo' };
    const leste = new Set(['novo_cainan', 'novo_vargas']);
    expect(removerAutomaticosDeOutraDivisaoCMD([cainan, vargas, digitado, antigo], new Set<string>(), [leste])).toEqual([digitado, antigo]);
    expect(removerAutomaticosDeOutraDivisaoCMD([cainan, vargas], leste, [new Set<string>()])).toEqual([cainan, vargas]);
  });
});
