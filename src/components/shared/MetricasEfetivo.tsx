import { useMetricasEfetivo } from '@/hooks/useMetricasEfetivo';
import { percentualMetrica } from '@/lib/metricasSemaforo';
import { IndicadorMetrica } from './IndicadorMetrica';
export function MetricasEfetivo({ regionalId, divisaoId, enabled = true, somente }: { regionalId?: string; divisaoId?: string; enabled?: boolean; somente?: 'inadimplencia' | 'afastamento' }) {
  const { data, isLoading, isError } = useMetricasEfetivo({ regionalId, divisaoId }, enabled);
  if (!enabled) return null;
  return <section aria-label="Indicadores do efetivo" className="rounded-lg border border-border bg-card p-3 space-y-3">
    <h3 className="font-semibold text-sm">Indicadores do efetivo atual</h3>
    {isError ? <p className="text-sm text-destructive">Não foi possível consultar os indicadores.</p> : isLoading ? <p className="text-sm text-muted-foreground">Consultando indicadores...</p> : data && <>
      {somente !== 'afastamento' && <div><h4 className="text-sm">Inadimplência — {data.devedores} de {data.total} integrantes ativos</h4><IndicadorMetrica tipo="inadimplencia" percentual={percentualMetrica(data.devedores, data.total)} mostrarLegenda /></div>}
      {somente !== 'inadimplencia' && <div><h4 className="text-sm">Afastamento — {data.afastados} de {data.total} integrantes ativos</h4><IndicadorMetrica tipo="afastamento" percentual={percentualMetrica(data.afastados, data.total)} mostrarLegenda /></div>}
      <p className="text-xs text-muted-foreground">Fotografia atual do efetivo no escopo consultado; pessoas contadas uma única vez.</p>
    </>}
  </section>;
}
