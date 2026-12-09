import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUS_PAGAMENTO } from "@/lib/pagamentos";
import { nomeModulo, type FiltrosPagamentos } from "./tipos";

interface Props {
  filtros: FiltrosPagamentos;
  onChange: (p: Partial<FiltrosPagamentos>) => void;
  divisoes: { id: string; nome: string }[];
  modulos: string[];
}

const TODOS = "todos";

export const FiltrosPagamentosBar = ({ filtros, onChange, divisoes, modulos }: Props) => (
  <div className="space-y-3">
    <div
      className={`rounded-md border px-3 py-2 text-sm font-medium ${
        filtros.ambiente === "teste"
          ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400"
          : "border-border bg-muted/40 text-foreground"
      }`}
    >
      {filtros.ambiente === "teste"
        ? "Mostrando somente o AMBIENTE DE TESTE — nenhum valor abaixo é dinheiro real."
        : "Mostrando somente PRODUÇÃO (pagamentos reais). Produção ainda não está habilitada nesta etapa."}
    </div>
    <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
      <div className="space-y-1">
        <Label className="text-xs">Ambiente</Label>
        <Select value={filtros.ambiente} onValueChange={(v) => onChange({ ambiente: v as FiltrosPagamentos["ambiente"] })}>
          <SelectTrigger aria-label="Ambiente"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="teste">Teste</SelectItem>
            <SelectItem value="producao">Produção</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Status</Label>
        <Select value={filtros.status || TODOS} onValueChange={(v) => onChange({ status: v === TODOS ? "" : v })}>
          <SelectTrigger aria-label="Status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos</SelectItem>
            {Object.entries(STATUS_PAGAMENTO).map(([k, s]) => <SelectItem key={k} value={k}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="pg-de" className="text-xs">De</Label>
        <Input id="pg-de" type="date" value={filtros.de} onChange={(e) => onChange({ de: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="pg-ate" className="text-xs">Até</Label>
        <Input id="pg-ate" type="date" value={filtros.ate} onChange={(e) => onChange({ ate: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Divisão</Label>
        <Select value={filtros.divisaoId || TODOS} onValueChange={(v) => onChange({ divisaoId: v === TODOS ? "" : v })}>
          <SelectTrigger aria-label="Divisão"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todas</SelectItem>
            {divisoes.map((d) => <SelectItem key={d.id} value={d.id}>{d.nome}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Módulo de origem</Label>
        <Select value={filtros.modulo || TODOS} onValueChange={(v) => onChange({ modulo: v === TODOS ? "" : v })}>
          <SelectTrigger aria-label="Módulo de origem"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos</SelectItem>
            {modulos.map((m) => <SelectItem key={m} value={m}>{nomeModulo(m)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </div>
  </div>
);
