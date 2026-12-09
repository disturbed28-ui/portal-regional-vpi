import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatarCentavos, pagamentosAdmin } from "@/lib/pagamentos";
import { FiltrosPagamentosBar } from "./FiltrosPagamentosBar";
import { filtrosParaServidor, useFiltrosPagamentos, type ResumoPagamentos } from "./tipos";

const Indicador = ({ titulo, valor, nota, destaque }: { titulo: string; valor: string; nota?: string; destaque?: boolean }) => (
  <Card className={destaque ? "border-destructive/50" : "border-border/50"}>
    <CardContent className="p-4">
      <p className="text-xs text-muted-foreground">{titulo}</p>
      <p className={`text-xl font-semibold tabular-nums ${destaque ? "text-destructive" : ""}`}>{valor}</p>
      {nota && <p className="text-[11px] text-muted-foreground mt-1">{nota}</p>}
    </CardContent>
  </Card>
);

export const VisaoGeralPagamentos = () => {
  const [filtros, alterar] = useFiltrosPagamentos();
  const { data, isLoading, error } = useQuery({
    queryKey: ["pagamentos-resumo", filtros],
    queryFn: () => pagamentosAdmin<ResumoPagamentos>("resumo", { filtros: filtrosParaServidor(filtros) }),
  });
  const r = data?.resumo;

  return (
    <div className="space-y-4">
      <FiltrosPagamentosBar filtros={filtros} onChange={alterar} divisoes={data?.divisoes ?? []} modulos={data?.modulos ?? []} />
      {error && <p className="text-sm text-destructive">{(error as Error).message}</p>}
      {isLoading || !r ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Indicador titulo="Total de cobranças" valor={String(r.total_cobrancas)} />
          <Indicador titulo="Pagamentos confirmados" valor={String(r.confirmados)} />
          <Indicador titulo="Valor bruto recebido" valor={formatarCentavos(r.bruto_centavos)} />
          <Indicador
            titulo="Tarifas identificadas"
            valor={r.confirmados_com_tarifa ? formatarCentavos(r.tarifas_centavos) : "Não disponível"}
            nota={r.confirmados ? `Informadas pelo Mercado Pago em ${r.confirmados_com_tarifa} de ${r.confirmados} pagamentos` : "Sem estimativas: só o que o Mercado Pago informar"}
          />
          <Indicador
            titulo="Valor líquido"
            valor={r.confirmados_com_liquido ? formatarCentavos(r.liquido_centavos) : "Não disponível"}
            nota={r.confirmados ? `Disponível em ${r.confirmados_com_liquido} de ${r.confirmados} pagamentos` : undefined}
          />
          <Indicador titulo="Valor pendente" valor={formatarCentavos(r.pendente_centavos)} nota={`${r.pendentes} cobrança(s) em aberto`} />
          <Indicador titulo="Pagamentos com divergência" valor={String(r.divergencias)} destaque={r.divergencias > 0} />
        </div>
      )}
    </div>
  );
};
