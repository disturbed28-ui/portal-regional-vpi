import { Badge } from "@/components/ui/badge";
import { statusPagamento } from "@/lib/pagamentos";
import { dataHora, NOMES_EVENTO, NOMES_ORIGEM, type EventoPagamento } from "./tipos";

export const EventosPagamentoLista = ({ eventos, vazio = "Nenhum evento registrado." }: { eventos: EventoPagamento[]; vazio?: string }) => {
  if (!eventos.length) return <p className="text-sm text-muted-foreground py-4 text-center">{vazio}</p>;
  return (
    <ul className="space-y-2">
      {eventos.map((e) => (
        <li key={e.id} className="rounded-md border border-border/60 p-3 text-sm space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">{NOMES_EVENTO[e.tipo] ?? e.tipo}</span>
            <span className="text-xs text-muted-foreground">{dataHora(e.created_at)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span>{NOMES_ORIGEM[e.origem] ?? e.origem}</span>
            {e.codigo && <span>· {e.codigo}</span>}
            {e.status_novo && e.status_anterior !== e.status_novo && (
              <span>
                · {e.status_anterior ? `${statusPagamento(e.status_anterior).label} → ` : ""}
                {statusPagamento(e.status_novo).label}
              </span>
            )}
            {e.resultado !== "aplicado" && <Badge variant="outline" className="text-[10px]">{e.resultado}</Badge>}
          </div>
          {e.detalhe && <p className="text-xs text-muted-foreground break-words">{e.detalhe}</p>}
        </li>
      ))}
    </ul>
  );
};
