import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { 
  Bell, 
  AlertCircle, 
  ChevronDown, 
  ChevronRight,
  Calendar,
  DollarSign,
  Clock,
  FileText,
  User,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  CheckCircle,
  Compass,
  Phone,
  XCircle,
  Building2,
} from "lucide-react";
import type { Pendencia, MensalidadeDetalhes, AfastamentoDetalhes, DeltaDetalhes, EventoCanceladoDetalhes, TreinamentoAprovadorDetalhes, TreinamentoIntegranteDetalhes, EstagioAprovadorDetalhes, EstagioIntegranteDetalhes, AjusteRolesDetalhes, DesligamentoCompulsorioDetalhes, DadosDesatualizadosDetalhes, FlyerPendenteDetalhes, EstagioVencidoDetalhes, ExpansaoBaixaDetalhes, ExpansaoRegionalDetalhes, CadastroPendenteDetalhes, PdDetalhes } from "@/hooks/usePendencias";
import { useMetaCrescimento } from "@/hooks/useMetaCrescimento";
import { MetaCrescimentoAlerta } from "@/components/MetaCrescimentoAlerta";

interface PendenciasModalProps {
  pendencias: Pendencia[];
  totalPendencias: number;
  /** Papel do usuário (alerta de meta é exibido para regional/adm regional/admin) */
  userRole?: string | null;
  regionalId?: string;
  userId?: string;
}

const MensalidadeDetalhesCard = ({ detalhes }: { detalhes: MensalidadeDetalhes }) => {
  const formatarValor = (valor: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  
  const formatarData = (data: string) => 
    format(new Date(data), 'dd/MM/yyyy', { locale: ptBR });
  
  // Verificar se há alguma parcela com 80+ dias de atraso (risco de desligamento)
  const maiorAtraso = Math.max(...detalhes.parcelas.map(p => p.dias_atraso));
  const isCritico = maiorAtraso >= 80;
  
  return (
    <Card className="bg-background/50 border-destructive/20">
      <CardContent className="p-4 space-y-3">
        {/* Alerta Crítico: 80+ dias */}
        {isCritico && (
          <div className="p-3 bg-red-600 text-white rounded-lg border-2 border-red-700 animate-pulse">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 flex-shrink-0" />
              <div>
                <p className="font-bold text-sm">⚠️ RISCO DE DESLIGAMENTO</p>
                <p className="text-xs mt-1">
                  Mensalidade vencida há {maiorAtraso} dias. Limite de 80 dias ultrapassado.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Cargo do Integrante */}
        {detalhes.cargo_grau_texto && (
          <div className="flex items-center gap-2 p-2 bg-muted border border-border rounded">
            <User className="h-4 w-4 text-blue-600" />
            <div className="text-xs text-foreground">
              <span className="font-medium">Cargo:</span>{' '}
              {detalhes.cargo_grau_texto}
            </div>
          </div>
        )}

        {/* Resumo Financeiro */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-red-600" />
            <div>
              <p className="text-xs text-muted-foreground">Valor Total</p>
              <p className="font-semibold text-red-600">
                {formatarValor(detalhes.valor_total)}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-red-600" />
            <div>
              <p className="text-xs text-muted-foreground">Total de Parcelas</p>
              <p className="font-semibold">{detalhes.total_parcelas}</p>
            </div>
          </div>
        </div>
        
        {/* Período */}
        <div className="flex items-center gap-2 p-2 bg-destructive/10 border border-destructive/20 rounded">
          <Calendar className="h-4 w-4 text-destructive" />
          <div className="text-xs text-foreground">
            <span className="font-medium">Período:</span>{' '}
            {formatarData(detalhes.primeira_divida)} até {formatarData(detalhes.ultima_divida)}
          </div>
        </div>
        
        {/* Lista de Parcelas */}
        <div>
          <p className="text-xs font-semibold mb-2 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 text-red-600" />
            Parcelas Atrasadas:
          </p>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {detalhes.parcelas.map((parcela, idx) => {
              const isParcelaCritica = parcela.dias_atraso >= 80;
              return (
                <div key={idx}>
                  <div 
                    className={`grid grid-cols-[1fr_1fr_1fr_1fr] gap-2 text-xs p-2 rounded ${
                      isParcelaCritica 
                        ? 'bg-red-100 dark:bg-red-950/40 border border-red-600' 
                        : 'bg-secondary/30'
                    }`}
                  >
                    <div>
                      <span className="font-medium">{parcela.ref}</span>
                    </div>
                    <div className="text-muted-foreground">
                      {formatarData(parcela.data_vencimento)}
                    </div>
                    <div className="font-medium text-red-600">
                      {formatarValor(parcela.valor)}
                    </div>
                    <div className={`text-right ${isParcelaCritica ? 'text-red-700 font-bold' : 'text-red-600'}`}>
                      {parcela.dias_atraso}d atraso
                    </div>
                  </div>
                  {isParcelaCritica && (
                    <div className="text-xs text-red-700 dark:text-red-400 font-semibold mt-1 ml-2 flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      Limite crítico ultrapassado
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Card para Desligamento Compulsório
const DesligamentoCompulsorioCard = ({ detalhes }: { detalhes: DesligamentoCompulsorioDetalhes }) => {
  const formatarValor = (valor: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  
  const formatarData = (data: string) => 
    format(new Date(data), 'dd/MM/yyyy', { locale: ptBR });
  
  return (
    <Card className="bg-red-950/30 border-2 border-red-600">
      <CardContent className="p-4 space-y-3">
        {/* Alerta Principal */}
        <div className="p-4 bg-red-700 text-white rounded-lg border-2 border-red-500 animate-pulse">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 flex-shrink-0" />
            <div>
              <p className="font-bold text-base">🚫 DESLIGAMENTO COMPULSÓRIO</p>
              <p className="text-sm mt-1">
                Integrante com {detalhes.total_parcelas} mensalidades em aberto. 
                Maior atraso: {detalhes.maior_atraso_dias} dias (limite: 50 dias).
              </p>
            </div>
          </div>
        </div>

        {/* Cargo do Integrante */}
        {detalhes.cargo_grau_texto && (
          <div className="flex items-center gap-2 p-2 bg-muted border border-border rounded">
            <User className="h-4 w-4 text-red-600" />
            <div className="text-xs text-foreground">
              <span className="font-medium">Cargo:</span>{' '}
              {detalhes.cargo_grau_texto}
            </div>
          </div>
        )}

        {/* Resumo Financeiro */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-red-600" />
            <div>
              <p className="text-xs text-muted-foreground">Valor Total Devido</p>
              <p className="font-bold text-red-600 text-lg">
                {formatarValor(detalhes.valor_total)}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-red-600" />
            <div>
              <p className="text-xs text-muted-foreground">Maior Atraso</p>
              <p className="font-bold text-red-600 text-lg">{detalhes.maior_atraso_dias} dias</p>
            </div>
          </div>
        </div>
        
        {/* Período */}
        <div className="flex items-center gap-2 p-2 bg-red-950/40 border border-red-600/50 rounded">
          <Calendar className="h-4 w-4 text-red-500" />
          <div className="text-xs text-foreground">
            <span className="font-medium">Período:</span>{' '}
            {formatarData(detalhes.primeira_divida)} até {formatarData(detalhes.ultima_divida)}
          </div>
        </div>
        
        {/* Lista de Parcelas */}
        <div>
          <p className="text-xs font-semibold mb-2 flex items-center gap-1 text-red-500">
            <AlertTriangle className="h-3 w-3" />
            Parcelas Vencidas ({detalhes.total_parcelas}):
          </p>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {detalhes.parcelas.map((parcela, idx) => (
              <div 
                key={idx}
                className="grid grid-cols-[1fr_1fr_1fr_1fr] gap-2 text-xs p-2 rounded bg-red-950/30 border border-red-600/30"
              >
                <div><span className="font-medium">{parcela.ref}</span></div>
                <div className="text-muted-foreground">{formatarData(parcela.data_vencimento)}</div>
                <div className="font-medium text-red-500">{formatarValor(parcela.valor)}</div>
                <div className="text-right text-red-500 font-bold">{parcela.dias_atraso}d</div>
              </div>
            ))}
          </div>
        </div>

        {/* Aviso */}
        <div className="p-3 bg-red-950/50 border border-red-600 rounded-lg">
          <p className="text-xs text-red-400 font-semibold">
            ⚠️ Ação imediata necessária: Contatar integrante para regularização ou iniciar processo de desligamento conforme regulamento.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

const AfastamentoDetalhesCard = ({ detalhes }: { detalhes: AfastamentoDetalhes }) => {
  const formatarData = (data: string) => 
    format(new Date(data), "dd/MM/yyyy", { locale: ptBR });
  
  return (
    <Card className="bg-background/50 border-orange-200 dark:border-orange-800">
      <CardContent className="p-4 space-y-3">
        {/* Informações do Integrante */}
        <div className="flex items-center gap-2 p-2 bg-orange-50 dark:bg-orange-950/20 rounded">
          <User className="h-4 w-4 text-orange-600" />
          <div className="text-xs text-gray-900 dark:text-gray-100">
            <span className="font-medium">Cargo:</span>{' '}
            {detalhes.cargo_grau_texto || 'Não informado'}
          </div>
        </div>
        
        {/* Tipo de Afastamento */}
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-orange-600" />
          <div>
            <p className="text-xs text-muted-foreground">Tipo de Afastamento</p>
            <p className="font-semibold">{detalhes.tipo_afastamento}</p>
          </div>
        </div>
        
        {/* Timeline */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-blue-600" />
            <div>
              <p className="text-xs text-muted-foreground">Início</p>
              <p className="text-sm font-medium">
                {formatarData(detalhes.data_afastamento)}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-orange-600" />
            <div>
              <p className="text-xs text-muted-foreground">Retorno Previsto</p>
              <p className="text-sm font-medium">
                {formatarData(detalhes.data_retorno_prevista)}
              </p>
            </div>
          </div>
        </div>
        
        {/* Duração */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 p-2 bg-muted border border-border rounded">
            <Clock className="h-4 w-4 text-blue-600" />
            <div className="text-xs text-foreground">
              <span className="font-medium">Tempo Afastado:</span>{' '}
              <span className="font-semibold">{detalhes.dias_afastado} dias</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2 p-2 bg-destructive/10 border border-destructive/20 rounded">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            <div className="text-xs text-foreground">
              <span className="font-medium">Atraso:</span>{' '}
              <span className="font-semibold text-destructive">{detalhes.dias_atraso} dias</span>
            </div>
          </div>
        </div>
        
        {/* Observações */}
        {detalhes.observacoes && (
          <div className="pt-2 border-t">
            <p className="text-xs font-semibold mb-1">Observações:</p>
            <p className="text-xs text-muted-foreground italic">
              {detalhes.observacoes}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const DeltaDetalhesCard = ({ detalhes }: { detalhes: DeltaDetalhes }) => {
  // GUARD CLAUSE - Proteção crítica
  if (!detalhes) {
    console.warn('[DeltaDetalhesCard] Detalhes null recebido');
    return (
      <Card className="bg-background/50 border-gray-500">
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">
            ⚠️ Dados da anomalia não disponíveis no momento.
          </p>
        </CardContent>
      </Card>
    );
  }
  
  const formatarData = (data: string) => 
    format(new Date(data), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  
  const getTipoDeltaInfo = (tipo: string) => {
    const info = {
      'SUMIU_ATIVOS': {
        icon: '🚨',
        label: 'Desapareceu dos Ativos',
      color: 'text-destructive',
      bgColor: 'bg-destructive/10 border border-destructive/20',
      description: 'Integrante não aparece mais na planilha de ativos'
      },
      'NOVO_ATIVOS': {
        icon: '🆕',
        label: 'Novo Integrante Ativo',
      color: 'text-blue-600',
      bgColor: 'bg-muted border border-border',
      description: 'Novo integrante detectado na planilha de ativos'
      },
      'SUMIU_AFASTADOS': {
        icon: '↩️',
        label: 'Saiu dos Afastados',
      color: 'text-green-600',
      bgColor: 'bg-muted border border-border',
      description: 'Integrante não aparece mais na planilha de afastados'
      },
      'NOVO_AFASTADOS': {
        icon: '⏸️',
        label: 'Novo Afastamento',
        color: 'text-orange-600',
        bgColor: 'bg-orange-50 dark:bg-orange-950/20',
        description: 'Novo afastamento detectado na planilha'
      }
    };
    
    return info[tipo as keyof typeof info] || {
      icon: '❓',
      label: tipo,
      color: 'text-gray-600',
      bgColor: 'bg-gray-50 dark:bg-gray-950/20',
      description: 'Anomalia detectada'
    };
  };
  
  const deltaInfo = getTipoDeltaInfo(detalhes.tipo_delta);
  
  return (
    <Card className={`bg-background/50 border-${deltaInfo.color.replace('text-', '')}`}>
      <CardContent className="p-4 space-y-3">
        {/* Tipo de Delta */}
        <div className={`flex items-center gap-2 p-3 ${deltaInfo.bgColor} rounded`}>
          <span className="text-2xl">{deltaInfo.icon}</span>
          <div className="flex-1">
            <p className={`font-semibold ${deltaInfo.color}`}>{deltaInfo.label}</p>
            <p className="text-xs text-muted-foreground">{deltaInfo.description}</p>
          </div>
          {detalhes.prioridade === 1 && (
            <Badge variant="destructive" className="text-xs">Alta Prioridade</Badge>
          )}
        </div>

        {/* Cargo do Integrante */}
        {detalhes.cargo_grau_texto && (
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Cargo</p>
              <p className="text-sm font-medium">{detalhes.cargo_grau_texto}</p>
            </div>
          </div>
        )}
        
        {/* Data de Detecção */}
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="text-xs text-muted-foreground">Detectado em</p>
            <p className="text-sm font-medium">{formatarData(detalhes.created_at)}</p>
          </div>
        </div>
        
        {/* Dados Adicionais */}
        {detalhes.dados_adicionais && (
          <div className="pt-2 border-t space-y-1">
            <p className="text-xs font-semibold mb-1 flex items-center gap-1">
              <FileText className="h-3 w-3" />
              Informações Adicionais:
            </p>
            <div className="text-xs space-y-1 bg-secondary/30 p-2 rounded">
              {detalhes.dados_adicionais.origem && (
                <div><span className="font-medium">Origem:</span> {detalhes.dados_adicionais.origem}</div>
              )}
              {detalhes.dados_adicionais.tipo_afastamento && (
                <div><span className="font-medium">Tipo:</span> {detalhes.dados_adicionais.tipo_afastamento}</div>
              )}
              {detalhes.dados_adicionais.data_afastamento && (
                <div>
                  <span className="font-medium">Data Afastamento:</span>{' '}
                  {format(new Date(detalhes.dados_adicionais.data_afastamento), 'dd/MM/yyyy', { locale: ptBR })}
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* Observação Admin */}
        {detalhes.observacao_admin && (
          <div className="pt-2 border-t">
            <p className="text-xs font-semibold mb-1">Observação:</p>
            <p className="text-xs text-muted-foreground italic">{detalhes.observacao_admin}</p>
          </div>
        )}
        
        {/* Alerta de Ação */}
        <div className={`p-2 ${deltaInfo.bgColor} rounded border-l-2 ${deltaInfo.color.replace('text-', 'border-')}`}>
          <p className="text-xs font-medium">⚠️ Requer Ação</p>
          <p className="text-xs text-muted-foreground mt-1">
            {detalhes.tipo_delta === 'SUMIU_ATIVOS' && 
              'Verifique se o integrante foi transferido, desligado ou afastado.'}
            {detalhes.tipo_delta === 'NOVO_ATIVOS' && 
              'Confirme se é um novo integrante ou um retorno de afastamento.'}
            {detalhes.tipo_delta === 'SUMIU_AFASTADOS' && 
              'Verifique se o integrante retornou ou se houve erro na planilha.'}
            {detalhes.tipo_delta === 'NOVO_AFASTADOS' && 
              'Confirme o novo afastamento e verifique a data de retorno.'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

// Card para Eventos Cancelados/Removidos
const EventoCanceladoDetalhesCard = ({ detalhes }: { detalhes: EventoCanceladoDetalhes }) => {
  const navigate = useNavigate();
  const formatarData = (data: string) => 
    format(new Date(data), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });

  const statusInfo = detalhes.status === 'cancelled' 
    ? { icon: '📅', text: 'Cancelado no Google Calendar', color: 'amber' }
    : { icon: '❌', text: 'Removido do Google Calendar', color: 'red' };

  return (
    <Card className="bg-background/50 border-amber-500">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-950/20 rounded border border-amber-200 dark:border-amber-800">
          <span className="text-2xl">{statusInfo.icon}</span>
          <div className="flex-1">
            <p className="font-semibold text-amber-700 dark:text-amber-400">{statusInfo.text}</p>
            <p className="text-xs text-muted-foreground">
              Este evento tem {detalhes.total_presencas} presença(s) registrada(s) que impactam o aproveitamento
            </p>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div>
              <span className="text-muted-foreground">Data:</span>{' '}
              <span className="font-medium">{formatarData(detalhes.data_evento)}</span>
            </div>
          </div>
          
          {detalhes.divisao_nome && (
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <div>
                <span className="text-muted-foreground">Divisão:</span>{' '}
                <span className="font-medium">{detalhes.divisao_nome}</span>
              </div>
            </div>
          )}
        </div>

        <Button 
          size="sm" 
          variant="outline"
          className="w-full"
          onClick={() => navigate('/admin/eventos-agenda-pendentes')}
        >
          <ArrowRight className="h-4 w-4 mr-2" />
          Gerenciar eventos pendentes
        </Button>
      </CardContent>
    </Card>
  );
};

// Card para Pendência de Treinamento - Aprovadores
const TreinamentoAprovadorDetalhesCard = ({ detalhes }: { detalhes: TreinamentoAprovadorDetalhes }) => {
  const navigate = useNavigate();
  const formatarData = (data: string) => 
    format(new Date(data), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });

  return (
    <Card className="bg-card border-purple-500/50">
      <CardContent className="p-4 space-y-3">
        {/* Título */}
        <div className="flex items-center gap-2 p-3 bg-purple-950/30 rounded border border-purple-700/50">
          <span className="text-2xl">🎓</span>
          <div className="flex-1">
            <p className="font-semibold text-purple-400">
              Pendência de Aprovação de Treinamento
            </p>
            <p className="text-xs text-muted-foreground">Aguardando aprovações</p>
          </div>
        </div>

        {/* Dados do Integrante */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Integrante:</span>
            <span className="font-medium text-foreground">{detalhes.integrante_nome_colete}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Cargo Treinamento:</span>
            <span className="font-medium text-foreground">{detalhes.cargo_treinamento}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Divisão / Regional:</span>
            <span className="font-medium text-foreground">{detalhes.divisao_texto}</span>
          </div>
        </div>

        {/* Aprovadores Pendentes */}
        {detalhes.aprovadores_pendentes.length > 0 && (
          <div className="p-2 bg-amber-950/30 rounded border border-amber-700/50">
            <p className="text-xs font-semibold mb-1 text-amber-400">Aprovações Pendentes:</p>
            <div className="flex flex-wrap gap-1">
              {detalhes.aprovadores_pendentes.map((nome, idx) => (
                <Badge key={idx} variant="outline" className="text-xs border-amber-700/50 text-amber-300">
                  {nome}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Botão de Ação */}
        <Button 
          size="sm" 
          variant="outline"
          className="w-full"
          onClick={() => navigate('/gestao-adm?mainTab=treinamento&subTab=pendentes')}
        >
          <ArrowRight className="h-4 w-4 mr-2" />
          Ir para Aprovações Pendentes
        </Button>
      </CardContent>
    </Card>
  );
};

// Card para Pendência de Treinamento - Integrante
const TreinamentoIntegranteDetalhesCard = ({ detalhes }: { detalhes: TreinamentoIntegranteDetalhes }) => {
  return (
    <Card className="bg-card border-blue-500/50">
      <CardContent className="p-4 space-y-3">
        {/* Título */}
        <div className="flex items-center gap-2 p-3 bg-blue-950/30 rounded border border-blue-700/50">
          <span className="text-2xl">🎓</span>
          <div className="flex-1">
            <p className="font-semibold text-blue-400">
              Treinamento aguardando aprovação
            </p>
            <p className="text-xs text-muted-foreground">
              Seu treinamento ainda não foi aprovado e ainda não foi iniciado.
            </p>
          </div>
        </div>

        {/* Dados do Treinamento */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Cargo em Treinamento:</span>
            <span className="font-medium text-foreground">{detalhes.cargo_treinamento}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Divisão:</span>
            <span className="font-medium text-foreground">{detalhes.divisao_texto}</span>
          </div>
        </div>

        {/* Orientação */}
        <div className="p-3 bg-amber-950/30 rounded border border-amber-700/50">
          <p className="text-xs text-amber-300">
            <strong>Orientação:</strong> Acione seu Diretor de Divisão para acompanhamento.
          </p>
          <div className="mt-2 flex items-center gap-2">
            <User className="h-4 w-4 text-amber-400" />
            <span className="text-sm font-medium text-foreground">{detalhes.diretor_divisao_nome}</span>
            <span className="text-xs text-muted-foreground">({detalhes.diretor_divisao_cargo})</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Card para Pendência de Estágio - Aprovadores
const EstagioAprovadorDetalhesCard = ({ detalhes }: { detalhes: EstagioAprovadorDetalhes }) => {
  const navigate = useNavigate();
  const formatarData = (data: string) => 
    format(new Date(data), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });

  return (
    <Card className="bg-card border-fuchsia-500/50">
      <CardContent className="p-4 space-y-3">
        {/* Título */}
        <div className="flex items-center gap-2 p-3 bg-fuchsia-950/30 rounded border border-fuchsia-700/50">
          <span className="text-2xl">🎖️</span>
          <div className="flex-1">
            <p className="font-semibold text-fuchsia-400">
              Pendência de Aprovação de Estágio
            </p>
            <p className="text-xs text-muted-foreground">Aguardando aprovações</p>
          </div>
        </div>

        {/* Dados do Integrante */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Integrante:</span>
            <span className="font-medium text-foreground">{detalhes.integrante_nome_colete}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Cargo Estágio:</span>
            <span className="font-medium text-foreground">{detalhes.cargo_estagio}</span>
            <Badge variant="outline" className="text-xs">{detalhes.grau_estagio}</Badge>
          </div>
          
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-fuchsia-400" />
            <span className="text-muted-foreground">Estágio na divisão:</span>
            <span className="font-semibold text-fuchsia-400">
              {detalhes.divisao_estagio_texto || detalhes.divisao_texto}
            </span>
          </div>
        </div>

        {/* Aprovadores Pendentes */}
        {detalhes.aprovadores_pendentes.length > 0 && (
          <div className="p-2 bg-amber-950/30 rounded border border-amber-700/50">
            <p className="text-xs font-semibold mb-1 text-amber-400">Aprovações Pendentes:</p>
            <div className="flex flex-wrap gap-1">
              {detalhes.aprovadores_pendentes.map((nome, idx) => (
                <Badge key={idx} variant="outline" className="text-xs border-amber-700/50 text-amber-300">
                  {nome}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Botão de Ação */}
        <Button 
          size="sm" 
          variant="outline"
          className="w-full"
          onClick={() => navigate('/gestao-adm?mainTab=estagio&subTab=pendentes')}
        >
          <ArrowRight className="h-4 w-4 mr-2" />
          Ir para Aprovações Pendentes
        </Button>
      </CardContent>
    </Card>
  );
};

// Card para Pendência de Estágio - Integrante
const EstagioIntegranteDetalhesCard = ({ detalhes }: { detalhes: EstagioIntegranteDetalhes }) => {
  return (
    <Card className="bg-card border-cyan-500/50">
      <CardContent className="p-4 space-y-3">
        {/* Título */}
        <div className="flex items-center gap-2 p-3 bg-cyan-950/30 rounded border border-cyan-700/50">
          <span className="text-2xl">🎖️</span>
          <div className="flex-1">
            <p className="font-semibold text-cyan-400">
              Estágio aguardando aprovação
            </p>
            <p className="text-xs text-muted-foreground">
              Seu estágio ainda não foi aprovado e ainda não foi iniciado.
            </p>
          </div>
        </div>

        {/* Dados do Estágio */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Cargo em Estágio:</span>
            <span className="font-medium text-foreground">{detalhes.cargo_estagio}</span>
            <Badge variant="outline" className="text-xs">{detalhes.grau_estagio}</Badge>
          </div>
          
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary" />
            <span className="text-muted-foreground">Estágio na divisão:</span>
            <span className="font-semibold text-primary">
              {detalhes.divisao_estagio_texto || detalhes.divisao_texto}
            </span>
          </div>
        </div>

        {/* Orientação */}
        <div className="p-3 bg-amber-950/30 rounded border border-amber-700/50">
          <p className="text-xs text-amber-300">
            <strong>Orientação:</strong> Acione seu Diretor de Divisão para acompanhamento.
          </p>
          <div className="mt-2 flex items-center gap-2">
            <User className="h-4 w-4 text-amber-400" />
            <span className="text-sm font-medium text-foreground">{detalhes.diretor_divisao_nome}</span>
            <span className="text-xs text-muted-foreground">({detalhes.diretor_divisao_cargo})</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Card para Pendência de Ajuste de Roles
const AjusteRolesDetalhesCard = ({ detalhes }: { detalhes: AjusteRolesDetalhes }) => {
  const navigate = useNavigate();
  const [resolvendo, setResolvendo] = useState(false);
  const formatarData = (data: string) => 
    format(new Date(data), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });

  const handleMarcarResolvido = async () => {
    setResolvendo(true);
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      const { error } = await supabase
        .from('pendencias_ajuste_roles')
        .update({
          status: 'concluido',
          resolvido_por: user.id,
          resolvido_em: new Date().toISOString()
        })
        .eq('id', detalhes.id)
        .eq('status', 'pendente');

      if (error) throw error;

      // Limpar cache de pendências e recarregar
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('pendencias_')) {
          localStorage.removeItem(key);
        }
      });
      window.location.reload();
    } catch (error) {
      console.error('Erro ao marcar como resolvido:', error);
    } finally {
      setResolvendo(false);
    }
  };

  return (
    <Card className="bg-card border-emerald-500/50">
      <CardContent className="p-4 space-y-3">
        {/* Título */}
        <div className="flex items-center gap-2 p-3 bg-emerald-950/30 rounded border border-emerald-700/50">
          <span className="text-2xl">🔐</span>
          <div className="flex-1">
            <p className="font-semibold text-emerald-400">
              Ajuste de Permissões Necessário
            </p>
            <p className="text-xs text-muted-foreground">
              Cargo alterado - permissões precisam ser atualizadas
            </p>
          </div>
        </div>

        {/* Alteração de Cargo */}
        <div className="p-3 bg-muted rounded border">
          <p className="text-xs font-semibold mb-2 text-muted-foreground">Alteração de Cargo:</p>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs">
              {detalhes.cargo_anterior || 'N/A'} (Grau {detalhes.grau_anterior || '-'})
            </Badge>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
            <Badge variant="default" className="text-xs bg-emerald-600">
              {detalhes.cargo_novo} (Grau {detalhes.grau_novo || '-'})
            </Badge>
          </div>
        </div>

        {/* Detalhes */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Alterado por:</span>
            <span className="font-medium text-foreground">{detalhes.alterado_por_nome}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">Data:</span>
            <span className="font-medium text-foreground">{formatarData(detalhes.created_at)}</span>
          </div>
        </div>

        {/* Justificativa */}
        <div className="pt-2 border-t">
          <p className="text-xs font-semibold mb-1">Justificativa:</p>
          <p className="text-xs text-muted-foreground italic">{detalhes.justificativa}</p>
        </div>

        {/* Botões de Ação */}
        <div className="flex flex-col gap-2">
          <Button 
            size="sm" 
            variant="default"
            className="w-full bg-emerald-600 hover:bg-emerald-700"
            onClick={() => navigate('/admin/integrantes')}
          >
            <ArrowRight className="h-4 w-4 mr-2" />
            Ajustar Permissões
          </Button>
          
          <Button 
            size="sm" 
            variant="outline"
            className="w-full"
            onClick={handleMarcarResolvido}
            disabled={resolvendo}
          >
            {resolvendo ? 'Resolvendo...' : '✓ Marcar como Resolvido'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

type ExpansaoBaixaTipo = 'efetivado' | 'desistente' | 'cancelado';

const limparCachePendencias = () => {
  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith('pendencias_')) localStorage.removeItem(key);
  });
};

const ExpansaoBaixaCard = ({ detalhes }: { detalhes: ExpansaoBaixaDetalhes }) => {
  const [acaoSelecionada, setAcaoSelecionada] = useState<ExpansaoBaixaTipo | null>(null);
  const [processando, setProcessando] = useState(false);
  const [contatoData, setContatoData] = useState("");
  const [observacao, setObservacao] = useState("");


  const acoesMeta: Record<ExpansaoBaixaTipo, { label: string; descricao: string }> = {
    efetivado: {
      label: 'Efetivado',
      descricao: 'Confirma que o candidato foi efetivado na divisão.',
    },
    desistente: {
      label: 'Desistente',
      descricao: 'Marca o candidato como desistente do processo.',
    },
    cancelado: {
      label: 'Cancelado',
      descricao: 'Cancela definitivamente o cadastro deste candidato.',
    },
  };

  const confirmarBaixa = async () => {
    if (!acaoSelecionada) return;
    const requireContato = acaoSelecionada !== 'cancelado';
    if (requireContato && !contatoData) {
      toast({ title: 'Atenção', description: 'Informe a data do contato com o candidato.', variant: 'destructive' });
      return;
    }
    if (!observacao.trim()) {
      toast({ title: 'Atenção', description: 'A observação é obrigatória.', variant: 'destructive' });
      return;
    }
    setProcessando(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { error } = await supabase
        .from('expansao_candidatos')
        .update({
          status: acaoSelecionada,
          baixa_em: new Date().toISOString(),
          baixa_por: user.id,
          contato_em: contatoData || null,
          baixa_observacao: observacao.trim(),
        })
        .eq('id', detalhes.candidato_id);

      if (error) throw error;


      limparCachePendencias();
      toast({
        title: 'Baixa registrada',
        description: `Candidato marcado como "${acoesMeta[acaoSelecionada].label}".`,
      });
      setAcaoSelecionada(null);
      setTimeout(() => window.location.reload(), 600);
    } catch (error) {
      console.error('[ExpansaoBaixaCard] Erro ao dar baixa:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível registrar a baixa. Tente novamente.',
        variant: 'destructive',
      });
    } finally {
      setProcessando(false);
    }
  };

  return (
    <>
      <Card className="bg-background/50 border-teal-300 dark:border-teal-700">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-teal-600" />
            <div>
              <p className="text-sm font-semibold">{detalhes.nome_completo || detalhes.nome_colete || 'Candidato'}</p>
              {detalhes.nome_colete && (
                <p className="text-xs text-muted-foreground">Colete: {detalhes.nome_colete}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 text-xs">
            {detalhes.telefone && (
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{detalhes.telefone}</span>
              </div>
            )}
            {detalhes.cpf && (
              <div className="flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                <span>CPF: {detalhes.cpf}</span>
              </div>
            )}
            {detalhes.profissao && (
              <div className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{detalhes.profissao}</span>
              </div>
            )}
            {detalhes.endereco_cidade && (
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{detalhes.endereco_cidade}</span>
              </div>
            )}
            {detalhes.expansao_nome && (
              <div className="flex items-center gap-2">
                <Compass className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Expansão: {detalhes.expansao_nome}</span>
              </div>
            )}
            {detalhes.enviado_em && (
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Enviado em {format(new Date(detalhes.enviado_em), 'dd/MM/yyyy', { locale: ptBR })}</span>
              </div>
            )}
          </div>

          <div className="pt-2 border-t space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Dar baixa (ação irreversível):</p>
            <div className="grid grid-cols-3 gap-2">
              <Button
                size="sm"
                variant="default"
                className="bg-green-600 hover:bg-green-700"
                onClick={() => setAcaoSelecionada('efetivado')}
                disabled={processando}
              >
                <CheckCircle className="h-4 w-4 mr-1" />
                Efetivado
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setAcaoSelecionada('desistente')}
                disabled={processando}
              >
                <XCircle className="h-4 w-4 mr-1" />
                Desistente
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setAcaoSelecionada('cancelado')}
                disabled={processando}
              >
                Cancelar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={acaoSelecionada !== null} onOpenChange={(o) => { if (!o) { setAcaoSelecionada(null); setContatoData(''); setObservacao(''); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar baixa</AlertDialogTitle>
            <AlertDialogDescription>
              {acaoSelecionada && acoesMeta[acaoSelecionada].descricao}{' '}
              Esta ação é <strong>irreversível</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="exp-contato">
                Data do contato com o candidato{acaoSelecionada !== 'cancelado' ? ' *' : ' (opcional)'}
              </Label>
              <Input
                id="exp-contato"
                type="date"
                value={contatoData}
                onChange={(e) => setContatoData(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="exp-obs">Observação *</Label>
              <Textarea
                id="exp-obs"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Descreva o resultado / motivo do contato"
                rows={3}
              />
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={processando}>Voltar</AlertDialogCancel>
            <Button onClick={confirmarBaixa} disabled={processando}>
              {processando ? 'Processando...' : 'Confirmar'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

interface PendenciaItemProps {
  pendencia: Pendencia;
  itemId: string;
  isOpen: boolean;
  onToggle: (id: string) => void;
  onDispensarDados?: (tipoDado: string) => void;
}

const PendenciaItem = ({ pendencia, itemId, isOpen, onToggle, onDispensarDados }: PendenciaItemProps) => {
  const navigate = useNavigate();
  const isMensalidade = pendencia.tipo === 'mensalidade';
  const isAfastamento = pendencia.tipo === 'afastamento';
  const isDelta = pendencia.tipo === 'delta';
  const isEventoCancelado = pendencia.tipo === 'evento_cancelado';
  const isTreinamentoAprovador = pendencia.tipo === 'treinamento_aprovador';
  const isTreinamentoIntegrante = pendencia.tipo === 'treinamento_integrante';
  const isEstagioAprovador = pendencia.tipo === 'estagio_aprovador';
  const isEstagioIntegrante = pendencia.tipo === 'estagio_integrante';
  const isAjusteRoles = pendencia.tipo === 'ajuste_roles';
  const isDesligamento = pendencia.tipo === 'desligamento_compulsorio';
  const isDadosDesatualizados = pendencia.tipo === 'dados_desatualizados';
  const isFlyerPendente = pendencia.tipo === 'flyer_pendente';
  const isEstagioVencido = pendencia.tipo === 'estagio_vencido';
  const isExpansaoRegional = pendencia.tipo === 'expansao_regional';
  const isExpansaoBaixa = pendencia.tipo === 'expansao_baixa' || isExpansaoRegional;
  const isCadastroPendente = pendencia.tipo === 'cadastro_pendente';
  const isPd = pendencia.tipo === 'pd';
  const detalhes = pendencia.detalhes_completos;
  
  // LOG DE DEBUG TEMPORÁRIO
  if (isDelta && !detalhes) {
    console.warn('[PendenciaItem] Delta sem detalhes_completos:', {
      nome_colete: pendencia.nome_colete,
      registro_id: pendencia.registro_id,
      tipo: pendencia.tipo,
      detalhe: pendencia.detalhe
    });
  }
  
  // Calcular se é mensalidade crítica (80+ dias)
  const maiorAtrasoMensalidade = isMensalidade 
    ? Math.max(...(detalhes as MensalidadeDetalhes).parcelas.map(p => p.dias_atraso))
    : 0;
  const isCritico = isMensalidade && maiorAtrasoMensalidade >= 80;
  
  const getBorderColor = () => {
    if (isEstagioVencido) return 'border-red-700 ring-2 ring-red-500';
    if (isDesligamento) return 'border-red-700';
    if (isDadosDesatualizados) return 'border-amber-500';
    if (isAjusteRoles) return 'border-emerald-500';
    if (isMensalidade && isCritico) return 'border-red-700';
    if (isMensalidade) return 'border-red-500';
    if (isAfastamento) return 'border-orange-500';
    if (isEventoCancelado) return 'border-amber-500';
    if (isTreinamentoAprovador) return 'border-purple-500';
    if (isTreinamentoIntegrante) return 'border-blue-500';
    if (isEstagioAprovador) return 'border-fuchsia-500';
    if (isEstagioIntegrante) return 'border-cyan-500';
    if (isFlyerPendente) return 'border-indigo-500';
    if (isExpansaoBaixa) return 'border-teal-500';
    if (isCadastroPendente) return 'border-sky-500';
    if (isPd) return 'border-rose-500';
    if (isDelta) {
      const deltaDetalhes = detalhes as DeltaDetalhes | null;
      if (!deltaDetalhes) return 'border-gray-500';
      if (deltaDetalhes.prioridade === 1) return 'border-red-600';
      return 'border-blue-500';
    }
    return 'border-gray-500';
  };
  
  const getIcon = () => {
    if (isEstagioVencido) return '🚨';
    if (isDesligamento) return '🚫';
    if (isDadosDesatualizados) return '📊';
    if (isAjusteRoles) return '🔐';
    if (isMensalidade) return '💰';
    if (isAfastamento) return '🏥';
    if (isTreinamentoAprovador || isTreinamentoIntegrante) return '🎓';
    if (isEstagioAprovador || isEstagioIntegrante) return '🎖️';
    if (isFlyerPendente) return '🖼️';
    if (isExpansaoBaixa) return '🧭';
    if (isCadastroPendente) return '👤';
    if (isPd) return '⚖️';
    if (isEventoCancelado) {
      const eventDetalhes = detalhes as EventoCanceladoDetalhes;
      return eventDetalhes?.status === 'cancelled' ? '📅' : '❌';
    }
    if (isDelta) {
      const deltaDetalhes = detalhes as DeltaDetalhes | null;
      if (!deltaDetalhes || !deltaDetalhes.tipo_delta) return '❓';
      const tipo = deltaDetalhes.tipo_delta;
      const icons: Record<string, string> = {
        'SUMIU_ATIVOS': '🚨',
        'NOVO_ATIVOS': '🆕',
        'SUMIU_AFASTADOS': '↩️',
        'NOVO_AFASTADOS': '⏸️'
      };
      return icons[tipo] || '❓';
    }
    return '📋';
  };
  
  const getLabel = () => {
    if (isEstagioVencido) return 'ESTÁGIO VENCIDO';
    if (isDesligamento) return 'DESLIGAMENTO';
    if (isDadosDesatualizados) return 'Dados Desatualizados';
    if (isAjusteRoles) return 'Ajuste Permissões';
    if (isMensalidade) return 'Mensalidade';
    if (isAfastamento) return 'Afastamento';
    if (isEventoCancelado) return 'Evento Cancelado';
    if (isTreinamentoAprovador) return 'Aprovação Treinamento';
    if (isTreinamentoIntegrante) return 'Treinamento';
    if (isEstagioAprovador) return 'Aprovação Estágio';
    if (isEstagioIntegrante) return 'Estágio';
    if (isDelta) return 'Anomalia';
    if (isFlyerPendente) {
      const flyerDet = detalhes as FlyerPendenteDetalhes;
      return flyerDet?.status_flyer === 'solicitado' ? 'Flyer Aguardando' : 'Flyer Pendente';
    }
    if (isExpansaoBaixa) return 'Expansão';
    if (isCadastroPendente) return 'Cadastro Pendente';
    if (isPd) return 'Processo Disciplinar';
    return 'Pendência';
  };
  
  return (
    <Collapsible open={isOpen} onOpenChange={() => onToggle(itemId)}>
      <div className={`rounded-lg bg-secondary/50 hover:bg-secondary border-l-4 ${getBorderColor()}`}>
        {/* Cabeçalho clicável */}
        <CollapsibleTrigger className="w-full">
          {/* Layout Mobile: Empilhado verticalmente */}
          <div className="md:hidden p-3 space-y-2">
            {/* Linha 1: Nome + Divisão */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm truncate" title={pendencia.nome_colete}>
                  {pendencia.nome_colete}
                </div>
                <div className="text-xs text-muted-foreground truncate" title={pendencia.divisao_texto}>
                  {pendencia.divisao_texto}
                </div>
              </div>
              <div className="flex-shrink-0">
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            </div>
            
            {/* Linha 2: Badge + Detalhe */}
            <div className="flex items-center gap-2 flex-wrap">
              <Badge 
                variant={isEstagioVencido || isDesligamento || isMensalidade ? 'destructive' : isDelta ? 'default' : 'secondary'}
                className={`text-xs ${isEstagioVencido || isDesligamento ? 'animate-pulse' : ''}`}
              >
                {getIcon()} {getLabel()}
              </Badge>
              {isCritico && (
                <Badge variant="destructive" className="text-xs animate-pulse">
                  ⚠️ RISCO DE DESLIGAMENTO
                </Badge>
              )}
              <span className="text-xs text-muted-foreground flex-1 min-w-0 truncate" title={pendencia.detalhe}>
                {pendencia.detalhe}
              </span>
            </div>
          </div>
          
          {/* Layout Desktop: Grid horizontal (mantém o atual) */}
          <div className="hidden md:grid grid-cols-[2fr_1.5fr_2fr_auto] gap-3 p-3 items-center">
            <div className="font-medium truncate text-left" title={pendencia.nome_colete}>
              {pendencia.nome_colete}
            </div>
            <div className="text-sm text-muted-foreground truncate text-left" title={pendencia.divisao_texto}>
              {pendencia.divisao_texto}
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge 
                  variant={isEstagioVencido || isDesligamento || isMensalidade ? 'destructive' : isDelta ? 'default' : 'secondary'}
                  className={`text-xs truncate ${isEstagioVencido || isDesligamento ? 'animate-pulse' : ''}`}
                >
                  {getIcon()} {getLabel()}
                </Badge>
                {isCritico && (
                  <Badge variant="destructive" className="text-xs animate-pulse">
                    ⚠️ RISCO DE DESLIGAMENTO
                  </Badge>
                )}
              </div>
              <span className="text-xs text-muted-foreground truncate">
                {pendencia.detalhe}
              </span>
            </div>
            <div className="flex items-center justify-center">
              {isOpen ? (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              )}
            </div>
          </div>
        </CollapsibleTrigger>
        
        {/* Conteúdo expansível */}
        <CollapsibleContent>
          <div className="px-3 pb-3 pt-0 space-y-3">
            {/* Card de Desligamento Compulsório */}
            {isDesligamento && detalhes && <DesligamentoCompulsorioCard detalhes={detalhes as DesligamentoCompulsorioDetalhes} />}
            
            {isMensalidade && <MensalidadeDetalhesCard detalhes={detalhes as MensalidadeDetalhes} />}
            {isAfastamento && <AfastamentoDetalhesCard detalhes={detalhes as AfastamentoDetalhes} />}
            {isEventoCancelado && detalhes && <EventoCanceladoDetalhesCard detalhes={detalhes as EventoCanceladoDetalhes} />}
            
            {/* PROTEÇÃO ADICIONADA */}
            {isDelta && detalhes && <DeltaDetalhesCard detalhes={detalhes as DeltaDetalhes} />}
            {isDelta && !detalhes && (
              <Card className="bg-background/50 border-gray-500">
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">
                    ⚠️ Dados da anomalia não disponíveis.
                  </p>
                </CardContent>
              </Card>
            )}
            
            {/* Cards de Treinamento */}
            {isTreinamentoAprovador && detalhes && <TreinamentoAprovadorDetalhesCard detalhes={detalhes as TreinamentoAprovadorDetalhes} />}
            {isTreinamentoIntegrante && detalhes && <TreinamentoIntegranteDetalhesCard detalhes={detalhes as TreinamentoIntegranteDetalhes} />}
            
            {/* Cards de Estágio */}
            {isEstagioAprovador && detalhes && <EstagioAprovadorDetalhesCard detalhes={detalhes as EstagioAprovadorDetalhes} />}
            {isEstagioIntegrante && detalhes && <EstagioIntegranteDetalhesCard detalhes={detalhes as EstagioIntegranteDetalhes} />}
            
            {/* Card de Flyer Pendente */}
            {isEstagioVencido && detalhes && (() => {
              const d = detalhes as EstagioVencidoDetalhes;
              return (
                <Card className="bg-destructive/10 border-destructive border-2 ring-2 ring-destructive/40 text-foreground">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-destructive/15 rounded-lg border border-destructive/50">
                      <span className="text-3xl">🚨</span>
                      <div className="flex-1">
                        <p className="font-bold text-destructive text-sm uppercase tracking-wide">
                          Estágio vencido há {d.dias_vencido} dia(s)
                        </p>
                        <p className="text-xs text-foreground mt-1 font-medium">
                          ⚠️ Solicitar flyer de encerramento no portal dos Insanos MC
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1 text-sm text-foreground">
                      <p><span className="font-semibold">Cargo:</span> {d.cargo_estagio_nome} (Grau {d.grau_estagio})</p>
                      <p><span className="font-semibold">Divisão:</span> {d.divisao_texto}</p>
                      <p><span className="font-semibold">Término previsto:</span> {format(new Date(d.data_termino_previsto), 'dd/MM/yyyy', { locale: ptBR })}</p>
                      <p><span className="font-semibold">Status do flyer:</span> {d.status_flyer === 'pendente' ? 'Aguardando solicitação' : d.status_flyer === 'solicitado' ? 'Solicitado, aguardando conclusão' : d.status_flyer}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })()}

            {isFlyerPendente && detalhes && (() => {
              const d = detalhes as FlyerPendenteDetalhes;
              return (
                <Card className="bg-background/50 border-indigo-300 dark:border-indigo-700">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🖼️</span>
                      <div>
                        <p className="text-sm font-medium">{d.cargo_estagio_nome} (Grau {d.grau_estagio})</p>
                        <p className="text-xs text-muted-foreground">{d.divisao_texto}</p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Status: <span className="font-medium">{d.status_flyer === 'pendente' ? 'Aguardando solicitação' : 'Solicitado, aguardando conclusão'}</span>
                    </p>
                    {d.data_aprovacao && (
                      <p className="text-xs text-muted-foreground">
                        Aprovado em: {format(new Date(d.data_aprovacao), 'dd/MM/yyyy', { locale: ptBR })}
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })()}

            {/* Card de Baixa de Expansão (DD) */}
            {/* Ficha de Expansão em aberto (Diretor Regional) */}
            {isExpansaoRegional && detalhes && (() => {
              const d = detalhes as ExpansaoRegionalDetalhes;
              return (
                <Card className="bg-background/50 border-teal-300 dark:border-teal-700">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-teal-50 dark:bg-teal-950/20 rounded-lg border border-teal-200 dark:border-teal-800">
                      <span className="text-2xl">🧭</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-teal-700 dark:text-teal-300 text-sm break-words">
                          {d.etapa}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {d.dias_na_etapa === 0 ? 'Nesta etapa desde hoje' : d.dias_na_etapa === 1 ? 'Nesta etapa há 1 dia' : `Nesta etapa há ${d.dias_na_etapa} dias`}
                        </p>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      {d.nome_completo && <p className="break-words">Candidato: {d.nome_completo}</p>}
                      <p>Divisão: {d.divisao_texto || 'ainda não definida'}</p>
                      {d.expansao_nome && <p className="break-words">Expansão: {d.expansao_nome}</p>}
                    </div>
                    <Button size="sm" variant="outline" className="w-full" onClick={() => navigate(d.link)}>
                      <ArrowRight className="h-4 w-4 mr-2" />
                      Abrir ficha na Expansão
                    </Button>
                  </CardContent>
                </Card>
              );
            })()}

            {!isExpansaoRegional && isExpansaoBaixa && detalhes && <ExpansaoBaixaCard detalhes={detalhes as ExpansaoBaixaDetalhes} />}

            {/* Card de Cadastro Pendente (informativo) */}
            {isCadastroPendente && detalhes && (() => {
              const d = detalhes as CadastroPendenteDetalhes;
              return (
                <Card className="bg-background/50 border-sky-300 dark:border-sky-700">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-sky-50 dark:bg-sky-950/20 rounded-lg border border-sky-200 dark:border-sky-800">
                      <span className="text-2xl">👤</span>
                      <div className="flex-1">
                        <p className="font-semibold text-sky-700 dark:text-sky-300 text-sm">
                          Cadastro aguardando aprovação
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Status: {d.profile_status === 'Analise' ? 'Em análise' : 'Pendente'}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      {d.name && (
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Nome:</span>
                          <span className="font-medium">{d.name}</span>
                        </div>
                      )}
                      {d.cargo && (
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Cargo:</span>
                          <span className="font-medium">{d.cargo}{d.grau ? ` (Grau ${d.grau})` : ''}</span>
                        </div>
                      )}
                      {(d.divisao || d.regional) && (
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Divisão/Regional:</span>
                          <span className="font-medium">{d.divisao || d.regional}</span>
                        </div>
                      )}
                      {d.created_at && (
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Solicitado em:</span>
                          <span className="font-medium">
                            {format(new Date(d.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                          </span>
                        </div>
                      )}
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => navigate('/admin')}
                    >
                      <ArrowRight className="h-4 w-4 mr-2" />
                      Ir para aprovação de cadastros
                    </Button>
                  </CardContent>
                </Card>
              );
            })()}



            {/* Card de PD – Processo Disciplinar */}
            {isPd && detalhes && (() => {
              const d = detalhes as PdDetalhes;
              return (
                <Card className="bg-background/50 border-rose-300 dark:border-rose-700">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-rose-50 dark:bg-rose-950/20 rounded-lg border border-rose-200 dark:border-rose-800">
                      <span className="text-2xl">⚖️</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-rose-700 dark:text-rose-300 text-sm break-words">
                          {d.titulo}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Emitido por {d.autor_nome}
                          {d.emitido_em && ` em ${format(new Date(d.emitido_em), "dd/MM/yyyy", { locale: ptBR })}`}
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => navigate('/formularios/processo-disciplinar')}
                    >
                      <ArrowRight className="h-4 w-4 mr-2" />
                      Abrir tela de PD
                    </Button>
                  </CardContent>
                </Card>
              );
            })()}

            {/* Card de Ajuste de Roles */}
            {isAjusteRoles && detalhes && <AjusteRolesDetalhesCard detalhes={detalhes as AjusteRolesDetalhes} />}

            {/* Card de Dados Desatualizados */}
            {isDadosDesatualizados && detalhes && (() => {
              const d = detalhes as DadosDesatualizadosDetalhes;
              return (
                <Card className="bg-amber-50 dark:bg-amber-950/20 border-amber-300 dark:border-amber-700">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-amber-100 dark:bg-amber-900/30 rounded-lg border border-amber-300 dark:border-amber-700">
                      <RefreshCw className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                      <div>
                        <p className="font-semibold text-amber-800 dark:text-amber-300 text-sm">
                          {d.label} — Atualização Necessária
                        </p>
                        <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                          {d.ultima_atualizacao
                            ? `Última atualização: ${format(new Date(d.ultima_atualizacao), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })} (${d.dias_desde_atualizacao} dias atrás)`
                            : 'Dados nunca foram importados'}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Os dados precisam ser atualizados regularmente (a cada 7 dias) para manter a precisão das informações no portal.
                    </p>
                  </CardContent>
                </Card>
              );
            })()}

            {/* Botão para ir a Gestão ADM */}
            {isDadosDesatualizados && (
              <div className="flex flex-col gap-2">
                <Button 
                  onClick={() => {
                    const d = detalhes as DadosDesatualizadosDetalhes;
                    const tabMap: Record<string, string> = {
                      integrantes: 'integrantes',
                      inadimplencia: 'inadimplencia',
                      aniversariantes: 'aniversariantes',
                      afastados: 'afastamentos',
                    };
                    navigate(`/gestao-adm?mainTab=${tabMap[d.tipo_dado] || 'integrantes'}`);
                  }}
                  className="w-full"
                  variant="default"
                >
                  <ArrowRight className="h-4 w-4 mr-2" />
                  Ir para Gestão ADM
                </Button>
                <Button 
                  onClick={() => {
                    const d = detalhes as DadosDesatualizadosDetalhes;
                    onDispensarDados?.(d.tipo_dado);
                  }}
                  className="w-full"
                  variant="outline"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Dispensar esta semana
                </Button>
              </div>
            )}
            
            {/* Botão Resolver para Anomalias */}
            {isDelta && (
              <Button 
                onClick={() => {
                  const deltaDetalhes = detalhes as DeltaDetalhes | null;
                  const isAfastadoDelta = deltaDetalhes?.tipo_delta === 'SUMIU_AFASTADOS' || 
                                          deltaDetalhes?.tipo_delta === 'NOVO_AFASTADOS';
                  navigate(isAfastadoDelta ? '/relatorios' : '/admin/integrantes');
                }}
                className="w-full"
                variant="default"
              >
                <ArrowRight className="h-4 w-4 mr-2" />
                Ir para Tela de Resolução
              </Button>
            )}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
};

export const PendenciasModal = ({ pendencias, totalPendencias, userRole, regionalId, userId }: PendenciasModalProps) => {
  const navigate = useNavigate();
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const [dispensandoTipo, setDispensandoTipo] = useState<string | null>(null);
  const [pendenciasLocais, setPendenciasLocais] = useState<Pendencia[]>(pendencias);

  // ===== Alerta de meta de crescimento (4%) =====
  const hoje = new Date();
  const anoAtual = hoje.getFullYear();
  const mesAtual = hoje.getMonth() + 1;
  const podeVerMeta = !!regionalId && (userRole === 'regional' || userRole === 'admin');
  const { meta, mesEncerrado } = useMetaCrescimento(
    podeVerMeta ? regionalId : undefined,
    anoAtual,
    mesAtual
  );

  // Tipo do alerta: atingimento (qualquer período) ou não atingimento (fim do mês)
  const tipoAlertaMeta = meta?.baseDisponivel
    ? meta.atingida
      ? 'atingida'
      : mesEncerrado
        ? 'nao_atingida'
        : null
    : null;

  // Dispensa por usuário/mês (zera automaticamente a cada mês)
  const chaveDispensaMeta = tipoAlertaMeta
    ? `meta_crescimento_ok_${userId || 'anon'}_${anoAtual}_${mesAtual}_${tipoAlertaMeta}`
    : null;
  const [metaDispensada, setMetaDispensada] = useState(false);
  useEffect(() => {
    setMetaDispensada(chaveDispensaMeta ? localStorage.getItem(chaveDispensaMeta) === '1' : false);
  }, [chaveDispensaMeta]);

  const dispensarMeta = () => {
    if (chaveDispensaMeta) localStorage.setItem(chaveDispensaMeta, '1');
    setMetaDispensada(true);
  };

  const exibirAlertaMeta = !!meta && !!tipoAlertaMeta && !metaDispensada;

  // Sincronizar com props
  useState(() => { setPendenciasLocais(pendencias); });
  if (pendenciasLocais !== pendencias && !dispensandoTipo) {
    setPendenciasLocais(pendencias);
  }

  const totalAnomalias = pendenciasLocais.filter(p => p.tipo === 'delta').length;

  const handleDispensarDados = async (tipoDado: string) => {
    setDispensandoTipo(tipoDado);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Dispensa válida por 7 dias
      const validoAte = new Date();
      validoAte.setDate(validoAte.getDate() + 7);

      const { error } = await supabase
        .from('dados_atualizacao_dispensa')
        .insert({
          tipo_dado: tipoDado,
          dispensado_por: user.id,
          valido_ate: validoAte.toISOString(),
        });

      if (error) throw error;

      // Remover pendência localmente
      setPendenciasLocais(prev => prev.filter(p => {
        if (p.tipo !== 'dados_desatualizados') return true;
        const d = p.detalhes_completos as DadosDesatualizadosDetalhes;
        return d.tipo_dado !== tipoDado;
      }));

      // Limpar caches de pendências
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('pendencias_')) {
          localStorage.removeItem(key);
        }
      });

      toast({
        title: "Alerta dispensado",
        description: `O alerta de ${tipoDado} foi dispensado por 7 dias.`,
      });
    } catch (error) {
      console.error('Erro ao dispensar:', error);
      toast({
        title: "Erro",
        description: "Falha ao dispensar o alerta.",
        variant: "destructive",
      });
    } finally {
      setDispensandoTipo(null);
    }
  };
  
  if (totalPendencias === 0 && pendenciasLocais.length === 0 && !exibirAlertaMeta) return null;

  const countExibido = pendenciasLocais.length;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className="relative h-8 px-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20"
        >
          <Bell className="h-5 w-5" />
          {countExibido > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
              {countExibido > 99 ? '99+' : countExibido}
            </span>
          )}
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-3xl max-h-[85vh] w-[95vw] sm:w-full" aria-describedby="pendencias-description">
        <DialogHeader>
          <div className="flex items-center justify-between gap-4">
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-600" />
              Pendências ({countExibido})
            </DialogTitle>
            
            {/* Botão Ver Todas as Anomalias */}
            {totalAnomalias > 0 && (
              <Button 
                onClick={() => navigate('/admin/integrantes')}
                variant="outline"
                size="sm"
                className="flex-shrink-0"
              >
                <AlertTriangle className="h-4 w-4 mr-2" />
                Ver Todas as Anomalias
              </Button>
            )}
          </div>
        </DialogHeader>
        
        <div className="space-y-2 overflow-y-auto max-h-[65vh] pr-2">
          {exibirAlertaMeta && meta && (
            <MetaCrescimentoAlerta
              meta={meta}
              contexto={`Mês ${String(mesAtual).padStart(2, '0')}/${anoAtual}`}
              onDispensar={dispensarMeta}
            />
          )}
          {pendenciasLocais.map((p, idx) => (
            <PendenciaItem 
              key={`${p.tipo}_${idx}`} 
              pendencia={p}
              itemId={`${p.tipo}_${p.registro_id}_${idx}`}
              isOpen={openItemId === `${p.tipo}_${p.registro_id}_${idx}`}
              onToggle={(id) => setOpenItemId(openItemId === id ? null : id)}
              onDispensarDados={handleDispensarDados}
            />
          ))}
          {pendenciasLocais.length === 0 && (
            <p className="text-center text-muted-foreground py-8 text-sm">
              Nenhuma pendência no momento 🎉
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
