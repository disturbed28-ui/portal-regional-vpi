// @ts-expect-error bun test runtime
import { describe, expect, test } from 'bun:test';
import {
  garantirTimeEspecialNoTitulo,
  normalizarTimeEspecial,
  tituloTemTimeEspecial,
} from './eventoTimeEspecial.ts';

describe('Agenda: restrição dos times especiais no título', () => {
  test('Caveira identificado na revisão fica explícito no evento salvo', () => {
    expect(garantirTimeEspecialNoTitulo('VP1 - Pub Insano - Regional', 'caveira'))
      .toBe('VP1 - Pub Insano - Regional - Caveira');
  });

  test('Caveiras já presente não é duplicado', () => {
    const titulo = 'VP1 - Confraternização dos Caveiras';
    expect(garantirTimeEspecialNoTitulo(titulo, 'CAVEIRA')).toBe(titulo);
    expect(tituloTemTimeEspecial(titulo, 'caveira')).toBe(true);
  });

  test('Lobo e Ursinho recebem seus marcadores de restrição', () => {
    expect(garantirTimeEspecialNoTitulo('VP2 - Reunião - Regional', 'lobo'))
      .toBe('VP2 - Reunião - Regional - Lobo');
    expect(garantirTimeEspecialNoTitulo('VP3 - Reunião - Regional', 'urso'))
      .toBe('VP3 - Reunião - Regional - Ursinho');
  });

  test('evento regional sem time especial não ganha restrição', () => {
    const titulo = 'VP1 - Pub Insano - Regional';
    expect(garantirTimeEspecialNoTitulo(titulo, null)).toBe(titulo);
    expect(garantirTimeEspecialNoTitulo(titulo, 'nenhum')).toBe(titulo);
  });

  test('valores inválidos não são tratados como time especial', () => {
    expect(normalizarTimeEspecial('qualquer')).toBeNull();
    expect(normalizarTimeEspecial(undefined)).toBeNull();
  });
});
