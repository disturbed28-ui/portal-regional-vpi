// Cliente do Mercado Pago (API de Orders). Só roda no servidor.
import type { Ambiente } from './regras.ts';

const BASE = 'https://api.mercadopago.com';

export function tokenDoAmbiente(ambiente: Ambiente): string | undefined {
  return Deno.env.get(ambiente === 'producao' ? 'MP_PROD_ACCESS_TOKEN' : 'MP_TEST_ACCESS_TOKEN') || undefined;
}

export function segredoWebhookDoAmbiente(ambiente: Ambiente): string | undefined {
  // Espaços ou quebra de linha colados junto com a chave invalidariam toda assinatura.
  return Deno.env.get(ambiente === 'producao' ? 'MP_PROD_WEBHOOK_SECRET' : 'MP_TEST_WEBHOOK_SECRET')?.trim() || undefined;
}

export interface RespostaMp {
  /** 0 = não houve resposta (timeout ou rede). */
  status: number;
  ok: boolean;
  corpo: any;
  falha: 'timeout' | 'rede' | 'credenciais_ausentes' | null;
}

export async function mpFetch(
  ambiente: Ambiente,
  caminho: string,
  opcoes: { method?: 'GET' | 'POST'; body?: unknown; idempotencyKey?: string; timeoutMs?: number } = {},
): Promise<RespostaMp> {
  const token = tokenDoAmbiente(ambiente);
  if (!token) return { status: 0, ok: false, corpo: null, falha: 'credenciais_ausentes' };

  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), opcoes.timeoutMs ?? 12000);
  try {
    const resposta = await fetch(`${BASE}${caminho}`, {
      method: opcoes.method ?? 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(opcoes.idempotencyKey ? { 'X-Idempotency-Key': opcoes.idempotencyKey } : {}),
      },
      ...(opcoes.body !== undefined ? { body: JSON.stringify(opcoes.body) } : {}),
      signal: controle.signal,
    });
    const texto = await resposta.text();
    let corpo: unknown = null;
    try { corpo = texto ? JSON.parse(texto) : null; } catch { corpo = null; }
    return { status: resposta.status, ok: resposta.ok, corpo, falha: null };
  } catch (e) {
    const abortou = (e as Error)?.name === 'AbortError';
    return { status: 0, ok: false, corpo: null, falha: abortou ? 'timeout' : 'rede' };
  } finally {
    clearTimeout(timer);
  }
}

/** Classifica uma resposta sem sucesso em um código tratável pela interface. */
export function codigoDaFalha(r: RespostaMp): string {
  if (r.falha === 'credenciais_ausentes') return 'credenciais_ausentes';
  if (r.falha === 'timeout') return 'timeout';
  if (r.falha === 'rede' || r.status >= 500) return 'indisponivel';
  if (r.status === 401 || r.status === 403) return 'credenciais_invalidas';
  if (r.status === 429) return 'limite';
  return 'recusado';
}

/** Falhas em que repetir com a MESMA chave de idempotência é seguro e esperado. */
export function falhaTemporaria(r: RespostaMp): boolean {
  return r.falha === 'timeout' || r.falha === 'rede' || r.status >= 500 || r.status === 429;
}
