// Regras puras da Central de Pagamentos (sem rede e sem banco), usadas pelas
// funções de servidor e pelos testes.

export const STATUS_INTERNOS = [
  'aguardando', 'processando', 'confirmado', 'expirado', 'cancelado', 'rejeitado',
  'reembolsado', 'reembolso_parcial', 'divergencia', 'erro_integracao',
] as const;
export type StatusInterno = typeof STATUS_INTERNOS[number];

export type Ambiente = 'teste' | 'producao';

/** Trava de implantação: só muda após autorização expressa, nunca por cadastro de chaves. */
export const PRODUCAO_LIBERADA = true;

/** Validade de cada QR Code Pix (o Mercado Pago aceita de 30 minutos a 30 dias). */
export const VALIDADE_PIX_MINUTOS = 30;

/** Intervalo mínimo entre duas consultas da mesma cobrança ao Mercado Pago. */
export const INTERVALO_MINIMO_CONSULTA_SEGUNDOS = 10;

export const MAX_TENTATIVAS_CONSULTA = 40;
export const MAX_TENTATIVAS_WEBHOOK = 8;

/** 1234 -> "12.34" (o Mercado Pago recebe o valor como texto com duas casas). */
export function centavosParaValorMp(centavos: number): string {
  if (!Number.isInteger(centavos) || centavos < 0) throw new Error('valor_invalido');
  const reais = Math.floor(centavos / 100);
  const resto = centavos % 100;
  return `${reais}.${String(resto).padStart(2, '0')}`;
}

/** "12.34" | "12.3" | "12" | 12.34 -> 1234; qualquer outra coisa -> null. */
export function valorMpParaCentavos(valor: unknown): number | null {
  if (valor === null || valor === undefined) return null;
  const texto = typeof valor === 'number' ? String(valor) : typeof valor === 'string' ? valor.trim() : '';
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(texto);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}

export interface OrderMp {
  id?: string;
  status?: string;
  status_detail?: string;
  external_reference?: string;
  total_amount?: unknown;
  total_paid_amount?: unknown;
  transactions?: {
    payments?: Array<{
      id?: string;
      amount?: unknown;
      paid_amount?: unknown;
      status?: string;
      status_detail?: string;
      date_of_expiration?: string;
      payment_method?: {
        id?: string;
        type?: string;
        ticket_url?: string;
        qr_code?: string;
        qr_code_base64?: string;
      };
    }>;
  };
}

export interface Interpretacao {
  /** null = estado desconhecido: não mexe na cobrança. */
  status: StatusInterno | null;
  motivo: string | null;
  mpStatus: string | null;
  mpStatusDetail: string | null;
  pagamentoId: string | null;
  pagamentoStatus: string | null;
  pagamentoStatusDetail: string | null;
  valorPagoCentavos: number | null;
}

/**
 * Traduz uma order consultada no Mercado Pago para o status interno.
 * Só é "confirmado" com order processed/accredited, transação processed/accredited,
 * referência externa igual à nossa e valor pago exatamente igual ao cobrado.
 */
export function interpretarOrder(
  order: OrderMp,
  esperado: { externalReference: string; valorCentavos: number },
): Interpretacao {
  const pagamento = order.transactions?.payments?.[0];
  const base: Interpretacao = {
    status: null,
    motivo: null,
    mpStatus: order.status ?? null,
    mpStatusDetail: order.status_detail ?? null,
    pagamentoId: pagamento?.id ?? null,
    pagamentoStatus: pagamento?.status ?? null,
    pagamentoStatusDetail: pagamento?.status_detail ?? null,
    valorPagoCentavos: null,
  };

  if (order.external_reference !== esperado.externalReference) {
    return { ...base, status: 'divergencia', motivo: 'referencia_externa_divergente' };
  }
  if (valorMpParaCentavos(order.total_amount) !== esperado.valorCentavos) {
    return { ...base, status: 'divergencia', motivo: 'valor_cobrado_divergente' };
  }

  const detalhe = order.status_detail;
  switch (order.status) {
    case 'processed': {
      if (detalhe === 'partially_refunded') return { ...base, status: 'reembolso_parcial' };
      if (detalhe !== 'accredited') return { ...base, status: 'processando', motivo: 'detalhe_nao_creditado' };
      if (!pagamento || pagamento.status !== 'processed' || pagamento.status_detail !== 'accredited') {
        return { ...base, status: 'processando', motivo: 'transacao_nao_creditada' };
      }
      // Pix tem valor fixo: quando a consulta não traz o campo de valor pago,
      // vale o valor da própria transação creditada.
      const pago = valorMpParaCentavos(pagamento.paid_amount ?? order.total_paid_amount ?? pagamento.amount);
      if (pago !== esperado.valorCentavos) {
        return { ...base, status: 'divergencia', motivo: 'valor_pago_divergente', valorPagoCentavos: pago };
      }
      return { ...base, status: 'confirmado', valorPagoCentavos: pago };
    }
    case 'refunded':
      return { ...base, status: detalhe === 'partially_refunded' ? 'reembolso_parcial' : 'reembolsado' };
    case 'expired':
      return { ...base, status: 'expirado' };
    case 'processing':
      return { ...base, status: 'processando' };
    case 'created':
    case 'action_required':
      return { ...base, status: 'aguardando' };
    case 'canceled':
      return { ...base, status: detalhe === 'expired' ? 'expirado' : 'cancelado' };
    case 'failed':
      return { ...base, status: detalhe === 'expired' ? 'expirado' : 'rejeitado' };
    case 'charged_back':
      return { ...base, status: 'divergencia', motivo: 'contestacao' };
    default:
      return { ...base, motivo: 'status_desconhecido' };
  }
}

const hex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');

function iguaisEmTempoConstante(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Texto assinado pelo Mercado Pago: id (minúsculo), x-request-id e ts. */
export function manifestoWebhook(dataId: string, requestId: string, ts: string): string {
  return `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`;
}

export async function assinarManifesto(manifesto: string, segredo: string): Promise<string> {
  const enc = new TextEncoder();
  const chave = await crypto.subtle.importKey('raw', enc.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', chave, enc.encode(manifesto)));
}

/** Valida o cabeçalho x-signature ("ts=...,v1=...") com HMAC-SHA256. */
export async function validarAssinaturaWebhook(p: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
  segredo: string | undefined | null;
}): Promise<boolean> {
  if (!p.xSignature || !p.xRequestId || !p.dataId || !p.segredo) return false;
  let ts = '';
  let v1 = '';
  for (const parte of p.xSignature.split(',')) {
    const [k, v] = parte.split('=').map((s) => s?.trim());
    if (k === 'ts') ts = v ?? '';
    if (k === 'v1') v1 = v ?? '';
  }
  if (!/^\d{6,20}$/.test(ts) || !/^[0-9a-f]{64}$/i.test(v1)) return false;
  const esperado = await assinarManifesto(manifestoWebhook(p.dataId, p.xRequestId, ts), p.segredo);
  return iguaisEmTempoConstante(esperado, v1.toLowerCase());
}

/** Espera progressiva entre consultas: 1, 2, 4, 8, 16, 32 e depois 60 minutos. */
export function minutosAteProximaConsulta(tentativasFeitas: number): number {
  return Math.min(60, 2 ** Math.max(0, Math.min(tentativasFeitas, 10)));
}

/** Identificador de uma order do Mercado Pago (vai para a URL da consulta). */
export const ORDER_ID_VALIDO = /^ORD[0-9A-Z]{10,40}$/i;

/** Mensagem curta e segura a partir de um erro do Mercado Pago (sem dados pessoais). */
export function resumirErroMp(status: number, corpo: unknown): string {
  let texto = '';
  if (corpo && typeof corpo === 'object') {
    const c = corpo as Record<string, unknown>;
    const erros = Array.isArray(c.errors) ? c.errors as Array<Record<string, unknown>> : [];
    const primeiro = erros[0];
    texto = String(primeiro?.code ?? c.code ?? c.error ?? '') + ' ' + String(primeiro?.message ?? c.message ?? '');
  }
  texto = texto.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]').replace(/\s+/g, ' ').trim();
  return `HTTP ${status}${texto ? ` - ${texto.slice(0, 220)}` : ''}`;
}

/** Mensagem em português para quem está na tela. */
export function mensagemAmigavel(codigo: string): string {
  switch (codigo) {
    case 'credenciais_ausentes': return 'A chave do Mercado Pago ainda não foi cadastrada para este ambiente.';
    case 'credenciais_invalidas': return 'O Mercado Pago recusou a chave cadastrada. Confira a credencial do ambiente.';
    case 'timeout': return 'O Mercado Pago demorou para responder. Tente novamente em instantes; nenhuma cobrança duplicada será gerada.';
    case 'indisponivel': return 'O Mercado Pago está indisponível no momento. Tente novamente em instantes.';
    case 'limite': return 'Muitas solicitações ao Mercado Pago. Aguarde um pouco e tente novamente.';
    case 'producao_bloqueada': return 'Pagamentos reais ainda não estão habilitados nesta etapa.';
    case 'recusado': return 'O Mercado Pago não aceitou a criação desta cobrança. Veja o detalhe nos logs de integração.';
    default: return 'Não foi possível concluir a operação de pagamento.';
  }
}

export interface FatosAcessoPagamentos {
  /** Está expressamente na matriz de permissões da tela de pagamentos. */
  temTela: boolean;
  perfilAtivo: boolean;
  regionalDoPerfil: string | null;
  /** Regional dona da conta do Mercado Pago. */
  regionalDaConta: string | null;
  diretorRegional: boolean;
}

/**
 * A integração financeira pertence a uma única regional. Só quem é dessa
 * regional (e está na matriz) vê a área; só o Diretor Regional dela configura
 * e gera cobranças administrativas. Administrador de sistema não é exceção.
 */
export function nivelAcessoPagamentos(f: FatosAcessoPagamentos): { ver: boolean; gerenciar: boolean } {
  const daRegional = !!f.regionalDaConta && f.regionalDoPerfil === f.regionalDaConta;
  const ver = f.temTela && f.perfilAtivo && daRegional;
  return { ver, gerenciar: ver && f.diretorRegional };
}

/** Controle apenas da criação; confirmação e reembolso nunca dependem desta trava. */
export function podeCriarPrimeiraReal(f: {
  gestor: boolean; liberacaoExpressa: boolean; autorizada: boolean;
  habilitada: boolean; credenciaisProntas: boolean;
}): boolean {
  return f.gestor && f.liberacaoExpressa && f.autorizada && f.habilitada && f.credenciaisProntas;
}
/**
 * Quem pode pedir o Pix de uma cobrança real: o Diretor Regional (gestor) ou,
 * só nos pedidos da Loja Virtual, o próprio dono do pedido.
 */
export function podeGerarPixReal(f: { gestor: boolean; dono: boolean; modulo: string }): boolean {
  return f.gestor || (f.dono && f.modulo === 'loja_virtual');
}
export const PRIMEIRA_REAL_CENTAVOS = 100;
export const ORIGEM_PRIMEIRA_REAL = 'primeira_cobranca_real';
/** Nunca aplicar aviso de um ambiente à cobrança de outro. */
export const mesmoAmbiente = (aviso: Ambiente, cobranca: Ambiente) => aviso === cobranca;
