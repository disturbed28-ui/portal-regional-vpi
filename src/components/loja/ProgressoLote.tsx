import { CheckCircle2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { resumoDoLote, type ProgressoLote as Dados } from "@/lib/lojaVirtual";

const un = (n: number, adjetivo: string) => `${n} ${n === 1 ? `unidade ${adjetivo}` : `unidades ${adjetivo}s`}`;

/** Progresso do lote: conta só unidades com pagamento confirmado (mais a Reserva Regional, mostrada à parte). */
export const ProgressoLote = ({ progresso, resumido = false }: { progresso: Dados; resumido?: boolean }) => {
  const lote = resumoDoLote(progresso.pagas, progresso.complementadas, progresso.lote_minimo);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-semibold">
          {progresso.pagas} de {progresso.lote_minimo} unidades pagas
        </p>
        {lote.atingido && (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-green-600 dark:text-green-400">
            <CheckCircle2 className="h-4 w-4" /> LOTE MÍNIMO ATINGIDO
          </span>
        )}
      </div>
      <Progress value={lote.percentual} className="h-3" aria-label={`${lote.garantidas} de ${progresso.lote_minimo} unidades garantidas`} />
      {!resumido && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
          <div><dt className="text-muted-foreground">Solicitadas</dt><dd className="font-medium">{progresso.solicitadas}</dd></div>
          <div><dt className="text-muted-foreground">Pagas</dt><dd className="font-medium">{progresso.pagas}</dd></div>
          <div><dt className="text-muted-foreground">Pendentes</dt><dd className="font-medium">{progresso.pendentes}</dd></div>
          <div><dt className="text-muted-foreground">Faltam para o lote</dt><dd className="font-medium">{lote.faltam}</dd></div>
        </dl>
      )}
      {progresso.complementadas > 0 && (
        <p className="text-xs text-muted-foreground">
          {un(progresso.pagas, "paga")} pelos integrantes. {un(progresso.complementadas, "complementada")} pela Regional.{" "}
          <span className="font-medium text-foreground">{un(lote.garantidas, "garantida")} para fabricação.</span>
        </p>
      )}
    </div>
  );
};
