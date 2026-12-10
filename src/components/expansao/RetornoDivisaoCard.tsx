import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { Calendar, CheckCircle, Clock, Compass, FileText, Hourglass, Phone, Send, User, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useDiretorRegionalContato } from "@/hooks/useDiretorRegionalContato";
import { BotaoEnviarWhatsApp } from "@/components/whatsapp/BotaoEnviarWhatsApp";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  OBSERVACAO_RETORNO_MAX, RETORNOS_DIVISAO, linkFichaExpansao, mensagemRetornoDivisao, type RetornoDivisao,
} from "@/lib/expansaoPendencias";
import type { ExpansaoBaixaDetalhes } from "@/hooks/usePendencias";

const notify = (m: string, erro = false) =>
  (erro ? toast.error : toast.success)(m, { duration: 6000, dismissible: false });

const limparCachePendencias = () => {
  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith("pendencias_")) localStorage.removeItem(key);
  });
};

const ICONES: Record<RetornoDivisao, typeof CheckCircle> = {
  efetivado: CheckCircle, desistente: XCircle, em_contato: Hourglass,
};

/**
 * Ficha de Expansão na caixa do Diretor de Divisão: ele informa o resultado ao
 * Diretor Regional por WhatsApp. A baixa na ficha é sempre do Diretor Regional.
 */
export function RetornoDivisaoCard({ detalhes }: { detalhes: ExpansaoBaixaDetalhes }) {
  const { user } = useAuth();
  const { profile } = useProfile(user?.id);
  const { data: diretorRegional, isLoading: buscandoDR } = useDiretorRegionalContato(detalhes.regional_id);
  const [aberto, setAberto] = useState(false);
  const [retorno, setRetorno] = useState<RetornoDivisao | null>(null);
  const [observacao, setObservacao] = useState("");
  const [salvando, setSalvando] = useState(false);

  const fechar = () => { setAberto(false); setRetorno(null); setObservacao(""); };

  const mensagem = retorno
    ? mensagemRetornoDivisao({
        diretorRegional: diretorRegional?.nome,
        diretorDivisao: profile?.nome_colete,
        divisao: detalhes.divisao_texto,
        candidatoNome: detalhes.nome_completo,
        candidatoColete: detalhes.nome_colete,
        retorno,
        observacao,
        link: `https://vp1.app.br${linkFichaExpansao(detalhes.candidato_id, "enviado")}`,
      })
    : "";

  const registrar = async () => {
    if (!retorno || !user) return;
    setSalvando(true);
    try {
      const { data, error } = await (supabase as any)
        .from("expansao_candidatos")
        .update({
          retorno_dd_status: retorno,
          retorno_dd_observacao: observacao.trim() || null,
          retorno_dd_em: new Date().toISOString(),
          retorno_dd_por: user.id,
          retorno_dd_por_nome: profile?.nome_colete ?? null,
        })
        .eq("id", detalhes.candidato_id)
        .eq("status", "enviado")
        .select("id");
      if (error) throw error;
      if (!data || data.length === 0) throw new Error("A ficha já foi movimentada pelo Diretor Regional.");

      limparCachePendencias();
      notify("Retorno registrado para o Diretor Regional.");
      fechar();
      setTimeout(() => window.location.reload(), 800);
    } catch (e) {
      console.error("[RetornoDivisaoCard] Erro ao registrar retorno:", e);
      notify(e instanceof Error && e.message.startsWith("A ficha") ? e.message : "Não foi possível registrar o retorno. Tente novamente.", true);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <>
      <Card className="bg-background/50 border-teal-300 dark:border-teal-700">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-teal-600 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold break-words">{detalhes.nome_completo || detalhes.nome_colete || "Candidato"}</p>
              {detalhes.nome_colete && <p className="text-xs text-muted-foreground">Colete: {detalhes.nome_colete}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 text-xs">
            {detalhes.telefone && <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-muted-foreground" /><span>{detalhes.telefone}</span></div>}
            {detalhes.cpf && <div className="flex items-center gap-2"><FileText className="h-3.5 w-3.5 text-muted-foreground" /><span>CPF: {detalhes.cpf}</span></div>}
            {detalhes.profissao && <div className="flex items-center gap-2"><User className="h-3.5 w-3.5 text-muted-foreground" /><span>{detalhes.profissao}</span></div>}
            {detalhes.endereco_cidade && <div className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5 text-muted-foreground" /><span>{detalhes.endereco_cidade}</span></div>}
            {detalhes.expansao_nome && <div className="flex items-center gap-2"><Compass className="h-3.5 w-3.5 text-muted-foreground" /><span>Expansão: {detalhes.expansao_nome}</span></div>}
            {detalhes.enviado_em && (
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Recebida em {format(new Date(detalhes.enviado_em), "dd/MM/yyyy", { locale: ptBR })}</span>
              </div>
            )}
          </div>

          {detalhes.retorno_dd_status === "em_contato" && detalhes.retorno_dd_em && (
            <p className="text-xs rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-950/20 p-2">
              Você informou "ainda em contato" em {format(new Date(detalhes.retorno_dd_em), "dd/MM/yyyy", { locale: ptBR })}. Envie o resultado final quando tiver.
            </p>
          )}

          <div className="pt-2 border-t">
            <Button size="sm" className="w-full bg-teal-600 hover:bg-teal-700 text-white" onClick={() => setAberto(true)}>
              <Send className="h-4 w-4 mr-2" />
              Dar retorno ao Diretor Regional
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={aberto} onOpenChange={(o) => { if (!o) fechar(); }}>
        <DialogContent className="w-[98vw] max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Retorno da ficha</DialogTitle>
            <DialogDescription>
              Informe como está {detalhes.nome_colete || detalhes.nome_completo || "o candidato"}. O Diretor Regional recebe o retorno e dá sequência na ficha.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Resultado *</Label>
              <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Resultado">
                {(Object.keys(RETORNOS_DIVISAO) as RetornoDivisao[]).map((r) => {
                  const Icone = ICONES[r];
                  const ativo = retorno === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      role="radio"
                      aria-checked={ativo}
                      onClick={() => setRetorno(r)}
                      className={cn(
                        "flex items-center gap-3 rounded-md border p-3 text-left text-sm transition-colors",
                        ativo ? "border-teal-600 bg-teal-50 dark:bg-teal-950/30" : "hover:bg-muted/50",
                      )}
                    >
                      <Icone className={cn("h-4 w-4 shrink-0", ativo ? "text-teal-600" : "text-muted-foreground")} />
                      <span>
                        <span className="font-medium block">{RETORNOS_DIVISAO[r].label}</span>
                        <span className="text-xs text-muted-foreground">{RETORNOS_DIVISAO[r].descricao}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="retorno-obs">Observação (opcional)</Label>
              <Textarea
                id="retorno-obs"
                value={observacao}
                maxLength={OBSERVACAO_RETORNO_MAX}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Algum detalhe que o Diretor Regional precise saber"
                rows={3}
              />
              <p className="text-[11px] text-muted-foreground text-right">{observacao.length}/{OBSERVACAO_RETORNO_MAX}</p>
            </div>

            {!retorno ? (
              <Button className="w-full" disabled>Escolha o resultado</Button>
            ) : buscandoDR ? (
              <Button className="w-full" disabled>Carregando contato...</Button>
            ) : diretorRegional?.telefone ? (
              <BotaoEnviarWhatsApp
                telefone={diretorRegional.telefone}
                destinatarioNome={diretorRegional.nome || "Diretor Regional"}
                destinatarioProfileId={diretorRegional.profileId}
                mensagem={mensagem}
                templateChave="expansao_retorno_dd"
                templateTitulo="Expansão - Retorno da Divisão ao Diretor Regional"
                payload={{ candidato_id: detalhes.candidato_id, retorno, observacao: observacao.trim() || null }}
                moduloOrigem="expansao"
                regionalId={detalhes.regional_id}
                divisaoId={detalhes.divisao_id}
                onClickExtra={registrar}
                label="Enviar retorno por WhatsApp"
                fullWidth
              />
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  O Diretor Regional está sem telefone cadastrado. O retorno fica registrado e aparece na caixa de pendências dele.
                </p>
                <Button className="w-full" onClick={registrar} disabled={salvando}>
                  {salvando ? "Registrando..." : "Registrar retorno"}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
