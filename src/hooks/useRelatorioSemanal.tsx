import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// T1: Interface com estatisticas_divisao_json (nome correto)
export interface DadosRelatorioSemanal {
  formulario_id: string;
  profile_id: string;
  integrante_portal_id?: string;
  responsavel_nome_colete: string;
  responsavel_cargo_nome?: string;
  responsavel_divisao_texto: string;
  responsavel_regional_texto: string;
  responsavel_comando_texto: string;
  divisao_relatorio_id?: string;
  divisao_relatorio_texto: string;
  regional_relatorio_id?: string;
  regional_relatorio_texto: string;
  semana_inicio: string; // YYYY-MM-DD (Domingo)
  semana_fim: string; // YYYY-MM-DD (Sábado)
  ano_referencia: number; // Ano do sábado
  mes_referencia: number; // Mês do sábado (1-12)
  semana_no_mes: number; // Número da semana dentro do mês (1-5)
  entradas_json: any[];
  saidas_json: any[];
  inadimplencias_json: any[];
  conflitos_json: any[];
  acoes_sociais_json: any[];
  estatisticas_divisao_json: any; // T1: Nome correto
}

export interface SubmitRelatorioParams {
  dados: DadosRelatorioSemanal;
  existingReportId?: string | null;
  limiteRespostas?: 'unica' | 'multipla';
  acoesSociaisParaMarcar?: string[]; // IDs de ações sociais vindas do form para marcar como reportadas
}

export const useSubmitRelatorioSemanal = () => {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (params: SubmitRelatorioParams) => {
      const { dados, existingReportId, limiteRespostas, acoesSociaisParaMarcar } = params;

      let result: any;

      // CASO 1: Não existe relatório → INSERT
      if (!existingReportId) {
        const { data, error } = await supabase
          .from('relatorios_semanais_divisao')
          .insert([dados])
          .select()
          .single();
        
        if (error) {
          // Já existe relatório desta divisão neste período (envio repetido ou feito por outra pessoa)
          if (error.code === '23505') {
            const jaEnviado: any = new Error(
              'Esta divisão já tem um relatório gravado neste período. Ele não foi perdido: use "Editar anterior" se precisar alterar.'
            );
            jaEnviado.code = 'RELATORIO_JA_ENVIADO';
            throw jaEnviado;
          }
          throw error;
        }
        result = data;
      }
      // CASO 2: Existe relatório com limite 'unica' → ERRO
      else if (limiteRespostas === 'unica') {
        throw new Error('Você já respondeu este formulário nesta semana. Apenas uma resposta é permitida.');
      }
      // CASO 3: Existe relatório com limite 'multipla' → UPDATE direto pelo ID
      else {
        console.log('[RelatorioSemanal] Tentando UPDATE com id:', existingReportId);
        
        const { data, error } = await supabase
          .from('relatorios_semanais_divisao')
          .update(dados)
          .eq('id', existingReportId)
          .select()
          .single();
        
        if (error) {
          console.error('[RelatorioSemanal] Erro no UPDATE:', error);
          throw error;
        }

        console.log('[RelatorioSemanal] ✅ UPDATE bem-sucedido:', data.id);
        result = data;
      }

      // Após sucesso (INSERT ou UPDATE), marcar ações sociais como reportadas
      if (acoesSociaisParaMarcar && acoesSociaisParaMarcar.length > 0) {
        const { error: errorMarcar } = await supabase
          .from('acoes_sociais_registros')
          .update({ foi_reportada_em_relatorio: true })
          .in('id', acoesSociaisParaMarcar);

        if (errorMarcar) {
          console.error('[RelatorioSemanal] Erro ao marcar ações como reportadas:', errorMarcar);
        } else {
          console.log('[RelatorioSemanal] ✅ Ações marcadas como reportadas:', acoesSociaisParaMarcar.length);
        }
      }

      return result;
    },
    onSuccess: (_, variables) => {
      const isUpdate = !!variables.existingReportId;
      toast({
        title: isUpdate ? "Relatório CMD atualizado com sucesso!" : "Relatório CMD enviado com sucesso!",
        description: isUpdate ? "Suas alterações foram salvas." : "Obrigado por preencher o relatório CMD."
      });
    },
    onError: (error: any) => {
      toast({ 
        title: error?.code === 'RELATORIO_JA_ENVIADO' ? "Relatório já enviado" : "Erro ao enviar relatório", 
        description: error.message,
        variant: "destructive" 
      });
    }
  });
};
