// @ts-expect-error bun test runtime
import { describe, expect, it } from 'bun:test';
import * as XLSX from 'xlsx';
import { lerSocorrista, registrarSocorrista, linhasSocorristas } from '../../supabase/functions/_shared/socorristas';
import { listarMudancasIntegrante, parseExcelFile } from './excelParser';
import { consolidarArquivos } from './consolidarArquivos';

describe('Socorristas importados', () => {
  it('aceita Sim da coluna do clube e suas variações de caixa', () => {
    for (const valor of ['Sim', 'SIM', 'sim', ' S ', true, 1]) expect(lerSocorrista({ Socorrista: valor })).toBe(true);
  });
  it('Não e N desmarcam socorrista', () => {
    for (const valor of ['Não', 'NÃO', 'N', false, 0]) expect(lerSocorrista({ Socorrista: valor })).toBe(false);
  });
  it('arquivo sem a coluna preserva o valor existente', () => {
    expect(lerSocorrista({ NomeColete: 'Integrante' })).toBeUndefined();
    expect(lerSocorrista({ Socorrista: '' })).toBeUndefined();
    expect(listarMudancasIntegrante({ socorrista: true }, {} as any).filter(m => m.label === 'Socorrista')).toEqual([]);
  });
  it('conferência mostra alteração Sim → Não', () => {
    expect(listarMudancasIntegrante({ socorrista: true }, { socorrista: false } as any).filter(m => m.label === 'Socorrista'))
      .toEqual([{ label: 'Socorrista', anterior: 'Sim', novo: 'Não' }]);
  });
  it('lista somente socorristas ativos e totaliza por divisão', () => {
    const grupo = { socorristas: 0, nomes_socorristas: [] as string[] };
    registrarSocorrista(grupo, { nome_colete: 'Socorrista ativo', ativo: true, socorrista: true });
    registrarSocorrista(grupo, { nome_colete: 'Desligado', ativo: false, socorrista: true });
    registrarSocorrista(grupo, { nome_colete: 'Não socorrista', ativo: true, socorrista: false });
    expect(grupo).toEqual({ socorristas: 1, nomes_socorristas: ['Socorrista ativo'] });
    expect(linhasSocorristas([{ nome: 'DIVISAO CENTRO - SP', ...grupo }, { nome: 'DIVISAO SUL - SP', nomes_socorristas: [] }]))
      .toEqual([['DIVISAO CENTRO - SP', 'Socorrista ativo', 1], ['DIVISAO SUL - SP', '-', 0]]);
  });
  it('fusão A+B e leitura simples preservam Sim/Não por ID', async () => {
    const original = globalThis.FileReader;
    class Leitor {
      onload?: (event: { target: { result: string } }) => void;
      async readAsBinaryString(file: File) {
        this.onload?.({ target: { result: Array.from(new Uint8Array(await file.arrayBuffer()), b => String.fromCharCode(b)).join('') } });
      }
    }
    Object.defineProperty(globalThis, 'FileReader', { configurable: true, writable: true, value: Leitor });
    const arquivo = (linhas: unknown[][]) => {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(linhas), 'Integrantes');
      return new File([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], 'integrantes.xlsx');
    };
    try {
      const a = arquivo([['REGIONAL VP1 - SP'], ['DIVISAO CENTRO - SP'], [101, 'Teste', '01/01/2020']]);
      const b = arquivo([
        ['ID', 'NomeColete', 'cargo_grau', 'Comando', 'Regional', 'Divisão', 'Socorrista'],
        [101, 'Teste', 'Full (Grau VIII)', 'COMANDO V', 'REGIONAL VP1 - SP', 'DIVISAO CENTRO - SP', 'Sim'],
        [202, 'Teste', 'Full (Grau VIII)', 'COMANDO V', 'REGIONAL VP1 - SP', 'DIVISAO CENTRO - SP', 'Não'],
      ]);
      const esperado = [[101, true], [202, false]];
      expect((await consolidarArquivos(a, b)).registros.map(i => [i.id_integrante, i.socorrista])).toEqual(esperado);
      expect((await parseExcelFile(b)).map(i => [i.id_integrante, i.socorrista])).toEqual(esperado);
    } finally {
      Object.defineProperty(globalThis, 'FileReader', { configurable: true, writable: true, value: original });
    }
  });
});