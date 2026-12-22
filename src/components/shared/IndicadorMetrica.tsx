import { LEGENDAS_METRICAS, textoMetrica, type Metrica } from '@/lib/metricasSemaforo';
export function IndicadorMetrica({ tipo, percentual, mostrarLegenda = false }: { tipo: Metrica; percentual: number | null; mostrarLegenda?: boolean }) {
  return <div className="space-y-1 text-sm break-words" role="status">
    <p className="font-medium">{textoMetrica(tipo, percentual)}</p>
    {mostrarLegenda && <p className="text-xs text-muted-foreground">{LEGENDAS_METRICAS[tipo]}</p>}
  </div>;
}
