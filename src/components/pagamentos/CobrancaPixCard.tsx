import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Copy, Loader2, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import {
  consultarPagamento, formatarCentavos, gerarPix, pagamentoEmAberto, statusPagamento, type CobrancaPix,
} from "@/lib/pagamentos";

interface Props {
  /** Cobrança devolvida por `gerarPix`. */
  cobrancaInicial: CobrancaPix;
  /** Avisado quando o status muda (ex.: para atualizar a tela de origem). */
  onMudanca?: (cobranca: CobrancaPix) => void;
}

const PODE_GERAR_NOVO = ["expirado", "cancelado", "rejeitado", "erro_integracao"];

function tempoRestante(expiraEm: string | null, agora: number) {
  if (!expiraEm) return null;
  const s = Math.max(0, Math.floor((new Date(expiraEm).getTime() - agora) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Cartão reutilizável de cobrança Pix: QR Code, Pix Copia e Cola e
 * acompanhamento automático do status. O status mostrado vem sempre do
 * servidor — a tela nunca confirma um pagamento por conta própria.
 */
export const CobrancaPixCard = ({ cobrancaInicial, onMudanca }: Props) => {
  const qc = useQueryClient();
  const chave = ["pagamento-pix", cobrancaInicial.request_id];
  const [agora, setAgora] = useState(Date.now());

  const { data: cobranca = cobrancaInicial, isFetching, refetch } = useQuery({
    queryKey: chave,
    queryFn: () => consultarPagamento(cobrancaInicial.request_id),
    initialData: cobrancaInicial,
    refetchInterval: (q) => (pagamentoEmAberto(q.state.data?.status ?? "") ? 6000 : false),
    retry: false,
  });

  const novoPix = useMutation({
    mutationFn: () => gerarPix(cobrancaInicial.request_id),
    onSuccess: (nova) => qc.setQueryData(chave, nova),
    onError: (e: Error) => toast({ title: "Não foi possível gerar o Pix", description: e.message, variant: "destructive" }),
  });

  useEffect(() => {
    if (!pagamentoEmAberto(cobranca.status)) return;
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [cobranca.status]);

  useEffect(() => {
    onMudanca?.(cobranca);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cobranca.status]);

  const status = statusPagamento(cobranca.status);
  const restante = tempoRestante(cobranca.expira_em, agora);

  const copiar = async () => {
    if (!cobranca.pix_copia_cola) return;
    try {
      await navigator.clipboard.writeText(cobranca.pix_copia_cola);
      toast({ title: "Pix Copia e Cola copiado" });
    } catch {
      toast({ title: "Não foi possível copiar", description: "Selecione o código e copie manualmente.", variant: "destructive" });
    }
  };

  return (
    <Card className="border-border/50">
      <CardContent className="p-4 space-y-4">
        <p className={cobranca.ambiente === "producao" ? "text-sm font-bold text-destructive" : "text-sm font-medium text-muted-foreground"}>
          {cobranca.ambiente === "producao" ? "PRODUÇÃO — DINHEIRO REAL" : "TESTE — NENHUM PAGAMENTO REAL"}
        </p>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground break-words">{cobranca.descricao}</p>
            <p className="text-2xl font-semibold">{formatarCentavos(cobranca.valor_centavos)}</p>
            <p className="text-xs text-muted-foreground">Código {cobranca.codigo}</p>
          </div>
          <Badge variant="outline" className={status.classe}>{status.label}</Badge>
        </div>

        {cobranca.status === "aguardando" && cobranca.pix_copia_cola && (
          <div className="space-y-3">
            <div className="flex justify-center">
              <div className="rounded-lg bg-white p-3">
                <QRCodeSVG value={cobranca.pix_copia_cola} size={208} marginSize={0} />
              </div>
            </div>
            {restante && (
              <p className="text-center text-sm text-muted-foreground">
                Válido por <span className="font-medium text-foreground tabular-nums">{restante}</span>
              </p>
            )}
            <div className="rounded-md border border-border bg-muted/40 p-2 text-xs break-all max-h-24 overflow-y-auto select-all">
              {cobranca.pix_copia_cola}
            </div>
            <Button onClick={copiar} className="w-full">
              <Copy className="h-4 w-4 mr-2" /> Copiar Pix Copia e Cola
            </Button>
          </div>
        )}

        {cobranca.status === "confirmado" && (
          <div className="flex items-center gap-2 rounded-md border border-green-500/30 bg-green-500/10 p-3 text-sm">
            <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
            <span>Pagamento confirmado pelo Mercado Pago.</span>
          </div>
        )}

        {cobranca.aviso && <p className="text-xs text-amber-600 dark:text-amber-400">{cobranca.aviso}</p>}

        <div className="flex flex-col sm:flex-row gap-2">
          <Button variant="outline" className="flex-1" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Consultar status
          </Button>
          {PODE_GERAR_NOVO.includes(cobranca.status) && (
            <Button className="flex-1" onClick={() => novoPix.mutate()} disabled={novoPix.isPending}>
              {novoPix.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Gerar novo Pix
            </Button>
          )}
        </div>
        {pagamentoEmAberto(cobranca.status) && (
          <p className="text-center text-xs text-muted-foreground">O status é atualizado automaticamente.</p>
        )}
      </CardContent>
    </Card>
  );
};
