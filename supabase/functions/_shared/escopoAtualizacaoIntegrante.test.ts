import { describe, expect, test } from 'bun:test';
import { podeAtualizarIntegrante } from './escopoAtualizacaoIntegrante.ts';

const vp1 = { tipo: 'regional' as const, regional_id: 'vp1', divisao_id: null };
const origem = { regional_id: 'vp2', divisao_id: 'tremembe' };
const destino = { regional_id: 'vp1', divisao_id: 'extremo-sul-sjc' };

describe('transferência de entrada por carga', () => {
  test('VP1 recebe Mathias da VP2 para Extremo Sul SJC', () => {
    expect(podeAtualizarIntegrante(vp1, origem, destino)).toBe(true);
  });
  test('VP1 não altera integrante que permanece na VP2', () => {
    expect(podeAtualizarIntegrante(vp1, origem, origem)).toBe(false);
  });
  test('destino não resolvido não libera integrante externo', () => {
    expect(podeAtualizarIntegrante(vp1, origem, { regional_id: null, divisao_id: null })).toBe(false);
  });
  test('cadastro de origem inexistente não libera atualização', () => {
    expect(podeAtualizarIntegrante(vp1, undefined, destino)).toBe(false);
  });
  test('responsável divisional recebe apenas na própria divisão', () => {
    const divisao = { tipo: 'divisao' as const, ...destino };
    expect(podeAtualizarIntegrante(divisao, origem, destino)).toBe(true);
    expect(podeAtualizarIntegrante(divisao, origem, { ...destino, divisao_id: 'centro-sjc' })).toBe(false);
  });
  test('operações já autorizadas pela origem permanecem disponíveis', () => {
    expect(podeAtualizarIntegrante(vp1, destino, origem)).toBe(true);
  });
});