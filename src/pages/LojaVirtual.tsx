import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ClipboardList, LogIn, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CampanhaCard } from "@/components/loja/CampanhaCard";
import { MeusPedidos } from "@/components/loja/MeusPedidos";
import { useAuth } from "@/hooks/useAuth";
import { guardarRetornoLogin, loja, type CampanhaLoja } from "@/lib/lojaVirtual";

interface Inicio {
  eu: { nome_colete: string; divisao: string | null };
  campanhas: CampanhaLoja[];
}

/**
 * Formulários > Loja Virtual. Ferramenta interna de pedidos coletivos da
 * Regional: sem vitrine pública e sem compra sem login.
 */
const LojaVirtual = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user, loading: carregandoSessao, signInWithGoogle } = useAuth();
  const codigoCampanha = params.get("campanha");
  const pedidoDestacado = params.get("pedido");
  const aba = params.get("aba") === "pedidos" || pedidoDestacado ? "pedidos" : "campanhas";

  const { data, isLoading, error } = useQuery({
    queryKey: ["loja", "inicio"],
    enabled: !!user,
    retry: false,
    queryFn: () => loja<Inicio>("inicio"),
  });

  useEffect(() => {
    if (!codigoCampanha || !data) return;
    document.getElementById(`campanha-${codigoCampanha}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [codigoCampanha, data]);

  const trocarAba = (valor: string) => {
    const novo = new URLSearchParams(params);
    novo.set("aba", valor);
    novo.delete("pedido");
    setParams(novo, { replace: true });
  };

  const entrar = () => {
    // Depois do login o portal volta para "/", que lê este endereço e retorna à campanha.
    guardarRetornoLogin(`${window.location.pathname}${window.location.search}`);
    signInWithGoogle();
  };

  const cabecalho = (
    <div className="flex items-center gap-3">
      <Button variant="ghost" size="icon" onClick={() => navigate(user ? "/formularios" : "/")} aria-label="Voltar">
        <ArrowLeft className="h-5 w-5" />
      </Button>
      <div>
        <h1 className="text-xl font-bold">Loja Virtual</h1>
        <p className="text-xs text-muted-foreground">Pedidos coletivos da Regional Vale do Paraíba I – SP</p>
      </div>
    </div>
  );

  if (carregandoSessao) {
    return <div className="flex min-h-screen items-center justify-center bg-background"><p>Carregando…</p></div>;
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="mx-auto max-w-md space-y-6">
          {cabecalho}
          <Card>
            <CardContent className="space-y-4 p-6 text-center">
              <p className="font-medium">Entre no Portal VP1 para continuar</p>
              <p className="text-sm text-muted-foreground">
                As campanhas são exclusivas para integrantes da Regional. Depois do login você volta direto para esta página.
              </p>
              <Button className="h-11 w-full" onClick={entrar}><LogIn className="mr-2 h-4 w-4" /> Entrar com Google</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const campanhas = data?.campanhas ?? [];
  const ordenadas = codigoCampanha ? [...campanhas].sort((a, b) => Number(b.codigo === codigoCampanha) - Number(a.codigo === codigoCampanha)) : campanhas;
  const linkSemCampanha = !!codigoCampanha && !!data && !campanhas.some((c) => c.codigo === codigoCampanha);

  return (
    <div className="min-h-screen bg-background p-3 sm:p-4">
      <div className="mx-auto max-w-3xl space-y-4">
        {cabecalho}

        {error ? (
          <Card><CardContent role="alert" className="p-6 text-center text-sm">{(error as Error).message}</CardContent></Card>
        ) : (
          <Tabs value={aba} onValueChange={trocarAba} className="w-full">
            <TabsList className="grid h-auto w-full grid-cols-2">
              <TabsTrigger value="campanhas" className="gap-1.5 py-2 text-xs sm:text-sm"><ShoppingBag className="h-4 w-4 shrink-0" /> Campanhas disponíveis</TabsTrigger>
              <TabsTrigger value="pedidos" className="gap-1.5 py-2 text-xs sm:text-sm"><ClipboardList className="h-4 w-4 shrink-0" /> Meus pedidos</TabsTrigger>
            </TabsList>

            <TabsContent value="campanhas" className="mt-4 space-y-4">
              {isLoading && <p className="py-8 text-center text-sm text-muted-foreground">Carregando campanhas…</p>}
              {linkSemCampanha && (
                <Card><CardContent className="p-4 text-sm">A campanha deste link não está disponível no momento.</CardContent></Card>
              )}
              {data && !campanhas.length && (
                <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">Não há campanhas disponíveis no momento.</CardContent></Card>
              )}
              {data && ordenadas.map((c) => <CampanhaCard key={c.id} campanha={c} eu={data.eu} destacada={c.codigo === codigoCampanha} />)}
            </TabsContent>

            <TabsContent value="pedidos" className="mt-4">
              <MeusPedidos pedidoDestacado={pedidoDestacado} />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
};

export default LojaVirtual;
