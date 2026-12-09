// Interface da Central de Pagamentos para as telas do portal. Qualquer módulo
// futuro (vendas, inscrições) usa `gerarPix` e `consultarPagamento` com o id da
// solicitação criada no servidor — o valor nunca sai do navegador.
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

import type { CobrancaPix } from "./pagamentosRegras";

export * from "./pagamentosRegras";

/** Chama uma função de pagamentos e devolve a mensagem em português em caso de erro. */
export async function chamarPagamentos<T>(funcao: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(funcao, { body });
  if (error) {
    let mensagem = "Não foi possível falar com a central de pagamentos.";
    if (error instanceof FunctionsHttpError) {
      try {
        const corpo = await error.context.json();
        if (typeof corpo?.error === "string") mensagem = corpo.error;
      } catch { /* resposta sem corpo legível */ }
    }
    throw new Error(mensagem);
  }
  return data as T;
}

export const gerarPix = (requestId: string) =>
  chamarPagamentos<CobrancaPix>("create-pix-payment", { request_id: requestId });

export const consultarPagamento = (requestId: string) =>
  chamarPagamentos<CobrancaPix>("check-payment-status", { request_id: requestId });

export const pagamentosAdmin = <T,>(acao: string, extra: Record<string, unknown> = {}) =>
  chamarPagamentos<T>("payments-admin", { acao, ...extra });
