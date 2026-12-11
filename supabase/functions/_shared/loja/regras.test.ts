import { describe, expect, test } from 'bun:test';
import { mensagemLoja, nivelAcessoLoja, pedidoNoEscopo, podeCancelarPendentesEmMassa, type FatosAcessoLoja } from './regras.ts';

const VP1 = 'vp1';
const base: FatosAcessoLoja = {
  perfilAtivo: true, regionalDoPerfil: VP1, regionalDaConta: VP1, integranteDaRegional: true, divisaoDoIntegrante: 'd1',
  temTelaLoja: true, temTelaVendas: false, temTelaDistribuicao: false, temTelaEntregas: false,
  diretorRegional: false, admRegional: false, diretorDivisao: false,
};

describe('acesso à Loja Virtual', () => {
  test('integrante da VP1 compra e não entra na área administrativa', () => {
    expect(nivelAcessoLoja(base)).toMatchObject({ comprar: true, nivel: null, vendas: false, entregar: false });
  });
  test('outra regional não tem acesso, nem como administrador com todas as telas', () => {
    const a = nivelAcessoLoja({ ...base, regionalDoPerfil: 'vp2', temTelaVendas: true, temTelaDistribuicao: true, temTelaEntregas: true, diretorRegional: true, admRegional: true });
    expect(a).toEqual({ daRegional: false, comprar: false, nivel: null, vendas: false, distribuicao: false, entregar: false });
  });
  test('Diretor Regional gerencia e registra entregas', () => {
    expect(nivelAcessoLoja({ ...base, temTelaVendas: true, temTelaDistribuicao: true, diretorRegional: true }))
      .toMatchObject({ nivel: 'gestor', vendas: true, distribuicao: true, entregar: true });
  });
  test('ADM Regional só consulta; entrega fica desligada até a tela ser liberada na matriz', () => {
    const fatos = { ...base, temTelaVendas: true, temTelaDistribuicao: true, admRegional: true };
    expect(nivelAcessoLoja(fatos)).toMatchObject({ nivel: 'regional', entregar: false });
    expect(nivelAcessoLoja({ ...fatos, temTelaEntregas: true }).entregar).toBe(true);
  });
  test('Diretor de Divisão vê só a própria divisão', () => {
    const a = nivelAcessoLoja({ ...base, temTelaVendas: true, temTelaDistribuicao: true, diretorDivisao: true });
    expect(a).toMatchObject({ nivel: 'divisao', entregar: false });
    expect(pedidoNoEscopo(a.nivel, 'd1', 'd1')).toBe(true);
    expect(pedidoNoEscopo(a.nivel, 'd1', 'd2')).toBe(false);
    expect(pedidoNoEscopo(a.nivel, 'd1', null)).toBe(false);
  });
  test('perfil inativo ou sem vínculo de integrante não compra', () => {
    expect(nivelAcessoLoja({ ...base, perfilAtivo: false }).comprar).toBe(false);
    expect(nivelAcessoLoja({ ...base, integranteDaRegional: false }).comprar).toBe(false);
  });
});

describe('cancelamento em massa de pedidos pendentes', () => {
  const agora = Date.parse('2026-12-11T12:00:00Z');
  test('campanha aberta sem prazo vencido não cancela', () => {
    expect(podeCancelarPendentesEmMassa({ status: 'aberta', limite_pagamento_em: null }, agora)).toBe(false);
    expect(podeCancelarPendentesEmMassa({ status: 'aberta', limite_pagamento_em: '2026-12-12T12:00:00Z' }, agora)).toBe(false);
  });
  test('prazo de pagamento vencido ou campanha encerrada permitem', () => {
    expect(podeCancelarPendentesEmMassa({ status: 'aberta', limite_pagamento_em: '2026-12-10T12:00:00Z' }, agora)).toBe(true);
    expect(podeCancelarPendentesEmMassa({ status: 'encerrada', limite_pagamento_em: null }, agora)).toBe(true);
  });
});

test('mensagens do banco viram frases para a tela', () => {
  expect(mensagemLoja('P0001: vendas_reais_nao_liberadas')).toContain('liberação expressa');
  expect(mensagemLoja('erro qualquer')).toBe('Não foi possível concluir a operação.');
});
