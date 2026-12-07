import { registrarSocorrista } from '../../supabase/functions/_shared/socorristas';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface DivisaoRelatorio {
  nome: string;
  entrada: number;
  saida: number;
  saldo: number;
  total_anterior: number;
  total_atual: number;
  sem_veiculo: number;
  com_moto: number;
  com_carro: number;
  sgt_armas: number;
  combate_insano: number;
  batedores: number;
  socorristas: number;
  caveiras: number;
  caveiras_suplentes: number;
  lobos: number;
  ursinhos: number;
  devedores: number;
  nomes_sgt_armas: string[];
  nomes_combate_insano: string[];
  nomes_batedores: string[];
  nomes_socorristas: string[];
  nomes_caveiras: string[];
  nomes_caveiras_suplentes: string[];
  nomes_lobos: string[];
  nomes_ursinhos: string[];
}

export interface TotaisRelatorio {
  entrada: number;
  saida: number;
  saldo: number;
  total_anterior: number;
  total_atual: number;
  sem_veiculo: number;
  com_moto: number;
  com_carro: number;
  sgt_armas: number;
  combate_insano: number;
  batedores: number;
  socorristas: number;
  caveiras: number;
  caveiras_suplentes: number;
  lobos: number;
  ursinhos: number;
  devedores: number;
}

export interface RelatorioData {
  divisoes: DivisaoRelatorio[];
  totais: TotaisRelatorio;
  dataCarga?: string;
}

export const useRelatorioData = (regionalTexto?: string) => {
  return useQuery({
    queryKey: ['relatorio-data', regionalTexto],
    queryFn: async (): Promise<RelatorioData> => {
      // 1. Buscar última carga histórica
      const { data: ultimaCarga, error: erroUltimaCarga } = await supabase
        .from('cargas_historico')
        .select('*')
        .order('data_carga', { ascending: false })
        .limit(1)
        .maybeSingle();

      // 2. Buscar última carga do MÊS ANTERIOR (usar data_carga)
      const hoje = new Date();
      const primeiroDiaMesAnterior = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
      const ultimoDiaMesAnterior = new Date(hoje.getFullYear(), hoje.getMonth(), 0, 23, 59, 59);
      
      const { data: penultimaCarga } = await supabase
        .from('cargas_historico')
        .select('*')
        .eq('tipo_carga', 'integrantes')
        .gte('data_carga', primeiroDiaMesAnterior.toISOString())
        .lte('data_carga', ultimoDiaMesAnterior.toISOString())
        .order('data_carga', { ascending: false })
        .limit(1)
        .maybeSingle();

      // 3. Buscar integrantes atuais
      let queryAtual = supabase
        .from('integrantes_portal')
        .select('*')
        .eq('ativo', true);

      if (regionalTexto) {
        queryAtual = queryAtual.eq('regional_texto', regionalTexto);
      }

      const integrantesAtuais = [];
      for (let inicio = 0; ; inicio += 1000) {
        const { data, error } = await queryAtual.order('id').range(inicio, inicio + 999);
        if (error) throw error;
        integrantesAtuais.push(...(data || []));
        if (!data || data.length < 1000) break;
      }

      // 4. Buscar apenas mensalidades ATIVAS e NÃO LIQUIDADAS
      const { data: mensalidadesData = [] } = await supabase
        .from('mensalidades_atraso')
        .select('*')
        .eq('ativo', true)
        .eq('liquidado', false);

      // Processar dados - usar divisoes do snapshot (para compatibilidade com cargas antigas)
      const snapshotAnterior = penultimaCarga?.dados_snapshot as any;
      const divisoesSnapshot = snapshotAnterior?.divisoes || [];
      
      // Buscar nomes e nomes_ascii de todas as divisões
      const { data: todasDivisoes } = await supabase
        .from('divisoes')
        .select('nome, nome_ascii');

      // Criar mapa de nome_ascii -> nome (para lookup normalizado)
      const mapNomeAsciiParaNome = new Map<string, string>();
      todasDivisoes?.forEach(d => {
        if (d.nome_ascii) {
          mapNomeAsciiParaNome.set(d.nome_ascii, d.nome);
        }
      });
      
      // Mapear total anterior por divisão (usando chave MAIÚSCULA para match com divisao_texto)
      const totaisPorDivisao = new Map<string, number>();
      divisoesSnapshot.forEach((d: any) => {
        const nomeSnapshotNormalizado = d.divisao?.toUpperCase();
        
        // Verifica se existe no mapa (validação de existência)
        if (mapNomeAsciiParaNome.has(nomeSnapshotNormalizado)) {
          totaisPorDivisao.set(nomeSnapshotNormalizado, d.total || 0);
        }
      });

      // Fallback: tentar integrantes se divisoes não existir
      const integrantesAnteriores = snapshotAnterior?.integrantes || [];
      
      // Agrupar por divisão
      const divisoesMap = new Map<string, DivisaoRelatorio>();

      // Inicializar divisões com integrantes atuais
      integrantesAtuais.forEach((integrante) => {
        const divisao = integrante.divisao_texto;
        if (!divisoesMap.has(divisao)) {
          divisoesMap.set(divisao, {
            nome: divisao,
            entrada: 0,
            saida: 0,
            saldo: 0,
            total_anterior: 0,
            total_atual: 0,
          sem_veiculo: 0,
          com_moto: 0,
          com_carro: 0,
          sgt_armas: 0,
          combate_insano: 0,
            batedores: 0,
            socorristas: 0,
            caveiras: 0,
            caveiras_suplentes: 0,
            lobos: 0,
            ursinhos: 0,
            devedores: 0,
            nomes_sgt_armas: [],
            nomes_combate_insano: [],
            nomes_batedores: [],
            nomes_socorristas: [],
            nomes_caveiras: [],
            nomes_caveiras_suplentes: [],
            nomes_lobos: [],
            nomes_ursinhos: [],
          });
        }

        const divisaoData = divisoesMap.get(divisao)!;
        divisaoData.total_atual++;

        // Veículos (prioridade: moto > carro > sem veículo)
        if (integrante.tem_moto) {
          divisaoData.com_moto++;
        } else if (integrante.tem_carro) {
          divisaoData.com_carro++;
        } else {
          divisaoData.sem_veiculo++;
        }

        // Times especiais
        const nome = integrante.nome_colete || '';
        if (integrante.sgt_armas) { divisaoData.sgt_armas++; divisaoData.nomes_sgt_armas.push(nome); }
        if (integrante.combate_insano) { divisaoData.combate_insano++; divisaoData.nomes_combate_insano.push(nome); }
        if (integrante.batedor) { divisaoData.batedores++; divisaoData.nomes_batedores.push(nome); }
        registrarSocorrista(divisaoData, integrante);
        if (integrante.caveira) { divisaoData.caveiras++; divisaoData.nomes_caveiras.push(nome); }
        if (integrante.caveira_suplente) { divisaoData.caveiras_suplentes++; divisaoData.nomes_caveiras_suplentes.push(nome); }
        if (integrante.lobo) { divisaoData.lobos++; divisaoData.nomes_lobos.push(nome); }
        if (integrante.ursinho) { divisaoData.ursinhos++; divisaoData.nomes_ursinhos.push(nome); }
      });

      // Calcular totais anteriores e entradas/saídas
      const idsAtuais = new Set(integrantesAtuais.map((i) => i.registro_id));
      const idsAnteriores = new Set(integrantesAnteriores.map((i: any) => i.registro_id));

      // Se temos totais do snapshot, usar diretamente
      if (totaisPorDivisao.size > 0) {
        divisoesMap.forEach((divisaoData, nomeDivisao) => {
          divisaoData.total_anterior = totaisPorDivisao.get(nomeDivisao) || 0;
        });
      }

      // Se temos integrantes anteriores, processar normalmente
      integrantesAnteriores.forEach((integrante: any) => {
        const divisao = integrante.divisao_texto;
        if (!divisoesMap.has(divisao)) {
          divisoesMap.set(divisao, {
            nome: divisao,
            entrada: 0,
            saida: 0,
            saldo: 0,
            total_anterior: 0,
            total_atual: 0,
            sem_veiculo: 0,
            com_moto: 0,
            com_carro: 0,
            sgt_armas: 0,
            combate_insano: 0,
            batedores: 0,
            socorristas: 0,
            caveiras: 0,
            caveiras_suplentes: 0,
            lobos: 0,
            ursinhos: 0,
            devedores: 0,
            nomes_sgt_armas: [],
            nomes_combate_insano: [],
            nomes_batedores: [],
            nomes_socorristas: [],
            nomes_caveiras: [],
            nomes_caveiras_suplentes: [],
            nomes_lobos: [],
            nomes_ursinhos: [],
          });
        }

        const divisaoData = divisoesMap.get(divisao)!;
        
        // Se não temos totais do snapshot, contar manualmente
        if (totaisPorDivisao.size === 0) {
          divisaoData.total_anterior++;
        }

        // Calcular saídas
        if (!idsAtuais.has(integrante.registro_id)) {
          divisaoData.saida++;
        }
      });

      // Calcular entradas
      integrantesAtuais.forEach((integrante) => {
        if (!idsAnteriores.has(integrante.registro_id)) {
          const divisaoData = divisoesMap.get(integrante.divisao_texto)!;
          divisaoData.entrada++;
        }
      });

      // Calcular devedores ÚNICOS por divisão usando registro_id do integrante atual
      const devedoresPorDivisao = new Map<string, Set<number>>();
      mensalidadesData.forEach((m) => {
        // Buscar integrante atual pelo registro_id
        const integrante = integrantesAtuais.find(i => i.registro_id === m.registro_id);
        
        if (integrante) {
          const divisao = integrante.divisao_texto; // Usar divisão do integrante atual
          if (!devedoresPorDivisao.has(divisao)) {
            devedoresPorDivisao.set(divisao, new Set());
          }
          // Usar Set para garantir unicidade por registro_id
          devedoresPorDivisao.get(divisao)!.add(m.registro_id);
        }
      });

      // Atualizar contagem de devedores em cada divisão
      devedoresPorDivisao.forEach((devedoresSet, divisao) => {
        if (divisoesMap.has(divisao)) {
          divisoesMap.get(divisao)!.devedores = devedoresSet.size;
        }
      });

      // Calcular saldo
      divisoesMap.forEach((divisao) => {
        divisao.saldo = divisao.entrada - divisao.saida;
      });

      // Converter para array e calcular totais
      const divisoes = Array.from(divisoesMap.values()).sort((a, b) =>
        a.nome.localeCompare(b.nome)
      );

      const totais: TotaisRelatorio = divisoes.reduce(
        (acc, div) => ({
          entrada: acc.entrada + div.entrada,
          saida: acc.saida + div.saida,
          saldo: acc.saldo + div.saldo,
          total_anterior: acc.total_anterior + div.total_anterior,
          total_atual: acc.total_atual + div.total_atual,
        sem_veiculo: acc.sem_veiculo + div.sem_veiculo,
        com_moto: acc.com_moto + div.com_moto,
        com_carro: acc.com_carro + div.com_carro,
        sgt_armas: acc.sgt_armas + div.sgt_armas,
        combate_insano: acc.combate_insano + div.combate_insano,
          batedores: acc.batedores + div.batedores,
          socorristas: acc.socorristas + div.socorristas,
          caveiras: acc.caveiras + div.caveiras,
          caveiras_suplentes: acc.caveiras_suplentes + div.caveiras_suplentes,
          lobos: acc.lobos + div.lobos,
          ursinhos: acc.ursinhos + div.ursinhos,
          devedores: acc.devedores + div.devedores,
        }),
        {
          entrada: 0,
          saida: 0,
          saldo: 0,
          total_anterior: 0,
          total_atual: 0,
        sem_veiculo: 0,
        com_moto: 0,
        com_carro: 0,
        sgt_armas: 0,
        combate_insano: 0,
          batedores: 0,
          socorristas: 0,
          caveiras: 0,
          caveiras_suplentes: 0,
          lobos: 0,
          ursinhos: 0,
          devedores: 0,
        }
      );

      return {
        divisoes,
        totais,
        dataCarga: ultimaCarga?.data_carga,
      };
    },
    enabled: true,
  });
};
