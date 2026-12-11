import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CobrancaPixCard } from "@/components/pagamentos/CobrancaPixCard";
import { ProgressoLote } from "./ProgressoLote";
import { formatarCentavos, gerarPix, type CobrancaPix } from "@/lib/pagamentos";
import { loja, MENSAGEM_LOTE, QUANTIDADE_MAXIMA, type CampanhaLoja } from "@/lib/lojaVirtual";

interface Props {
  campanha: CampanhaLoja;
  eu: { nome_colete: string; divisao: string | null };
  aberto: boolean;
  onFechar: () => void;
}

interface Criado { codigo: string; cobranca: CobrancaPix | null; erroPix: string | null }

/** Pedido de uma campanha: o integrante informa só a quantidade; o valor é calculado e conferido no servidor. */
export const PedidoDialog = ({ campanha, eu, aberto, onFechar }: Props) => {
  const qc = useQueryClient();
  const [quantidade, setQuantidade] = useState(1);
  // Uma chave por abertura: clique repetido devolve o mesmo pedido, sem duplicar.
  const [chave, setChave] = useState(() => crypto.randomUUID());
  const [criado, setCriado] = useState<Criado | null>(null);
  const produto = campanha.produto?.nome ?? campanha.nome;
  const ajustar = (n: number) => setQuantidade(Math.min(QUANTIDADE_MAXIMA, Math.max(1, Math.trunc(n) || 1)));

  const criar = useMutation({
    mutationFn: async (): Promise<Criado> => {
      const pedido = await loja<{ codigo: string; payment_request_id: string }>("criar_pedido", { campaign_id: campanha.id, quantidade, chave });
      try {
        return { codigo: pedido.codigo, cobranca: await gerarPix(pedido.payment_request_id), erroPix: null };
      } catch (e) {
        return { codigo: pedido.codigo, cobranca: null, erroPix: (e as Error).message };
      }
    },
    onSuccess: (r) => {
      setCriado(r);
      qc.invalidateQueries({ queryKey: ["loja"] });
    },
  });

  const fechar = () => {
    if (criar.isPending) return;
    onFechar();
    if (criado) {
      setCriado(null);
      setQuantidade(1);
      setChave(crypto.randomUUID());
      criar.reset();
    }
  };

  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && fechar()}>
      <DialogContent className="w-[98vw] max-w-md max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{criado ? `Pedido ${criado.codigo}` : "Fazer pedido"}</DialogTitle>
          <DialogDescription>{produto}</DialogDescription>
        </DialogHeader>

        {criado ? (
          <div className="space-y-3">
            <p className="text-sm">
              Pedido registrado. Ele só entra no lote depois que o pagamento for confirmado. Você pode voltar a ele a qualquer momento em <strong>Meus pedidos</strong>.
            </p>
            {criado.cobranca ? (
              <CobrancaPixCard cobrancaInicial={criado.cobranca} onMudanca={() => qc.invalidateQueries({ queryKey: ["loja"] })} />
            ) : (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                O Pix não pôde ser gerado agora: {criado.erroPix} Seu pedido continua registrado; gere o Pix em Meus pedidos.
              </p>
            )}
            <Button variant="outline" className="w-full" onClick={fechar}>Fechar</Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              <p className="text-xs text-muted-foreground">Pedido em nome de</p>
              <p className="font-medium">{eu.nome_colete}</p>
              {eu.divisao && <p className="text-xs text-muted-foreground">{eu.divisao}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="loja-quantidade">Quantidade</Label>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="icon" className="h-11 w-11 shrink-0" onClick={() => ajustar(quantidade - 1)} disabled={quantidade <= 1} aria-label="Diminuir quantidade">
                  <Minus className="h-4 w-4" />
                </Button>
                <Input
                  id="loja-quantidade" type="number" inputMode="numeric" min={1} max={QUANTIDADE_MAXIMA}
                  value={quantidade} onChange={(e) => ajustar(Number(e.target.value))}
                  className="h-11 text-center text-lg font-semibold"
                />
                <Button type="button" variant="outline" size="icon" className="h-11 w-11 shrink-0" onClick={() => ajustar(quantidade + 1)} disabled={quantidade >= QUANTIDADE_MAXIMA} aria-label="Aumentar quantidade">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <dl className="space-y-1 rounded-md border border-border p-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Produto</dt><dd className="text-right font-medium">{produto}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Quantidade</dt><dd className="font-medium">{quantidade} × {formatarCentavos(campanha.preco_centavos)}</dd></div>
              <div className="flex justify-between gap-3 border-t border-border pt-1"><dt className="font-medium">Valor total</dt><dd className="text-lg font-semibold">{formatarCentavos(quantidade * campanha.preco_centavos)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Pagamento</dt><dd className="font-medium">Exclusivamente via Pix</dd></div>
            </dl>

            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Compra coletiva por lote</p>
              <ProgressoLote progresso={campanha.progresso} resumido />
              <p className="text-xs text-muted-foreground">{MENSAGEM_LOTE}</p>
            </div>

            {criar.isError && <p role="alert" className="text-sm text-destructive">{(criar.error as Error).message}</p>}

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button variant="outline" className="flex-1" onClick={fechar} disabled={criar.isPending}>Cancelar</Button>
              <Button className="flex-1" onClick={() => criar.mutate()} disabled={criar.isPending}>
                {criar.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirmar pedido e gerar Pix
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
