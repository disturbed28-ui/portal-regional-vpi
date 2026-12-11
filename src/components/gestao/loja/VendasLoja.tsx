import { useMemo, useState, type ReactNode } from "react";
import { endOfDay, startOfDay } from "date-fns";
import { ChevronDown, Copy, Download, MessageCircle, Package, Plus, Settings2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProgressoLote } from "@/components/loja/ProgressoLote";
import { toast } from "@/hooks/use-toast";
import { formatarCentavos } from "@/lib/pagamentos";
import { exportarVendas } from "@/lib/lojaExportar";
import {
  consolidarPorDivisao, dataHoraBr, FABRICACAO, FABRICACAO_POS_LOTE, linkCampanha, MOTIVO_ANALISE, SITUACAO_PEDIDO,
  situacaoCampanha, statusLogisticoPedido, textoDivulgacao, type CampanhaLoja, type LinhaDivisao, type PedidoAdmin,
} from "@/lib/lojaVirtual";
import { CampanhaFormDialog, ComplementacaoDialog, ConfirmarAcao, PrazosDialog, ProdutosDialog, TextoDialog } from "./DialogosLoja";
import { EVENTOS_LOJA, useAcaoLoja, useDetalheCampanha, useFiltroUrl, usePainelLoja, type DetalheCampanha } from "./useLojaAdmin";

type Dialogo = null | "campanha-nova" | "campanha-editar" | "produtos" | "prazos" | "complementacao" | "abrir" | "encerrar" | "cancelar-campanha" | "cancelar-pendentes" | "consolidar";

const Indicador = ({ rotulo, valor, nota }: { rotulo: string; valor: string | number; nota?: string }) => (
  <div className="rounded-md border border-border p-2">
    <dt className="text-xs text-muted-foreground">{rotulo}</dt>
    <dd className="text-base font-semibold">{valor}</dd>
    {nota && <p className="text-[11px] text-muted-foreground">{nota}</p>}
  </div>
);

const copiar = async (texto: string, ok: string) => {
  try {
    await navigator.clipboard.writeText(texto);
    toast({ title: ok });
  } catch {
    toast({ title: "Não foi possível copiar", description: texto, variant: "destructive" });
  }
};

const rotuloCampanha = (c: CampanhaLoja) => `${c.nome}${c.ambiente === "teste" ? " (teste)" : ""} — ${situacaoCampanha(c)}`;

/** Gestão ADM > Loja Virtual > Vendas: campanhas, pedidos, consolidação por divisão e fabricação. */
export const VendasLoja = () => {
  const painel = usePainelLoja();
  const [campanhaUrl, setCampanhaUrl] = useFiltroUrl("lojaCampanha");
  const [canceladas, setCanceladas] = useFiltroUrl("lojaCanceladas");
  const [secao, setSecao] = useFiltroUrl("lojaSecao", "pedidos");
  const [dialogo, setDialogo] = useState<Dialogo>(null);

  const todas = painel.data?.campanhas ?? [];
  const campanhas = canceladas === "1" ? todas : todas.filter((c) => c.status !== "cancelada" || c.id === campanhaUrl);
  // Sem escolha no endereço, começa pela campanha oficial mais recente (as de teste ficam depois).
  const selecionada = campanhas.find((c) => c.id === campanhaUrl) ?? campanhas.find((c) => c.ambiente === "producao") ?? campanhas[0] ?? null;
  const detalhe = useDetalheCampanha(selecionada?.id ?? null);
  const gestor = painel.data?.nivel === "gestor";
  const completo = gestor || painel.data?.nivel === "regional";
  const fechar = () => setDialogo(null);

  const acao = useAcaoLoja(undefined, fechar);
  const cancelarPendentes = useAcaoLoja<{ cancelados: string[]; mantidos: Array<{ codigo: string; motivo: string }>; restantes: number }>((r) => {
    const partes = [`${r.cancelados.length} pedido(s) cancelado(s)`];
    if (r.mantidos.length) partes.push(`${r.mantidos.length} mantido(s): ${r.mantidos.map((m) => `${m.codigo} (${m.motivo})`).join("; ")}`);
    if (r.restantes) partes.push(`ainda há ${r.restantes} para conferir — repita a ação`);
    return partes.join(" · ");
  }, fechar);

  if (painel.isLoading) return <p className="py-8 text-center text-sm text-muted-foreground">Carregando a Loja Virtual…</p>;
  if (painel.error) return <p role="alert" className="py-8 text-center text-sm text-destructive">{(painel.error as Error).message}</p>;

  const c = detalhe.data?.campanha ?? selecionada;
  const d = detalhe.data;
  const temPedidos = (d?.pedidos.length ?? 0) > 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-1">
          <Label>Campanha</Label>
          <Select value={selecionada?.id ?? ""} onValueChange={setCampanhaUrl} disabled={!campanhas.length}>
            <SelectTrigger aria-label="Campanha"><SelectValue placeholder="Nenhuma campanha" /></SelectTrigger>
            <SelectContent>{campanhas.map((x) => <SelectItem key={x.id} value={x.id}>{rotuloCampanha(x)}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        {gestor && (
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1 sm:flex-none" onClick={() => setDialogo("produtos")}><Package className="mr-2 h-4 w-4" />Produtos</Button>
            <Button className="flex-1 sm:flex-none" onClick={() => setDialogo("campanha-nova")}><Plus className="mr-2 h-4 w-4" />Nova campanha</Button>
          </div>
        )}
      </div>
      {todas.some((x) => x.status === "cancelada") && (
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <input type="checkbox" checked={canceladas === "1"} onChange={(e) => setCanceladas(e.target.checked ? "1" : "")} />
          Mostrar campanhas canceladas
        </label>
      )}

      {!c && <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">Nenhuma campanha cadastrada.</CardContent></Card>}

      {c && (
        <Card className="border-border/60">
          <CardContent className="space-y-4 p-4">
            {c.ambiente === "teste" && (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-700 dark:text-amber-400">CAMPANHA DE TESTE — NENHUM PAGAMENTO REAL</p>
            )}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-semibold leading-tight">{c.nome}</h2>
                <p className="text-xs text-muted-foreground">{c.produto?.nome} · {formatarCentavos(c.preco_centavos)} · lote mínimo {c.lote_minimo} · código {c.codigo}</p>
              </div>
              <Badge variant="outline">{situacaoCampanha(c)}</Badge>
            </div>

            <ProgressoLote progresso={c.progresso} />

            {(c.limite_pedidos_em || c.limite_pagamento_em || c.encerramento_previsto_em) && (
              <p className="text-xs text-muted-foreground">
                {[c.limite_pedidos_em && `Novos pedidos até ${dataHoraBr(c.limite_pedidos_em)}`, c.limite_pagamento_em && `Pagamentos até ${dataHoraBr(c.limite_pagamento_em)}`, c.encerramento_previsto_em && `Encerramento previsto: ${dataHoraBr(c.encerramento_previsto_em)}`].filter(Boolean).join(" · ")}
              </p>
            )}

            {completo && d && <Indicadores d={d} />}

            {gestor && (
              <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                {!c.lote && c.status !== "cancelada" && <Button size="sm" variant="outline" onClick={() => setDialogo("campanha-editar")}><Settings2 className="mr-2 h-4 w-4" />Editar</Button>}
                {c.status === "rascunho" && <Button size="sm" onClick={() => setDialogo("abrir")}>Abrir campanha</Button>}
                {(c.status === "aberta" || c.status === "encerrada") && !c.lote && <Button size="sm" variant="outline" onClick={() => setDialogo("prazos")}>Prazos</Button>}
                {c.status === "aberta" && <Button size="sm" variant="outline" onClick={() => setDialogo("encerrar")}>Encerrar campanha</Button>}
                {c.status === "encerrada" && !c.lote && <Button size="sm" variant="outline" onClick={() => setDialogo("abrir")}>Reabrir campanha</Button>}
                {(c.status === "aberta" || c.status === "encerrada") && !c.lote && <Button size="sm" variant="outline" onClick={() => setDialogo("complementacao")}>Complementação da Regional</Button>}
                {(c.status === "aberta" || c.status === "encerrada") && !c.lote && c.progresso.pendentes > 0 && <Button size="sm" variant="outline" onClick={() => setDialogo("cancelar-pendentes")}>Cancelar pedidos não pagos</Button>}
                {c.status === "encerrada" && !c.lote && <Button size="sm" onClick={() => setDialogo("consolidar")}>Enviar ao fabricante</Button>}
                {(c.status === "rascunho" || c.status === "encerrada" || c.status === "aberta") && !c.lote && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDialogo("cancelar-campanha")}>Cancelar campanha</Button>}
              </div>
            )}

            {gestor && c.lote && (
              <div className="space-y-1 border-t border-border pt-3">
                <Label>Andamento da fabricação (vale para todos os pedidos do lote)</Label>
                <Select value={c.status_fabricacao} onValueChange={(v) => acao.mutate({ acao: "atualizar_fabricacao", campaign_id: c.id, status: v })} disabled={acao.isPending}>
                  <SelectTrigger aria-label="Andamento da fabricação" className="sm:max-w-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>{FABRICACAO_POS_LOTE.map((s) => <SelectItem key={s} value={s}>{FABRICACAO[s]}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}

            {completo && c.status === "aberta" && (
              <div className="space-y-2 border-t border-border pt-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Compartilhar campanha</p>
                <p className="break-all rounded-md bg-muted/50 p-2 text-xs">{linkCampanha(c.codigo)}</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => copiar(linkCampanha(c.codigo), "Link copiado")}><Copy className="mr-2 h-4 w-4" />Copiar link</Button>
                  <Button size="sm" variant="outline" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(textoDivulgacao(c))}`, "_blank", "noopener")}><MessageCircle className="mr-2 h-4 w-4" />Compartilhar pelo WhatsApp</Button>
                  <Button size="sm" variant="outline" onClick={() => copiar(textoDivulgacao(c), "Texto de divulgação copiado")}><Copy className="mr-2 h-4 w-4" />Copiar texto de divulgação</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {c && detalhe.isLoading && <p className="py-4 text-center text-sm text-muted-foreground">Carregando pedidos…</p>}
      {c && detalhe.error && <p role="alert" className="py-4 text-center text-sm text-destructive">{(detalhe.error as Error).message}</p>}

      {c && d && (
        <Tabs value={secao} onValueChange={setSecao}>
          <div className="-mx-4 overflow-x-auto px-4 pb-1">
            <TabsList className="inline-flex h-auto w-max min-w-full gap-1 bg-muted/30 p-1">
              <TabsTrigger value="pedidos" className="px-3 py-1.5 text-xs">Pedidos ({d.pedidos.length})</TabsTrigger>
              <TabsTrigger value="divisoes" className="px-3 py-1.5 text-xs">Por divisão</TabsTrigger>
              {completo && <TabsTrigger value="reserva" className="px-3 py-1.5 text-xs">Reserva Regional e lote</TabsTrigger>}
              {completo && <TabsTrigger value="historico" className="px-3 py-1.5 text-xs">Histórico</TabsTrigger>}
            </TabsList>
          </div>
          <TabsContent value="pedidos" className="mt-3"><ListaPedidos d={d} gestor={gestor} /></TabsContent>
          <TabsContent value="divisoes" className="mt-3"><PorDivisao d={d} /></TabsContent>
          {completo && <TabsContent value="reserva" className="mt-3"><ReservaELote d={d} gestor={gestor} onNova={() => setDialogo("complementacao")} /></TabsContent>}
          {completo && (
            <TabsContent value="historico" className="mt-3 space-y-2">
              {!d.eventos.length && <p className="text-sm text-muted-foreground">Sem registros ainda.</p>}
              {d.eventos.map((e) => (
                <div key={e.id} className="rounded-md border border-border p-2 text-sm">
                  <p className="font-medium">{EVENTOS_LOJA[e.tipo] ?? e.tipo}</p>
                  <p className="text-xs text-muted-foreground">{dataHoraBr(e.created_at)}{e.user_nome ? ` · ${e.user_nome}` : " · sistema"}</p>
                </div>
              ))}
            </TabsContent>
          )}
        </Tabs>
      )}

      {gestor && (
        <>
          <ProdutosDialog aberto={dialogo === "produtos"} onFechar={fechar} produtos={painel.data?.produtos ?? []} />
          <CampanhaFormDialog aberto={dialogo === "campanha-nova" || dialogo === "campanha-editar"} onFechar={fechar} campanha={dialogo === "campanha-editar" ? c : null} produtos={painel.data?.produtos ?? []} travada={dialogo === "campanha-editar" && temPedidos} onSalva={setCampanhaUrl} />
        </>
      )}
      {gestor && c && (
        <>
          <PrazosDialog aberto={dialogo === "prazos"} onFechar={fechar} campanha={c} />
          <ComplementacaoDialog aberto={dialogo === "complementacao"} onFechar={fechar} campanha={c} />
          <ConfirmarAcao aberto={dialogo === "abrir"} titulo={c.status === "rascunho" ? "Abrir a campanha?" : "Reabrir a campanha?"} confirmar={c.status === "rascunho" ? "Abrir campanha" : "Reabrir"} pendente={acao.isPending} onFechar={fechar} onConfirmar={() => acao.mutate({ acao: "abrir_campanha", campaign_id: c.id })}>
            <p>A campanha passa a receber pedidos dos integrantes da Regional. Ela não encerra sozinha.</p>
            {c.ambiente === "producao" && !painel.data?.vendas_reais_liberadas && (
              <p className="font-medium text-destructive">As vendas com dinheiro real ainda não foram liberadas: a abertura será recusada até a sua autorização expressa.</p>
            )}
            {!c.imagens.length && <p>Este produto ainda não tem fotos cadastradas.</p>}
          </ConfirmarAcao>
          <ConfirmarAcao aberto={dialogo === "encerrar"} titulo="Encerrar a campanha?" confirmar="Encerrar" pendente={acao.isPending} onFechar={fechar} onConfirmar={() => acao.mutate({ acao: "encerrar_campanha", campaign_id: c.id })}>
            <p>Ninguém poderá fazer pedido novo. Quem já pediu continua podendo pagar até o prazo de pagamento. Você pode reabrir enquanto o lote não for enviado ao fabricante.</p>
          </ConfirmarAcao>
          <ConfirmarAcao aberto={dialogo === "cancelar-campanha"} titulo="Cancelar a campanha?" confirmar="Cancelar campanha" pendente={acao.isPending} onFechar={fechar} onConfirmar={() => acao.mutate({ acao: "cancelar_campanha", campaign_id: c.id })}>
            <p>Só é possível quando não há pedidos ativos. A campanha deixa de aparecer para os integrantes e o histórico é preservado.</p>
          </ConfirmarAcao>
          <ConfirmarAcao aberto={dialogo === "cancelar-pendentes"} titulo="Cancelar pedidos não pagos?" confirmar="Conferir e cancelar" pendente={cancelarPendentes.isPending} onFechar={fechar} onConfirmar={() => cancelarPendentes.mutate({ acao: "cancelar_pedidos", campaign_id: c.id })}>
            <p>Cada pedido pendente é conferido no Mercado Pago antes: só é cancelado quando a ausência de pagamento está confirmada. Pedidos pagos, em processamento ou com divergência são mantidos para análise.</p>
            <p>Os integrantes afetados recebem o aviso de cancelamento na página inicial. Disponível depois do encerramento ou do fim do prazo de pagamento.</p>
          </ConfirmarAcao>
          <ConfirmarAcao aberto={dialogo === "consolidar"} titulo="Enviar o lote ao fabricante?" confirmar="Consolidar e enviar" pendente={acao.isPending} onFechar={fechar} onConfirmar={() => acao.mutate({ acao: "consolidar_lote", campaign_id: c.id })}>
            <p>Unidades pagas pelos integrantes: <strong>{c.progresso.pagas}</strong>. Reserva Regional confirmada: <strong>{c.progresso.complementadas}</strong>. Total para fabricação: <strong>{c.progresso.garantidas}</strong>.</p>
            <p>A consolidação é definitiva: registra os pedidos incluídos, as quantidades, a data e o responsável, e não pode ser alterada depois. Só é aceita sem pendências financeiras e com o lote mínimo atingido.</p>
          </ConfirmarAcao>
        </>
      )}
    </div>
  );
};

const Indicadores = ({ d }: { d: DetalheCampanha }) => {
  const p = d.campanha.progresso;
  const f = d.financeiro;
  const autorizadas = d.campanha.lote ? d.campanha.lote.total_fabricacao : p.garantidas;
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Indicador rotulo="Unidades solicitadas" valor={p.solicitadas} />
      <Indicador rotulo="Unidades pagas" valor={p.pagas} />
      <Indicador rotulo="Unidades pendentes" valor={p.pendentes} />
      <Indicador rotulo="Unidades canceladas" valor={p.canceladas} />
      <Indicador rotulo="Unidades reembolsadas" valor={p.reembolsadas} />
      <Indicador rotulo="Complementadas pela Regional" valor={p.complementadas} />
      <Indicador rotulo={d.campanha.lote ? "Autorizadas para fabricação" : "Garantidas para fabricação"} valor={autorizadas} />
      {p.divergentes > 0 && <Indicador rotulo="Em análise financeira" valor={p.divergentes} />}
      <Indicador rotulo="Valor bruto arrecadado" valor={formatarCentavos(p.bruto_centavos)} />
      <Indicador rotulo="Valor financeiro pendente" valor={formatarCentavos(p.pendente_centavos)} />
      <Indicador
        rotulo="Tarifas identificadas"
        valor={f && f.pagos_com_tarifa > 0 ? formatarCentavos(f.tarifas_centavos) : "Não disponível"}
        nota={f && f.pagos > 0 ? `informadas em ${f.pagos_com_tarifa} de ${f.pagos} pagamentos` : undefined}
      />
      <Indicador
        rotulo="Valor líquido"
        valor={f && f.pagos_com_liquido > 0 ? formatarCentavos(f.liquido_centavos) : "Não disponível"}
        nota={f && f.pagos > 0 ? `informado em ${f.pagos_com_liquido} de ${f.pagos} pagamentos` : undefined}
      />
    </dl>
  );
};

const COMERCIAL: Record<string, { label: string; filtro: (p: PedidoAdmin) => boolean }> = {
  no_lote: { label: "No lote enviado ao fabricante", filtro: (p) => p.no_lote },
  fora_lote: { label: "Pago fora do lote", filtro: (p) => p.situacao === "pago" && !p.no_lote },
  aguardando_entrega: { label: "Aguardando entrega", filtro: (p) => p.no_lote && p.situacao === "pago" && p.entregue < p.quantidade },
  entregue: { label: "Entregue", filtro: (p) => p.no_lote && p.entregue >= p.quantidade },
  analise: { label: "Com análise pendente", filtro: (p) => p.analise_pendente || p.situacao === "divergencia" },
};

const PedidoLinha = ({ p, campanha, gestor }: { p: PedidoAdmin; campanha: CampanhaLoja; gestor: boolean }) => {
  const [dialogo, setDialogo] = useState<null | "cancelar" | "analise">(null);
  const fechar = () => setDialogo(null);
  const cancelar = useAcaoLoja<{ cancelados: string[]; mantidos: Array<{ motivo: string }> }>((r) => r.cancelados.length ? `Pedido ${p.codigo} cancelado` : `Pedido mantido: ${r.mantidos[0]?.motivo ?? "não cancelado"}`, fechar);
  const resolver = useAcaoLoja("Análise registrada", fechar);
  const fin = SITUACAO_PEDIDO[p.situacao];
  const logistico = statusLogisticoPedido(p, campanha);
  return (
    <div className="space-y-2 rounded-md border border-border p-3">
      <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
        <p className="min-w-0 break-words text-sm font-semibold">{p.nome_colete} <span className="font-normal text-muted-foreground">· {p.codigo}</span></p>
        <Badge variant="outline" className={fin.classe}>{fin.label}</Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        {[p.divisao_texto ?? "Sem divisão", p.registro_id ? `ID ${p.registro_id}` : null, dataHoraBr(p.created_at)].filter(Boolean).join(" · ")}
      </p>
      <p className="text-sm">{p.quantidade} × {formatarCentavos(p.preco_unitario_centavos)} = <span className="font-medium">{formatarCentavos(p.valor_total_centavos)}</span>{p.cobranca_codigo ? <span className="text-xs text-muted-foreground"> · cobrança {p.cobranca_codigo}</span> : null}</p>
      {logistico && <p className="text-xs">{logistico}</p>}
      {p.situacao === "reembolsado" && p.no_lote && <p className="text-xs font-medium text-destructive">Reembolsado depois da consolidação do lote — tratar como exceção.</p>}
      {p.situacao === "cancelado" && p.cancelado_motivo && <p className="text-xs text-muted-foreground">Cancelado em {dataHoraBr(p.cancelado_em)}: {p.cancelado_motivo}</p>}
      {p.situacao === "divergencia" && (
        <p className="text-xs font-medium text-destructive">
          {p.analise_motivo ? MOTIVO_ANALISE[p.analise_motivo] ?? p.analise_motivo : `Situação no Mercado Pago: ${p.pagamento_status}`}. Não entra no lote sem análise do Diretor Regional.
        </p>
      )}
      {p.analise_nota && <p className="text-xs text-muted-foreground">Análise: {p.analise_nota}</p>}
      {gestor && (
        <div className="flex flex-wrap gap-2">
          {p.situacao === "aguardando" && !campanha.lote && <Button size="sm" variant="outline" onClick={() => setDialogo("cancelar")}>Cancelar pedido</Button>}
          {p.analise_pendente && !p.cancelado_em && <Button size="sm" variant="outline" onClick={() => setDialogo("analise")}>Registrar análise</Button>}
        </div>
      )}
      <TextoDialog aberto={dialogo === "cancelar"} onFechar={fechar} titulo={`Cancelar o pedido ${p.codigo}?`} descricao="O pedido é conferido no Mercado Pago antes; só é cancelado se não houver pagamento. O integrante recebe o aviso na página inicial." rotulo="Motivo do cancelamento" confirmar="Conferir e cancelar" pendente={cancelar.isPending} onConfirmar={(motivo) => cancelar.mutate({ acao: "cancelar_pedidos", campaign_id: campanha.id, order_ids: [p.id], motivo })} />
      <TextoDialog aberto={dialogo === "analise"} onFechar={fechar} titulo={`Análise do pedido ${p.codigo}`} descricao="Registre a decisão tomada. O pedido volta a contar como pago regular; se o lote já foi fechado, ele continua fora do lote." rotulo="Decisão e providência" confirmar="Registrar" pendente={resolver.isPending} onConfirmar={(nota) => resolver.mutate({ acao: "resolver_analise", order_id: p.id, nota })} />
    </div>
  );
};

const ListaPedidos = ({ d, gestor }: { d: DetalheCampanha; gestor: boolean }) => {
  const [busca, setBusca] = useFiltroUrl("lojaBusca");
  const [divisao, setDivisao] = useFiltroUrl("lojaDivisao", "todas");
  const [financeiro, setFinanceiro] = useFiltroUrl("lojaFinanceiro", "todos");
  const [comercial, setComercial] = useFiltroUrl("lojaComercial", "todos");
  const [de, setDe] = useFiltroUrl("lojaDe");
  const [ate, setAte] = useFiltroUrl("lojaAte");

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const inicio = de ? startOfDay(new Date(`${de}T12:00:00`)).getTime() : null;
    const fim = ate ? endOfDay(new Date(`${ate}T12:00:00`)).getTime() : null;
    return d.pedidos.filter((p) => {
      const criado = new Date(p.created_at).getTime();
      return (!termo || p.nome_colete.toLowerCase().includes(termo) || p.codigo.toLowerCase().includes(termo) || String(p.registro_id ?? "").includes(termo))
        && (divisao === "todas" || p.divisao_id === divisao)
        && (financeiro === "todos" || p.situacao === financeiro)
        && (comercial === "todos" || COMERCIAL[comercial]?.filtro(p))
        && (inicio === null || criado >= inicio) && (fim === null || criado <= fim);
    }).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [d.pedidos, busca, divisao, financeiro, comercial, de, ate]);

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <Input aria-label="Buscar por nome de colete ou código" placeholder="Nome de colete, ID ou código do pedido" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Select value={divisao} onValueChange={setDivisao}>
          <SelectTrigger aria-label="Divisão"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todas">Todas as divisões</SelectItem>{d.divisoes.map((x) => <SelectItem key={x.id} value={x.id}>{x.nome}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={financeiro} onValueChange={setFinanceiro}>
          <SelectTrigger aria-label="Status financeiro"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todos os status financeiros</SelectItem>{Object.entries(SITUACAO_PEDIDO).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={comercial} onValueChange={setComercial}>
          <SelectTrigger aria-label="Status comercial"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todos os status comerciais</SelectItem>{Object.entries(COMERCIAL).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Input type="date" aria-label="Pedidos a partir de" value={de} onChange={(e) => setDe(e.target.value)} />
          <span className="text-xs text-muted-foreground">até</span>
          <Input type="date" aria-label="Pedidos até" value={ate} onChange={(e) => setAte(e.target.value)} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{filtrados.length} de {d.pedidos.length} pedidos</p>
      {!filtrados.length && <p className="py-4 text-center text-sm text-muted-foreground">Nenhum pedido encontrado.</p>}
      <div className="grid gap-2 lg:grid-cols-2">
        {filtrados.map((p) => <PedidoLinha key={p.id} p={p} campanha={d.campanha} gestor={gestor} />)}
      </div>
    </div>
  );
};

const CartaoDivisao = ({ l, destaque, children }: { l: LinhaDivisao; destaque?: boolean; children?: ReactNode }) => (
  <div className={`rounded-md border p-3 ${destaque ? "border-primary bg-primary/5" : "border-border"}`}>
    <p className="text-sm font-semibold">{l.divisao}</p>
    <dl className="mt-2 grid grid-cols-4 gap-x-2 gap-y-2 text-xs">
      <div><dt className="text-muted-foreground">Solicitada</dt><dd className="font-medium">{l.solicitada}</dd></div>
      <div><dt className="text-muted-foreground">Paga</dt><dd className="font-medium">{l.paga}</dd></div>
      <div><dt className="text-muted-foreground">Pendente</dt><dd className="font-medium">{l.pendente}</dd></div>
      <div><dt className="text-muted-foreground">Cancelada</dt><dd className="font-medium">{l.cancelada}</dd></div>
      <div><dt className="text-muted-foreground">Fabricação</dt><dd className="font-medium">{l.fabricacao}</dd></div>
      <div><dt className="text-muted-foreground">Entregue</dt><dd className="font-medium">{l.entregue}</dd></div>
      <div><dt className="text-muted-foreground">A entregar</dt><dd className="font-medium">{l.aguardando_entrega}</dd></div>
      <div><dt className="text-muted-foreground">Bruto</dt><dd className="font-medium">{formatarCentavos(l.bruto_centavos)}</dd></div>
    </dl>
    {children}
  </div>
);

const PorDivisao = ({ d }: { d: DetalheCampanha }) => {
  const [aberta, setAberta] = useState<string | null>(null);
  const { linhas, total } = useMemo(() => consolidarPorDivisao(d.pedidos, !!d.campanha.lote), [d.pedidos, d.campanha.lote]);
  const reserva = d.campanha.lote ? d.campanha.lote.total_reserva : d.campanha.progresso.complementadas;
  const completo = d.nivel !== "divisao";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Divisão registrada no pedido, no momento da compra. Para fabricação contam só pedidos pagos e regulares.</p>
        <Button size="sm" variant="outline" disabled={!d.pedidos.length} onClick={() => exportarVendas(d.pedidos, d.campanha)}><Download className="mr-2 h-4 w-4" />Exportar para Excel</Button>
      </div>
      {!linhas.length && <p className="py-4 text-center text-sm text-muted-foreground">Nenhum pedido nesta campanha.</p>}
      <div className="grid gap-2 lg:grid-cols-2">
        {linhas.map((l) => {
          const chave = l.divisao_id ?? l.divisao;
          const pedidos = d.pedidos.filter((p) => (p.divisao_id ?? p.divisao_texto ?? "Sem divisão") === (l.divisao_id ?? l.divisao));
          return (
            <CartaoDivisao key={chave} l={l}>
              <button type="button" aria-expanded={aberta === chave} onClick={() => setAberta(aberta === chave ? null : chave)} className="mt-2 flex w-full items-center justify-between py-2 text-xs font-medium text-muted-foreground hover:text-foreground">
                Integrantes ({pedidos.length} pedidos)
                <ChevronDown className={`h-4 w-4 transition-transform ${aberta === chave ? "rotate-180" : ""}`} />
              </button>
              {aberta === chave && (
                <ul className="space-y-1 border-t border-border pt-2 text-xs">
                  {pedidos.map((p) => (
                    <li key={p.id} className="flex flex-wrap justify-between gap-x-2">
                      <span className="break-words">{p.nome_colete} · {p.codigo} · {p.quantidade} un.</span>
                      <span className="text-muted-foreground">{SITUACAO_PEDIDO[p.situacao].label}{p.no_lote ? ` · entregue ${p.entregue}/${p.quantidade}` : ""}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CartaoDivisao>
          );
        })}
      </div>
      {linhas.length > 0 && <CartaoDivisao l={completo ? total : { ...total, divisao: "Total da divisão" }} destaque />}
      {completo && reserva > 0 && (
        <div className="rounded-md border border-dashed border-border p-3 text-sm">
          <p className="font-semibold">Reserva Regional</p>
          <p className="text-xs text-muted-foreground">{reserva} unidades complementadas pela Regional — fora dos pedidos de integrantes. Total para fabricação: {total.fabricacao + reserva}.</p>
        </div>
      )}
    </div>
  );
};

const ReservaELote = ({ d, gestor, onNova }: { d: DetalheCampanha; gestor: boolean; onNova: () => void }) => {
  const acao = useAcaoLoja();
  const lote = d.campanha.lote;
  const aberta = !lote && d.campanha.status !== "cancelada" && d.campanha.status !== "rascunho";
  return (
    <div className="space-y-3">
      {lote ? (
        <div className="rounded-md border border-primary bg-primary/5 p-3 text-sm">
          <p className="font-semibold">Consolidação definitiva do lote</p>
          <p>Pedidos de integrantes: <strong>{lote.total_integrantes}</strong> · Reserva Regional: <strong>{lote.total_reserva}</strong> · Total de fabricação: <strong>{lote.total_fabricacao}</strong></p>
          <p className="text-xs text-muted-foreground">Enviado ao fabricante em {dataHoraBr(lote.created_at)}{lote.criado_por_nome ? ` por ${lote.criado_por_nome}` : ""}. Não pode ser alterado.</p>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">O lote ainda não foi enviado ao fabricante.</p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">Complementação de lote — Reserva Regional</p>
        {gestor && aberta && <Button size="sm" variant="outline" onClick={onNova}><Plus className="mr-2 h-4 w-4" />Registrar complementação</Button>}
      </div>
      {!d.complementacoes.length && <p className="text-sm text-muted-foreground">Nenhuma complementação registrada.</p>}
      {d.complementacoes.map((k) => (
        <div key={k.id} className="space-y-1 rounded-md border border-border p-3 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="font-medium">{k.quantidade} unidades · {formatarCentavos(k.valor_destinado_centavos)} destinados</p>
            <Badge variant="outline">{k.status === "confirmada" ? "Aporte confirmado" : k.status === "cancelada" ? "Cancelada" : "Aguardando confirmação do aporte"}</Badge>
          </div>
          <p className="break-words text-xs text-muted-foreground">{k.justificativa}</p>
          <p className="text-xs text-muted-foreground">Registrada em {dataHoraBr(k.created_at)}{k.criado_por_nome ? ` por ${k.criado_por_nome}` : ""}{k.confirmado_em ? ` · confirmada em ${dataHoraBr(k.confirmado_em)}` : ""}{k.cancelado_em ? ` · cancelada em ${dataHoraBr(k.cancelado_em)}` : ""}</p>
          {gestor && !lote && k.status !== "cancelada" && (
            <div className="flex flex-wrap gap-2 pt-1">
              {k.status === "registrada" && <Button size="sm" disabled={acao.isPending} onClick={() => acao.mutate({ acao: "complementacao_confirmar", id: k.id })}>Confirmar aporte</Button>}
              <Button size="sm" variant="outline" disabled={acao.isPending} onClick={() => acao.mutate({ acao: "complementacao_cancelar", id: k.id })}>Cancelar complementação</Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
