import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Copy, Loader2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { pagamentosAdmin } from "@/lib/pagamentos";
import { dataHora } from "./tipos";

interface Config {
  ambiente_ativo: "teste" | "producao";
  ultima_comunicacao_em: string | null;
  ultimo_webhook_em: string | null;
  ultimo_teste_em: string | null;
  ultimo_teste_ok: boolean | null;
  ultimo_teste_mensagem: string | null;
  credenciais: Record<"teste_access_token" | "teste_webhook_secret" | "producao_access_token" | "producao_webhook_secret", boolean>;
  producao_liberada: boolean;
  integracao_pronta: boolean;
  webhook_url: string;
  validade_pix_minutos: number;
}

const Chave = ({ nome, cadastrada, opcional }: { nome: string; cadastrada: boolean; opcional?: boolean }) => (
  <div className="flex items-center justify-between gap-2 text-sm">
    <span className="font-mono text-xs break-all">{nome}</span>
    <Badge variant="outline" className={cadastrada ? "border-green-500/40 text-green-700 dark:text-green-400" : "text-muted-foreground"}>
      {cadastrada ? "Cadastrada" : opcional ? "Não cadastrada (futuro)" : "Não cadastrada"}
    </Badge>
  </div>
);

const Linha = ({ rotulo, valor }: { rotulo: string; valor: React.ReactNode }) => (
  <div className="flex flex-wrap justify-between gap-x-3 text-sm">
    <span className="text-muted-foreground">{rotulo}</span>
    <span className="font-medium text-right">{valor}</span>
  </div>
);

export const ConfiguracaoPagamentos = ({ readOnly }: { readOnly?: boolean }) => {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["pagamentos-config"],
    queryFn: () => pagamentosAdmin<Config>("configuracao"),
  });
  const testar = useMutation({
    mutationFn: () => pagamentosAdmin<Config>("testar_integracao"),
    onSuccess: (novo) => {
      qc.setQueryData(["pagamentos-config"], novo);
      toast({
        title: novo.ultimo_teste_ok ? "Credencial aceita" : "Teste não passou",
        description: novo.ultimo_teste_mensagem ?? undefined,
        variant: novo.ultimo_teste_ok ? "default" : "destructive",
      });
    },
    onError: (e: Error) => toast({ title: "Não foi possível testar", description: e.message, variant: "destructive" }),
  });

  if (error) return <p className="text-sm text-destructive">{(error as Error).message}</p>;
  if (isLoading || !data) return <Skeleton className="h-64" />;

  const copiarUrl = async () => {
    try {
      await navigator.clipboard.writeText(data.webhook_url);
      toast({ title: "Endereço copiado" });
    } catch {
      toast({ title: "Não foi possível copiar", variant: "destructive" });
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="border-border/50">
        <CardHeader className="pb-3"><CardTitle className="text-base">Integração com o Mercado Pago</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <Linha rotulo="Ambiente ativo" valor={<Badge variant="outline" className="border-amber-500/40 text-amber-700 dark:text-amber-400">{data.ambiente_ativo === "teste" ? "TESTE" : "PRODUÇÃO"}</Badge>} />
          <Linha rotulo="Produção" valor={data.producao_liberada ? "Habilitada" : "Bloqueada nesta etapa"} />
          <Linha rotulo="Status da integração" valor={data.integracao_pronta ? "Chaves de teste cadastradas" : "Faltam chaves de teste"} />
          <Linha rotulo="Meio de pagamento" valor="Pix (API de Orders)" />
          <Linha rotulo="Validade de cada Pix" valor={`${data.validade_pix_minutos} minutos`} />
          <Linha rotulo="Última comunicação com o Mercado Pago" valor={dataHora(data.ultima_comunicacao_em)} />
          <Linha rotulo="Último aviso recebido" valor={dataHora(data.ultimo_webhook_em)} />
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader className="pb-3"><CardTitle className="text-base">Chaves configuradas</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <Chave nome="MP_TEST_ACCESS_TOKEN" cadastrada={data.credenciais.teste_access_token} />
          <Chave nome="MP_TEST_WEBHOOK_SECRET" cadastrada={data.credenciais.teste_webhook_secret} />
          <Chave nome="MP_PROD_ACCESS_TOKEN" cadastrada={data.credenciais.producao_access_token} opcional />
          <Chave nome="MP_PROD_WEBHOOK_SECRET" cadastrada={data.credenciais.producao_webhook_secret} opcional />
          <p className="text-xs text-muted-foreground pt-1">O conteúdo das chaves nunca é exibido. Elas ficam guardadas no cofre do servidor.</p>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader className="pb-3"><CardTitle className="text-base">Endereço para avisos (Webhook)</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-md border border-border bg-muted/40 p-2 text-xs font-mono break-all select-all">{data.webhook_url}</div>
          <Button variant="outline" size="sm" onClick={copiarUrl}><Copy className="h-4 w-4 mr-2" /> Copiar endereço</Button>
          <p className="text-xs text-muted-foreground">
            No painel do Mercado Pago, em Webhooks, use este endereço e selecione o evento <strong>Order (Mercado Pago)</strong>.
          </p>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader className="pb-3"><CardTitle className="text-base">Resultado do último teste</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {data.ultimo_teste_em ? (
            <div className="flex items-start gap-2 text-sm">
              {data.ultimo_teste_ok ? <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" /> : <XCircle className="h-5 w-5 text-destructive shrink-0" />}
              <div>
                <p>{data.ultimo_teste_mensagem}</p>
                <p className="text-xs text-muted-foreground">{dataHora(data.ultimo_teste_em)}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum teste realizado ainda.</p>
          )}
          {!readOnly && (
            <Button size="sm" onClick={() => testar.mutate()} disabled={testar.isPending}>
              {testar.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Testar credencial de teste
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
