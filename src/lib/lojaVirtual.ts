// Interface da Loja Virtual por campanhas para as telas. Toda leitura e escrita
// passa pela função de servidor "loja-virtual"; o preço nunca sai do navegador.
import { chamarPagamentos } from "./pagamentos";
import { ROTA_LOJA } from "./lojaRegras";

export * from "./lojaRegras";

export const loja = <T,>(acao: string, extra: Record<string, unknown> = {}) =>
  chamarPagamentos<T>("loja-virtual", { acao, ...extra });

const CHAVE_RETORNO_LOGIN = "vp1_retorno_login";
const VALIDADE_RETORNO_MS = 15 * 60 * 1000;

/** Guarda a página da loja aberta sem sessão, para voltar a ela depois do login. */
export function guardarRetornoLogin(caminho: string) {
  localStorage.setItem(CHAVE_RETORNO_LOGIN, JSON.stringify({ caminho, em: Date.now() }));
}

/** Lê (uma única vez) para onde voltar depois do login; só aceita páginas da loja. */
export function consumirRetornoLogin(): string | null {
  const bruto = localStorage.getItem(CHAVE_RETORNO_LOGIN);
  if (!bruto) return null;
  localStorage.removeItem(CHAVE_RETORNO_LOGIN);
  try {
    const { caminho, em } = JSON.parse(bruto) as { caminho?: string; em?: number };
    if (typeof caminho !== "string" || !caminho.startsWith(ROTA_LOJA) || Date.now() - (em ?? 0) > VALIDADE_RETORNO_MS) return null;
    return caminho;
  } catch {
    return null;
  }
}
