import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatarCentavos, pagamentosAdmin, statusPagamento } from "@/lib/pagamentos";
import { DetalhePagamentoDialog } from "./DetalhePagamentoDialog";
import { FiltrosPagamentosBar } from "./FiltrosPagamentosBar";
import { dataHora, filtrosParaServidor, nomeModulo, useFiltrosPagamentos, type ResumoPagamentos, type TransacaoPagamento } from "./tipos";

interface Pagina { transacoes: TransacaoPagamento[]; total: number; pagina: number; por_pagina: number }

export const TransacoesPagamentos = () => {
  const [filtros, alterar] = useFiltrosPagamentos();
  const [pagina, setPagina] = useState(0);
  const [aberta, setAberta] = useState<string | null>(null);
  const chaveFiltros = JSON.stringify(filtros);

  const opcoes = useQuery({
    queryKey: ["pagamentos-resumo", filtros],
    queryFn: () => pagamentosAdmin<ResumoPagamentos>("resumo", { filtros: filtrosParaServidor(filtros) }),
  });
  const { data, isLoading, error } = useQuery({
    queryKey: ["pagamentos-transacoes", chaveFiltros, pagina],
    queryFn: () => pagamentosAdmin<Pagina>("transacoes", { filtros: filtrosParaServidor(filtros), pagina }),
  });
  const totalPaginas = data ? Math.max(1, Math.ceil(data.total / data.por_pagina)) : 1;

  return (
    <div className="space-y-4">
      <FiltrosPagamentosBar
        filtros={filtros}
        onChange={(p) => { setPagina(0); alterar(p); }}
        divisoes={opcoes.data?.divisoes ?? []}
        modulos={opcoes.data?.modulos ?? []}
      />
      {error && <p className="text-sm text-destructive">{(error as Error).message}</p>}
      {isLoading && <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>}
      {data && data.transacoes.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-10">Nenhuma cobrança encontrada com estes filtros.</p>
      )}
      <ul className="space-y-2">
        {data?.transacoes.map((t) => {
          const s = statusPagamento(t.status);
          return (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => setAberta(t.id)}
                className="w-full text-left rounded-md border border-border/60 p-3 hover:bg-muted/40 transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium break-words">{t.descricao}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.codigo} · {nomeModulo(t.modulo_origem)}{t.divisao?.nome ? ` · ${t.divisao.nome}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">{dataHora(t.created_at)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="font-semibold tabular-nums">{formatarCentavos(t.valor_centavos)}</span>
                    <Badge variant="outline" className={s.classe}>{s.label}</Badge>
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
      {data && data.total > data.por_pagina && (
        <div className="flex items-center justify-between">
          <Button variant="outline" size="sm" disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}>
            <ChevronLeft className="h-4 w-4 mr-1" /> Anterior
          </Button>
          <span className="text-xs text-muted-foreground">Página {pagina + 1} de {totalPaginas} · {data.total} cobranças</span>
          <Button variant="outline" size="sm" disabled={pagina + 1 >= totalPaginas} onClick={() => setPagina((p) => p + 1)}>
            Próxima <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      )}
      <DetalhePagamentoDialog requestId={aberta} onClose={() => setAberta(null)} />
    </div>
  );
};
