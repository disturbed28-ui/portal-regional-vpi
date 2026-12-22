// @ts-expect-error bun test runtime
import { describe, expect, test } from 'bun:test';
import { classificarMetrica, percentualMetrica } from './metricasSemaforo';
describe('Faixas oficiais de Marcelo', () => {
  test('crescimento verde a partir de 4%', () => { expect(classificarMetrica('crescimento', 4).cor).toBe('verde'); expect(classificarMetrica('crescimento', 6).legenda).toBe('Objetivo alcançado'); });
  test('crescimento positivo abaixo de 4% amarelo, sem arredondar', () => { for (const p of [0.001, 0.01, 3.99, 3.999]) expect(classificarMetrica('crescimento', p).cor).toBe('amarelo'); });
  test('crescimento zero ou negativo vermelho', () => { for (const p of [0, -0.01, -4]) expect(classificarMetrica('crescimento', p).cor).toBe('vermelho'); });
  test('inadimplência até 5% aceitável', () => { for (const p of [0, 5]) expect(classificarMetrica('inadimplencia', p).legenda).toBe('Aceitável'); });
  test('inadimplência acima de 5% até 8% atenção', () => { for (const p of [5.001, 8]) expect(classificarMetrica('inadimplencia', p).legenda).toBe('Atenção'); });
  test('inadimplência acima de 8% inaceitável', () => { expect(classificarMetrica('inadimplencia', 8.001).legenda).toBe('Inaceitável'); });
  test('afastamento até 4% aceitável', () => { for (const p of [0, 4]) expect(classificarMetrica('afastamento', p).legenda).toBe('Aceitável'); });
  test('afastamento acima de 4% até 7% atenção', () => { for (const p of [4.001, 7]) expect(classificarMetrica('afastamento', p).legenda).toBe('Atenção'); });
  test('afastamento acima de 7% inaceitável', () => { expect(classificarMetrica('afastamento', 7.001).legenda).toBe('Inaceitável'); });
  test('7 de 100 fica exatamente no limite amarelo de afastamento', () => { expect(percentualMetrica(7, 100)).toBe(7); expect(classificarMetrica('afastamento', percentualMetrica(7, 100)).cor).toBe('amarelo'); });
  test('sem base não representa sucesso', () => { expect(percentualMetrica(0, 0)).toBeNull(); expect(classificarMetrica('crescimento', null).cor).toBe('neutro'); });
});
