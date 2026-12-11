// @ts-expect-error bun test runtime
import { describe, expect, test } from 'bun:test';
import {
  assinarManifesto, centavosParaValorMp, nivelAcessoPagamentos, interpretarOrder, manifestoWebhook, minutosAteProximaConsulta,
  podeCriarPrimeiraReal, podeGerarPixReal, PRIMEIRA_REAL_CENTAVOS, PRODUCAO_LIBERADA, mesmoAmbiente, resumirErroMp, validarAssinaturaWebhook, valorMpParaCentavos, type OrderMp,
} from './regras.ts';

const esperado = { externalReference: 'PGABC123-1', valorCentavos: 5000 };
const order = (o: Partial<OrderMp> = {}, pg: Record<string, unknown> = {}): OrderMp => ({
  id: 'ORD01JP84C939T20S0P1DN382FQ6K',
  status: 'action_required',
  status_detail: 'waiting_transfer',
  external_reference: 'PGABC123-1',
  total_amount: '50.00',
  transactions: { payments: [{ id: 'PAY01', amount: '50.00', status: 'action_required', status_detail: 'waiting_transfer', ...pg }] },
  ...o,
});
const paga = (o: Partial<OrderMp> = {}, pg: Record<string, unknown> = {}) =>
  order({ status: 'processed', status_detail: 'accredited', total_paid_amount: '50.00', ...o },
    { status: 'processed', status_detail: 'accredited', paid_amount: '50.00', ...pg });

describe('Pagamentos: valores em centavos', () => {
  test('converte sem perder centavos', () => {
    expect(centavosParaValorMp(5000)).toBe('50.00');
    expect(centavosParaValorMp(1999)).toBe('19.99');
    expect(centavosParaValorMp(5)).toBe('0.05');
    expect(valorMpParaCentavos('19.99')).toBe(1999);
    expect(valorMpParaCentavos('19.9')).toBe(1990);
    expect(valorMpParaCentavos('200')).toBe(20000);
    expect(valorMpParaCentavos(0.29)).toBe(29);
  });
  test('valor mal formado não vira número', () => {
    expect(valorMpParaCentavos('19,99')).toBeNull();
    expect(valorMpParaCentavos('')).toBeNull();
    expect(valorMpParaCentavos(undefined)).toBeNull();
    expect(valorMpParaCentavos('1.999')).toBeNull();
  });
});

describe('Pagamentos: confirmação só com crédito comprovado', () => {
  test('a criação da order não confirma o pagamento', () => {
    expect(interpretarOrder(order(), esperado).status).toBe('aguardando');
    expect(interpretarOrder(order({ status: 'created', status_detail: 'created' }), esperado).status).toBe('aguardando');
  });
  test('processed + accredited na order e na transação, com valor integral, confirma', () => {
    const i = interpretarOrder(paga(), esperado);
    expect(i.status).toBe('confirmado');
    expect(i.valorPagoCentavos).toBe(5000);
    expect(i.pagamentoId).toBe('PAY01');
  });
  test('order creditada com transação ainda não creditada não confirma', () => {
    expect(interpretarOrder(paga({}, { status: 'processing', status_detail: 'in_process' }), esperado).status).toBe('processando');
  });
  test('valor pago diferente do cobrado é divergência', () => {
    const i = interpretarOrder(paga({ total_paid_amount: '49.00' }, { paid_amount: '49.00' }), esperado);
    expect(i.status).toBe('divergencia');
    expect(i.motivo).toBe('valor_pago_divergente');
  });
  test('valor total da order diferente do cobrado é divergência', () => {
    expect(interpretarOrder(paga({ total_amount: '5.00' }), esperado).status).toBe('divergencia');
  });
  test('referência externa de outra cobrança é divergência', () => {
    const i = interpretarOrder(paga({ external_reference: 'PGOUTRA-1' }), esperado);
    expect(i.status).toBe('divergencia');
    expect(i.motivo).toBe('referencia_externa_divergente');
  });
});

describe('Pagamentos: demais status da API de Orders', () => {
  const casos: Array<[string, string, string]> = [
    ['processing', 'in_process', 'processando'],
    ['canceled', 'expired', 'expirado'],
    ['failed', 'expired', 'expirado'],
    ['canceled', 'canceled', 'cancelado'],
    ['failed', 'failed', 'rejeitado'],
    ['refunded', 'refunded', 'reembolsado'],
    ['refunded', 'partially_refunded', 'reembolso_parcial'],
    ['expired', 'expired', 'expirado'],
    ['processed', 'partially_refunded', 'reembolso_parcial'],
    ['charged_back', 'in_process', 'divergencia'],
  ];
  for (const [status, detalhe, interno] of casos) {
    test(`${status}/${detalhe} -> ${interno}`, () => {
      expect(interpretarOrder(order({ status, status_detail: detalhe }), esperado).status).toBe(interno as never);
    });
  }
  test('status desconhecido não altera a cobrança', () => {
    expect(interpretarOrder(order({ status: 'algo_novo', status_detail: 'x' }), esperado).status).toBeNull();
  });
});

describe('Pagamentos: assinatura do webhook', () => {
  const segredo = 'segredo-de-teste';
  const dataId = 'ORD01M28P44G5FG8RJPM579EH56FV';
  const requestId = '2066ca19-c6f1-498a-be75-1923005edd06';
  const ts = '1742505638683';

  test('o manifesto usa o id em minúsculas', () => {
    expect(manifestoWebhook(dataId, requestId, ts))
      .toBe(`id:ord01m28p44g5fg8rjpm579eh56fv;request-id:${requestId};ts:${ts};`);
  });
  test('aceita assinatura correta', async () => {
    const v1 = await assinarManifesto(manifestoWebhook(dataId, requestId, ts), segredo);
    expect(await validarAssinaturaWebhook({ xSignature: `ts=${ts},v1=${v1}`, xRequestId: requestId, dataId, segredo })).toBe(true);
  });
  test('rejeita segredo errado, id trocado, request-id trocado e assinatura ausente', async () => {
    const v1 = await assinarManifesto(manifestoWebhook(dataId, requestId, ts), segredo);
    const xSignature = `ts=${ts},v1=${v1}`;
    expect(await validarAssinaturaWebhook({ xSignature, xRequestId: requestId, dataId, segredo: 'outro' })).toBe(false);
    expect(await validarAssinaturaWebhook({ xSignature, xRequestId: requestId, dataId: 'ORD01OUTRAORDEM0000000000000', segredo })).toBe(false);
    expect(await validarAssinaturaWebhook({ xSignature, xRequestId: 'outro-id', dataId, segredo })).toBe(false);
    expect(await validarAssinaturaWebhook({ xSignature: null, xRequestId: requestId, dataId, segredo })).toBe(false);
    expect(await validarAssinaturaWebhook({ xSignature: `ts=${ts},v1=abc`, xRequestId: requestId, dataId, segredo })).toBe(false);
    expect(await validarAssinaturaWebhook({ xSignature, xRequestId: requestId, dataId, segredo: undefined })).toBe(false);
  });
});

describe('Pagamentos: contingência e erros', () => {
  test('intervalo entre consultas cresce e para em 60 minutos', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 30].map(minutosAteProximaConsulta)).toEqual([2, 4, 8, 16, 32, 60, 60, 60]);
  });
  test('resumo de erro não carrega e-mail', () => {
    const texto = resumirErroMp(400, { errors: [{ code: 'invalid_email', message: 'payer fulano@exemplo.com not allowed' }] });
    expect(texto).toContain('HTTP 400');
    expect(texto).not.toContain('fulano@exemplo.com');
  });
});

describe('acesso à integração financeira', () => {
  const VP1 = 'regional-vp1';
  const base = { temTela: true, perfilAtivo: true, regionalDoPerfil: VP1, regionalDaConta: VP1, diretorRegional: true };

  test('Diretor Regional da regional dona da conta vê e gerencia', () => {
    expect(nivelAcessoPagamentos(base)).toEqual({ ver: true, gerenciar: true });
  });
  test('Diretor Regional de outra regional não usa a conta', () => {
    expect(nivelAcessoPagamentos({ ...base, regionalDoPerfil: 'regional-vp2' })).toEqual({ ver: false, gerenciar: false });
  });
  test('administrador de fora da regional (ex.: CMD) não tem acesso', () => {
    expect(nivelAcessoPagamentos({ ...base, regionalDoPerfil: 'regional-cmd', diretorRegional: false })).toEqual({ ver: false, gerenciar: false });
  });
  test('quem é da regional e está na matriz, mas não é Diretor Regional, só vê', () => {
    expect(nivelAcessoPagamentos({ ...base, diretorRegional: false })).toEqual({ ver: true, gerenciar: false });
  });
  test('Diretor Regional fora da matriz ou com perfil inativo não entra', () => {
    expect(nivelAcessoPagamentos({ ...base, temTela: false })).toEqual({ ver: false, gerenciar: false });
    expect(nivelAcessoPagamentos({ ...base, perfilAtivo: false })).toEqual({ ver: false, gerenciar: false });
  });
  test('sem regional dona configurada, ninguém entra', () => {
    expect(nivelAcessoPagamentos({ ...base, regionalDaConta: null, regionalDoPerfil: null })).toEqual({ ver: false, gerenciar: false });
  });
});


describe('preparação de produção', () => {
  const pronto = { gestor: true, liberacaoExpressa: true, autorizada: true, habilitada: true, credenciaisProntas: true };
  test('primeira cobrança é de R$ 1,00 e a implantação foi liberada por autorização expressa', () => {
    expect(PRIMEIRA_REAL_CENTAVOS).toBe(100);
    expect(PRODUCAO_LIBERADA).toBe(true);
  });
  test('credenciais não habilitam dinheiro real sem autorização expressa', () => {
    expect(podeCriarPrimeiraReal({ ...pronto, liberacaoExpressa: false })).toBe(false);
    expect(podeCriarPrimeiraReal({ ...pronto, autorizada: false })).toBe(false);
  });
  test('Bala e demais leitores não podem gerar cobrança real', () => {
    expect(podeCriarPrimeiraReal({ ...pronto, gestor: false })).toBe(false);
  });
  test('Pix real: dono só gera o do próprio pedido da Loja Virtual; Diretor Regional gera qualquer um', () => {
    expect(podeGerarPixReal({ gestor: false, dono: true, modulo: 'loja_virtual' })).toBe(true);
    expect(podeGerarPixReal({ gestor: false, dono: false, modulo: 'loja_virtual' })).toBe(false);
    expect(podeGerarPixReal({ gestor: false, dono: true, modulo: 'validacao_producao' })).toBe(false);
    expect(podeGerarPixReal({ gestor: true, dono: false, modulo: 'validacao_producao' })).toBe(true);
  });
  test('desabilitar novas cobranças bloqueia sua geração', () => {
    expect(podeCriarPrimeiraReal({ ...pronto, habilitada: false })).toBe(false);
    expect(podeCriarPrimeiraReal(pronto)).toBe(true);
  });
  test('pagamento já creditado continua reconhecido com novas cobranças desabilitadas', () => {
    expect(podeCriarPrimeiraReal({ ...pronto, habilitada: false })).toBe(false);
    expect(interpretarOrder(paga(), esperado).status).toBe('confirmado');
  });
  test('não gera cobrança real sem as duas credenciais', () => {
    expect(podeCriarPrimeiraReal({ ...pronto, credenciaisProntas: false })).toBe(false);
  });
  test('avisos de produção nunca alteram testes e vice-versa', () => {
    expect(mesmoAmbiente('teste', 'producao')).toBe(false);
    expect(mesmoAmbiente('producao', 'teste')).toBe(false);
    expect(mesmoAmbiente('producao', 'producao')).toBe(true);
  });
});
