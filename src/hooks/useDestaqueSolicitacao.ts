import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

/** Lê ?solicitacao=<id> do link do WhatsApp e rola até o cartão correspondente. */
export function useDestaqueSolicitacao(idsCarregados: string[]) {
  const [searchParams] = useSearchParams();
  const alvo = searchParams.get("solicitacao");
  const presente = !!alvo && idsCarregados.includes(alvo);
  useEffect(() => {
    if (!presente || !alvo) return;
    document.getElementById(`solicitacao-${alvo}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [presente, alvo]);
  return presente ? alvo : null;
}
