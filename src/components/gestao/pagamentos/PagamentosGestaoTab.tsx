import { useSearchParams } from "react-router-dom";
import { FlaskConical, LayoutDashboard, ListOrdered, ScrollText, Settings } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfiguracaoPagamentos } from "./ConfiguracaoPagamentos";
import { LogsPagamentos } from "./LogsPagamentos";
import { TestePagamentos } from "./TestePagamentos";
import { TransacoesPagamentos } from "./TransacoesPagamentos";
import { VisaoGeralPagamentos } from "./VisaoGeralPagamentos";

const ABAS = [
  { value: "visao-geral", label: "Visão geral", icon: LayoutDashboard },
  { value: "transacoes", label: "Transações", icon: ListOrdered },
  { value: "configuracao", label: "Configuração", icon: Settings },
  { value: "logs", label: "Logs de integração", icon: ScrollText },
  { value: "teste", label: "Teste", icon: FlaskConical },
];

const SO_DIRETOR_REGIONAL = ["configuracao", "teste"];

/** Gestão ADM > Loja Virtual > Pagamentos. Configuração e Teste só para o Diretor Regional (readOnly = false), confirmado no servidor. */
export const PagamentosGestaoTab = ({ readOnly = false }: { readOnly?: boolean }) => {
  const [params, setParams] = useSearchParams();
  const abas = readOnly ? ABAS.filter((a) => !SO_DIRETOR_REGIONAL.includes(a.value)) : ABAS;
  const solicitada = params.get("pgTab");
  const atual = solicitada && abas.some((a) => a.value === solicitada) ? solicitada : "visao-geral";

  const trocar = (valor: string) => {
    const novo = new URLSearchParams(params);
    novo.set("mainTab", "loja");
    novo.set("lojaTab", "pagamentos");
    novo.set("pgTab", valor);
    setParams(novo, { replace: true });
  };

  return (
    <Tabs value={atual} onValueChange={trocar} className="w-full">
      <div className="overflow-x-auto -mx-4 px-4 pb-2 mb-4">
        <TabsList className="inline-flex w-max min-w-full h-auto bg-muted/30 p-1 gap-1">
          {abas.map((aba) => (
            <TabsTrigger
              key={aba.value}
              value={aba.value}
              className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm"
            >
              <aba.icon className="h-3.5 w-3.5 shrink-0" />
              <span>{aba.label}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value="visao-geral" className="m-0"><VisaoGeralPagamentos /></TabsContent>
      <TabsContent value="transacoes" className="m-0"><TransacoesPagamentos /></TabsContent>
      {!readOnly && <TabsContent value="configuracao" className="m-0"><ConfiguracaoPagamentos /></TabsContent>}
      <TabsContent value="logs" className="m-0"><LogsPagamentos /></TabsContent>
      {!readOnly && <TabsContent value="teste" className="m-0"><TestePagamentos /></TabsContent>}
    </Tabs>
  );
};
