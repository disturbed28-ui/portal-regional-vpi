export type TimeEspecial = 'caveira' | 'lobo' | 'ursinho';

const TIMES: Record<TimeEspecial, { rotulo: string; titulo: RegExp }> = {
  caveira: { rotulo: 'Caveira', titulo: /\bCAVEIRAS?\b/ },
  lobo: { rotulo: 'Lobo', titulo: /\bLOBOS?\b/ },
  ursinho: { rotulo: 'Ursinho', titulo: /\b(?:URSINHOS?|URSOS?)\b/ },
};

function normalizarTexto(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

export function normalizarTimeEspecial(valor: unknown): TimeEspecial | null {
  if (typeof valor !== 'string') return null;
  const normalizado = normalizarTexto(valor).toLowerCase();
  if (normalizado === 'urso') return 'ursinho';
  return normalizado === 'caveira' || normalizado === 'lobo' || normalizado === 'ursinho'
    ? normalizado
    : null;
}

export function tituloTemTimeEspecial(titulo: string, timeEspecial: unknown): boolean {
  const time = normalizarTimeEspecial(timeEspecial);
  return time ? TIMES[time].titulo.test(normalizarTexto(titulo)) : false;
}

// A visibilidade dos eventos especiais depende da identificação no título.
// O servidor garante o marcador mesmo quando a IA o reconhece apenas em outro campo.
export function garantirTimeEspecialNoTitulo(titulo: string, timeEspecial: unknown): string {
  const tituloLimpo = titulo.trim();
  const time = normalizarTimeEspecial(timeEspecial);
  if (!tituloLimpo || !time || tituloTemTimeEspecial(tituloLimpo, time)) return tituloLimpo;
  return `${tituloLimpo} - ${TIMES[time].rotulo}`;
}
