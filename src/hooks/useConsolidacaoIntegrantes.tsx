import { useState, useCallback } from 'react';
import { consolidarArquivos, validarArquivos, ConsolidacaoResult, RegistroConsolidado } from '@/lib/consolidarArquivos';
import { processDelta, ProcessDeltaResult, ExcelIntegrante } from '@/lib/excelParser';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { mesmoRegistroIntegrante } from '../../supabase/functions/_shared/identidadeIntegrante';
import type { IntegrantePortal } from '@/hooks/useIntegrantes';

/**
 * Interface para o estado do lote de processamento
 */
export interface LoteProcessamento {
  id: string;
  timestamp: Date;
  arquivoA: { nome: string; registros: number } | null;
  arquivoB: { nome: string; registros: number } | null;
  consolidacao: ConsolidacaoResult | null;
  delta: ProcessDeltaResult | null;
  selecao: {
    novos: Set<number>;      // registro_ids selecionados
    atualizados: Set<string>; // integrante ids selecionados
    removidos: Set<string>;   // integrante ids selecionados
  };
  modoSimulacao: boolean;
  etapa: 'inicial' | 'arquivos_carregados' | 'consolidado' | 'delta_gerado' | 'conferencia' | 'concluido';
}

/**
 * Interface para motivo de inativação
 */
export interface MotivoRemovido {
  integrante_id: string;
  registro_id: number;
  nome_colete: string;
  motivo_inativacao: 'transferido' | 'falecido' | 'desligado' | 'expulso' | 'afastado' | 'promovido' | 'outro';
  observacao_inativacao?: string;
  // Campos extras para promoção Grau IV
  novo_cargo_id?: string;
  novo_cargo_nome?: string;
  nova_regional?: string;
  nova_regional_id?: string;
}

/**
 * Hook para gerenciar o fluxo de consolidação e importação de integrantes
 */
export function useConsolidacaoIntegrantes(userId?: string) {
  const [loading, setLoading] = useState(false);
  const [lote, setLote] = useState<LoteProcessamento>({
    id: '',
    timestamp: new Date(),
    arquivoA: null,
    arquivoB: null,
    consolidacao: null,
    delta: null,
    selecao: {
      novos: new Set(),
      atualizados: new Set(),
      removidos: new Set()
    },
    modoSimulacao: true,
    etapa: 'inicial'
  });
  
  const [motivosRemovidos, setMotivosRemovidos] = useState<Map<string, MotivoRemovido>>(new Map());

  /**
   * Reset do estado
   */
  const resetar = useCallback(() => {
    setLote({
      id: '',
      timestamp: new Date(),
      arquivoA: null,
      arquivoB: null,
      consolidacao: null,
      delta: null,
      selecao: {
        novos: new Set(),
        atualizados: new Set(),
        removidos: new Set()
      },
      modoSimulacao: true,
      etapa: 'inicial'
    });
    setMotivosRemovidos(new Map());
  }, []);

  /**
   * Toggle modo simulação
   */
  const toggleModoSimulacao = useCallback(() => {
    setLote(prev => ({ ...prev, modoSimulacao: !prev.modoSimulacao }));
  }, []);

  /**
   * Processar arquivos (consolidação + delta)
   */
  const processarArquivos = useCallback(async (arquivoA: File, arquivoB: File) => {
    setLoading(true);
    
    try {
      // 1. Validar arquivos
      const validacao = validarArquivos(arquivoA, arquivoB);
      if (!validacao.valido) {
        toast({
          title: "Arquivos inválidos",
          description: validacao.erros.join('. '),
          variant: "destructive"
        });
        return false;
      }
      
      // 2. Consolidar arquivos (A + B)
      console.log('[useConsolidacaoIntegrantes] Iniciando consolidação...');
      const consolidacao = await consolidarArquivos(arquivoA, arquivoB);
      
      // 3. Buscar integrantes do banco (ativos E inativos, para detectar retorno de ex-integrantes)
      const integrantesDB: IntegrantePortal[] = [];
      for (let inicio = 0; ; inicio += 1000) {
        const { data, error } = await supabase.from('integrantes_portal')
          .select('*').order('id').range(inicio, inicio + 999);
        if (error) throw new Error('Erro ao buscar integrantes: ' + error.message);
        integrantesDB.push(...(data || []));
        if (!data || data.length < 1000) break;
      }

      // 3.5. Buscar afastados ativos para excluir da lista de removidos
      const { data: afastadosAtivos } = await supabase
        .from('integrantes_afastados')
        .select('registro_id')
        .eq('ativo', true);
      
      const afastadosAtivosIds = new Set(
        (afastadosAtivos || []).map(a => a.registro_id)
      );
      
      // 4. Converter registros consolidados para formato do Delta
      const registrosParaDelta: ExcelIntegrante[] = consolidacao.registros
        .filter(r => r.id_integrante > 0) // Apenas os encontrados
        .map(r => ({
          comando: r.comando,
          regional: r.regional,
          divisao: r.divisao,
          id_integrante: r.id_integrante,
          nome_colete: r.nome_colete,
          cargo_grau: r.cargo_grau,
          cargo_estagio: r.cargo_estagio,
          sgt_armas: r.sgt_armas,
          caveira: r.caveira,
          caveira_suplente: r.caveira_suplente,
          batedor: r.batedor,
          socorrista: r.socorrista,
          ursinho: r.ursinho,
          lobo: r.lobo,
          tem_moto: r.tem_moto,
          tem_carro: r.tem_carro,
          data_entrada: r.data_entrada
        }));
      
      // 5. Executar Delta (passando afastados para ignorar na remoção)
      console.log('[useConsolidacaoIntegrantes] Executando delta...');
      const ativosDB = (integrantesDB || []).filter((i: any) => i.ativo === true);
      const delta = processDelta(registrosParaDelta, integrantesDB || [], ativosDB, afastadosAtivosIds);
      
      // 6. Inicializar seleções (todos marcados por padrão)
      const novosSelecionados = new Set(delta.novos.map(n => n.id_integrante));
      const atualizadosSelecionados = new Set([
        ...delta.atualizados.map(a => a.antigo.id),
        ...delta.reativados.map(r => r.antigo.id)
      ]);
      const removidosSelecionados = new Set(delta.removidos.map(r => r.id));
      
      // 7. Atualizar estado
      setLote({
        id: consolidacao.loteId,
        timestamp: consolidacao.timestamp,
        arquivoA: { nome: arquivoA.name, registros: consolidacao.estatisticas.totalArquivoA },
        arquivoB: { nome: arquivoB.name, registros: consolidacao.estatisticas.totalArquivoB },
        consolidacao,
        delta,
        selecao: {
          novos: novosSelecionados,
          atualizados: atualizadosSelecionados,
          removidos: removidosSelecionados
        },
        modoSimulacao: true,
        etapa: 'conferencia'
      });
      
      toast({
        title: "Processamento concluído",
        description: `${delta.novos.length} novos, ${delta.atualizados.length} alterados, ${delta.reativados.length} retornos, ${delta.removidos.length} removidos`
      });
      
      return true;
      
    } catch (error) {
      console.error('[useConsolidacaoIntegrantes] Erro:', error);
      toast({
        title: "Erro no processamento",
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: "destructive"
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Toggle seleção de um item
   */
  const toggleSelecao = useCallback((tipo: 'novos' | 'atualizados' | 'removidos', id: number | string) => {
    setLote(prev => {
      const novaSelecao = { ...prev.selecao };
      
      if (tipo === 'novos') {
        const set = new Set(novaSelecao.novos);
        const numId = id as number;
        if (set.has(numId)) {
          set.delete(numId);
        } else {
          set.add(numId);
        }
        novaSelecao.novos = set;
      } else if (tipo === 'atualizados') {
        const set = new Set(novaSelecao.atualizados);
        const strId = id as string;
        if (set.has(strId)) {
          set.delete(strId);
        } else {
          set.add(strId);
        }
        novaSelecao.atualizados = set;
      } else {
        const set = new Set(novaSelecao.removidos);
        const strId = id as string;
        if (set.has(strId)) {
          set.delete(strId);
        } else {
          set.add(strId);
        }
        novaSelecao.removidos = set;
      }
      
      return { ...prev, selecao: novaSelecao };
    });
  }, []);

  /**
   * Marcar/desmarcar todos de um tipo
   */
  const toggleTodos = useCallback((tipo: 'novos' | 'atualizados' | 'removidos', marcar: boolean) => {
    setLote(prev => {
      if (!prev.delta) return prev;
      
      const novaSelecao = { ...prev.selecao };
      
      if (tipo === 'novos') {
        novaSelecao.novos = marcar 
          ? new Set(prev.delta.novos.map(n => n.id_integrante))
          : new Set();
      } else if (tipo === 'atualizados') {
        novaSelecao.atualizados = marcar
          ? new Set([
              ...prev.delta.atualizados.map(a => a.antigo.id),
              ...prev.delta.reativados.map(r => r.antigo.id)
            ])
          : new Set();
      } else {
        novaSelecao.removidos = marcar
          ? new Set(prev.delta.removidos.map(r => r.id))
          : new Set();
      }
      
      return { ...prev, selecao: novaSelecao };
    });
  }, []);

  /**
   * Definir motivo para um removido
   */
  const definirMotivoRemovido = useCallback((motivo: MotivoRemovido) => {
    setMotivosRemovidos(prev => {
      const novo = new Map(prev);
      novo.set(motivo.integrante_id, motivo);
      return novo;
    });
  }, []);

  /**
   * Executar importação
   */
  const executarImportacao = useCallback(async () => {
    if (!lote.delta || !userId) {
      toast({
        title: "Erro",
        description: "Dados insuficientes para importação",
        variant: "destructive"
      });
      return false;
    }
    
    if (lote.modoSimulacao) {
      toast({
        title: "Modo Simulação",
        description: "Nenhum dado foi gravado. Desative o modo simulação para importar.",
      });
      return true;
    }
    
    setLoading(true);
    
    try {
      // Filtrar apenas itens selecionados
      const novosParaImportar = lote.delta.novos.filter(n => lote.selecao.novos.has(n.id_integrante));
      const atualizadosParaImportar = lote.delta.atualizados.filter(a => lote.selecao.atualizados.has(a.antigo.id));
      const reativadosParaImportar = lote.delta.reativados.filter(r => lote.selecao.atualizados.has(r.antigo.id));
      // Also reject a stale preview created before ID-only matching was applied.
      if ([...atualizadosParaImportar, ...reativadosParaImportar].some(
        item => !mesmoRegistroIntegrante(item.antigo.registro_id, item.novo.id_integrante)
      )) {
        throw new Error('A conferência contém IDs diferentes para o mesmo cadastro. Reprocesse os arquivos; nenhuma alteração foi enviada.');
      }
      
      // Separar removidos por tipo de tratamento
      const removidosSelecionados = lote.delta.removidos.filter(r => lote.selecao.removidos.has(r.id));
      
      // Verificar se todos os removidos têm motivo
      const removidosSemMotivo = removidosSelecionados.filter(r => !motivosRemovidos.has(r.id));
      if (removidosSemMotivo.length > 0) {
        toast({
          title: "Motivos pendentes",
          description: `${removidosSemMotivo.length} integrante(s) a remover sem motivo definido`,
          variant: "destructive"
        });
        return false;
      }
      
      // Grupo 1: Removidos para INATIVAR (transferido, desligado, expulso, falecido, outro)
      const removidosParaInativar = removidosSelecionados
        .filter(r => {
          const motivo = motivosRemovidos.get(r.id);
          return motivo && !['afastado', 'promovido'].includes(motivo.motivo_inativacao);
        })
        .map(r => {
          const motivo = motivosRemovidos.get(r.id)!;
          return {
            integrante_id: r.id,
            registro_id: r.registro_id,
            nome_colete: r.nome_colete,
            motivo_inativacao: motivo.motivo_inativacao,
            observacao_inativacao: motivo.observacao_inativacao || `Lote ${lote.id}`
          };
        });
      
      // Grupo 2: Removidos para PROMOVER (promovido para Grau IV)
      const removidosParaPromover = removidosSelecionados
        .filter(r => {
          const motivo = motivosRemovidos.get(r.id);
          return motivo && motivo.motivo_inativacao === 'promovido';
        })
        .map(r => {
          const motivo = motivosRemovidos.get(r.id)!;
          return {
            integrante_id: r.id,
            registro_id: r.registro_id,
            nome_colete: r.nome_colete,
            novo_cargo_id: motivo.novo_cargo_id,
            novo_cargo_nome: motivo.novo_cargo_nome,
            nova_regional: motivo.nova_regional,
            nova_regional_id: motivo.nova_regional_id,
            observacao: motivo.observacao_inativacao
          };
        });
      
      // Grupo 3: Removidos para IGNORAR (afastados - mantém ativo)
      const removidosAfastados = removidosSelecionados
        .filter(r => {
          const motivo = motivosRemovidos.get(r.id);
          return motivo && motivo.motivo_inativacao === 'afastado';
        })
        .map(r => {
          const motivo = motivosRemovidos.get(r.id)!;
          return {
            integrante_id: r.id,
            registro_id: r.registro_id,
            nome_colete: r.nome_colete,
            observacao: motivo.observacao_inativacao || 'Afastamento detectado na carga'
          };
        });
      
      // Formatar atualizados para a edge function
      const atualizadosFormatados = atualizadosParaImportar.map(a => ({
        id: a.antigo.id,
        registro_id: a.novo.id_integrante,
        nome_colete: a.novo.nome_colete,
        comando_texto: a.novo.comando,
        regional_texto: a.novo.regional,
        divisao_texto: a.novo.divisao,
        cargo_grau_texto: a.novo.cargo_grau,
        cargo_estagio: a.novo.cargo_estagio || null,
        sgt_armas: a.novo.sgt_armas || false,
        caveira: a.novo.caveira || false,
        caveira_suplente: a.novo.caveira_suplente || false,
        batedor: a.novo.batedor || false,
        socorrista: a.novo.socorrista,
        ursinho: a.novo.ursinho || false,
        lobo: a.novo.lobo || false,
        tem_moto: a.novo.tem_moto || false,
        tem_carro: a.novo.tem_carro || false,
        data_entrada: a.novo.data_entrada || null
      }));
      
      // Formatar novos para a edge function
      const novosFormatados = novosParaImportar.map(n => ({
        registro_id: n.id_integrante,
        nome_colete: n.nome_colete,
        comando_texto: n.comando,
        regional_texto: n.regional,
        divisao_texto: n.divisao,
        cargo_grau_texto: n.cargo_grau,
        cargo_estagio: n.cargo_estagio || null,
        sgt_armas: n.sgt_armas || false,
        caveira: n.caveira || false,
        caveira_suplente: n.caveira_suplente || false,
        batedor: n.batedor || false,
        socorrista: n.socorrista,
        ursinho: n.ursinho || false,
        lobo: n.lobo || false,
        tem_moto: n.tem_moto || false,
        tem_carro: n.tem_carro || false,
        data_entrada: n.data_entrada || null,
        ativo: true
      }));
      
      // Formatar reativados (ex-integrantes que voltaram) para a edge function
      const reativadosFormatados = reativadosParaImportar.map(r => ({
        id: r.antigo.id,
        registro_id: r.novo.id_integrante,
        registro_id_anterior: r.antigo.registro_id,
        match_por: r.match_por,
        motivo_anterior: r.motivo_anterior,
        nome_colete: r.novo.nome_colete,
        comando_texto: r.novo.comando,
        regional_texto: r.novo.regional,
        divisao_texto: r.novo.divisao,
        cargo_grau_texto: r.novo.cargo_grau,
        cargo_estagio: r.novo.cargo_estagio || null,
        sgt_armas: r.novo.sgt_armas || false,
        caveira: r.novo.caveira || false,
        caveira_suplente: r.novo.caveira_suplente || false,
        batedor: r.novo.batedor || false,
        socorrista: r.novo.socorrista,
        ursinho: r.novo.ursinho || false,
        lobo: r.novo.lobo || false,
        tem_moto: r.novo.tem_moto || false,
        tem_carro: r.novo.tem_carro || false,
        data_entrada: r.novo.data_entrada || null
      }));
      
      console.log('[useConsolidacaoIntegrantes] Enviando para edge function:', {
        novos: novosFormatados.length,
        atualizados: atualizadosFormatados.length,
        reativados: reativadosFormatados.length,
        removidos: removidosParaInativar.length,
        promovidos: removidosParaPromover.length,
        afastados: removidosAfastados.length,
        loteId: lote.id
      });
      
      // Chamar edge function
      // Buscar escopo do usuário (Grau/regional/divisão) para passar à edge function
      const { data: profileData } = await supabase
        .from('profiles')
        .select('grau, regional_id, divisao_id')
        .eq('id', userId)
        .maybeSingle();

      const { data, error } = await supabase.functions.invoke('admin-import-integrantes', {
        body: {
          admin_user_id: userId,
          novos: novosFormatados,
          atualizados: atualizadosFormatados,
          reativados: reativadosFormatados,
          removidos: removidosParaInativar,
          promovidos: removidosParaPromover,
          afastados_ignorados: removidosAfastados,
          lote_id: lote.id,
          skip_deltas: true,
          user_grau: profileData?.grau || null,
          user_regional_id: profileData?.regional_id || null,
          user_divisao_id: profileData?.divisao_id || null,
        }
      });
      
      if (error) {
        throw new Error(error.message);
      }
      
      setLote(prev => ({ ...prev, etapa: 'concluido' }));

      if (data?.semDivisaoCount > 0) {
        const nomes = (data.semDivisao || []).slice(0, 5).map((s: any) => s.nome_colete).join(', ');
        toast({
          title: `${data.semDivisaoCount} integrante(s) sem divisão encontrada`,
          description: `A divisão informada não existe no cadastro: ${nomes}${data.semDivisaoCount > 5 ? '...' : ''}. Cadastre a divisão e repita a carga.`,
          variant: "destructive"
        });
      }

      if (data?.ignoradosPorEscopo > 0) {
        toast({
          title: "Registros fora do seu escopo",
          description: `${data.ignoradosPorEscopo} registro(s) foram ignorados por pertencerem a outra ${data.escopo?.tipo === 'divisao' ? 'divisão' : 'regional'}. Importados: ${data.insertedCount} novos, ${data.updatedCount} atualizados.`,
          variant: "destructive"
        });
      } else {
        toast({
          title: "Importação concluída",
          description: `${data.insertedCount} novos, ${data.updatedCount} atualizados, ${data.reativadosCount || 0} retornos reativados. Lote: ${lote.id}`
        });
      }
      
      return true;
      
    } catch (error) {
      console.error('[useConsolidacaoIntegrantes] Erro na importação:', error);
      toast({
        title: "Erro na importação",
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        variant: "destructive"
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [lote, userId, motivosRemovidos]);

  /**
   * Obter dados para exportação (itens SELECIONADOS para importação)
   */
  const obterDadosExportacao = useCallback(() => {
    if (!lote.delta || !lote.consolidacao) return [];
    
    const dados: any[] = [];
    
    // Novos selecionados
    lote.delta.novos
      .filter(n => lote.selecao.novos.has(n.id_integrante))
      .forEach(n => {
        dados.push({
          acao: 'NOVO',
          id_integrante: n.id_integrante,
          nome_colete: n.nome_colete,
          comando: n.comando,
          regional: n.regional,
          divisao: n.divisao,
          cargo_grau: n.cargo_grau,
          cargo_estagio: n.cargo_estagio || '',
          sgt_armas: n.sgt_armas ? 'S' : 'N',
          caveira: n.caveira ? 'S' : 'N',
          batedor: n.batedor ? 'S' : 'N',
          socorrista: n.socorrista === undefined ? undefined : (n.socorrista ? 'S' : 'N'),
          lobo: n.lobo ? 'S' : 'N',
          data_entrada: n.data_entrada || ''
        });
      });
    
    // Atualizados selecionados
    lote.delta.atualizados
      .filter(a => lote.selecao.atualizados.has(a.antigo.id))
      .forEach(a => {
        dados.push({
          acao: 'ATUALIZADO',
          id_integrante: a.novo.id_integrante,
          nome_colete: a.novo.nome_colete,
          comando: a.novo.comando,
          regional: a.novo.regional,
          divisao: a.novo.divisao,
          cargo_grau: a.novo.cargo_grau,
          cargo_estagio: a.novo.cargo_estagio || '',
          sgt_armas: a.novo.sgt_armas ? 'S' : 'N',
          caveira: a.novo.caveira ? 'S' : 'N',
          batedor: a.novo.batedor ? 'S' : 'N',
          socorrista: a.novo.socorrista === undefined ? undefined : (a.novo.socorrista ? 'S' : 'N'),
          lobo: a.novo.lobo ? 'S' : 'N',
          data_entrada: a.novo.data_entrada || ''
        });
      });
    
    // Removidos selecionados
    lote.delta.removidos
      .filter(r => lote.selecao.removidos.has(r.id))
      .forEach(r => {
        const motivo = motivosRemovidos.get(r.id);
        dados.push({
          acao: 'REMOVIDO',
          id_integrante: r.registro_id,
          nome_colete: r.nome_colete,
          comando: r.comando_texto,
          regional: r.regional_texto,
          divisao: r.divisao_texto,
          cargo_grau: r.cargo_grau_texto,
          cargo_estagio: '',
          motivo: motivo?.motivo_inativacao || 'pendente',
          observacao: motivo?.observacao_inativacao || ''
        });
      });
    
    return dados;
  }, [lote, motivosRemovidos]);

  /**
   * Exportar dados da CONSOLIDAÇÃO BRUTA (Arquivo A + B antes do delta)
   * Permite verificar a tratativa feita entre os arquivos
   */
  const exportarConsolidacao = useCallback(() => {
    if (!lote.consolidacao) return [];
    
    return lote.consolidacao.registros.map((r, idx) => ({
      linha: idx + 1,
      status: r.encontrado ? 'ENCONTRADO' : 'NAO_ENCONTRADO',
      id_integrante: r.id_integrante || '',
      nome_colete: r.nome_colete,
      comando: r.comando,
      regional: r.regional,
      divisao: r.divisao,
      cargo_grau: r.cargo_grau,
      cargo_estagio: r.cargo_estagio || '',
      data_entrada: r.data_entrada || '',
      sgt_armas: r.sgt_armas ? 'S' : 'N',
      caveira: r.caveira ? 'S' : 'N',
      caveira_suplente: r.caveira_suplente ? 'S' : 'N',
      batedor: r.batedor ? 'S' : 'N',
      socorrista: r.socorrista === undefined ? undefined : (r.socorrista ? 'S' : 'N'),
      ursinho: r.ursinho ? 'S' : 'N',
      lobo: r.lobo ? 'S' : 'N',
      tem_moto: r.tem_moto ? 'S' : 'N',
      tem_carro: r.tem_carro ? 'S' : 'N',
      origem: r.origem_id
    }));
  }, [lote.consolidacao]);

  return {
    lote,
    loading,
    motivosRemovidos,
    processarArquivos,
    toggleSelecao,
    toggleTodos,
    toggleModoSimulacao,
    definirMotivoRemovido,
    executarImportacao,
    obterDadosExportacao,
    exportarConsolidacao,
    resetar
  };
}
