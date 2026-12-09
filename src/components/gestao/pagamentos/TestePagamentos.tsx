import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FlaskConical, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import { CobrancaPixCard } from "@/components/pagamentos/CobrancaPixCard";
import { gerarPix, pagamentosAdmin, reaisParaCentavos, type CobrancaPix } from "@/lib/pagamentos";
import { DetalhePagamentoConteudo, useDetalhePagamento } from "./DetalhePagamentoDialog";

const VALOR_MAXIMO_TESTE = 100000;

export const TestePagamentos = () => {
  const qc = useQueryClient();
  const [valor, setValor] = useState("1,00");
  const [descricao, setDescricao] = useState("Teste de integração Pix");
  const [simular, setSimular] = useState(false);
  const [cobranca, setCobranca] = useState<CobrancaPix | null>(null);
  const detalhe = useDetalhePagamento(cobranca?.request_id ?? null);

  const centavos = reaisParaCentavos(valor);
  const valorValido = centavos !== null && centavos >= 1 && centavos <= VALOR_MAXIMO_TESTE;
  const descricaoValida = descricao.trim().length >= 3;

  const gerar = useMutation({
    mutationFn: async () => {
      const { request_id } = await pagamentosAdmin<{ request_id: string }>("criar_teste", {
        valor_centavos: centavos, descricao: descricao.trim(), simular_aprovacao: simular,
      });
      try {
        return await gerarPix(request_id);
      } finally {
        qc.invalidateQueries({ queryKey: ["pagamentos-resumo"] });
        qc.invalidateQueries({ queryKey: ["pagamentos-transacoes"] });
      }
    },
    onSuccess: (nova) => setCobranca(nova),
    onError: (e: Error) => toast({ title: "Não foi possível gerar o Pix de teste", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <div className="rounded-md border-2 border-amber-500 bg-amber-500/10 p-4 text-center">
        <p className="flex items-center justify-center gap-2 text-lg font-bold text-amber-700 dark:text-amber-400">
          <FlaskConical className="h-5 w-5" /> AMBIENTE DE TESTE
        </p>
        <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">NENHUM PAGAMENTO REAL</p>
        <p className="text-xs text-muted-foreground mt-1">
          Tela temporária para validar a integração. O código gerado aqui não pode ser pago por aplicativo de banco.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/50">
          <CardHeader className="pb-3"><CardTitle className="text-base">Gerar cobrança Pix de teste</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="teste-valor">Valor de teste (R$)</Label>
              <Input id="teste-valor" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="1,00" />
              {!valorValido && <p className="text-xs text-destructive">Informe um valor entre R$ 0,01 e R$ 1.000,00.</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="teste-descricao">Descrição</Label>
              <Input id="teste-descricao" value={descricao} maxLength={120} onChange={(e) => setDescricao(e.target.value)} />
              {!descricaoValida && <p className="text-xs text-destructive">Informe uma descrição com pelo menos 3 letras.</p>}
            </div>
            <div className="flex items-start gap-3 rounded-md border border-border/60 p-3">
              <Switch id="teste-simular" checked={simular} onCheckedChange={setSimular} />
              <div className="space-y-0.5">
                <Label htmlFor="teste-simular" className="cursor-pointer">Pedir aprovação simulada ao Mercado Pago</Label>
                <p className="text-xs text-muted-foreground">
                  Procedimento oficial de teste do Pix: a cobrança é criada com o pagador de teste “APRO” e o próprio
                  Mercado Pago a aprova em seguida. O portal não marca nada como pago por conta própria.
                </p>
              </div>
            </div>
            <Button className="w-full" disabled={!valorValido || !descricaoValida || gerar.isPending} onClick={() => gerar.mutate()}>
              {gerar.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Gerar Pix de teste
            </Button>
          </CardContent>
        </Card>

        {cobranca ? (
          <CobrancaPixCard
            key={cobranca.request_id}
            cobrancaInicial={cobranca}
            onMudanca={() => qc.invalidateQueries({ queryKey: ["pagamentos-detalhe", cobranca.request_id] })}
          />
        ) : (
          <Card className="border-dashed border-border/60">
            <CardContent className="flex h-full min-h-40 items-center justify-center p-6 text-center text-sm text-muted-foreground">
              O QR Code e o Pix Copia e Cola aparecem aqui depois de gerar a cobrança.
            </CardContent>
          </Card>
        )}
      </div>

      {cobranca && detalhe.data && (
        <Card className="border-border/50">
          <CardHeader className="pb-3"><CardTitle className="text-base">Acompanhamento da cobrança {detalhe.data.cobranca.codigo}</CardTitle></CardHeader>
          <CardContent><DetalhePagamentoConteudo detalhe={detalhe.data} /></CardContent>
        </Card>
      )}
    </div>
  );
};
