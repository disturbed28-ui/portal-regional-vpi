import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatarCentavos } from "@/lib/pagamentos";
import { avisoCancelamento, avisoPrazoPagamento, dataHoraBr, linkPedido, loja } from "@/lib/lojaVirtual";

export interface LojaAlertaDetalhes {
  order_id: string;
  codigo: string;
  produto: string;
  campanha: string;
  quantidade: number;
  valor_total_centavos: number;
  limite_pagamento_em: string | null;
  tipo: "pendente" | "cancelado";
  cancelado_motivo: string | null;
}

/** Aviso individual da Loja Virtual dentro da caixa de pendências da página inicial. */
export const LojaAlertaCard = ({ detalhes: d }: { detalhes: LojaAlertaDetalhes }) => {
  const navigate = useNavigate();
  const ciente = useMutation({
    mutationFn: () => loja("ciente_cancelamento", { order_id: d.order_id }),
    onSuccess: () => Object.keys(localStorage).filter((k) => k.startsWith("pendencias_")).forEach((k) => localStorage.removeItem(k)),
  });
  const cancelado = d.tipo === "cancelado";

  return (
    <Card className="bg-background/50 border-amber-300 dark:border-amber-700">
      <CardContent className="p-4 space-y-3">
        <p className="text-sm font-semibold">{cancelado ? "PEDIDO CANCELADO — LOJA VIRTUAL" : "PAGAMENTO PENDENTE — LOJA VIRTUAL"}</p>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <div><dt className="text-muted-foreground">Produto</dt><dd className="font-medium break-words">{d.produto}</dd></div>
          <div><dt className="text-muted-foreground">Pedido</dt><dd className="font-medium">{d.codigo}</dd></div>
          <div><dt className="text-muted-foreground">Quantidade</dt><dd className="font-medium">{d.quantidade}</dd></div>
          <div><dt className="text-muted-foreground">{cancelado ? "Valor do pedido" : "Valor pendente"}</dt><dd className="font-medium">{formatarCentavos(d.valor_total_centavos)}</dd></div>
          {!cancelado && d.limite_pagamento_em && (
            <div className="col-span-2"><dt className="text-muted-foreground">Prazo final de pagamento</dt><dd className="font-medium">{dataHoraBr(d.limite_pagamento_em)}</dd></div>
          )}
        </dl>
        <p className="text-sm break-words">
          {cancelado
            ? d.cancelado_motivo && !d.cancelado_motivo.startsWith("Ausência") ? `Seu pedido ${d.codigo} foi cancelado. ${d.cancelado_motivo}` : avisoCancelamento(d.codigo)
            : avisoPrazoPagamento(d.produto, d.limite_pagamento_em)}
        </p>
        {ciente.isSuccess ? (
          <p className="text-xs text-muted-foreground">Aviso reconhecido. Ele sai da lista na próxima atualização.</p>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button size="sm" variant="outline" className="flex-1" onClick={() => navigate(linkPedido(d.order_id))}>
              <ArrowRight className="h-4 w-4 mr-2" />
              {cancelado ? "Ver pedido" : "Abrir pedido e pagar"}
            </Button>
            {cancelado && (
              <Button size="sm" className="flex-1" onClick={() => ciente.mutate()} disabled={ciente.isPending}>Estou ciente</Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
