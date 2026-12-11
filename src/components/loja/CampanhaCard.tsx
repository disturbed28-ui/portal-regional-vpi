import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { GaleriaProduto } from "./GaleriaProduto";
import { PedidoDialog } from "./PedidoDialog";
import { ProgressoLote } from "./ProgressoLote";
import { formatarCentavos } from "@/lib/pagamentos";
import { aceitaPedidos, dataHoraBr, MENSAGEM_LOTE, situacaoCampanha, type CampanhaLoja } from "@/lib/lojaVirtual";

interface Props {
  campanha: CampanhaLoja;
  eu: { nome_colete: string; divisao: string | null };
  destacada?: boolean;
}

/** Campanha na visão do integrante: fotos, preço, progresso do lote e pedido. */
export const CampanhaCard = ({ campanha, eu, destacada = false }: Props) => {
  const [pedindo, setPedindo] = useState(false);
  const p = campanha.produto;
  const aberta = aceitaPedidos(campanha);
  const caracteristicas = [p?.modelo && `Modelo ${p.modelo.toLowerCase()}`, p?.cor && `Cor ${p.cor.toLowerCase()}`, p?.tamanho && `Tamanho ${p.tamanho.toLowerCase()}`].filter(Boolean);

  return (
    <Card id={`campanha-${campanha.codigo}`} className={destacada ? "border-primary ring-1 ring-primary" : "border-border/60"}>
      <CardContent className="space-y-4 p-4">
        {campanha.ambiente === "teste" && (
          <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-700 dark:text-amber-400">
            CAMPANHA DE TESTE — NENHUM PAGAMENTO REAL. Visível só para o Diretor Regional.
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-[minmax(0,240px)_1fr]">
          <GaleriaProduto imagens={campanha.imagens} nome={p?.nome ?? campanha.nome} />
          <div className="min-w-0 space-y-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="text-lg font-semibold leading-tight">{p?.nome ?? campanha.nome}</h2>
                <Badge variant="outline">{situacaoCampanha(campanha)}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{campanha.nome}</p>
            </div>
            {(campanha.descricao || p?.descricao) && (
              <p className="whitespace-pre-line text-sm text-muted-foreground">{[p?.descricao, campanha.descricao].filter(Boolean).join("\n")}</p>
            )}
            {caracteristicas.length > 0 && <p className="text-sm">{caracteristicas.join(" · ")}</p>}
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">Preço unitário</p>
                <p className="text-2xl font-semibold">{formatarCentavos(campanha.preco_centavos)}</p>
              </div>
              <p className="text-sm text-muted-foreground">Lote mínimo de fabricação: <span className="font-medium text-foreground">{campanha.lote_minimo} unidades</span></p>
            </div>
          </div>
        </div>

        <div className="space-y-2 rounded-md border border-border bg-muted/30 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Compra coletiva por lote</p>
          <ProgressoLote progresso={campanha.progresso} />
          <p className="text-xs text-muted-foreground">{MENSAGEM_LOTE}</p>
        </div>

        {(campanha.limite_pedidos_em || campanha.limite_pagamento_em || campanha.encerramento_previsto_em) && (
          <dl className="grid gap-1 text-sm sm:grid-cols-2">
            {campanha.encerramento_previsto_em && <div><dt className="text-xs text-muted-foreground">Encerramento previsto</dt><dd>{dataHoraBr(campanha.encerramento_previsto_em)}</dd></div>}
            {campanha.limite_pedidos_em && <div><dt className="text-xs text-muted-foreground">Novos pedidos até</dt><dd>{dataHoraBr(campanha.limite_pedidos_em)}</dd></div>}
            {campanha.limite_pagamento_em && <div><dt className="text-xs text-muted-foreground">Pagamentos até</dt><dd>{dataHoraBr(campanha.limite_pagamento_em)}</dd></div>}
          </dl>
        )}

        {aberta ? (
          <Button className="h-11 w-full sm:w-auto" onClick={() => setPedindo(true)}>
            <ShoppingBag className="mr-2 h-4 w-4" /> Fazer pedido
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">Esta campanha não está recebendo novos pedidos.</p>
        )}
        <p className="text-xs text-muted-foreground">Pagamento exclusivamente via Pix. Entrega presencial, sem data prevista até a confirmação do fabricante.</p>
      </CardContent>
      <PedidoDialog campanha={campanha} eu={eu} aberto={pedindo} onFechar={() => setPedindo(false)} />
    </Card>
  );
};
