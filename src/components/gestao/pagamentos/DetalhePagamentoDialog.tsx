import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { formatarCentavos, pagamentoEmAberto, pagamentosAdmin, statusPagamento } from "@/lib/pagamentos";
import { EventosPagamentoLista } from "./EventosPagamentoLista";
import { dataHora, nomeModulo, type DetalhePagamento } from "./tipos";

const Linha = ({ rotulo, valor }: { rotulo: string; valor: React.ReactNode }) => (
  <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 text-sm">
    <span className="text-muted-foreground">{rotulo}</span>
    <span className="font-medium break-all text-right">{valor ?? "—"}</span>
  </div>
);

export const useDetalhePagamento = (requestId: string | null) =>
  useQuery({
    queryKey: ["pagamentos-detalhe", requestId],
    queryFn: () => pagamentosAdmin<DetalhePagamento>("detalhe", { request_id: requestId }),
    enabled: !!requestId,
    refetchInterval: (q) => (pagamentoEmAberto(q.state.data?.cobranca.status ?? "") ? 8000 : false),
  });

export const DetalhePagamentoConteudo = ({ detalhe }: { detalhe: DetalhePagamento }) => {
  const c = detalhe.cobranca;
  const status = statusPagamento(c.status);
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xl font-semibold">{formatarCentavos(c.valor_centavos)}</span>
          <Badge variant="outline" className={status.classe}>{status.label}</Badge>
        </div>
        <Linha rotulo="Ambiente" valor={c.ambiente === "teste" ? "Teste" : "Produção"} />
        <Linha rotulo="Módulo de origem" valor={nomeModulo(c.modulo_origem)} />
        <Linha rotulo="Solicitante" valor={c.solicitante} />
        <Linha rotulo="Divisão" valor={c.divisao?.nome} />
        <Linha rotulo="Criada em" valor={dataHora(c.created_at)} />
        <Linha rotulo="Confirmada em" valor={dataHora(c.confirmado_em)} />
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-semibold">Identificadores no Mercado Pago</h4>
        {detalhe.tentativas.length === 0 && <p className="text-sm text-muted-foreground">Nenhum Pix foi gerado ainda.</p>}
        {detalhe.tentativas.map((t) => (
          <div key={t.id} className="rounded-md border border-border/60 p-3 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Tentativa {t.numero}</span>
              {t.ativa && <Badge variant="outline" className="text-[10px]">atual</Badge>}
            </div>
            <Linha rotulo="Order" valor={t.mp_order_id} />
            <Linha rotulo="Transação" valor={t.mp_payment_id} />
            <Linha rotulo="Referência externa" valor={t.external_reference} />
            <Linha rotulo="Status no Mercado Pago" valor={t.mp_status ? `${t.mp_status} / ${t.mp_status_detail ?? "—"}` : null} />
            <Linha rotulo="Validade" valor={dataHora(t.expira_em)} />
            <Linha rotulo="Valor confirmado" valor={formatarCentavos(t.valor_confirmado_centavos)} />
            <Linha rotulo="Tarifa" valor={t.tarifa_centavos == null ? "Não informada" : formatarCentavos(t.tarifa_centavos)} />
            <Linha rotulo="Última consulta" valor={dataHora(t.ultima_consulta_em)} />
            {t.erro && <p className="text-xs text-amber-600 dark:text-amber-400 break-words">{t.erro}</p>}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <h4 className="text-sm font-semibold">Histórico de eventos</h4>
        <EventosPagamentoLista eventos={detalhe.eventos} />
      </div>
    </div>
  );
};

export const DetalhePagamentoDialog = ({ requestId, onClose }: { requestId: string | null; onClose: () => void }) => {
  const { data, isLoading, error } = useDetalhePagamento(requestId);
  return (
    <Dialog open={!!requestId} onOpenChange={(aberto) => !aberto && onClose()}>
      <DialogContent className="w-[98vw] max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Cobrança {data?.cobranca.codigo ?? ""}</DialogTitle>
          <DialogDescription className="break-words">{data?.cobranca.descricao ?? "Carregando…"}</DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-destructive">{(error as Error).message}</p>}
        {isLoading && <Skeleton className="h-40" />}
        {data && <DetalhePagamentoConteudo detalhe={data} />}
      </DialogContent>
    </Dialog>
  );
};
