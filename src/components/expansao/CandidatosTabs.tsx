import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useDivisoesPorRegional } from "@/hooks/useDivisoesPorRegional";
import { useExpansaoCandidatos, STATUS_META, type ExpansaoCandidato, type ExpansaoStatus } from "@/hooks/useExpansao";
import { useDiretorDivisao } from "@/hooks/useDiretorDivisao";
import { useWhatsAppTemplates } from "@/hooks/useWhatsAppTemplates";
import { renderTemplate } from "@/lib/whatsapp";
import { BotaoEnviarWhatsApp } from "@/components/whatsapp/BotaoEnviarWhatsApp";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { BaixaDialog, type BaixaPayload } from "@/components/expansao/BaixaDialog";
import { ChevronDown, Send, Phone, IdCard } from "lucide-react";
import { toast } from "sonner";
import { RETORNOS_DIVISAO, type RetornoDivisao } from "@/lib/expansaoPendencias";

const notify = (m: string, e = false) =>
  (e ? toast.error : toast.success)(m, { duration: 6000, dismissible: false });

const fmtDataHora = (v: string | null): string | null => {
  if (!v) return null;
  const d = new Date(v);
  if (isNaN(d.getTime())) return v;
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const fmtData = (v: string | null): string | null => {
  if (!v) return null;
  // datas puras (YYYY-MM-DD) — evitar shift de fuso
  const apenas = String(v).split("T")[0];
  const partes = apenas.split("-");
  if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
  return v;
};

/* Monta a ficha completa do candidato em texto para envio via WhatsApp */
function buildFichaCompleta(c: ExpansaoCandidato): string {
  const linhas: [string, string | null][] = [
    ["Nome completo", c.nome_completo],
    ["Nome de colete", c.nome_colete],
    ["Telefone", c.telefone],
    ["Nascimento", fmtData(c.nascimento)],
    ["CPF", c.cpf],
    ["RG", c.rg],
    ["Profissão", c.profissao],
    ["Email", c.email],
    ["Endereço", [c.endereco_rua, c.endereco_bairro, c.endereco_cidade, c.endereco_estado, c.endereco_cep].filter(Boolean).join(", ") || null],
    ["Camiseta", c.tamanho_camiseta],
    ["Colete", [c.colete_tipo, c.tamanho_colete].filter(Boolean).join(" - ") || null],
    ["Forma de pagamento", c.forma_pagamento],
    ["Contato de emergência", c.contato_emergencia],
    ["Comando responsável", c.comando_responsavel],
    ["DR responsável", c.diretor_regional_responsavel],
    ["Recebido de", [c.expansao_nome, c.expansao_telefone].filter(Boolean).join(" - ") || null],
    ["Data de recebimento", fmtData(c.data_recebimento)],
  ];
  return linhas
    .filter(([, v]) => v)
    .map(([k, v]) => `• ${k}: ${v}`)
    .join("\n");
}

/* ---------- Linha do tempo (histórico detalhado) ---------- */
function LinhaDoTempo({ c }: { c: ExpansaoCandidato }) {
  const resultado = ["efetivado", "efetivado_reportado"].includes(c.status) ? "Efetivado em"
    : ["desistente", "desistente_reportado"].includes(c.status) ? "Desistência em"
    : c.status === "cancelado" ? "Cancelado em" : "Resultado (efetivação ou desistência)";
  const retorno = c.retorno_dd_status ? RETORNOS_DIVISAO[c.retorno_dd_status as RetornoDivisao]?.label : null;
  const com = (data: string | null, complemento: string | null | undefined) =>
    data ? [data, complemento].filter(Boolean).join(" · ") : null;
  const etapas: { label: string; valor: string | null }[] = [
    { label: "Ficha recebida da Expansão", valor: com(fmtData(c.data_recebimento), c.expansao_nome) },
    { label: "Cadastrada no portal", valor: com(fmtDataHora(c.created_at), c.cadastrado_por_nome) },
    { label: "Enviada ao Diretor de Divisão", valor: com(fmtDataHora(c.enviado_em), [c.enviado_para_nome, c.divisoes?.nome].filter(Boolean).join(" · ") || null) },
    ...(c.retorno_dd_em ? [{ label: "Retorno do Diretor de Divisão", valor: com(fmtDataHora(c.retorno_dd_em), retorno) }] : []),
    { label: "Contato com o candidato", valor: fmtData(c.contato_em) },
    { label: resultado, valor: fmtDataHora(c.baixa_em) },
    ...(c.baixa_observacao ? [{ label: "Observação", valor: c.baixa_observacao }] : []),
    { label: "Reportado à Expansão", valor: fmtDataHora(c.reportado_em) },
  ];

  return (
    <div className="mt-2 border-l-2 border-muted pl-3 space-y-1.5">
      {etapas.map(({ label, valor }) => (
        <div key={label} className="text-xs">
          <span className="font-medium text-muted-foreground">{label}:</span>{" "}
          <span>{valor || "—"}</span>
        </div>
      ))}
    </div>
  );
}

const toneClass: Record<string, string> = {
  red: "border-l-4 border-l-destructive",
  green: "border-l-4 border-l-green-600",
  blue: "border-l-4 border-l-blue-600",
  gray: "border-l-4 border-l-muted-foreground",
};

function FichaDetalhe({ c }: { c: ExpansaoCandidato }) {
  const rows: [string, string | null][] = [
    ["Nome completo", c.nome_completo],
    ["Telefone", c.telefone],
    ["Nascimento", c.nascimento],
    ["CPF", c.cpf],
    ["Profissão", c.profissao],
    ["Email", c.email],
    ["Endereço", [c.endereco_rua, c.endereco_bairro, c.endereco_cidade, c.endereco_estado, c.endereco_cep].filter(Boolean).join(", ") || null],
    ["Camiseta", c.tamanho_camiseta],
    ["Colete", [c.colete_tipo, c.tamanho_colete].filter(Boolean).join(" - ") || null],
    ["Comando resp.", c.comando_responsavel],
    ["DR resp.", c.diretor_regional_responsavel],
    ["Recebido de", [c.expansao_nome, c.expansao_telefone].filter(Boolean).join(" - ") || null],
    ["Data recebimento", c.data_recebimento],
    ["Data contato", c.contato_em],
    ["Observação", c.baixa_observacao],
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs mt-2 bg-muted/40 p-2 rounded">
      {rows.map(([k, v]) => (
        <div key={k}><span className="font-medium">{k}:</span> {v || "—"}</div>
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: ExpansaoStatus }) {
  const m = STATUS_META[status];
  return <Badge variant="outline" className="text-[10px]">{m.label}</Badge>;
}

/* Ficha aberta a partir de um aviso de pendência: rola até ela e destaca. */
function useFichaDestacada(pronto: boolean) {
  const [searchParams] = useSearchParams();
  const fichaId = searchParams.get("ficha");
  useEffect(() => {
    if (!pronto || !fichaId) return;
    document.getElementById(`ficha-${fichaId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [pronto, fichaId]);
  return (id: string) => (id === fichaId ? " ring-2 ring-primary ring-offset-2 ring-offset-background" : "");
}

function useExpansaoCtx() {
  const { user } = useAuth();
  const { profile } = useProfile(user?.id);
  const regionalId = profile?.regional_id || null;
  const data = useExpansaoCandidatos(regionalId);
  return { user, profile, regionalId, ...data };
}

/* ---------- Enviar ficha ao DD (com WhatsApp) ---------- */
function EnviarFichaDD({ c, divisaoId, divisaoNome, profile, userId, update }: {
  c: ExpansaoCandidato; divisaoId: string | null; divisaoNome: string;
  profile: any; userId: string | null; update: any;
}) {
  const { data: dd } = useDiretorDivisao(divisaoId);
  const { data: templates } = useWhatsAppTemplates();
  const tpl = (templates || []).find((t: any) => t.chave === "expansao_envio_dd");

  const marcarEnviado = async () => {
    await update.mutateAsync({
      id: c.id, divisao_id: divisaoId, status: "enviado",
      enviado_em: new Date().toISOString(), enviado_por: userId,
      enviado_para_nome: dd?.nome || null,
      enviado_para_telefone: dd?.telefone || null,
    });
    notify("Ficha enviada ao Diretor de Divisão.");
  };

  if (!divisaoId) {
    return (
      <Button disabled className="gap-2 w-full">
        <Send className="h-4 w-4" />Selecione a divisão
      </Button>
    );
  }

  const payload = {
    diretor_divisao: dd?.nome || "Diretor",
    candidato_nome: c.nome_completo || "",
    candidato_colete: c.nome_colete || "",
    candidato_telefone: c.telefone || "",
    divisao: divisaoNome,
    regional: profile?.regional || "",
    diretor_regional: profile?.nome_colete || "",
    ficha_completa: buildFichaCompleta(c),
  };
  const corpo = tpl
    ? renderTemplate(tpl.corpo, payload)
    : `Caro Diretor ${dd?.nome || ""}, você recebeu uma nova ficha de candidato: ${c.nome_colete || c.nome_completo}.`;

  if (!dd?.telefone) {
    return (
      <div className="flex flex-col gap-1">
        <p className="text-[11px] text-muted-foreground">
          Diretor de Divisão sem telefone cadastrado — registre o envio e avise manualmente.
        </p>
        <Button onClick={marcarEnviado} className="gap-2 w-full">
          <Send className="h-4 w-4" />Marcar como enviada ao DD
        </Button>
      </div>
    );
  }

  return (
    <BotaoEnviarWhatsApp
      telefone={dd.telefone}
      destinatarioNome={dd.nome || "Diretor de Divisão"}
      mensagem={corpo}
      templateChave="expansao_envio_dd"
      templateTitulo={tpl?.titulo}
      moduloOrigem="expansao"
      divisaoId={divisaoId}
      label="Enviar ao DD (WhatsApp)"
      payload={payload}
      fullWidth
      onClickExtra={marcarEnviado}
    />
  );
}

/* ---------- Enviado ao DD: divisão + reenviar cobrança ---------- */
function EnviadoInfoDD({ c, profile }: { c: ExpansaoCandidato; profile: any }) {
  const { data: templates } = useWhatsAppTemplates();
  const tpl = (templates || []).find((t: any) => t.chave === "expansao_cobranca_dd");
  // Busca o Diretor de Divisão ATUAL como fallback (caso o envio tenha sido
  // registrado sem telefone, ou um DD com telefone tenha sido cadastrado depois).
  const { data: ddAtual } = useDiretorDivisao(c.divisao_id);

  const divisaoNome = c.divisoes?.nome || "—";
  const diretorTelefone = c.enviado_para_telefone || ddAtual?.telefone || null;
  const diretorNome = c.enviado_para_nome || ddAtual?.nome || "Diretor de Divisão";

  const payload = {
    diretor_divisao: c.enviado_para_nome || "Diretor",
    candidato_nome: c.nome_completo || "",
    candidato_colete: c.nome_colete || "",
    candidato_telefone: c.telefone || "",
    divisao: divisaoNome,
    regional: profile?.regional || "",
    diretor_regional: profile?.nome_colete || "",
  };
  const corpo = tpl
    ? renderTemplate(tpl.corpo, payload)
    : `Caro Diretor ${diretorNome}, como está o andamento do candidato ${c.nome_colete || c.nome_completo} que enviei para a sua divisão?`;

  return (
    <div className="flex flex-col gap-2 mt-3 bg-muted/40 p-2 rounded text-xs">
      <div className="flex items-center gap-2">
        <IdCard className="h-3 w-3 shrink-0 text-muted-foreground" />
        <span><span className="font-medium">Ficha enviada à divisão:</span> {divisaoNome}</span>
      </div>
      <div className="flex items-center gap-2">
        <Phone className="h-3 w-3 shrink-0 text-muted-foreground" />
        <span><span className="font-medium">Diretor:</span> {diretorNome}{c.enviado_em ? ` · ${fmtDataHora(c.enviado_em)}` : ""}</span>
      </div>
      {c.retorno_dd_status && RETORNOS_DIVISAO[c.retorno_dd_status as RetornoDivisao] && (
        <div className="rounded border border-teal-300 dark:border-teal-700 bg-background p-2 space-y-1">
          <p className="font-semibold">Retorno da divisão: {RETORNOS_DIVISAO[c.retorno_dd_status as RetornoDivisao].label}</p>
          <p className="text-muted-foreground">
            {c.retorno_dd_por_nome ? `${c.retorno_dd_por_nome} · ` : ""}{fmtDataHora(c.retorno_dd_em)}
          </p>
          {c.retorno_dd_observacao && <p className="break-words whitespace-pre-wrap">Obs.: {c.retorno_dd_observacao}</p>}
        </div>
      )}
      {diretorTelefone ? (
        <BotaoEnviarWhatsApp
          telefone={diretorTelefone}
          destinatarioNome={diretorNome}
          mensagem={corpo}
          templateChave="expansao_cobranca_dd"
          templateTitulo={tpl?.titulo}
          moduloOrigem="expansao"
          divisaoId={c.divisao_id}
          label="Reenviar cobrança ao DD"
          size="sm"
          payload={payload}
          fullWidth
        />
      ) : (
        <p className="text-[11px] text-muted-foreground">
          Diretor de Divisão sem telefone cadastrado — não é possível reenviar.
        </p>
      )}
    </div>
  );
}

/* ---------- Candidatos ---------- */

export function CandidatosList() {
  const { user, profile, regionalId, data, isLoading, update } = useExpansaoCtx() as any;
  const { divisoes } = useDivisoesPorRegional(regionalId);
  const [divSel, setDivSel] = useState<Record<string, string>>({});

  const candidatos: ExpansaoCandidato[] = (data || []).filter((c: ExpansaoCandidato) =>
    ["pendente", "enviado"].includes(c.status));

  const baixa = async (c: ExpansaoCandidato, status: ExpansaoStatus, payload: BaixaPayload) => {
    await update.mutateAsync({
      id: c.id, status,
      baixa_em: new Date().toISOString(), baixa_por: user?.id || null,
      contato_em: payload.contato_em, baixa_observacao: payload.observacao,
    });
    notify("Status atualizado.");
  };

  const destaque = useFichaDestacada(!isLoading);
  if (isLoading) return <p className="text-sm text-muted-foreground p-4">Carregando...</p>;
  if (candidatos.length === 0) return <p className="text-sm text-muted-foreground p-4">Nenhum candidato em aberto.</p>;

  return (
    <div className="space-y-3">
      {candidatos.map((c) => (
        <Card key={c.id} id={`ficha-${c.id}`} className={toneClass[STATUS_META[c.status].tone] + destaque(c.id)}>
          <CardContent className="p-3">
            <Collapsible>
              <div className="flex items-center justify-between gap-2">
                <CollapsibleTrigger className="flex items-center gap-2 text-left flex-1">
                  <ChevronDown className="h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-semibold text-sm">{c.nome_colete || c.nome_completo}</p>
                    <StatusBadge status={c.status} />
                  </div>
                </CollapsibleTrigger>
              </div>
              <CollapsibleContent><FichaDetalhe c={c} /></CollapsibleContent>
            </Collapsible>

            {c.status === "pendente" && (
              <div className="flex flex-col gap-2 mt-3">
                <Select value={divSel[c.id] || c.divisao_id || ""} onValueChange={(v) => setDivSel((p) => ({ ...p, [c.id]: v }))}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Selecionar divisão" /></SelectTrigger>
                  <SelectContent>
                    {divisoes.map((d) => <SelectItem key={d.id} value={d.id}>{d.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
                <EnviarFichaDD
                  c={c}
                  divisaoId={divSel[c.id] || c.divisao_id || null}
                  divisaoNome={divisoes.find((d) => d.id === (divSel[c.id] || c.divisao_id))?.nome || ""}
                  profile={profile}
                  userId={user?.id || null}
                  update={update}
                />
              </div>
            )}

            {c.status === "enviado" && <EnviadoInfoDD c={c} profile={profile} />}



            <div className="flex flex-wrap gap-2 mt-2">
              {(["efetivado", "desistente", "cancelado"] as ExpansaoStatus[]).map((s) => (
                <BaixaDialog
                  key={s}
                  candidatoNome={c.nome_colete || c.nome_completo || ""}
                  statusLabel={STATUS_META[s].label}
                  triggerLabel={STATUS_META[s].label}
                  requireContato={s !== "cancelado"}
                  onConfirm={(payload) => baixa(c, s, payload)}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/* ---------- Report WhatsApp (reutilizável) ---------- */
function ReportarBotao({ c, statusReportado, templateChave, label }: {
  c: ExpansaoCandidato; statusReportado: ExpansaoStatus; templateChave: string; label: string;
}) {
  const { user, profile, update } = useExpansaoCtx() as any;
  const { data: templates } = useWhatsAppTemplates();
  const tpl = (templates || []).find((t: any) => t.chave === templateChave);

  const payload = {
    candidato_nome: c.nome_completo || "",
    candidato_colete: c.nome_colete || "",
    candidato_telefone: c.telefone || "",
    regional: profile?.regional || "",
    divisao: c.divisoes?.nome || "",
    diretor_regional: profile?.nome_colete || "",
    status: STATUS_META[c.status].label,
    observacao: c.baixa_observacao || "—",
    data_contato: fmtData(c.contato_em) || "—",
    expansao_nome: c.expansao_nome || "",
  };
  const corpo = tpl
    ? renderTemplate(tpl.corpo, payload)
    : `Fala meu irmão ${c.expansao_nome || ""}, informo que o candidato ${c.nome_colete} (${c.nome_completo}) está com status: ${STATUS_META[c.status].label}.`;

  return (
    <BotaoEnviarWhatsApp
      telefone={c.expansao_telefone}
      destinatarioNome={c.expansao_nome || "Expansão"}
      mensagem={corpo}
      templateChave={templateChave}
      templateTitulo={tpl?.titulo}
      moduloOrigem="expansao"
      label={label}
      size="sm"
      payload={payload}
      onClickExtra={async () => {
        await update.mutateAsync({ id: c.id, status: statusReportado, reportado_em: new Date().toISOString(), reportado_por: user?.id || null });
      }}
    />
  );
}

/* ---------- Efetivados ---------- */
export function EfetivadosList() {
  const { data, isLoading } = useExpansaoCtx() as any;
  const lista: ExpansaoCandidato[] = (data || []).filter((c: ExpansaoCandidato) =>
    ["efetivado", "efetivado_reportado"].includes(c.status));
  const destaque = useFichaDestacada(!isLoading);
  if (isLoading) return <p className="text-sm text-muted-foreground p-4">Carregando...</p>;
  if (lista.length === 0) return <p className="text-sm text-muted-foreground p-4">Nenhum efetivado.</p>;
  return (
    <div className="space-y-3">
      {lista.map((c) => (
        <Card key={c.id} id={`ficha-${c.id}`} className={toneClass[STATUS_META[c.status].tone] + destaque(c.id)}>
          <CardContent className="p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-sm">{c.nome_colete || c.nome_completo}</p>
              <StatusBadge status={c.status} />
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-2">
              <IdCard className="h-3 w-3" />{c.divisoes?.nome || "—"}
            </p>
            <LinhaDoTempo c={c} />
            <FichaDetalhe c={c} />
            {(c.status === "efetivado" || c.status === "efetivado_reportado") && (
              <ReportarBotao
                c={c}
                statusReportado="efetivado_reportado"
                templateChave="expansao_efetivado"
                label={c.status === "efetivado_reportado" ? "Reenviar à Expansão" : "Reportar à Expansão"}
              />
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/* ---------- Histórico ---------- */
export function HistoricoList() {
  const { data, isLoading } = useExpansaoCtx() as any;
  const lista: ExpansaoCandidato[] = data || [];
  const destaque = useFichaDestacada(!isLoading);
  if (isLoading) return <p className="text-sm text-muted-foreground p-4">Carregando...</p>;
  if (lista.length === 0) return <p className="text-sm text-muted-foreground p-4">Nenhum registro.</p>;
  return (
    <div className="space-y-3">
      {lista.map((c) => (
        <Card key={c.id} id={`ficha-${c.id}`} className={toneClass[STATUS_META[c.status].tone] + destaque(c.id)}>
          <CardContent className="p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-sm">{c.nome_colete || c.nome_completo}</p>
              <StatusBadge status={c.status} />
            </div>
            <LinhaDoTempo c={c} />
            <Collapsible>
              <div className="flex items-center justify-between gap-2">
                <CollapsibleTrigger className="flex items-center gap-2 text-left flex-1 text-xs text-muted-foreground">
                  <ChevronDown className="h-4 w-4 shrink-0" />
                  Ver dados completos da ficha
                </CollapsibleTrigger>
              </div>
              <CollapsibleContent><FichaDetalhe c={c} /></CollapsibleContent>
            </Collapsible>
            {(c.status === "desistente" || c.status === "desistente_reportado") && (
              <ReportarBotao
                c={c}
                statusReportado="desistente_reportado"
                templateChave="expansao_desistente"
                label={c.status === "desistente_reportado" ? "Reenviar desistência à Expansão" : "Reportar desistência à Expansão"}
              />
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
