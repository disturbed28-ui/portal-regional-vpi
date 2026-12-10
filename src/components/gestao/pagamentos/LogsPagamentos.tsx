import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { pagamentosAdmin } from "@/lib/pagamentos";
import { EventosPagamentoLista } from "./EventosPagamentoLista";
import { dataHora, useFiltrosPagamentos, type EventoPagamento } from "./tipos";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Aviso {
  id: string; mp_order_id: string; acao: string | null; ambiente: string; recebido_em: string;
  status: string; tentativas: number; processado_em: string | null; erro: string | null;
}

const STATUS_AVISO: Record<string, string> = {
  pendente: "Pendente", processado: "Processado", falha: "Falha (será repetido)", ignorado: "Ignorado",
};

export const LogsPagamentos = () => {
  const [filtros, alterar] = useFiltrosPagamentos();
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["pagamentos-logs", filtros.ambiente],
    queryFn: () => pagamentosAdmin<{ eventos: EventoPagamento[]; avisos: Aviso[] }>("logs", { ambiente: filtros.ambiente }),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <Select value={filtros.ambiente} onValueChange={(v) => alterar({ ambiente: v === "producao" ? "producao" : "teste" })}>
          <SelectTrigger aria-label="Ambiente dos avisos" className="w-full sm:w-64"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="teste">Teste — sem dinheiro real</SelectItem><SelectItem value="producao">Produção — dinheiro real</SelectItem></SelectContent>
        </Select>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`} /> Atualizar
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{(error as Error).message}</p>}
      {isLoading && <Skeleton className="h-48" />}
      {data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border-border/50">
            <CardHeader className="pb-3"><CardTitle className="text-base">Avisos recebidos do Mercado Pago</CardTitle></CardHeader>
            <CardContent>
              {data.avisos.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">Nenhum aviso recebido ainda.</p>
              ) : (
                <ul className="space-y-2">
                  {data.avisos.map((a) => (
                    <li key={a.id} className="rounded-md border border-border/60 p-3 text-sm space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium">{a.acao ?? "Sem ação informada"}</span>
                        <Badge variant="outline" className="text-[10px]">{STATUS_AVISO[a.status] ?? a.status}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground break-all">{a.mp_order_id}</p>
                      <p className="text-xs text-muted-foreground">
                        {dataHora(a.recebido_em)} · {a.ambiente === "teste" ? "Teste" : "Produção"} · {a.tentativas} tentativa(s)
                      </p>
                      {a.erro && <p className="text-xs text-amber-600 dark:text-amber-400 break-words">{a.erro}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          <Card className="border-border/50">
            <CardHeader className="pb-3"><CardTitle className="text-base">Eventos das cobranças</CardTitle></CardHeader>
            <CardContent><EventosPagamentoLista eventos={data.eventos} /></CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
