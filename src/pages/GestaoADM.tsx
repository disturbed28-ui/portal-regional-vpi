import { useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useScreenPermissionsBatch, getDefaultPermission } from "@/hooks/useScreenPermissionsBatch";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ArrowLeft, Users, DollarSign, GraduationCap, Cake, Clock, FileEdit, History, ClipboardCheck, XCircle, List, Award, Image, RefreshCw, AlertTriangle, UserMinus, UserX, ListChecks, CalendarRange, ClipboardList, CalendarDays, ShoppingBag } from "lucide-react";
import { useProfile } from "@/hooks/useProfile";
import { CriteriosAvaliacaoTab } from "@/components/admin/avaliacao/CriteriosAvaliacaoTab";
import { PeriodosAvaliacaoTab } from "@/components/admin/avaliacao/PeriodosAvaliacaoTab";
import { PendenciasAvaliacaoTab } from "@/components/admin/avaliacao/PendenciasAvaliacaoTab";
import { useUltimasAtualizacoes } from "@/hooks/useUltimasAtualizacoes";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "@/hooks/use-toast";
import { MensalidadesUploadCard } from "@/components/admin/MensalidadesUploadCard";
import { DashboardInadimplencia } from "@/components/relatorios/DashboardInadimplencia";
import { AniversariantesUploadCard } from "@/components/admin/AniversariantesUploadCard";
import { AniversariantesLista } from "@/components/admin/AniversariantesLista";
import { SolicitacaoTreinamento } from "@/components/admin/treinamento/SolicitacaoTreinamento";
import { HistoricoTreinamento } from "@/components/admin/treinamento/HistoricoTreinamento";
import { AprovacoesPendentes } from "@/components/admin/treinamento/AprovacoesPendentes";
import { EncerramentoTreinamento } from "@/components/admin/treinamento/EncerramentoTreinamento";
import { ListaIntegrantes } from "@/components/gestao/integrantes/ListaIntegrantes";
import { HistoricoAlteracoes } from "@/components/gestao/integrantes/HistoricoAlteracoes";
import { AtualizacaoIntegrantes } from "@/components/gestao/integrantes/AtualizacaoIntegrantes";
import { SolicitacaoEstagio } from "@/components/admin/estagio/SolicitacaoEstagio";
import { AprovacaoPendenteEstagio } from "@/components/admin/estagio/AprovacaoPendenteEstagio";
import { EncerramentoEstagio } from "@/components/admin/estagio/EncerramentoEstagio";
import { HistoricoEstagio } from "@/components/admin/estagio/HistoricoEstagio";
import { FlyersEstagioList } from "@/components/admin/estagio/flyers/FlyersEstagioList";
import { AfastadosGestaoTab } from "@/components/gestao/afastados/AfastadosGestaoTab";
import { DesligadosGestaoTab } from "@/components/gestao/desligados/DesligadosGestaoTab";
import { AgendasGestaoTab } from "@/components/admin/agendas/AgendasGestaoTab";
import { LojaGestaoTab } from "@/components/gestao/loja/LojaGestaoTab";
import { loja } from "@/lib/lojaVirtual";
import { pagamentosAdmin } from "@/lib/pagamentos";

// Todas as rotas que precisamos verificar permissões
const ALL_ROUTES = [
  '/gestao-adm',
  '/gestao-adm-integrantes',
  '/gestao-adm-integrantes-lista',
  '/gestao-adm-integrantes-historico',
  '/gestao-adm-integrantes-atualizacao',
  '/gestao-adm-inadimplencia',
  '/gestao-adm-treinamento',
  '/gestao-adm-treinamento-solicitacao',
  '/gestao-adm-treinamento-aprovacao',
  '/gestao-adm-treinamento-encerramento',
  '/gestao-adm-treinamento-historico',
  '/gestao-adm-estagio',
  '/gestao-adm-estagio-solicitacao',
  '/gestao-adm-estagio-aprovacao',
  '/gestao-adm-estagio-encerramento',
  '/gestao-adm-estagio-historico',
  '/gestao-adm-estagio-flyers',
  '/gestao-adm-aniversariantes',
  '/gestao-adm-afastamentos',
  '/gestao-adm-desligados',
  '/gestao-adm/criterios-avaliacao',
  '/gestao-adm/periodos-avaliacao',
  '/gestao-adm/pendencias-avaliacao',
  '/gestao-adm-agendas',
  '/gestao-adm-pagamentos',
];

const GestaoADM = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { profile } = useProfile(user?.id);
  const regionalId = profile?.regional_id || null;
  
  // Buscar todas as permissões em lote (2-3 queries em vez de 72+)
  const { permissions, loading } = useScreenPermissionsBatch(ALL_ROUTES, '/gestao-adm', user?.id);

  // Helper para obter permissão de uma rota
  const getPerm = (route: string) => permissions[route] || getDefaultPermission();

  // Permissões da página principal
  const hasAccess = getPerm('/gestao-adm').hasAnyAccess;

  // Buscar datas de última atualização
  const { data: atualizacoes } = useUltimasAtualizacoes(!loading && hasAccess);

  // Permissões das abas principais
  const integrantesP = getPerm('/gestao-adm-integrantes');
  const inadimplenciaP = getPerm('/gestao-adm-inadimplencia');
  const treinamentoP = getPerm('/gestao-adm-treinamento');
  const estagioP = getPerm('/gestao-adm-estagio');
  const aniversariantesP = getPerm('/gestao-adm-aniversariantes');
  const afastamentosP = getPerm('/gestao-adm-afastamentos');
  const desligadosP = getPerm('/gestao-adm-desligados');
  const criteriosAvalP = getPerm('/gestao-adm/criterios-avaliacao');
  const periodosAvalP = getPerm('/gestao-adm/periodos-avaliacao');
  const pendenciasAvalP = getPerm('/gestao-adm/pendencias-avaliacao');
  const agendasP = getPerm('/gestao-adm-agendas');
  const pagamentosP = getPerm('/gestao-adm-pagamentos');
  // Pagamentos não herda acesso da tela-mãe nem de papéis amplos: o servidor diz
  // se a pessoa é da regional dona da conta (ver) e se é o Diretor Regional (gerenciar).
  const { data: acessoPagamentos } = useQuery({
    queryKey: ['permissao-pagamentos', user?.id],
    enabled: !!user?.id && pagamentosP.hasAccess,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      try {
        return await pagamentosAdmin<{ ver: boolean; gerenciar: boolean }>('acesso');
      } catch {
        return { ver: false, gerenciar: false };
      }
    },
  });
  const podeVerPagamentos = pagamentosP.hasAccess && acessoPagamentos?.ver === true;
  // Loja Virtual (Vendas e Distribuição): também decidido pelo servidor, que
  // confere regional, cargo e matriz. A aba reúne Pagamentos, Vendas e Distribuição.
  const { data: acessoLoja } = useQuery({
    queryKey: ['permissao-loja', user?.id],
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      try {
        return await loja<{ nivel: string | null; vendas: boolean; distribuicao: boolean }>('acesso');
      } catch {
        return { nivel: null, vendas: false, distribuicao: false };
      }
    },
  });
  const podeVerVendas = acessoLoja?.vendas === true;
  const podeVerDistribuicao = acessoLoja?.distribuicao === true;
  const podeVerLoja = podeVerPagamentos || podeVerVendas || podeVerDistribuicao;

  // Permissões das sub-abas de Integrantes
  const listaP = getPerm('/gestao-adm-integrantes-lista');
  const historicoIntegrantesP = getPerm('/gestao-adm-integrantes-historico');
  const atualizacaoP = getPerm('/gestao-adm-integrantes-atualizacao');

  // Permissões das sub-abas de Treinamento
  const solicitacaoP = getPerm('/gestao-adm-treinamento-solicitacao');
  const aprovacaoP = getPerm('/gestao-adm-treinamento-aprovacao');
  const encerramentoP = getPerm('/gestao-adm-treinamento-encerramento');
  const historicoTreinamentoP = getPerm('/gestao-adm-treinamento-historico');

  // Permissões das sub-abas de Estágio
  const solicitacaoEstagioP = getPerm('/gestao-adm-estagio-solicitacao');
  const aprovacaoEstagioP = getPerm('/gestao-adm-estagio-aprovacao');
  const encerramentoEstagioP = getPerm('/gestao-adm-estagio-encerramento');
  const historicoEstagioP = getPerm('/gestao-adm-estagio-historico');
  const flyersP = getPerm('/gestao-adm-estagio-flyers');


  // Montar lista de abas visíveis
  const visibleTabs = useMemo(() => {
    const allTabs = [
      { value: "integrantes", label: "Integrantes", icon: Users, hasAccess: integrantesP.hasAnyAccess },
      { value: "inadimplencia", label: "Inadimplência", icon: DollarSign, hasAccess: inadimplenciaP.hasAnyAccess },
      { value: "treinamento", label: "Treinamento", icon: GraduationCap, hasAccess: treinamentoP.hasAnyAccess },
      { value: "estagio", label: "Estágio", icon: Award, hasAccess: estagioP.hasAnyAccess },
      { value: "aniversariantes", label: "Aniversários", icon: Cake, hasAccess: aniversariantesP.hasAnyAccess },
      { value: "afastamentos", label: "Afastados", icon: UserMinus, hasAccess: afastamentosP.hasAnyAccess },
      { value: "desligados", label: "Desligados", icon: UserX, hasAccess: desligadosP.hasAnyAccess },
      { value: "avaliacao", label: "Avaliação dos Integrantes", icon: ClipboardList, hasAccess: criteriosAvalP.hasAnyAccess || periodosAvalP.hasAnyAccess || pendenciasAvalP.hasAnyAccess },
      { value: "agendas", label: "Agenda", icon: CalendarDays, hasAccess: agendasP.hasAnyAccess },
      { value: "loja", label: "Loja Virtual", icon: ShoppingBag, hasAccess: podeVerLoja },
    ];
    return allTabs.filter(tab => tab.hasAccess);
  }, [integrantesP.hasAnyAccess, inadimplenciaP.hasAnyAccess, treinamentoP.hasAnyAccess, estagioP.hasAnyAccess, aniversariantesP.hasAnyAccess, afastamentosP.hasAnyAccess, desligadosP.hasAnyAccess, criteriosAvalP.hasAnyAccess, periodosAvalP.hasAnyAccess, agendasP.hasAnyAccess, podeVerLoja]);

  // Sub-abas de Avaliação dos Integrantes
  const visibleAvaliacaoSubTabs = useMemo(() => {
    const allSubTabs = [
      { value: "criterios-avaliacao", label: "Critérios de Avaliação", icon: ListChecks, hasAccess: criteriosAvalP.hasAnyAccess },
      { value: "periodos-avaliacao", label: "Períodos de Avaliação", icon: CalendarRange, hasAccess: periodosAvalP.hasAnyAccess },
      { value: "pendencias-avaliacao", label: "Pendências de Avaliação", icon: AlertTriangle, hasAccess: pendenciasAvalP.hasAnyAccess },
    ];
    return allSubTabs.filter(tab => tab.hasAccess);
  }, [criteriosAvalP.hasAnyAccess, periodosAvalP.hasAnyAccess, pendenciasAvalP.hasAnyAccess]);

  const initialAvaliacaoSubTab = useMemo(() => {
    const urlMainTab = searchParams.get('mainTab');
    const urlSubTab = searchParams.get('subTab');
    if (urlMainTab === 'avaliacao' && urlSubTab && visibleAvaliacaoSubTabs.some(t => t.value === urlSubTab)) {
      return urlSubTab;
    }
    return visibleAvaliacaoSubTabs[0]?.value || 'criterios-avaliacao';
  }, [searchParams, visibleAvaliacaoSubTabs]);

  // Montar lista de sub-abas de Integrantes visíveis
  const visibleIntegrantesSubTabs = useMemo(() => {
    const allSubTabs = [
      { value: "lista", label: "Lista", shortLabel: "Lista", icon: List, hasAccess: listaP.hasAnyAccess },
      { value: "historico", label: "Histórico", shortLabel: "Hist.", icon: History, hasAccess: historicoIntegrantesP.hasAnyAccess },
      { value: "atualizacao", label: "Atualização", shortLabel: "Atual.", icon: RefreshCw, hasAccess: atualizacaoP.hasAnyAccess },
    ];
    return allSubTabs.filter(tab => tab.hasAccess);
  }, [listaP.hasAnyAccess, historicoIntegrantesP.hasAnyAccess, atualizacaoP.hasAnyAccess]);

  // Montar lista de sub-abas de Treinamento visíveis
  const visibleTreinamentoSubTabs = useMemo(() => {
    const allSubTabs = [
      { value: "solicitacao", label: "Solicitação", shortLabel: "Solic.", icon: FileEdit, hasAccess: solicitacaoP.hasAnyAccess },
      { value: "pendentes", label: "Aprovação Pendente", shortLabel: "Aprov.", icon: ClipboardCheck, hasAccess: aprovacaoP.hasAnyAccess },
      { value: "encerramento", label: "Encerramento", shortLabel: "Enc.", icon: XCircle, hasAccess: encerramentoP.hasAnyAccess },
      { value: "historico", label: "Histórico", shortLabel: "Hist.", icon: History, hasAccess: historicoTreinamentoP.hasAnyAccess },
    ];
    return allSubTabs.filter(tab => tab.hasAccess);
  }, [solicitacaoP.hasAnyAccess, aprovacaoP.hasAnyAccess, encerramentoP.hasAnyAccess, historicoTreinamentoP.hasAnyAccess]);

  // Montar lista de sub-abas de Estágio visíveis
  const visibleEstagioSubTabs = useMemo(() => {
    const allSubTabs = [
      { value: "solicitacao", label: "Solicitação", shortLabel: "Solic.", icon: FileEdit, hasAccess: solicitacaoEstagioP.hasAnyAccess },
      { value: "pendentes", label: "Aprovação Pendente", shortLabel: "Aprov.", icon: ClipboardCheck, hasAccess: aprovacaoEstagioP.hasAnyAccess },
      { value: "encerramento", label: "Encerramento", shortLabel: "Enc.", icon: XCircle, hasAccess: encerramentoEstagioP.hasAnyAccess },
      { value: "historico", label: "Histórico", shortLabel: "Hist.", icon: History, hasAccess: historicoEstagioP.hasAnyAccess },
      { value: "flyers", label: "Flyers", shortLabel: "Flyers", icon: Image, hasAccess: flyersP.hasAnyAccess },
    ];
    return allSubTabs.filter(tab => tab.hasAccess);
  }, [solicitacaoEstagioP.hasAnyAccess, aprovacaoEstagioP.hasAnyAccess, encerramentoEstagioP.hasAnyAccess, historicoEstagioP.hasAnyAccess, flyersP.hasAnyAccess]);


  // Determinar aba inicial baseado no que o usuário tem acesso
  const initialMainTab = useMemo(() => {
    // Links antigos de Pagamentos continuam valendo: a aba agora fica dentro de Loja Virtual.
    const pedida = searchParams.get('mainTab');
    const urlTab = pedida === 'pagamentos' ? 'loja' : pedida;
    if (urlTab && visibleTabs.some(t => t.value === urlTab)) {
      return urlTab;
    }
    return visibleTabs[0]?.value || 'integrantes';
  }, [searchParams, visibleTabs]);

  const initialIntegrantesSubTab = useMemo(() => {
    return visibleIntegrantesSubTabs[0]?.value || 'lista';
  }, [visibleIntegrantesSubTabs]);

  const initialTreinamentoSubTab = useMemo(() => {
    const urlSubTab = searchParams.get('subTab');
    if (urlSubTab && visibleTreinamentoSubTabs.some(t => t.value === urlSubTab)) {
      return urlSubTab;
    }
    return visibleTreinamentoSubTabs[0]?.value || 'solicitacao';
  }, [searchParams, visibleTreinamentoSubTabs]);

  const initialEstagioSubTab = useMemo(() => {
    const urlMainTab = searchParams.get('mainTab');
    const urlSubTab = searchParams.get('subTab');
    if (urlMainTab === 'estagio' && urlSubTab && visibleEstagioSubTabs.some(t => t.value === urlSubTab)) {
      return urlSubTab;
    }
    return visibleEstagioSubTabs[0]?.value || 'solicitacao';
  }, [searchParams, visibleEstagioSubTabs]);


  useEffect(() => {
    if (!loading && !hasAccess) {
      toast({
        title: "Acesso negado",
        description: "Você não tem permissão para acessar esta página.",
        variant: "destructive",
      });
      navigate("/");
    }
  }, [loading, hasAccess, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!hasAccess) {
    return null;
  }

  // Se não tiver acesso a nenhuma aba, mostrar mensagem
  if (visibleTabs.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/")}
              className="shrink-0"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-lg font-semibold text-foreground">Gestão ADM</h1>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 py-8">
          <Card className="border-border/50">
            <CardContent className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <Clock className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">Sem permissões</h3>
              <p className="text-sm text-muted-foreground max-w-xs">
                Você não tem permissão para acessar nenhuma funcionalidade desta página.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            className="shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold text-foreground">Gestão ADM</h1>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        <Tabs key={podeVerLoja ? "com-loja" : "base"} defaultValue={initialMainTab} className="w-full">
          <div className="overflow-x-auto -mx-4 px-4 pb-2">
            <TooltipProvider delayDuration={300}>
              <TabsList className="inline-flex w-max min-w-full h-auto bg-muted/50 p-1 gap-1">
                {visibleTabs.map((tab) => {
                  // Mapear valor da aba para o tipo de atualização
                  const tipoMap: Record<string, string> = {
                    integrantes: 'integrantes',
                    inadimplencia: 'inadimplencia',
                    aniversariantes: 'aniversariantes',
                    afastamentos: 'afastados',
                    desligados: 'desligados',
                  };
                  const atualizacao = atualizacoes?.find(a => a.tipo === tipoMap[tab.value]);
                  const isDesatualizado = atualizacao?.desatualizado ?? false;
                  const diasStr = atualizacao?.diasDesdeAtualizacao !== null && atualizacao?.diasDesdeAtualizacao !== undefined
                    ? `${atualizacao.diasDesdeAtualizacao}d`
                    : null;
                  const dataFormatada = atualizacao?.ultimaAtualizacao
                    ? format(new Date(atualizacao.ultimaAtualizacao), "dd/MM/yy", { locale: ptBR })
                    : null;
                  const tempoTexto = diasStr ? `há ${diasStr}` : dataFormatada;
                  const tooltipMsg = atualizacao
                    ? isDesatualizado
                      ? `⚠️ Última atualização há ${atualizacao.diasDesdeAtualizacao} dia(s) (${dataFormatada}). Necessário atualizar!`
                      : `✅ Atualizado há ${atualizacao.diasDesdeAtualizacao} dia(s) (${dataFormatada})`
                    : null;

                  const tabTrigger = (
                    <TabsTrigger
                      key={tab.value}
                      value={tab.value}
                      className={`flex-shrink-0 flex flex-col items-center gap-0.5 px-3 py-2 text-xs sm:text-sm whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm ${
                        isDesatualizado ? 'text-amber-600 dark:text-amber-400 border border-amber-400/50' : ''
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <tab.icon className="h-4 w-4 shrink-0" />
                        <span>{tab.label}</span>
                        {isDesatualizado && (
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                        )}
                      </div>
                      {tempoTexto && (
                        <span className={`text-[10px] leading-none ${isDesatualizado ? 'text-amber-600 dark:text-amber-400 font-medium' : 'text-muted-foreground'}`}>
                          {tempoTexto}
                        </span>
                      )}
                    </TabsTrigger>
                  );

                  if (tooltipMsg) {
                    return (
                      <Tooltip key={tab.value}>
                        <TooltipTrigger asChild>
                          {tabTrigger}
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="max-w-xs text-xs">
                          {tooltipMsg}
                        </TooltipContent>
                      </Tooltip>
                    );
                  }

                  return tabTrigger;
                })}
              </TabsList>
            </TooltipProvider>
          </div>

          <div className="mt-4">
            {integrantesP.hasAnyAccess && (
              <TabsContent value="integrantes" className="m-0">
                {visibleIntegrantesSubTabs.length > 0 ? (
                  <Tabs defaultValue={initialIntegrantesSubTab} className="w-full">
                    <div className="overflow-x-auto -mx-4 px-4 pb-2 mb-4">
                      <TabsList className="inline-flex w-max min-w-full h-auto bg-muted/30 p-1 gap-1">
                        {visibleIntegrantesSubTabs.map((subTab) => (
                          <TabsTrigger
                            key={subTab.value}
                            value={subTab.value}
                            className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm"
                          >
                            <subTab.icon className="h-3.5 w-3.5 shrink-0" />
                            <span>{subTab.label}</span>
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </div>

                    {listaP.hasAnyAccess && (
                      <TabsContent value="lista" className="m-0">
                        <ListaIntegrantes userId={user?.id} readOnly={listaP.isReadOnly || integrantesP.isReadOnly} />
                      </TabsContent>
                    )}

                    {historicoIntegrantesP.hasAnyAccess && (
                      <TabsContent value="historico" className="m-0">
                        <HistoricoAlteracoes />
                      </TabsContent>
                    )}

                    {atualizacaoP.hasAnyAccess && (
                      <TabsContent value="atualizacao" className="m-0">
                        <AtualizacaoIntegrantes userId={user?.id} readOnly={atualizacaoP.isReadOnly || integrantesP.isReadOnly} />
                      </TabsContent>
                    )}
                  </Tabs>
                ) : (
                  <Card className="border-border/50">
                    <CardContent className="flex flex-col items-center justify-center py-12 px-4 text-center">
                      <Clock className="h-12 w-12 text-muted-foreground/50 mb-4" />
                      <h3 className="text-lg font-medium text-foreground mb-2">Sem permissões</h3>
                      <p className="text-sm text-muted-foreground max-w-xs">
                        Você não tem permissão para acessar nenhuma sub-aba de Integrantes.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            )}

            {inadimplenciaP.hasAnyAccess && (
              <TabsContent value="inadimplencia" className="m-0">
                <div className="space-y-4">
                  <MensalidadesUploadCard readOnly={inadimplenciaP.isReadOnly} />
                  <DashboardInadimplencia userId={user?.id} readOnly={inadimplenciaP.isReadOnly} />
                </div>
              </TabsContent>
            )}

            {treinamentoP.hasAnyAccess && (
              <TabsContent value="treinamento" className="m-0">
                {visibleTreinamentoSubTabs.length > 0 ? (
                  <Tabs defaultValue={initialTreinamentoSubTab} className="w-full">
                    <div className="overflow-x-auto -mx-4 px-4 pb-2 mb-4">
                      <TabsList className="inline-flex w-max min-w-full h-auto bg-muted/30 p-1 gap-1">
                        {visibleTreinamentoSubTabs.map((subTab) => (
                          <TabsTrigger
                            key={subTab.value}
                            value={subTab.value}
                            className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm"
                          >
                            <subTab.icon className="h-3.5 w-3.5 shrink-0" />
                            <span>{subTab.label}</span>
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </div>

                    {solicitacaoP.hasAnyAccess && (
                      <TabsContent value="solicitacao" className="m-0">
                        <SolicitacaoTreinamento userId={user?.id} readOnly={solicitacaoP.isReadOnly || treinamentoP.isReadOnly} />
                      </TabsContent>
                    )}

                    {aprovacaoP.hasAnyAccess && (
                      <TabsContent value="pendentes" className="m-0">
                        <AprovacoesPendentes userId={user?.id} readOnly={aprovacaoP.isReadOnly || treinamentoP.isReadOnly} />
                      </TabsContent>
                    )}

                    {encerramentoP.hasAnyAccess && (
                      <TabsContent value="encerramento" className="m-0">
                        <EncerramentoTreinamento userId={user?.id} readOnly={encerramentoP.isReadOnly || treinamentoP.isReadOnly} />
                      </TabsContent>
                    )}

                    {historicoTreinamentoP.hasAnyAccess && (
                      <TabsContent value="historico" className="m-0">
                        <HistoricoTreinamento userId={user?.id} readOnly={historicoTreinamentoP.isReadOnly || treinamentoP.isReadOnly} />
                      </TabsContent>
                    )}
                  </Tabs>
                ) : (
                  <Card className="border-border/50">
                    <CardContent className="flex flex-col items-center justify-center py-12 px-4 text-center">
                      <Clock className="h-12 w-12 text-muted-foreground/50 mb-4" />
                      <h3 className="text-lg font-medium text-foreground mb-2">Sem permissões</h3>
                      <p className="text-sm text-muted-foreground max-w-xs">
                        Você não tem permissão para acessar nenhuma sub-aba de Treinamento.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            )}

            {estagioP.hasAnyAccess && (
              <TabsContent value="estagio" className="m-0">
                {visibleEstagioSubTabs.length > 0 ? (
                  <Tabs defaultValue={initialEstagioSubTab} className="w-full">
                    <div className="overflow-x-auto -mx-4 px-4 pb-2 mb-4">
                      <TabsList className="inline-flex w-max min-w-full h-auto bg-muted/30 p-1 gap-1">
                        {visibleEstagioSubTabs.map((subTab) => (
                          <TabsTrigger
                            key={subTab.value}
                            value={subTab.value}
                            className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm"
                          >
                            <subTab.icon className="h-3.5 w-3.5 shrink-0" />
                            <span>{subTab.label}</span>
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </div>

                    {solicitacaoEstagioP.hasAnyAccess && (
                      <TabsContent value="solicitacao" className="m-0">
                        <SolicitacaoEstagio userId={user?.id} readOnly={solicitacaoEstagioP.isReadOnly || estagioP.isReadOnly} />
                      </TabsContent>
                    )}

                    {aprovacaoEstagioP.hasAnyAccess && (
                      <TabsContent value="pendentes" className="m-0">
                        <AprovacaoPendenteEstagio userId={user?.id} readOnly={aprovacaoEstagioP.isReadOnly || estagioP.isReadOnly} />
                      </TabsContent>
                    )}

                    {encerramentoEstagioP.hasAnyAccess && (
                      <TabsContent value="encerramento" className="m-0">
                        <EncerramentoEstagio userId={user?.id} readOnly={encerramentoEstagioP.isReadOnly || estagioP.isReadOnly} />
                      </TabsContent>
                    )}

                    {historicoEstagioP.hasAnyAccess && (
                      <TabsContent value="historico" className="m-0">
                        <HistoricoEstagio userId={user?.id} readOnly={historicoEstagioP.isReadOnly || estagioP.isReadOnly} />
                      </TabsContent>
                    )}

                    {flyersP.hasAnyAccess && (
                      <TabsContent value="flyers" className="m-0">
                        <FlyersEstagioList userId={user?.id} readOnly={flyersP.isReadOnly || estagioP.isReadOnly} />
                      </TabsContent>
                    )}
                  </Tabs>
                ) : (
                  <Card className="border-border/50">
                    <CardContent className="flex flex-col items-center justify-center py-12 px-4 text-center">
                      <Clock className="h-12 w-12 text-muted-foreground/50 mb-4" />
                      <h3 className="text-lg font-medium text-foreground mb-2">Sem permissões</h3>
                      <p className="text-sm text-muted-foreground max-w-xs">
                        Você não tem permissão para acessar nenhuma sub-aba de Estágio.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            )}

            {aniversariantesP.hasAnyAccess && (
              <TabsContent value="aniversariantes" className="m-0">
                <div className="space-y-4">
                  <AniversariantesUploadCard readOnly={aniversariantesP.isReadOnly} />
                  <AniversariantesLista userId={user?.id} />
                </div>
              </TabsContent>
            )}

            {afastamentosP.hasAnyAccess && (
              <TabsContent value="afastamentos" className="m-0">
                <AfastadosGestaoTab userId={user?.id} readOnly={afastamentosP.isReadOnly} />
              </TabsContent>
            )}

            {desligadosP.hasAnyAccess && (
              <TabsContent value="desligados" className="m-0">
                <DesligadosGestaoTab userId={user?.id} readOnly={desligadosP.isReadOnly} />
              </TabsContent>
            )}

            {(criteriosAvalP.hasAnyAccess || periodosAvalP.hasAnyAccess || pendenciasAvalP.hasAnyAccess) && (
              <TabsContent value="avaliacao" className="m-0">
                {visibleAvaliacaoSubTabs.length > 0 ? (
                  <Tabs defaultValue={initialAvaliacaoSubTab} className="w-full">
                    <div className="overflow-x-auto -mx-4 px-4 pb-2 mb-4">
                      <TabsList className="inline-flex w-max min-w-full h-auto bg-muted/30 p-1 gap-1">
                        {visibleAvaliacaoSubTabs.map((subTab) => (
                          <TabsTrigger
                            key={subTab.value}
                            value={subTab.value}
                            className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm"
                          >
                            <subTab.icon className="h-3.5 w-3.5 shrink-0" />
                            <span>{subTab.label}</span>
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </div>

                    {criteriosAvalP.hasAnyAccess && (
                      <TabsContent value="criterios-avaliacao" className="m-0">
                        <CriteriosAvaliacaoTab regionalId={regionalId} readOnly={criteriosAvalP.isReadOnly} />
                      </TabsContent>
                    )}

                    {periodosAvalP.hasAnyAccess && (
                      <TabsContent value="periodos-avaliacao" className="m-0">
                        <PeriodosAvaliacaoTab userId={user?.id} regionalId={regionalId} readOnly={periodosAvalP.isReadOnly} />
                      </TabsContent>
                    )}

                    {pendenciasAvalP.hasAnyAccess && (
                      <TabsContent value="pendencias-avaliacao" className="m-0">
                        <PendenciasAvaliacaoTab userId={user?.id} regionalId={regionalId} readOnly={pendenciasAvalP.isReadOnly} />
                      </TabsContent>
                    )}
                  </Tabs>
                ) : (
                  <Card className="border-border/50">
                    <CardContent className="flex flex-col items-center justify-center py-12 px-4 text-center">
                      <Clock className="h-12 w-12 text-muted-foreground/50 mb-4" />
                      <h3 className="text-lg font-medium text-foreground mb-2">Sem permissões</h3>
                      <p className="text-sm text-muted-foreground max-w-xs">
                        Você não tem permissão para acessar nenhuma sub-aba de Avaliação.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            )}

            {agendasP.hasAnyAccess && (
              <TabsContent value="agendas" className="m-0">
                <AgendasGestaoTab readOnly={agendasP.isReadOnly} />
              </TabsContent>
            )}

            {podeVerLoja && (
              <TabsContent value="loja" className="m-0">
                <LojaGestaoTab
                  pagamentos={podeVerPagamentos}
                  pagamentosSomenteLeitura={acessoPagamentos?.gerenciar !== true}
                  vendas={podeVerVendas}
                  distribuicao={podeVerDistribuicao}
                />
              </TabsContent>
            )}
          </div>
        </Tabs>
      </div>
    </div>
  );
};

export default GestaoADM;
