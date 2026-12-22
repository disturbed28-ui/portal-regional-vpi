export type Metrica = 'crescimento' | 'inadimplencia' | 'afastamento';
export const LEGENDAS_METRICAS: Record<Metrica, string> = {
  crescimento: '🟢 ≥ 4% Objetivo alcançado • 🟡 > 0% e < 4% 😒 • 🔴 ≤ 0% 🤦🏽‍♂️',
  inadimplencia: '🟢 até 5% Aceitável • 🟡 > 5% até 8% Atenção • 🔴 > 8% Inaceitável',
  afastamento: '🟢 até 4% Aceitável • 🟡 > 4% até 7% Atenção • 🔴 > 7% Inaceitável',
};
export function classificarMetrica(tipo: Metrica, percentual: number | null) {
  if (percentual == null || !Number.isFinite(percentual)) return { cor: 'neutro', emoji: '⚪', legenda: 'Sem base disponível' };
  const cor = tipo === 'crescimento'
    ? (percentual >= 4 ? 'verde' : percentual > 0 ? 'amarelo' : 'vermelho')
    : (percentual <= (tipo === 'inadimplencia' ? 5 : 4) ? 'verde' : percentual <= (tipo === 'inadimplencia' ? 8 : 7) ? 'amarelo' : 'vermelho');
  const legenda = tipo === 'crescimento'
    ? ({ verde: 'Objetivo alcançado', amarelo: '😒', vermelho: '🤦🏽‍♂️' })[cor]
    : ({ verde: 'Aceitável', amarelo: 'Atenção', vermelho: 'Inaceitável' })[cor];
  return { cor, emoji: ({ verde: '🟢', amarelo: '🟡', vermelho: '🔴' })[cor], legenda };
}
export function percentualMetrica(quantidade: number, base: number): number | null {
  return base > 0 ? quantidade * 100 / base : null;
}
export function textoMetrica(tipo: Metrica, percentual: number | null): string {
  const s = classificarMetrica(tipo, percentual);
  return `${s.emoji} ${percentual != null && Number.isFinite(percentual) ? percentual.toFixed(2).replace('.', ',') + '% — ' : ''}${s.legenda}`;
}
