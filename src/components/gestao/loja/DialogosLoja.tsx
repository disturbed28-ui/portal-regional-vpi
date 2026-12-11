import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Trash2, Upload } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { formatarCentavos, reaisParaCentavos } from "@/lib/pagamentos";
import { campoParaIso, isoParaCampo, loja, type CampanhaLoja, type ProdutoLoja } from "@/lib/lojaVirtual";
import { useAcaoLoja } from "./useLojaAdmin";

const CLASSE_DIALOGO = "w-[98vw] max-w-lg max-h-[92vh] overflow-y-auto";

/** Confirmação de uma ação que não pode ser desfeita com um toque. */
export const ConfirmarAcao = ({ aberto, titulo, children, confirmar, pendente, onConfirmar, onFechar }: {
  aberto: boolean; titulo: string; children: ReactNode; confirmar: string; pendente?: boolean; onConfirmar: () => void; onFechar: () => void;
}) => (
  <AlertDialog open={aberto} onOpenChange={(o) => !o && !pendente && onFechar()}>
    <AlertDialogContent className="w-[98vw] max-w-md">
      <AlertDialogHeader>
        <AlertDialogTitle>{titulo}</AlertDialogTitle>
        <AlertDialogDescription asChild><div className="space-y-2 text-sm text-muted-foreground">{children}</div></AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={pendente}>Voltar</AlertDialogCancel>
        <AlertDialogAction disabled={pendente} onClick={(e) => { e.preventDefault(); onConfirmar(); }}>
          {pendente && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{confirmar}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

export const CampanhaFormDialog = ({ aberto, onFechar, campanha, produtos, travada, onSalva }: {
  aberto: boolean; onFechar: () => void; campanha: CampanhaLoja | null; produtos: ProdutoLoja[];
  /** Já tem pedido: preço, lote, produto e tipo de pagamento não mudam mais. */
  travada: boolean; onSalva: (id: string) => void;
}) => {
  const [form, setForm] = useState({ product_id: "", nome: "", descricao: "", preco: "", lote: "", ambiente: "producao" });
  useEffect(() => {
    if (!aberto) return;
    setForm(campanha
      ? { product_id: campanha.product_id, nome: campanha.nome, descricao: campanha.descricao ?? "", preco: (campanha.preco_centavos / 100).toFixed(2).replace(".", ","), lote: String(campanha.lote_minimo), ambiente: campanha.ambiente }
      : { product_id: produtos[0]?.id ?? "", nome: "", descricao: "", preco: "", lote: "", ambiente: "producao" });
  }, [aberto, campanha, produtos]);

  const salvar = useAcaoLoja<{ id: string }>("Campanha salva", (r) => { onSalva(r.id); onFechar(); });
  const preco = reaisParaCentavos(form.preco);
  const lote = Number(form.lote);
  const valido = !!form.product_id && form.nome.trim().length >= 3 && !!preco && preco > 0 && Number.isInteger(lote) && lote >= 1;
  const campo = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className={CLASSE_DIALOGO}>
        <DialogHeader>
          <DialogTitle>{campanha ? "Editar campanha" : "Nova campanha"}</DialogTitle>
          <DialogDescription>
            {campanha ? "Depois do primeiro pedido, preço, lote mínimo e produto ficam travados." : "A campanha nasce como rascunho; ela só recebe pedidos depois de aberta."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label>Produto</Label>
            <Select value={form.product_id} onValueChange={(v) => setForm((f) => ({ ...f, product_id: v }))} disabled={travada}>
              <SelectTrigger><SelectValue placeholder="Escolha o produto" /></SelectTrigger>
              <SelectContent>{produtos.map((p) => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1"><Label htmlFor="camp-nome">Nome da campanha</Label><Input id="camp-nome" value={form.nome} onChange={campo("nome")} maxLength={120} /></div>
          <div className="space-y-1"><Label htmlFor="camp-desc">Descrição</Label><Textarea id="camp-desc" value={form.descricao} onChange={campo("descricao")} maxLength={2000} rows={3} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label htmlFor="camp-preco">Preço unitário (R$)</Label><Input id="camp-preco" inputMode="decimal" value={form.preco} onChange={campo("preco")} disabled={travada} placeholder="58,00" /></div>
            <div className="space-y-1"><Label htmlFor="camp-lote">Lote mínimo</Label><Input id="camp-lote" inputMode="numeric" value={form.lote} onChange={campo("lote")} disabled={travada} placeholder="30" /></div>
          </div>
          <div className="space-y-1">
            <Label>Tipo de pagamento</Label>
            <Select value={form.ambiente} onValueChange={(v) => setForm((f) => ({ ...f, ambiente: v }))} disabled={travada}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="producao">Dinheiro real (campanha oficial)</SelectItem>
                <SelectItem value="teste">Teste — nenhum pagamento real</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">Campanha de teste só aparece para o Diretor Regional e não recebe dinheiro de verdade.</p>
          </div>
          {travada && <p className="text-xs text-amber-600 dark:text-amber-400">Esta campanha já tem pedidos: só nome e descrição podem mudar.</p>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" className="flex-1" onClick={onFechar}>Cancelar</Button>
            <Button className="flex-1" disabled={!valido || salvar.isPending} onClick={() => salvar.mutate({
              acao: "salvar_campanha", ...(campanha ? { id: campanha.id } : {}), product_id: form.product_id, nome: form.nome.trim(),
              descricao: form.descricao.trim() || null, preco_centavos: preco, lote_minimo: lote, ambiente: form.ambiente,
            })}>
              {salvar.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Salvar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const PRODUTO_VAZIO = { nome: "", descricao: "", modelo: "", cor: "", tamanho: "", logo: "", prefixo_pedido: "" };

export const ProdutosDialog = ({ aberto, onFechar, produtos }: { aberto: boolean; onFechar: () => void; produtos: ProdutoLoja[] }) => {
  const qc = useQueryClient();
  const arquivo = useRef<HTMLInputElement>(null);
  const [selecionado, setSelecionado] = useState<string>("novo");
  const [form, setForm] = useState(PRODUTO_VAZIO);
  const [enviando, setEnviando] = useState(false);
  const produto = produtos.find((p) => p.id === selecionado) ?? null;

  useEffect(() => { if (aberto) setSelecionado(produtos[0]?.id ?? "novo"); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [aberto]);
  useEffect(() => {
    setForm(produto
      ? { nome: produto.nome, descricao: produto.descricao ?? "", modelo: produto.modelo ?? "", cor: produto.cor ?? "", tamanho: produto.tamanho ?? "", logo: produto.logo ?? "", prefixo_pedido: produto.prefixo_pedido }
      : PRODUTO_VAZIO);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selecionado, produto?.id]);

  const salvar = useAcaoLoja<{ id: string }>("Produto salvo", (r) => setSelecionado(r.id));
  const remover = useAcaoLoja("Foto removida");
  const campo = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const prefixoOk = /^[A-Z]{2,5}$/.test(form.prefixo_pedido);

  const enviarFoto = async (file: File | undefined) => {
    if (!file || !produto) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      toast({ title: "Foto não aceita", description: "Use JPG, PNG ou WebP de até 5 MB.", variant: "destructive" });
      return;
    }
    setEnviando(true);
    try {
      const { path, token } = await loja<{ path: string; token: string }>("imagem_upload", { product_id: produto.id, content_type: file.type });
      const { error } = await supabase.storage.from("loja-produtos").uploadToSignedUrl(path, token, file, { contentType: file.type });
      if (error) throw new Error("O envio da foto falhou. Tente novamente.");
      await loja("imagem_registrar", { product_id: produto.id, path });
      await qc.invalidateQueries({ queryKey: ["loja"] });
      toast({ title: "Foto adicionada" });
    } catch (e) {
      toast({ title: "Não foi possível adicionar a foto", description: (e as Error).message, variant: "destructive" });
    } finally {
      setEnviando(false);
      if (arquivo.current) arquivo.current.value = "";
    }
  };

  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className={CLASSE_DIALOGO}>
        <DialogHeader>
          <DialogTitle>Produtos</DialogTitle>
          <DialogDescription>Cadastro dos produtos vendidos por campanha e suas fotos.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Select value={selecionado} onValueChange={setSelecionado}>
            <SelectTrigger aria-label="Produto"><SelectValue /></SelectTrigger>
            <SelectContent>
              {produtos.map((p) => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}
              <SelectItem value="novo">+ Novo produto</SelectItem>
            </SelectContent>
          </Select>
          <div className="space-y-1"><Label htmlFor="prod-nome">Nome</Label><Input id="prod-nome" value={form.nome} onChange={campo("nome")} maxLength={120} /></div>
          <div className="space-y-1"><Label htmlFor="prod-desc">Descrição</Label><Textarea id="prod-desc" value={form.descricao} onChange={campo("descricao")} maxLength={2000} rows={2} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label htmlFor="prod-modelo">Modelo</Label><Input id="prod-modelo" value={form.modelo} onChange={campo("modelo")} maxLength={80} /></div>
            <div className="space-y-1"><Label htmlFor="prod-cor">Cor</Label><Input id="prod-cor" value={form.cor} onChange={campo("cor")} maxLength={80} /></div>
            <div className="space-y-1"><Label htmlFor="prod-tam">Tamanho</Label><Input id="prod-tam" value={form.tamanho} onChange={campo("tamanho")} maxLength={80} /></div>
            <div className="space-y-1">
              <Label htmlFor="prod-prefixo">Prefixo dos pedidos</Label>
              <Input id="prod-prefixo" value={form.prefixo_pedido} onChange={(e) => setForm((f) => ({ ...f, prefixo_pedido: e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5) }))} disabled={!!produto} placeholder="BON" />
            </div>
          </div>
          <div className="space-y-1"><Label htmlFor="prod-logo">Logo</Label><Input id="prod-logo" value={form.logo} onChange={campo("logo")} maxLength={120} /></div>
          <Button className="w-full" disabled={form.nome.trim().length < 3 || (!produto && !prefixoOk) || salvar.isPending} onClick={() => salvar.mutate({
            acao: "salvar_produto", ...(produto ? { id: produto.id } : { prefixo_pedido: form.prefixo_pedido }), nome: form.nome.trim(),
            descricao: form.descricao.trim() || null, modelo: form.modelo.trim() || null, cor: form.cor.trim() || null, tamanho: form.tamanho.trim() || null, logo: form.logo.trim() || null,
          })}>
            {salvar.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{produto ? "Salvar produto" : "Cadastrar produto"}
          </Button>

          {produto && (
            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-sm font-medium">Fotos ({produto.imagens?.length ?? 0})</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {(produto.imagens ?? []).map((img, i) => (
                  <div key={img.id} className="relative overflow-hidden rounded-md bg-muted">
                    <img src={img.url} alt={`Foto ${i + 1} de ${produto.nome}`} className="aspect-square w-full object-cover" />
                    <Button type="button" size="icon" variant="destructive" className="absolute right-1 top-1 h-8 w-8" aria-label={`Remover foto ${i + 1}`} disabled={remover.isPending} onClick={() => remover.mutate({ acao: "imagem_remover", image_id: img.id })}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <input ref={arquivo} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => enviarFoto(e.target.files?.[0])} />
              <Button type="button" variant="outline" className="w-full" disabled={enviando} onClick={() => arquivo.current?.click()}>
                {enviando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}Adicionar foto
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export const PrazosDialog = ({ aberto, onFechar, campanha }: { aberto: boolean; onFechar: () => void; campanha: CampanhaLoja }) => {
  const [prazos, setPrazos] = useState({ encerramento: "", pedidos: "", pagamento: "" });
  useEffect(() => {
    if (aberto) setPrazos({ encerramento: isoParaCampo(campanha.encerramento_previsto_em), pedidos: isoParaCampo(campanha.limite_pedidos_em), pagamento: isoParaCampo(campanha.limite_pagamento_em) });
  }, [aberto, campanha]);
  const salvar = useAcaoLoja("Prazos atualizados", onFechar);
  const linha = (id: keyof typeof prazos, rotulo: string, ajuda: string) => (
    <div className="space-y-1">
      <Label htmlFor={`prazo-${id}`}>{rotulo}</Label>
      <div className="flex gap-2">
        <Input id={`prazo-${id}`} type="datetime-local" value={prazos[id]} onChange={(e) => setPrazos((p) => ({ ...p, [id]: e.target.value }))} />
        <Button type="button" variant="outline" onClick={() => setPrazos((p) => ({ ...p, [id]: "" }))} disabled={!prazos[id]}>Limpar</Button>
      </div>
      <p className="text-xs text-muted-foreground">{ajuda}</p>
    </div>
  );
  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className={CLASSE_DIALOGO}>
        <DialogHeader>
          <DialogTitle>Prazos da campanha</DialogTitle>
          <DialogDescription>Todos opcionais e independentes. Deixe em branco para não ter prazo; altere quando quiser para prorrogar.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {linha("pedidos", "Data limite para novos pedidos", "Depois dela ninguém faz pedido novo; quem já pediu continua podendo pagar.")}
          {linha("pagamento", "Data limite para pagamentos", "Aparece no aviso de cada integrante com pedido pendente. Depois dela não se gera novo Pix.")}
          {linha("encerramento", "Encerramento previsto (informativo)", "Só informa os integrantes; não encerra nada sozinho.")}
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" className="flex-1" onClick={onFechar}>Cancelar</Button>
            <Button className="flex-1" disabled={salvar.isPending} onClick={() => salvar.mutate({
              acao: "definir_prazos", campaign_id: campanha.id, encerramento_previsto_em: campoParaIso(prazos.encerramento),
              limite_pedidos_em: campoParaIso(prazos.pedidos), limite_pagamento_em: campoParaIso(prazos.pagamento),
            })}>
              {salvar.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Salvar prazos
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export const ComplementacaoDialog = ({ aberto, onFechar, campanha }: { aberto: boolean; onFechar: () => void; campanha: CampanhaLoja }) => {
  const [form, setForm] = useState({ quantidade: "", valor: "", justificativa: "" });
  useEffect(() => { if (aberto) setForm({ quantidade: campanha.progresso.faltam ? String(campanha.progresso.faltam) : "", valor: "", justificativa: "" }); }, [aberto, campanha]);
  const salvar = useAcaoLoja("Complementação registrada", onFechar);
  const quantidade = Number(form.quantidade);
  const valor = reaisParaCentavos(form.valor);
  const valido = Number.isInteger(quantidade) && quantidade >= 1 && valor !== null && form.justificativa.trim().length >= 5;
  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className={CLASSE_DIALOGO}>
        <DialogHeader>
          <DialogTitle>Complementação de lote — Reserva Regional</DialogTitle>
          <DialogDescription>
            Registro administrativo do aporte do caixa regional. Não gera Pix nem pagamento no Mercado Pago e não altera pedidos de integrantes.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm">Pagas pelos integrantes: <strong>{campanha.progresso.pagas}</strong> · Lote mínimo: <strong>{campanha.lote_minimo}</strong> · Faltam: <strong>{campanha.progresso.faltam}</strong></p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label htmlFor="comp-qtd">Quantidade complementar</Label><Input id="comp-qtd" inputMode="numeric" value={form.quantidade} onChange={(e) => setForm((f) => ({ ...f, quantidade: e.target.value }))} /></div>
            <div className="space-y-1"><Label htmlFor="comp-valor">Valor destinado (R$)</Label><Input id="comp-valor" inputMode="decimal" value={form.valor} onChange={(e) => setForm((f) => ({ ...f, valor: e.target.value }))} placeholder="0,00" /></div>
          </div>
          <p className="text-xs text-muted-foreground">Informe o valor efetivamente destinado pelo caixa (custo de fabricação), que pode ser diferente do preço de venda.{valor ? ` Valor informado: ${formatarCentavos(valor)}.` : ""}</p>
          <div className="space-y-1"><Label htmlFor="comp-just">Justificativa</Label><Textarea id="comp-just" value={form.justificativa} onChange={(e) => setForm((f) => ({ ...f, justificativa: e.target.value }))} maxLength={500} rows={3} /></div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" className="flex-1" onClick={onFechar}>Cancelar</Button>
            <Button className="flex-1" disabled={!valido || salvar.isPending} onClick={() => salvar.mutate({
              acao: "complementacao_salvar", campaign_id: campanha.id, quantidade, valor_destinado_centavos: valor, justificativa: form.justificativa.trim(),
            })}>
              {salvar.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Registrar
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Depois de registrar, confirme o aporte para que as unidades contem no lote.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export const TextoDialog = ({ aberto, onFechar, titulo, descricao, rotulo, confirmar, pendente, minimo = 5, onConfirmar }: {
  aberto: boolean; onFechar: () => void; titulo: string; descricao: string; rotulo: string; confirmar: string; pendente?: boolean; minimo?: number; onConfirmar: (texto: string) => void;
}) => {
  const [texto, setTexto] = useState("");
  useEffect(() => { if (aberto) setTexto(""); }, [aberto]);
  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && !pendente && onFechar()}>
      <DialogContent className={CLASSE_DIALOGO}>
        <DialogHeader><DialogTitle>{titulo}</DialogTitle><DialogDescription>{descricao}</DialogDescription></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1"><Label htmlFor="texto-acao">{rotulo}</Label><Textarea id="texto-acao" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={300} rows={3} /></div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" className="flex-1" onClick={onFechar} disabled={pendente}>Voltar</Button>
            <Button className="flex-1" disabled={texto.trim().length < minimo || pendente} onClick={() => onConfirmar(texto.trim())}>
              {pendente && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{confirmar}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
