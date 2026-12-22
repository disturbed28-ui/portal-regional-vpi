import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useUserRole } from "@/hooks/useUserRole";
import { useScreenPermissionsBatch } from "@/hooks/useScreenPermissionsBatch";
import { useToast } from "@/hooks/use-toast";
import { usePresence } from "@/hooks/usePresence";
import { OnlineUsersModal } from "@/components/OnlineUsersModal";
import { PendenciasModal } from "@/components/PendenciasModal";
import { MessagesIcon } from "@/components/chat/MessagesIcon";
import { ChatManager } from "@/components/chat/ChatManager";
import { useUnreadMessages } from "@/hooks/useChat";
import { usePendencias } from "@/hooks/usePendencias";
import { useLinksUteis } from "@/hooks/useLinksUteis";
import { removeAccents } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { QRCodeSVG } from "qrcode.react";
import { QrCode, X, Smartphone } from "lucide-react";
import { useState, useEffect } from "react";
import { useAdminCalendarSync } from "@/hooks/useAdminCalendarSync";
import { consumirRetornoLogin } from "@/lib/lojaVirtual";

const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading, signInWithGoogle, signOut } = useAuth();
  const { profile, loading: profileLoading } = useProfile(user?.id);
  const { hasRole, loading: roleLoading } = useUserRole(user?.id);
  const { onlineUsers, totalOnline } = usePresence(user?.id, profile?.nome_colete);
  const { unreadCount, highlight: msgHighlight } = useUnreadMessages(user?.id);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [pendingChatWith, setPendingChatWith] = useState<{ userId: string; name: string } | null>(null);
  const { links: linksAtivos } = useLinksUteis(true);
  
  // Batch único para todas as permissões de tela - elimina race conditions no refresh
  const permissionRoutes = ['/acoes-sociais', '/listas-presenca', '/relatorios', '/organograma', '/admin', '/gestao-adm', '/avaliacao-integrantes', '/expansao', '/consulta-integrante'];
  const { permissions, loading: loadingPermissions } = useScreenPermissionsBatch(permissionRoutes, '/', user?.id);
  
  const hasAcessoAcoesSociais = permissions['/acoes-sociais']?.hasAccess ?? false;
  const hasAcessoListasPresenca = permissions['/listas-presenca']?.hasAccess ?? false;
  const canSeeRelatorios = permissions['/relatorios']?.hasAccess ?? false;
  const canSeeOrganograma = permissions['/organograma']?.hasAccess ?? false;
  const canSeeAdmin = permissions['/admin']?.hasAccess ?? false;
  const hasAcessoGestaoADM = permissions['/gestao-adm']?.hasAccess ?? false;
  const hasAcessoAvaliacao = permissions['/avaliacao-integrantes']?.hasAccess ?? false;
  const hasAcessoExpansao = permissions['/expansao']?.hasAccess ?? false;
  const hasAcessoConsulta = permissions['/consulta-integrante']?.hasAccess ?? false;
  const [showQRCode, setShowQRCode] = useState(false);

  // Sincronização automática da Agenda para admins (detecta eventos cancelados/removidos)
  useAdminCalendarSync();

  // Determinar role para pendências
  const isAdmin = hasRole("admin");
  const isDiretorDivisao = hasRole("diretor_divisao");
  const isDiretorRegional = hasRole("diretor_regional") || hasRole("regional") || hasRole("adm_regional");
  const isModerator = hasRole("moderator");

  // Usar grau como fonte de verdade para escopo de pendências
  // Grau VI+ = Diretor de Divisão (escopo apenas da própria divisão)
  // Grau V   = Regional (escopo da regional)
  // Grau I-IV = Comando/Admin (escopo total ou regional se tiver regional_id)
  const grau = profile?.integrante?.grau || profile?.grau;
  const isGrauV = grau === 'V' || grau === '5';
  const isGrauVIOuMaior =
    isDiretorDivisao ||
    ['VI', 'VII', 'VIII', 'IX', 'X', '6', '7', '8', '9', '10'].includes(String(grau || '').toUpperCase());

  const pendenciaRole = isGrauVIOuMaior
    ? "diretor_divisao"
    : (isDiretorRegional || isGrauV)
      ? "regional"
      : isAdmin
        ? "admin"
        : "user";

  // PROTEÇÃO CRÍTICA: Só buscar pendências quando dados essenciais estiverem carregados
  const shouldFetchPendencias = !profileLoading && (
    // Admin e user sempre podem buscar
    (pendenciaRole === 'admin' || pendenciaRole === 'user') ||
    // Regional precisa de regional_id
    (pendenciaRole === 'regional' && profile?.regional_id) ||
    // Diretor de divisão PRECISA de divisao_id
    (pendenciaRole === 'diretor_divisao' && profile?.divisao_id)
  );

  const {
    pendencias,
    loading: pendenciasLoading,
    totalPendencias,
  } = usePendencias(
    shouldFetchPendencias ? user?.id : undefined,
    shouldFetchPendencias ? pendenciaRole : null,
    profile?.regional_id,
    profile?.divisao_id,
    profile?.integrante?.registro_id || undefined,
  );

  const isLoggedIn = !!user;
  const isLoadingProfile = isLoggedIn && profileLoading;

  // Link de campanha da Loja Virtual aberto sem sessão: depois do login, volta para ele.
  useEffect(() => {
    if (!isLoggedIn) return;
    const retorno = consumirRetornoLogin();
    if (retorno) navigate(retorno, { replace: true });
  }, [isLoggedIn, navigate]);

  // Redirecionar para perfil se usuário não tiver nome_colete
  useEffect(() => {
    if (isLoggedIn && !profileLoading && profile && !profile.nome_colete) {
      console.log("[Index] Usuário sem nome_colete, redirecionando para perfil...");
      navigate("/perfil");
    }
  }, [isLoggedIn, profileLoading, profile, navigate, toast]);

  const rawUserName = isLoadingProfile ? "Carregando..." : profile?.nome_colete || profile?.name || "Visitante";

  const userName =
    rawUserName === "Carregando..." || rawUserName === "Visitante" ? rawUserName : removeAccents(rawUserName);

  // DEBUG: Log state (comentado para evitar spam)
  // console.log('📊 Index state:', {
  //   isLoggedIn,
  //   profileLoading,
  //   profile,
  //   userName,
  //   userId: user?.id
  // });

  // Mapeamento de status com cores e icones
  const statusConfig = {
    Pendente: { color: "text-yellow-600", icon: "", label: "Pendente" },
    Analise: { color: "text-yellow-600", icon: "", label: "Em Analise" },
    Ativo: { color: "text-green-600", icon: "", label: "Ativo" },
    Recusado: { color: "text-red-600", icon: "", label: "Recusado" },
    Inativo: { color: "text-gray-500", icon: "", label: "Inativo" },
  };

  const profileStatus = profile?.profile_status || "Pendente";
  const currentStatus = statusConfig[profileStatus as keyof typeof statusConfig] || statusConfig["Pendente"];

  const userStatus = isLoadingProfile
    ? "Carregando..."
    : isLoggedIn
      ? `${profile?.status || "Online"}/${currentStatus.label}`
      : "Offline";

  const userPhoto = isLoadingProfile ? "" : profile?.photo_url || "";
  const isActive = profile?.profile_status === "Ativo";
  const isProfileIncomplete = isLoggedIn && !profile?.nome_colete;

  // DEBUG: Log roles para diagnóstico
  console.log("🔐 Roles Debug:", {
    userId: user?.id,
    roleLoading,
    isAdmin,
    isModerator,
    isDiretorRegional,
    isDiretorDivisao,
    isActive,
    profileStatus: profile?.profile_status,
    pendenciaRole,
  });

  const handleConnect = () => {
    signInWithGoogle();
  };

  const handleDisconnect = () => {
    signOut();
  };

  const handleAgenda = () => {
    navigate("/agenda");
  };

  const handleOrganograma = () => {
    navigate("/organograma");
  };

  const handlePerfil = () => {
    if (!isLoggedIn) {
      toast({
        title: "Acesso Negado",
        description: "Voce precisa estar conectado para acessar seu perfil",
        variant: "destructive",
      });
      return;
    }
    navigate("/perfil");
  };

  const handleAdmin = () => {
    navigate("/admin");
  };

  const handleRelatorios = () => {
    navigate("/relatorios");
  };

  const handleListasPresenca = () => {
    navigate("/listas-presenca");
  };

  return (
    <div className="landing-page min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-[360px] flex flex-col">
        {/* Container principal com altura fixa */}
        <div className="bg-card border border-border rounded-3xl p-6 flex flex-col min-h-[600px]">
          {/* Cabecalho */}
          <div className="text-center mb-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex-1" />
              <h1 className="text-2xl font-bold text-foreground tracking-wider">PORTAL REGIONAL</h1>
              <div className="flex-1 flex justify-end items-center gap-1">
                {isLoggedIn && totalOnline > 0 && (
                  <OnlineUsersModal
                    users={onlineUsers}
                    totalOnline={totalOnline}
                    currentUserId={user?.id}
                    onStartChat={(uid, name) => setPendingChatWith({ userId: uid, name })}
                  />
                )}
                {isLoggedIn && isActive && (
                  <MessagesIcon unreadCount={unreadCount} onClick={() => setInboxOpen(true)} pulse={msgHighlight} />
                )}
              </div>
            </div>
          <h2 className="text-lg text-muted-foreground tracking-wide">
            {profile?.regional 
              ? removeAccents(profile.regional)
                  .toUpperCase()
                  .replace(/^REGIONAL\s+/i, '')
              : "COMANDO"
            }
          </h2>
          </div>

          {/* Avatar */}
          <div className="flex justify-center items-center mb-4 relative">
            <img
              data-testid="home-avatar"
              src={userPhoto || "/images/skull.png"}
              alt=""
              width={128}
              height={128}
              loading="eager"
              fetchPriority="high"
              className="w-32 h-32 rounded-full bg-secondary border-2 border-border object-cover object-center"
              onError={(event) => {
                const image = event.currentTarget;
                if (image.getAttribute("src") !== "/images/skull.png") {
                  image.src = "/images/skull.png";
                }
              }}
            />
            {isLoggedIn && profile?.id && (
              <button
                onClick={() => setShowQRCode(true)}
                className="absolute right-[-20px] top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground flex items-center justify-center shadow-lg transition-all hover:scale-110"
                title="Ver QR Code"
              >
                <QrCode className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Nome e Status */}
          <div className="text-center mb-6">
            <div className="flex items-center justify-center gap-2 mb-1">
              <h3 className="text-xl font-semibold text-foreground">{userName}</h3>
              {isLoggedIn && !pendenciasLoading && (
                <PendenciasModal
                  pendencias={pendencias}
                  totalPendencias={totalPendencias}
                  userRole={pendenciaRole}
                  regionalId={profile?.regional_id || undefined}
                  userId={user?.id}
                />

              )}
            </div>

            {/* Cargo */}
            {isLoggedIn && profile?.integrante?.cargo_nome && (
              <p className="text-sm text-muted-foreground mb-1">
                {removeAccents(profile.integrante.cargo_nome)}
                {profile.integrante.grau && ` (${removeAccents(profile.integrante.grau)})`}
              </p>
            )}

            {/* Divisão */}
            {isLoggedIn && profile?.integrante?.divisao_texto && (
              <p className="text-sm text-muted-foreground mb-1">{removeAccents(profile.integrante.divisao_texto)}</p>
            )}

            {/* Status com Vinculado */}
            <p className={`text-sm font-medium ${isLoggedIn ? currentStatus.color : "text-muted-foreground"}`}>
              {userStatus}
              {isLoggedIn && profile?.integrante?.vinculado && <span>/Vinculado</span>}
            </p>
          </div>

          {/* Botoes - todos com o mesmo tamanho */}
          <div className="flex flex-col gap-3 mb-6">
            <Button
              onClick={isLoggedIn ? handleDisconnect : handleConnect}
              className="w-full h-12 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border rounded-xl"
            >
      {isLoggedIn ? "Desconectar" : "Conectar"}
            </Button>

            <Button
              onClick={handleAgenda}
              disabled={!isLoggedIn || !isActive}
              className="w-full h-12 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Agenda
            </Button>

            {linksAtivos.length > 0 && (
            <Button
              onClick={() => navigate("/links-uteis")}
              disabled={!isLoggedIn || !isActive}
              className="w-full h-12 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Links Uteis
            </Button>
            )}

            <Button
              onClick={() => navigate("/formularios")}
              disabled={!isLoggedIn || !isActive}
              className="w-full h-12 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Formularios
            </Button>

            {!loadingPermissions && canSeeOrganograma && (
              <Button
                onClick={handleOrganograma}
                disabled={!isLoggedIn || !isActive}
                className="w-full h-12 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Organograma
              </Button>
            )}

            <Button
              onClick={handlePerfil}
              disabled={!isLoggedIn}
              className={`w-full h-12 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed ${
                isProfileIncomplete
                  ? "btn-pulse-warning font-bold"
                  : "bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border"
              }`}
            >
              {isProfileIncomplete ? "Complete seu Perfil!" : "Perfil do Usuario"}
            </Button>

  {!loadingPermissions && hasAcessoAcoesSociais && (
    <Button
      onClick={() => navigate("/acoes-sociais")}
      disabled={!isLoggedIn || !isActive}
      className="w-full h-12 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
    >
      Acoes Sociais
    </Button>
  )}

            {!loadingPermissions && canSeeAdmin && (
              <Button
                onClick={handleAdmin}
                disabled={!isLoggedIn || !isActive}
                className="w-full h-12 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Administracao
              </Button>
            )}

            {!loadingPermissions && canSeeRelatorios && (
              <Button
                onClick={handleRelatorios}
                disabled={!isLoggedIn || !isActive}
                className="w-full h-12 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Relatorios
              </Button>
            )}


            {!loadingPermissions && hasAcessoListasPresenca && (
              <Button
                onClick={handleListasPresenca}
                disabled={!isLoggedIn || !isActive}
                className="w-full h-12 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Listas de Presenca
              </Button>
            )}

            {!loadingPermissions && hasAcessoGestaoADM && (
              <Button
                onClick={() => navigate("/gestao-adm")}
                disabled={!isLoggedIn || !isActive}
                className="w-full h-12 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Gestao ADM
              </Button>
            )}

            {!loadingPermissions && hasAcessoAvaliacao && (
              <Button
                onClick={() => navigate("/avaliacao-integrantes")}
                disabled={!isLoggedIn || !isActive}
                className="w-full h-12 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Avaliacao de Integrantes
              </Button>
            )}

            {!loadingPermissions && hasAcessoExpansao && (
              <Button
                onClick={() => navigate("/expansao")}
                disabled={!isLoggedIn || !isActive}
                className="w-full h-12 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Expansao
              </Button>
            )}

            {!loadingPermissions && hasAcessoConsulta && (
              <Button
                onClick={() => navigate("/consulta-integrante")}
                disabled={!isLoggedIn || !isActive}
                className="w-full h-12 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Consultar Integrante
              </Button>
            )}
          </div>

          {/* Botão Instalar App - oculto quando já está em modo PWA instalado */}
          {!window.matchMedia('(display-mode: standalone)').matches && !(window.navigator as any).standalone && (
            <Button
              onClick={() => navigate("/instalar")}
              variant="outline"
              className="w-full h-10 text-sm rounded-xl border-primary/50 text-primary hover:bg-primary/10"
            >
              <Smartphone className="w-4 h-4 mr-2" />
              Instalar no Celular
            </Button>
          )}

          {/* Footer - dentro do card, no bottom */}
          <div className="mt-auto pt-4 border-t border-border">
            <div className="text-center text-xs text-muted-foreground space-y-2">
              <div>2025 - {new Date().getFullYear()}</div>
              <div>Autenticacao segura via Google OAuth</div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de QR Code */}
      <Dialog open={showQRCode} onOpenChange={setShowQRCode}>
        <DialogContent
          className="max-w-[90vw] w-full max-h-[90vh] h-auto p-6 bg-background border-border"
          onClick={() => setShowQRCode(false)}
        >
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-bold">Meu QR Code</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center gap-6 py-6">
            <div className="bg-white p-6 rounded-xl">
              <QRCodeSVG
                value={profile?.id || ""}
                size={Math.min(window.innerWidth * 0.7, 400)}
                level="H"
                includeMargin
              />
            </div>
            <p className="text-sm text-muted-foreground text-center">ID: {profile?.id}</p>
            <Button onClick={() => setShowQRCode(false)} variant="outline" className="w-full max-w-xs">
              <X className="w-4 h-4 mr-2" />
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {isLoggedIn && (
        <ChatManager
          userId={user?.id}
          inboxOpen={inboxOpen}
          setInboxOpen={setInboxOpen}
          pendingOpenWith={pendingChatWith}
          clearPendingOpen={() => setPendingChatWith(null)}
        />
      )}
    </div>
  );
};

export default Index;
