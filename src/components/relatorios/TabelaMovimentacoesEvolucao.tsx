import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useHistoricoMovimentacoesCompleto } from '@/hooks/useHistoricoMovimentacoesCompleto';
import { classificarMovimentacoesEvolucao, type PeriodoEvolucao } from '@/lib/movimentacoesEvolucao';

interface TabelaMovimentacoesEvolucaoProps {
  nivelAcesso: 'comando' | 'regional' | 'divisao';
  regionalUsuario?: string;
  divisaoUsuario?: string;
  divisoesRegional: string[];
  visualizacao: string;
  periodo: PeriodoEvolucao;
  dataInicio?: Date;
  dataFim?: Date;
}

const LABELS_PERIODO: Record<PeriodoEvolucao, string> = {
  todos: 'Todo histórico',
  mes_atual: 'Mês atual',
  ultimos_3: 'Últimos 3 meses',
  ultimos_6: 'Últimos 6 meses',
  ultimos_12: 'Últimos 12 meses',
  personalizado: 'Período personalizado',
};

function formatarData(valor: string): string {
  const data = valor.length === 10 ? parseISO(`${valor}T12:00:00`) : parseISO(valor);
  return Number.isFinite(data.getTime()) ? format(data, 'dd/MM/yyyy', { locale: ptBR }) : valor;
}

function formatarDivisao(nome: string): string {
  return (nome || '-').replace(/^DIVISAO\s+/i, 'Divisão ').replace(/^REGIONAL\s+/i, '');
}

export const TabelaMovimentacoesEvolucao = ({
  nivelAcesso,
  regionalUsuario,
  divisaoUsuario,
  divisoesRegional,
  visualizacao,
  periodo,
  dataInicio,
  dataFim,
}: TabelaMovimentacoesEvolucaoProps) => {
  const escopo = useMemo(() => {
    if (nivelAcesso === 'divisao' && divisaoUsuario) return { divisao: divisaoUsuario };
    if (nivelAcesso === 'regional' && regionalUsuario) return { regional: regionalUsuario };
    return {};
  }, [nivelAcesso, regionalUsuario, divisaoUsuario]);

  const { data: historico = [], isLoading } = useHistoricoMovimentacoesCompleto(escopo);

  const resultado = useMemo(
    () =>
      classificarMovimentacoesEvolucao(historico, {
        periodo,
        dataInicio,
        dataFim,
        visualizacao,
        nivelAcesso,
        divisoesRegional,
        regionalUsuario,
      }),
    [historico, periodo, dataInicio, dataFim, visualizacao, nivelAcesso, divisoesRegional, regionalUsuario]
  );

  const descricaoFiltro =
    periodo === 'personalizado' && dataInicio && dataFim
      ? `${format(dataInicio, 'MMM/yy', { locale: ptBR })} até ${format(dataFim, 'MMM/yy', { locale: ptBR })}`
      : LABELS_PERIODO[periodo];

  const descricaoEscopo = visualizacao === 'total' ? 'Total Regional' : formatarDivisao(visualizacao);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle className="text-base sm:text-lg">Entradas e Saídas de Integrantes</CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              {descricaoFiltro} • {descricaoEscopo}
            </CardDescription>
          </div>
          {!isLoading && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <Badge variant="outline" className="border-green-500/40 text-green-600 dark:text-green-400">
                Entradas: {resultado.totalEntradas}
              </Badge>
              <Badge variant="outline" className="border-red-500/40 text-red-600 dark:text-red-400">
                Saídas: {resultado.totalSaidas}
              </Badge>
              <Badge variant="secondary">
                Saldo: {resultado.saldo > 0 ? `+${resultado.saldo}` : resultado.saldo}
              </Badge>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-3 sm:p-0">
        {isLoading ? (
          <p className="text-center text-sm text-muted-foreground py-8">Carregando movimentações...</p>
        ) : resultado.itens.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">
            Nenhuma entrada ou saída registrada no período selecionado.
          </p>
        ) : (
          <>
            {/* Desktop: tabela */}
            <div className="hidden sm:block overflow-x-auto">
              <Table className="text-sm">
                <TableHeader>
                  <TableRow>
                    <TableHead className="whitespace-nowrap">Data</TableHead>
                    <TableHead className="whitespace-nowrap">Tipo</TableHead>
                    <TableHead>Integrante</TableHead>
                    <TableHead>Divisão</TableHead>
                    <TableHead>Motivo / Detalhes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resultado.itens.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="whitespace-nowrap">{formatarData(item.data)}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {item.direcao === 'entrada' ? (
                          <Badge className="bg-green-600 hover:bg-green-600 text-white gap-1">
                            <ArrowDownLeft className="h-3 w-3" /> Entrada
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="gap-1">
                            <ArrowUpRight className="h-3 w-3" /> Saída
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        {item.nome_colete}
                        {item.registro_id > 0 && (
                          <span className="ml-1.5 text-xs text-muted-foreground">#{item.registro_id}</span>
                        )}
                      </TableCell>
                      <TableCell>{formatarDivisao(item.divisao)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        <span className="text-foreground font-medium">{item.motivo}</span>
                        {item.detalhes && item.detalhes !== item.motivo && (
                          <span className="block text-xs">{item.detalhes}</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile: cards compactos */}
            <div className="sm:hidden space-y-2">
              {resultado.itens.map((item) => (
                <div key={item.id} className="rounded-lg border p-3 space-y-1.5 bg-card">
                  <div className="flex items-center justify-between gap-2">
                    {item.direcao === 'entrada' ? (
                      <Badge className="bg-green-600 hover:bg-green-600 text-white text-[11px] gap-1">
                        <ArrowDownLeft className="h-3 w-3" /> Entrada
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="text-[11px] gap-1">
                        <ArrowUpRight className="h-3 w-3" /> Saída
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground">{formatarData(item.data)}</span>
                  </div>
                  <div className="font-medium text-sm">
                    {item.nome_colete}
                    {item.registro_id > 0 && (
                      <span className="ml-1.5 text-xs text-muted-foreground">#{item.registro_id}</span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">{formatarDivisao(item.divisao)}</div>
                  <div className="text-xs">
                    <span className="font-medium">{item.motivo}</span>
                    {item.detalhes && item.detalhes !== item.motivo && (
                      <span className="block text-muted-foreground mt-0.5">{item.detalhes}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};