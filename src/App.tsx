import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AccessLogProvider } from "@/components/AccessLogProvider";
import { AutoImportProvider } from "@/components/AutoImportProvider";
import { InstagramGuard } from "@/components/InstagramGuard";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Perfil from "./pages/Perfil";
import Admin from "./pages/Admin";
import AdminEstrutura from "./pages/AdminEstrutura";
import AdminDados from "./pages/AdminDados";
import AdminIntegrantes from "./pages/AdminIntegrantes";
import AdminPermissoes from "./pages/AdminPermissoes";
import AdminAlertas from "./pages/AdminAlertas";
import AdminLinksUteis from "./pages/AdminLinksUteis";
import AdminConfiguracaoDeltas from "./pages/AdminConfiguracaoDeltas";
import AdminLogs from "./pages/AdminLogs";
import AdminGestaoAcoesSociais from "./pages/AdminGestaoAcoesSociais";
import AdminHistoricoConexoes from "./pages/AdminHistoricoConexoes";
import AdminNotificacoesWhatsApp from "./pages/AdminNotificacoesWhatsApp";
import Agenda from "./pages/Agenda";
import Relatorios from "./pages/Relatorios";
import Organograma from "./pages/Organograma";
import ListasPresenca from "./pages/ListasPresenca";
import LinksUteis from "./pages/LinksUteis";
import PoliticaPrivacidade from "./pages/PoliticaPrivacidade";
import TermosServico from "./pages/TermosServico";
import NotFound from "./pages/NotFound";
import FlyerRedirect from "./pages/FlyerRedirect";
import AdminFormularios from "./pages/AdminFormularios";
import Formularios from "./pages/Formularios";
import FormularioRelatorioSemanal from "./pages/FormularioRelatorioSemanal";
import FormularioAcoesSociais from "./pages/FormularioAcoesSociais";
import AcoesSociais from "./pages/AcoesSociais";
import AdminEventosAgendaPendentes from "./pages/AdminEventosAgendaPendentes";
import GestaoADM from "./pages/GestaoADM";
import AvaliacaoIntegrantes from "./pages/AvaliacaoIntegrantes";
import Expansao from "./pages/Expansao";
import ConsultaIntegrante from "./pages/ConsultaIntegrante";
import Instalar from "./pages/Instalar";
import ControleInsights from "./pages/ControleInsights";
import ProtocoloViagem from "./pages/ProtocoloViagem";
import ProcessoDisciplinar from "./pages/ProcessoDisciplinar";
import PesquisaSatisfacao from "./pages/PesquisaSatisfacao";
import LojaVirtual from "./pages/LojaVirtual";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/pesquisa-satisfacao" element={<PesquisaSatisfacao />} />
          <Route path="*" element={<AuthProvider>
          <AccessLogProvider>
            <AutoImportProvider>
              <InstagramGuard>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/perfil" element={<Perfil />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/admin/estrutura" element={<AdminEstrutura />} />
                <Route path="/admin/dados" element={<AdminDados />} />
                <Route path="/admin/integrantes" element={<AdminIntegrantes />} />
                <Route path="/admin/permissoes" element={<AdminPermissoes />} />
                <Route path="/admin/alertas" element={<AdminAlertas />} />
                <Route path="/admin/links-uteis" element={<AdminLinksUteis />} />
                <Route path="/admin/configuracao-deltas" element={<AdminConfiguracaoDeltas />} />
                <Route path="/admin/acoes-sociais" element={<AdminGestaoAcoesSociais />} />
                <Route path="/admin/logs" element={<AdminLogs />} />
                <Route path="/admin/historico-conexoes" element={<AdminHistoricoConexoes />} />
                <Route path="/admin/notificacoes-whatsapp" element={<AdminNotificacoesWhatsApp />} />
                <Route path="/admin/eventos-agenda-pendentes" element={<AdminEventosAgendaPendentes />} />
                <Route path="/agenda" element={<Agenda />} />
                <Route path="/relatorios" element={<Relatorios />} />
                <Route path="/organograma" element={<Organograma />} />
                <Route path="/listas-presenca" element={<ListasPresenca />} />
                <Route path="/links-uteis" element={<LinksUteis />} />
                <Route path="/admin/formularios" element={<AdminFormularios />} />
                <Route path="/formularios" element={<Formularios />} />
                <Route path="/formularios/relatorio-semanal-divisao" element={<FormularioRelatorioSemanal />} />
                <Route path="/formularios/acoes_sociais" element={<FormularioAcoesSociais />} />
                <Route path="/formularios/controle-insights" element={<ControleInsights />} />
                <Route path="/formularios/protocolo-viagem" element={<ProtocoloViagem />} />
                <Route path="/formularios/processo-disciplinar" element={<ProcessoDisciplinar />} />
                <Route path="/formularios/loja-virtual" element={<LojaVirtual />} />
                <Route path="/acoes-sociais" element={<AcoesSociais />} />
                <Route path="/gestao-adm" element={<GestaoADM />} />
                <Route path="/avaliacao-integrantes" element={<AvaliacaoIntegrantes />} />
                <Route path="/expansao" element={<Expansao />} />
                <Route path="/consulta-integrante" element={<ConsultaIntegrante />} />
                <Route path="/instalar" element={<Instalar />} />
                <Route path="/cobranca-relatorios" element={<Navigate to="/relatorios?tab=cobranca" replace />} />
                <Route path="/politica-privacidade" element={<PoliticaPrivacidade />} />
                <Route path="/termos-servico" element={<TermosServico />} />
                <Route path="/flyer/:code" element={<FlyerRedirect />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
              </InstagramGuard>
            </AutoImportProvider>
          </AccessLogProvider>
          </AuthProvider>} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
