import { useSearchParams } from "react-router-dom";
import { CreditCard, PackageCheck, ShoppingBag } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PagamentosGestaoTab } from "@/components/gestao/pagamentos/PagamentosGestaoTab";
import { DistribuicaoLoja } from "./DistribuicaoLoja";
import { VendasLoja } from "./VendasLoja";

interface Props {
  /** Central de Pagamentos: mesmas regras de sempre, decididas pelo servidor. */
  pagamentos: boolean;
  pagamentosSomenteLeitura: boolean;
  vendas: boolean;
  distribuicao: boolean;
}

/**
 * Gestão ADM > Loja Virtual. Reúne Pagamentos (a Central existente, sem
 * duplicar), Vendas e Distribuição. Links antigos de Pagamentos continuam valendo.
 */
export const LojaGestaoTab = ({ pagamentos, pagamentosSomenteLeitura, vendas, distribuicao }: Props) => {
  const [params, setParams] = useSearchParams();
  const abas = [
    { value: "pagamentos", label: "Pagamentos", icon: CreditCard, visivel: pagamentos },
    { value: "vendas", label: "Vendas", icon: ShoppingBag, visivel: vendas },
    { value: "distribuicao", label: "Distribuição", icon: PackageCheck, visivel: distribuicao },
  ].filter((a) => a.visivel);
  const linkAntigo = params.get("mainTab") === "pagamentos" || (!params.get("lojaTab") && !!params.get("pgTab"));
  const pedida = params.get("lojaTab") ?? (linkAntigo ? "pagamentos" : null);
  const atual = pedida && abas.some((a) => a.value === pedida) ? pedida : abas[0]?.value;

  const trocar = (valor: string) => {
    setParams((antes) => {
      const p = new URLSearchParams(antes);
      p.set("mainTab", "loja");
      p.set("lojaTab", valor);
      return p;
    }, { replace: true });
  };

  if (!atual) return null;
  return (
    <Tabs value={atual} onValueChange={trocar} className="w-full">
      <div className="-mx-4 mb-4 overflow-x-auto px-4 pb-2">
        <TabsList className="inline-flex h-auto w-max min-w-full gap-1 bg-muted/30 p-1">
          {abas.map((aba) => (
            <TabsTrigger key={aba.value} value={aba.value} className="flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm">
              <aba.icon className="h-3.5 w-3.5 shrink-0" />
              <span>{aba.label}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {pagamentos && <TabsContent value="pagamentos" className="m-0"><PagamentosGestaoTab readOnly={pagamentosSomenteLeitura} /></TabsContent>}
      {vendas && <TabsContent value="vendas" className="m-0"><VendasLoja /></TabsContent>}
      {distribuicao && <TabsContent value="distribuicao" className="m-0"><DistribuicaoLoja /></TabsContent>}
    </Tabs>
  );
};
