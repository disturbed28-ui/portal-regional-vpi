import type { EscopoResolvido } from './escopo-grau.ts';

export interface HierarquiaIntegrante {
  divisao_id: string | null;
  regional_id: string | null;
}

export function hierarquiaNoEscopo(escopo: EscopoResolvido, hierarquia?: HierarquiaIntegrante): boolean {
  if (escopo.tipo === 'comando') return true;
  if (!hierarquia) return false;
  return escopo.tipo === 'regional'
    ? Boolean(hierarquia.regional_id && hierarquia.regional_id === escopo.regional_id)
    : Boolean(hierarquia.divisao_id && hierarquia.divisao_id === escopo.divisao_id);
}

// The destination must be resolved from the organizational catalog by the server.
// Existing source-side operations remain available; incoming loads gain destination-side access.
export function podeAtualizarIntegrante(
  escopo: EscopoResolvido,
  origem: HierarquiaIntegrante | undefined,
  destino: HierarquiaIntegrante | undefined,
): boolean {
  if (!origem) return false;
  return hierarquiaNoEscopo(escopo, origem) || hierarquiaNoEscopo(escopo, destino);
}