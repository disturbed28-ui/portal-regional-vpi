import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Download, Loader2, PackageCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { exportarDistribuicao } from "@/lib/lojaExportar";
import { dataHoraBr, FABRICACAO, type PedidoAdmin } from "@/lib/lojaVirtual";
import { useAcaoLoja, useDetalheCampanha, useFiltroUrl, usePainelLoja, type EntregaLoja } from "./useLojaAdmin";

const RECEBIDO = ["recebido_regional", "em_distribuicao", "concluida"];

const EntregaDialog = ({ pedido, onFechar }: { pedido: PedidoAdmin | null; onFechar: () => void }) => {
  const [quantidade, setQuantidade] = useState("1");
  const [observacao, setObservacao] = useState("");
  // Uma chave por abertura: toque repetido não registra a mesma entrega duas vezes.
  const [chave, setChave] = useState(() => crypto.randomUUID());
  const restante = pedido ? pedido.quantidade - pedido.entregue : 0;
  useEffect(() => {
    if (!pedido) return;
    setQuantidade(String(pedido.quantidade - pedido.entregue));
    setObservacao("");
    setChave(crypto.randomUUID());
  }, [pedido]);
  const registrar = useAcaoLoja("Entrega registrada", onFechar);
  const n = Number(quantidade);
  const valido = Number.isInteger(n) && n >= 1 && n <= restante;
  return (
    <Dialog open={!!pedido} onOpenChange={(o) => !o && !registrar.isPending && onFechar()}>
      <DialogContent className="w-[98vw] max-w-md">
        <DialogHeader>
          <DialogTitle>Registrar entrega</DialogTitle>
          <DialogDescription>{pedido ? `${pedido.nome_colete} · pedido ${pedido.codigo} · ${pedido.entregue} de ${pedido.quantidade} já entregues` : ""}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="entrega-qtd">Quantidade entregue agora (restam {restante})</Label>
            <Input id="entrega-qtd" type="number" inputMode="numeric" min={1} max={restante} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} className="h-11" />
            {!valido && <p role="alert" className="text-xs text-destructive">Informe de 1 a {restante}. Não é possível entregar mais do que foi adquirido.</p>}
          </div>
          <div className="space-y-1"><Label htmlFor="entrega-obs">Observação (opcional)</Label><Textarea id="entrega-obs" value={observacao} onChange={(e) => setObservacao(e.target.value)} maxLength={300} rows={2} /></div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" className="flex-1" onClick={onFechar} disabled={registrar.isPending}>Cancelar</Button>
            <Button className="flex-1" disabled={!valido || registrar.isPending} onClick={() => pedido && registrar.mutate({ acao: "registrar_entrega", order_id: pedido.id, quantidade: n, observacao: observacao.trim() || null, chave })}>
              {registrar.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Registrar entrega
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const statusEntrega = (p: PedidoAdmin) =>
  p.entregue >= p.quantidade ? { label: "Entregue", classe: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/30" }
    : p.entregue > 0 ? { label: "Entrega parcial", classe: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30" }
      : { label: "Aguardando entrega", classe: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30" };

/** Gestão ADM > Loja Virtual > Distribuição: entregas presenciais dos pedidos do lote. */
export const DistribuicaoLoja = () => {
  const painel = usePainelLoja();
  const [campanhaUrl, setCampanhaUrl] = useFiltroUrl("lojaCampanha");
  const [divisao, setDivisao] = useFiltroUrl("lojaDivisao", "todas");
  const [situacao, setSituacao] = useFiltroUrl("lojaEntrega", "todas");
  const [entregando, setEntregando] = useState<PedidoAdmin | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const estornar = useAcaoLoja("Registro de entrega desfeito");

  const comLote = (painel.data?.campanhas ?? []).filter((c) => !!c.lote);
  const selecionada = comLote.find((c) => c.id === campanhaUrl) ?? comLote[0] ?? null;
  const detalhe = useDetalheCampanha(selecionada?.id ?? null);
  const d = detalhe.data;
  const gestor = painel.data?.nivel === "gestor";

  const pedidos = useMemo(() => (d?.pedidos ?? [])
    .filter((p) => p.situacao === "pago" && p.no_lote)
    .filter((p) => divisao === "todas" || p.divisao_id === divisao)
    .filter((p) => situacao === "todas" || (situacao === "entregue" ? p.entregue >= p.quantidade : p.entregue < p.quantidade))
    .sort((a, b) => (a.divisao_texto ?? "").localeCompare(b.divisao_texto ?? "", "pt-BR") || a.nome_colete.localeCompare(b.nome_colete, "pt-BR")),
  [d?.pedidos, divisao, situacao]);
  const entregasPorPedido = useMemo(() => {
    const mapa = new Map<string, EntregaLoja[]>();
    for (const e of d?.entregas ?? []) mapa.set(e.order_id, [...(mapa.get(e.order_id) ?? []), e]);
    return mapa;
  }, [d?.entregas]);

  if (painel.isLoading) return <p className="py-8 text-center text-sm text-muted-foreground">Carregando…</p>;
  if (painel.error) return <p role="alert" className="py-8 text-center text-sm text-destructive">{(painel.error as Error).message}</p>;
  if (!selecionada) {
    return <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">A distribuição fica disponível depois que o lote de uma campanha é enviado ao fabricante.</CardContent></Card>;
  }

  const recebido = RECEBIDO.includes(selecionada.status_fabricacao);
  const podeRegistrar = !!d?.entregar && recebido;
  const adquiridas = pedidos.reduce((s, p) => s + p.quantidade, 0);
  const entregues = pedidos.reduce((s, p) => s + p.entregue, 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="space-y-1">
          <Label>Campanha</Label>
          <Select value={selecionada.id} onValueChange={setCampanhaUrl}>
            <SelectTrigger aria-label="Campanha"><SelectValue /></SelectTrigger>
            <SelectContent>{comLote.map((c) => <SelectItem key={c.id} value={c.id}>{c.nome}{c.ambiente === "teste" ? " (teste)" : ""}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Divisão</Label>
          <Select value={divisao} onValueChange={setDivisao}>
            <SelectTrigger aria-label="Divisão"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="todas">Todas as divisões</SelectItem>{(d?.divisoes ?? []).map((x) => <SelectItem key={x.id} value={x.id}>{x.nome}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Entrega</Label>
          <Select value={situacao} onValueChange={setSituacao}>
            <SelectTrigger aria-label="Situação da entrega"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="todas">Todas</SelectItem><SelectItem value="pendente">Aguardando entrega</SelectItem><SelectItem value="entregue">Entregues</SelectItem></SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-sm">
        <div>
          <p><span className="text-muted-foreground">Fabricação:</span> <span className="font-medium">{FABRICACAO[selecionada.status_fabricacao]}</span></p>
          <p><span className="text-muted-foreground">Entregues:</span> <span className="font-medium">{entregues} de {adquiridas}</span> · restam {adquiridas - entregues}</p>
        </div>
        <Button size="sm" variant="outline" disabled={!d?.pedidos.length} onClick={() => d && exportarDistribuicao(d.pedidos, d.campanha)}><Download className="mr-2 h-4 w-4" />Exportar lista</Button>
      </div>
      {!recebido && <p className="text-xs text-muted-foreground">As entregas só podem ser registradas depois que o Diretor Regional marcar os produtos como recebidos pela Regional.</p>}
      {recebido && d && !d.entregar && <p className="text-xs text-muted-foreground">Você acompanha a distribuição; o registro de entregas não está liberado para o seu cargo.</p>}

      {detalhe.isLoading && <p className="py-4 text-center text-sm text-muted-foreground">Carregando pedidos…</p>}
      {detalhe.error && <p role="alert" className="py-4 text-center text-sm text-destructive">{(detalhe.error as Error).message}</p>}
      {d && !pedidos.length && <p className="py-4 text-center text-sm text-muted-foreground">Nenhum pedido para os filtros escolhidos.</p>}

      <div className="grid gap-2 lg:grid-cols-2">
        {pedidos.map((p) => {
          const st = statusEntrega(p);
          const historico = entregasPorPedido.get(p.id) ?? [];
          return (
            <div key={p.id} className="space-y-2 rounded-md border border-border p-3">
              <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                <p className="min-w-0 break-words text-sm font-semibold">{p.nome_colete} <span className="font-normal text-muted-foreground">· {p.codigo}</span></p>
                <Badge variant="outline" className={st.classe}>{st.label}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{p.divisao_texto ?? "Sem divisão"}</p>
              <dl className="grid grid-cols-3 gap-2 text-xs">
                <div><dt className="text-muted-foreground">Adquirida</dt><dd className="text-sm font-medium">{p.quantidade}</dd></div>
                <div><dt className="text-muted-foreground">Entregue</dt><dd className="text-sm font-medium">{p.entregue}</dd></div>
                <div><dt className="text-muted-foreground">Restante</dt><dd className="text-sm font-medium">{p.quantidade - p.entregue}</dd></div>
              </dl>
              {podeRegistrar && p.entregue < p.quantidade && (
                <Button size="sm" className="h-10 w-full sm:w-auto" onClick={() => setEntregando(p)}><PackageCheck className="mr-2 h-4 w-4" />Registrar entrega</Button>
              )}
              {historico.length > 0 && (
                <>
                  <button type="button" aria-expanded={aberto === p.id} onClick={() => setAberto(aberto === p.id ? null : p.id)} className="flex w-full items-center justify-between py-1 text-xs font-medium text-muted-foreground hover:text-foreground">
                    Histórico de entregas ({historico.length})
                    <ChevronDown className={`h-4 w-4 transition-transform ${aberto === p.id ? "rotate-180" : ""}`} />
                  </button>
                  {aberto === p.id && (
                    <ul className="space-y-2 border-t border-border pt-2 text-xs">
                      {historico.map((e) => (
                        <li key={e.id} className={e.estornado_em ? "text-muted-foreground line-through" : ""}>
                          <p>{e.quantidade} un. · {dataHoraBr(e.created_at)}{e.registrado_por_nome ? ` · ${e.registrado_por_nome}` : ""}</p>
                          {e.observacao && <p className="break-words">Obs.: {e.observacao}</p>}
                          {gestor && !e.estornado_em && (
                            <Button size="sm" variant="ghost" className="h-8 px-2 text-destructive" disabled={estornar.isPending} onClick={() => estornar.mutate({ acao: "estornar_entrega", delivery_id: e.id })}>Desfazer este registro</Button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
      <EntregaDialog pedido={entregando} onFechar={() => setEntregando(null)} />
    </div>
  );
};
