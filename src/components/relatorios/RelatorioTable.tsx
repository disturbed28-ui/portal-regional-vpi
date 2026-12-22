import { IndicadorMetrica } from '@/components/shared/IndicadorMetrica';
import { LEGENDAS_METRICAS, percentualMetrica } from '@/lib/metricasSemaforo';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card } from '@/components/ui/card';
import { DivisaoRelatorio, TotaisRelatorio } from '@/hooks/useRelatorioData';

interface RelatorioTableProps {
  divisoes: DivisaoRelatorio[];
  totais: TotaisRelatorio;
  regionalNome?: string;
}

export const RelatorioTable = ({ divisoes, totais, regionalNome }: RelatorioTableProps) => {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <Table className="min-w-[600px]">
          <TableHeader>
            <TableRow className="bg-muted">
              <TableHead className="font-bold border-r border-border text-muted-foreground">DIVISÕES</TableHead>
              <TableHead className="text-center font-bold border-r border-border text-muted-foreground">Entrada</TableHead>
              <TableHead className="text-center font-bold border-r border-border text-muted-foreground">Saída</TableHead>
              <TableHead className="text-center font-bold border-r border-border text-muted-foreground">Saldo</TableHead>
              <TableHead className="text-center font-bold border-r border-border text-muted-foreground">Total Integ. Anterior</TableHead>
              <TableHead className="text-center font-bold border-r border-border text-muted-foreground">Total Integ. Atual</TableHead>
              <TableHead className="text-center font-bold text-muted-foreground">Devedores / Inadimplência</TableHead>
              <TableHead className="text-center font-bold text-muted-foreground">Crescimento</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {divisoes.map((divisao, index) => (
              <TableRow key={divisao.nome} className={index % 2 === 0 ? 'bg-background' : 'bg-muted/30'}>
                <TableCell className="font-medium border-r border-border">{divisao.nome}</TableCell>
                <TableCell className="text-center border-r border-border">{divisao.entrada}</TableCell>
                <TableCell className="text-center border-r border-border">{divisao.saida}</TableCell>
                <TableCell className="text-center border-r border-border">
                  <span className={divisao.saldo > 0 ? 'text-green-600' : divisao.saldo < 0 ? 'text-red-600' : ''}>
                    {divisao.saldo > 0 ? '+' : ''}{divisao.saldo}
                  </span>
                </TableCell>
                <TableCell className="text-center border-r border-border">{divisao.total_anterior}</TableCell>
                <TableCell className="text-center border-r border-border">{divisao.total_atual}</TableCell>
                <TableCell className="text-center">{divisao.devedores}<IndicadorMetrica tipo="inadimplencia" percentual={percentualMetrica(divisao.devedores, divisao.total_atual)} /></TableCell>
                <TableCell><IndicadorMetrica tipo="crescimento" percentual={percentualMetrica(divisao.total_atual - divisao.total_anterior, divisao.total_anterior)} /></TableCell>
              </TableRow>
            ))}
            <TableRow className="bg-primary/10 font-bold">
              <TableCell className="uppercase border-r border-border">
                {regionalNome || 'TOTAL GERAL'}
              </TableCell>
              <TableCell className="text-center border-r border-border">{totais.entrada}</TableCell>
              <TableCell className="text-center border-r border-border">{totais.saida}</TableCell>
              <TableCell className="text-center border-r border-border">
                <span className={totais.saldo > 0 ? 'text-green-600' : totais.saldo < 0 ? 'text-red-600' : ''}>
                  {totais.saldo > 0 ? '+' : ''}{totais.saldo}
                </span>
              </TableCell>
              <TableCell className="text-center border-r border-border">{totais.total_anterior}</TableCell>
              <TableCell className="text-center border-r border-border">{totais.total_atual}</TableCell>
              <TableCell className="text-center">{totais.devedores}<IndicadorMetrica tipo="inadimplencia" percentual={percentualMetrica(totais.devedores, totais.total_atual)} /></TableCell>
              <TableCell><IndicadorMetrica tipo="crescimento" percentual={percentualMetrica(totais.total_atual - totais.total_anterior, totais.total_anterior)} /></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
      <div className="p-3 space-y-1 text-xs text-muted-foreground"><p>{LEGENDAS_METRICAS.crescimento}</p><p>{LEGENDAS_METRICAS.inadimplencia}</p></div>
    </Card>
  );
};
