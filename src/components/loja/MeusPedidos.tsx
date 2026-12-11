import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Loader2, QrCode } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CobrancaPixCard } from "@/components/pagamentos/CobrancaPixCard";
import { GaleriaProduto } from "./GaleriaProduto";
import { ProgressoLote } from "./ProgressoLote";
import { toast } from "@/hooks/use-toast";
import { formatarCentavos, gerarPix, type CobrancaPix } from "@/lib/pagamentos";
import {
  aceitaPagamento, avisoCancelamento, avisoPrazoPagamento, dataHoraBr, loja, SITUACAO_PEDIDO, statusLogisticoPedido,
  type CampanhaLoja, type MeuPedido,
} from "@/lib/lojaVirtual";

interface Resposta { pedidos: MeuPedido[]; campanhas: CampanhaLoja[] }

const PedidoItem = ({ pedido, campanha, abertoInicial }: { pedido: MeuPedido; campanha: CampanhaLoja; abertoInicial: boolean }) => {
  const qc = useQueryClient();
  const ref = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(abertoInicial);
  const [cobranca, setCobranca] = useState<CobrancaPix | null>(null);
  const produto = campanha.produto?.nome ?? campanha.nome;
  const financeiro = SITUACAO_PEDIDO[pedido.situacao];
  const logistico = statusLogisticoPedido(pedido, campanha);
  const podePagar = pedido.situacao === "aguardando" && aceitaPagamento(campanha);

  useEffect(() => {
    if (abertoInicial) ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [abertoInicial]);

  const pagar = useMutation({
    mutationFn: () => gerarPix(pedido.payment_request_id),
    onSuccess: setCobranca,
    onError: (e: Error) => toast({ title: "Não foi possível gerar o Pix", description: e.message, variant: "destructive" }),
  });
  const ciente = useMutation({
    mutationFn: () => loja("ciente_cancelamento", { order_id: pedido.id }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["loja"] });
      Object.keys(localStorage).filter((k) => k.startsWith("pendencias_")).forEach((k) => localStorage.removeItem(k));
    },
  });

  return (
    <Card ref={ref} id={`pedido-${pedido.id}`} className={abertoInicial ? "border-primary ring-1 ring-primary" : "border-border/60"}>
      <CardContent className="space-y-3 p-4">
        <div className="flex gap-3">
          <GaleriaProduto imagens={campanha.imagens} nome={produto} compacta />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
              <p className="font-semibold leading-tight">{produto}</p>
              <Badge variant="outline" className={financeiro.classe}>{financeiro.label}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">Pedido {pedido.codigo} · {campanha.nome}</p>
            <p className="text-sm">{pedido.quantidade} × {formatarCentavos(pedido.preco_unitario_centavos)} = <span className="font-semibold">{formatarCentavos(pedido.valor_total_centavos)}</span></p>
          </div>
        </div>

        {pedido.situacao === "aguardando" && (
          <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
            {podePagar ? avisoPrazoPagamento(produto, campanha.limite_pagamento_em) : "O prazo de pagamento desta campanha terminou. Procure o Diretor Regional."}
          </p>
        )}
        {pedido.situacao === "cancelado" && (
          <div className="space-y-2 rounded-md border border-border bg-muted/40 p-3 text-sm">
            <p>{pedido.cancelado_motivo?.startsWith("Ausência") ? avisoCancelamento(pedido.codigo) : `Seu pedido ${pedido.codigo} foi cancelado. ${pedido.cancelado_motivo ?? ""}`}</p>
            {!pedido.cancelamento_ciente_em && (
              <Button size="sm" variant="outline" onClick={() => ciente.mutate()} disabled={ciente.isPending}>Estou ciente</Button>
            )}
          </div>
        )}
        {pedido.situacao === "divergencia" && (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm">Este pedido está em análise financeira com o Diretor Regional.</p>
        )}

        {podePagar && !cobranca && (
          <Button className="h-11 w-full sm:w-auto" onClick={() => pagar.mutate()} disabled={pagar.isPending}>
            {pagar.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <QrCode className="mr-2 h-4 w-4" />}
            Pagar com Pix
          </Button>
        )}
        {cobranca && <CobrancaPixCard cobrancaInicial={cobranca} onMudanca={(c) => c.status !== "aguardando" && qc.invalidateQueries({ queryKey: ["loja"] })} />}

        <button type="button" onClick={() => setAberto((a) => !a)} aria-expanded={aberto} className="flex w-full items-center justify-between rounded-md py-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          Detalhes do pedido
          <ChevronDown className={`h-4 w-4 transition-transform ${aberto ? "rotate-180" : ""}`} />
        </button>
        {aberto && (
          <div className="space-y-3 border-t border-border pt-3">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <div><dt className="text-xs text-muted-foreground">Data da solicitação</dt><dd>{dataHoraBr(pedido.created_at)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Divisão na compra</dt><dd>{pedido.divisao_texto ?? "—"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Status financeiro</dt><dd>{financeiro.label}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Fabricação e entrega</dt><dd>{logistico ?? "Disponível após a confirmação do pagamento"}</dd></div>
              {pedido.pago_em && <div><dt className="text-xs text-muted-foreground">Pagamento confirmado em</dt><dd>{dataHoraBr(pedido.pago_em)}</dd></div>}
              {pedido.situacao === "pago" && pedido.no_lote && <div><dt className="text-xs text-muted-foreground">Entregue</dt><dd>{pedido.entregue} de {pedido.quantidade}</dd></div>}
            </dl>
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Progresso do lote</p>
              <ProgressoLote progresso={campanha.progresso} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

/** Histórico de pedidos do integrante autenticado, com pagamento pendente retomável. */
export const MeusPedidos = ({ pedidoDestacado }: { pedidoDestacado: string | null }) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ["loja", "meus-pedidos"],
    queryFn: () => loja<Resposta>("meus_pedidos"),
  });

  if (isLoading) return <p className="py-8 text-center text-sm text-muted-foreground">Carregando seus pedidos…</p>;
  if (error) return <p role="alert" className="py-8 text-center text-sm text-destructive">{(error as Error).message}</p>;
  if (!data?.pedidos.length) {
    return (
      <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">Você ainda não fez nenhum pedido.</CardContent></Card>
    );
  }
  const campanhas = new Map(data.campanhas.map((c) => [c.id, c]));
  return (
    <div className="space-y-3">
      {data.pedidos.map((p) => {
        const campanha = campanhas.get(p.campaign_id);
        return campanha ? <PedidoItem key={p.id} pedido={p} campanha={campanha} abertoInicial={p.id === pedidoDestacado} /> : null;
      })}
    </div>
  );
};
