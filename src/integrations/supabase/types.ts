export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      acoes_resolucao_delta: {
        Row: {
          ativo: boolean | null
          codigo_acao: string
          created_at: string | null
          descricao: string | null
          id: string
          label: string
          ordem: number | null
          tipo_delta_codigo: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          codigo_acao: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          label: string
          ordem?: number | null
          tipo_delta_codigo: string
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          codigo_acao?: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          label?: string
          ordem?: number | null
          tipo_delta_codigo?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      acoes_sociais_config_regional: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          email_base: string | null
          email_formulario: string
          id: string
          regional_texto: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          email_base?: string | null
          email_formulario: string
          id?: string
          regional_texto: string
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          email_base?: string | null
          email_formulario?: string
          id?: string
          regional_texto?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      acoes_sociais_registros: {
        Row: {
          created_at: string | null
          data_acao: string
          descricao_acao: string | null
          divisao_relatorio_id: string | null
          divisao_relatorio_texto: string
          escopo_acao: string
          foi_reportada_em_relatorio: boolean | null
          formulario_id: string | null
          google_form_enviado_em: string | null
          google_form_enviado_por: string | null
          google_form_status: string | null
          hash_deduplicacao: string | null
          id: string
          importado_em: string | null
          importado_por: string | null
          integrante_portal_id: string | null
          origem_registro: string | null
          profile_id: string
          regional_relatorio_id: string | null
          regional_relatorio_texto: string
          responsavel_cargo_nome: string | null
          responsavel_comando_texto: string
          responsavel_divisao_texto: string
          responsavel_nome_colete: string
          responsavel_regional_texto: string
          status_acao: string | null
          status_registro: string | null
          tipo_acao_id: string | null
          tipo_acao_nome_snapshot: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          data_acao: string
          descricao_acao?: string | null
          divisao_relatorio_id?: string | null
          divisao_relatorio_texto: string
          escopo_acao: string
          foi_reportada_em_relatorio?: boolean | null
          formulario_id?: string | null
          google_form_enviado_em?: string | null
          google_form_enviado_por?: string | null
          google_form_status?: string | null
          hash_deduplicacao?: string | null
          id?: string
          importado_em?: string | null
          importado_por?: string | null
          integrante_portal_id?: string | null
          origem_registro?: string | null
          profile_id: string
          regional_relatorio_id?: string | null
          regional_relatorio_texto: string
          responsavel_cargo_nome?: string | null
          responsavel_comando_texto: string
          responsavel_divisao_texto: string
          responsavel_nome_colete: string
          responsavel_regional_texto: string
          status_acao?: string | null
          status_registro?: string | null
          tipo_acao_id?: string | null
          tipo_acao_nome_snapshot: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          data_acao?: string
          descricao_acao?: string | null
          divisao_relatorio_id?: string | null
          divisao_relatorio_texto?: string
          escopo_acao?: string
          foi_reportada_em_relatorio?: boolean | null
          formulario_id?: string | null
          google_form_enviado_em?: string | null
          google_form_enviado_por?: string | null
          google_form_status?: string | null
          hash_deduplicacao?: string | null
          id?: string
          importado_em?: string | null
          importado_por?: string | null
          integrante_portal_id?: string | null
          origem_registro?: string | null
          profile_id?: string
          regional_relatorio_id?: string | null
          regional_relatorio_texto?: string
          responsavel_cargo_nome?: string | null
          responsavel_comando_texto?: string
          responsavel_divisao_texto?: string
          responsavel_nome_colete?: string
          responsavel_regional_texto?: string
          status_acao?: string | null
          status_registro?: string | null
          tipo_acao_id?: string | null
          tipo_acao_nome_snapshot?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "acoes_sociais_registros_divisao_relatorio_id_fkey"
            columns: ["divisao_relatorio_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acoes_sociais_registros_divisao_relatorio_id_fkey"
            columns: ["divisao_relatorio_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "acoes_sociais_registros_formulario_id_fkey"
            columns: ["formulario_id"]
            isOneToOne: false
            referencedRelation: "formularios_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acoes_sociais_registros_integrante_portal_id_fkey"
            columns: ["integrante_portal_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acoes_sociais_registros_regional_relatorio_id_fkey"
            columns: ["regional_relatorio_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acoes_sociais_registros_regional_relatorio_id_fkey"
            columns: ["regional_relatorio_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
          {
            foreignKeyName: "acoes_sociais_registros_tipo_acao_id_fkey"
            columns: ["tipo_acao_id"]
            isOneToOne: false
            referencedRelation: "acoes_sociais_tipos"
            referencedColumns: ["id"]
          },
        ]
      }
      acoes_sociais_solicitacoes_exclusao: {
        Row: {
          created_at: string | null
          id: string
          justificativa: string
          observacao_admin: string | null
          processado_em: string | null
          processado_por: string | null
          profile_id: string
          registro_id: string
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          justificativa: string
          observacao_admin?: string | null
          processado_em?: string | null
          processado_por?: string | null
          profile_id: string
          registro_id: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          justificativa?: string
          observacao_admin?: string | null
          processado_em?: string | null
          processado_por?: string | null
          profile_id?: string
          registro_id?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "acoes_sociais_solicitacoes_exclusao_registro_id_fkey"
            columns: ["registro_id"]
            isOneToOne: false
            referencedRelation: "acoes_sociais_registros"
            referencedColumns: ["id"]
          },
        ]
      }
      acoes_sociais_tipos: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          id: string
          nome: string
          ordem: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          id?: string
          nome: string
          ordem?: number | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          id?: string
          nome?: string
          ordem?: number | null
        }
        Relationships: []
      }
      agenda_calendars: {
        Row: {
          ativo: boolean
          calendar_id: string
          created_at: string
          id: string
          nome: string
          ordem: number
          palavras_chave: string[]
          updated_at: string
          ver_flag_caveira: boolean
          ver_flag_lobo: boolean
          ver_flag_ursinho: boolean
          ver_grau_v_regional: boolean
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          calendar_id: string
          created_at?: string
          id?: string
          nome: string
          ordem?: number
          palavras_chave?: string[]
          updated_at?: string
          ver_flag_caveira?: boolean
          ver_flag_lobo?: boolean
          ver_flag_ursinho?: boolean
          ver_grau_v_regional?: boolean
        }
        Update: {
          ativo?: boolean
          calendar_id?: string
          created_at?: string
          id?: string
          nome?: string
          ordem?: number
          palavras_chave?: string[]
          updated_at?: string
          ver_flag_caveira?: boolean
          ver_flag_lobo?: boolean
          ver_flag_ursinho?: boolean
          ver_grau_v_regional?: boolean
        }
        Relationships: []
      }
      agenda_flyers: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          storage_path: string
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          storage_path?: string
        }
        Relationships: []
      }
      alertas_emails_log: {
        Row: {
          created_at: string | null
          destinatario_cargo: string | null
          destinatario_nome: string | null
          dias_atraso: number
          divisao_texto: string
          email_cc: string[] | null
          email_destinatario: string
          enviado_em: string | null
          erro_mensagem: string | null
          id: string
          message_id: string | null
          motivo_ignorado: string | null
          nome_colete: string
          payload_hash: string | null
          registro_id: number
          run_id: string
          status: string
          template_version: string | null
          tipo_alerta: string
          total_parcelas: number
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          destinatario_cargo?: string | null
          destinatario_nome?: string | null
          dias_atraso: number
          divisao_texto: string
          email_cc?: string[] | null
          email_destinatario: string
          enviado_em?: string | null
          erro_mensagem?: string | null
          id?: string
          message_id?: string | null
          motivo_ignorado?: string | null
          nome_colete: string
          payload_hash?: string | null
          registro_id: number
          run_id?: string
          status?: string
          template_version?: string | null
          tipo_alerta?: string
          total_parcelas: number
          valor_total: number
        }
        Update: {
          created_at?: string | null
          destinatario_cargo?: string | null
          destinatario_nome?: string | null
          dias_atraso?: number
          divisao_texto?: string
          email_cc?: string[] | null
          email_destinatario?: string
          enviado_em?: string | null
          erro_mensagem?: string | null
          id?: string
          message_id?: string | null
          motivo_ignorado?: string | null
          nome_colete?: string
          payload_hash?: string | null
          registro_id?: number
          run_id?: string
          status?: string
          template_version?: string | null
          tipo_alerta?: string
          total_parcelas?: number
          valor_total?: number
        }
        Relationships: []
      }
      aprovacoes_estagio: {
        Row: {
          aprovado_por_escalacao: boolean | null
          aprovador_cargo: string | null
          aprovador_escalacao_id: string | null
          aprovador_escalacao_nome: string | null
          aprovador_integrante_id: string | null
          aprovador_nome_colete: string | null
          created_at: string
          data_hora_acao: string | null
          id: string
          justificativa_escalacao: string | null
          justificativa_rejeicao: string | null
          nivel: number
          solicitacao_id: string
          status: string
          tipo_aprovador: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovado_por_escalacao?: boolean | null
          aprovador_cargo?: string | null
          aprovador_escalacao_id?: string | null
          aprovador_escalacao_nome?: string | null
          aprovador_integrante_id?: string | null
          aprovador_nome_colete?: string | null
          created_at?: string
          data_hora_acao?: string | null
          id?: string
          justificativa_escalacao?: string | null
          justificativa_rejeicao?: string | null
          nivel: number
          solicitacao_id: string
          status?: string
          tipo_aprovador: string
          updated_at?: string
        }
        Update: {
          aprovado_por_escalacao?: boolean | null
          aprovador_cargo?: string | null
          aprovador_escalacao_id?: string | null
          aprovador_escalacao_nome?: string | null
          aprovador_integrante_id?: string | null
          aprovador_nome_colete?: string | null
          created_at?: string
          data_hora_acao?: string | null
          id?: string
          justificativa_escalacao?: string | null
          justificativa_rejeicao?: string | null
          nivel?: number
          solicitacao_id?: string
          status?: string
          tipo_aprovador?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "aprovacoes_estagio_aprovador_integrante_id_fkey"
            columns: ["aprovador_integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_estagio_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_estagio"
            referencedColumns: ["id"]
          },
        ]
      }
      aprovacoes_treinamento: {
        Row: {
          aprovado_por_escalacao: boolean | null
          aprovador_cargo: string | null
          aprovador_escalacao_id: string | null
          aprovador_escalacao_nome: string | null
          aprovador_integrante_id: string | null
          aprovador_nome_colete: string | null
          created_at: string
          data_hora_acao: string | null
          id: string
          justificativa_escalacao: string | null
          justificativa_rejeicao: string | null
          nivel: number
          solicitacao_id: string
          status: string
          tipo_aprovador: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovado_por_escalacao?: boolean | null
          aprovador_cargo?: string | null
          aprovador_escalacao_id?: string | null
          aprovador_escalacao_nome?: string | null
          aprovador_integrante_id?: string | null
          aprovador_nome_colete?: string | null
          created_at?: string
          data_hora_acao?: string | null
          id?: string
          justificativa_escalacao?: string | null
          justificativa_rejeicao?: string | null
          nivel: number
          solicitacao_id: string
          status?: string
          tipo_aprovador: string
          updated_at?: string
        }
        Update: {
          aprovado_por_escalacao?: boolean | null
          aprovador_cargo?: string | null
          aprovador_escalacao_id?: string | null
          aprovador_escalacao_nome?: string | null
          aprovador_integrante_id?: string | null
          aprovador_nome_colete?: string | null
          created_at?: string
          data_hora_acao?: string | null
          id?: string
          justificativa_escalacao?: string | null
          justificativa_rejeicao?: string | null
          nivel?: number
          solicitacao_id?: string
          status?: string
          tipo_aprovador?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "aprovacoes_treinamento_aprovador_integrante_id_fkey"
            columns: ["aprovador_integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_treinamento_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_treinamento"
            referencedColumns: ["id"]
          },
        ]
      }
      atualizacoes_carga: {
        Row: {
          campo_alterado: string
          carga_historico_id: string | null
          created_at: string | null
          id: string
          integrante_id: string | null
          nome_colete: string
          registro_id: number
          valor_anterior: string | null
          valor_novo: string | null
        }
        ComputedFields: never
        Insert: {
          campo_alterado: string
          carga_historico_id?: string | null
          created_at?: string | null
          id?: string
          integrante_id?: string | null
          nome_colete: string
          registro_id: number
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Update: {
          campo_alterado?: string
          carga_historico_id?: string | null
          created_at?: string | null
          id?: string
          integrante_id?: string | null
          nome_colete?: string
          registro_id?: number
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "atualizacoes_carga_carga_historico_id_fkey"
            columns: ["carga_historico_id"]
            isOneToOne: false
            referencedRelation: "cargas_historico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "atualizacoes_carga_carga_historico_id_fkey"
            columns: ["carga_historico_id"]
            isOneToOne: false
            referencedRelation: "vw_movimentacoes_integrantes"
            referencedColumns: ["carga_id"]
          },
          {
            foreignKeyName: "atualizacoes_carga_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao_periodos: {
        Row: {
          ano: number
          created_at: string
          criado_por: string | null
          data_fim: string
          data_inicio: string
          encerrado_em: string | null
          encerrado_por: string | null
          id: string
          nome: string
          regional_id: string
          semestre: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano: number
          created_at?: string
          criado_por?: string | null
          data_fim: string
          data_inicio: string
          encerrado_em?: string | null
          encerrado_por?: string | null
          id?: string
          nome: string
          regional_id: string
          semestre: number
          status?: string
          updated_at?: string
        }
        Update: {
          ano?: number
          created_at?: string
          criado_por?: string | null
          data_fim?: string
          data_inicio?: string
          encerrado_em?: string | null
          encerrado_por?: string | null
          id?: string
          nome?: string
          regional_id?: string
          semestre?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      avaliacoes_decisao_final: {
        Row: {
          created_at: string
          decidido_em: string
          decidido_por: string
          decidido_por_nome: string | null
          decisao: string
          etapa: string
          id: string
          integrante_id: string
          justificativa: string | null
          nota_calculada: number
          periodo_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decidido_em?: string
          decidido_por: string
          decidido_por_nome?: string | null
          decisao: string
          etapa: string
          id?: string
          integrante_id: string
          justificativa?: string | null
          nota_calculada?: number
          periodo_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          decidido_em?: string
          decidido_por?: string
          decidido_por_nome?: string | null
          decisao?: string
          etapa?: string
          id?: string
          integrante_id?: string
          justificativa?: string | null
          nota_calculada?: number
          periodo_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      avaliacoes_integrantes: {
        Row: {
          avaliador_id: string
          avaliador_nome: string | null
          created_at: string
          criterio_id: string
          id: string
          integrante_id: string
          observacao: string | null
          periodo_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avaliador_id: string
          avaliador_nome?: string | null
          created_at?: string
          criterio_id: string
          id?: string
          integrante_id: string
          observacao?: string | null
          periodo_id: string
          status: string
          updated_at?: string
        }
        Update: {
          avaliador_id?: string
          avaliador_nome?: string | null
          created_at?: string
          criterio_id?: string
          id?: string
          integrante_id?: string
          observacao?: string | null
          periodo_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_integrantes_criterio_id_fkey"
            columns: ["criterio_id"]
            isOneToOne: false
            referencedRelation: "criterios_avaliacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_integrantes_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_integrantes_periodo_id_fkey"
            columns: ["periodo_id"]
            isOneToOne: false
            referencedRelation: "avaliacao_periodos"
            referencedColumns: ["id"]
          },
        ]
      }
      avisos_deslocamento: {
        Row: {
          acompanhante_tipo: string | null
          autor_profile_id: string
          cancelado_em: string | null
          cidade_destino: string
          cidade_origem: string
          contato_regional: boolean | null
          created_at: string
          destinatario_cargo: string | null
          destinatario_nome: string | null
          destinatario_telefone: string | null
          divisao_id: string | null
          divisao_texto: string | null
          grau_texto: string | null
          id: string
          integrante_id: string | null
          meio_transporte: string
          meio_transporte_outro: string | null
          mensagem: string | null
          nome_colete: string
          observacoes: string | null
          regional_id: string | null
          regional_texto: string | null
          status: string
          tipo_aviso: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acompanhante_tipo?: string | null
          autor_profile_id: string
          cancelado_em?: string | null
          cidade_destino: string
          cidade_origem: string
          contato_regional?: boolean | null
          created_at?: string
          destinatario_cargo?: string | null
          destinatario_nome?: string | null
          destinatario_telefone?: string | null
          divisao_id?: string | null
          divisao_texto?: string | null
          grau_texto?: string | null
          id?: string
          integrante_id?: string | null
          meio_transporte: string
          meio_transporte_outro?: string | null
          mensagem?: string | null
          nome_colete: string
          observacoes?: string | null
          regional_id?: string | null
          regional_texto?: string | null
          status?: string
          tipo_aviso: string
          updated_at?: string
        }
        Update: {
          acompanhante_tipo?: string | null
          autor_profile_id?: string
          cancelado_em?: string | null
          cidade_destino?: string
          cidade_origem?: string
          contato_regional?: boolean | null
          created_at?: string
          destinatario_cargo?: string | null
          destinatario_nome?: string | null
          destinatario_telefone?: string | null
          divisao_id?: string | null
          divisao_texto?: string | null
          grau_texto?: string | null
          id?: string
          integrante_id?: string | null
          meio_transporte?: string
          meio_transporte_outro?: string | null
          mensagem?: string | null
          nome_colete?: string
          observacoes?: string | null
          regional_id?: string | null
          regional_texto?: string | null
          status?: string
          tipo_aviso?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "avisos_deslocamento_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avisos_deslocamento_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "avisos_deslocamento_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avisos_deslocamento_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avisos_deslocamento_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      cargas_historico: {
        Row: {
          created_at: string | null
          dados_snapshot: NonNullable<Json>
          data_carga: string
          id: string
          observacoes: string | null
          realizado_por: string | null
          tipo_carga: string
          total_integrantes: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          dados_snapshot: NonNullable<Json>
          data_carga?: string
          id?: string
          observacoes?: string | null
          realizado_por?: string | null
          tipo_carga?: string
          total_integrantes: number
        }
        Update: {
          created_at?: string | null
          dados_snapshot?: NonNullable<Json>
          data_carga?: string
          id?: string
          observacoes?: string | null
          realizado_por?: string | null
          tipo_carga?: string
          total_integrantes?: number
        }
        Relationships: []
      }
      cargo_responsavel_regional_mapping: {
        Row: {
          cargo_responsavel_id: string
          cargo_treinamento_id: string
          created_at: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          cargo_responsavel_id: string
          cargo_treinamento_id: string
          created_at?: string | null
          id?: string
        }
        Update: {
          cargo_responsavel_id?: string
          cargo_treinamento_id?: string
          created_at?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cargo_responsavel_regional_mapping_cargo_responsavel_id_fkey"
            columns: ["cargo_responsavel_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cargo_responsavel_regional_mapping_cargo_treinamento_id_fkey"
            columns: ["cargo_treinamento_id"]
            isOneToOne: true
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
        ]
      }
      cargo_role_mapping: {
        Row: {
          app_role: Database["public"]["Enums"]["app_role"]
          cargo_nome: string
          cargo_nome_normalizado: string
          created_at: string | null
          id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          app_role: Database["public"]["Enums"]["app_role"]
          cargo_nome: string
          cargo_nome_normalizado: string
          created_at?: string | null
          id?: string
          updated_at?: string | null
        }
        Update: {
          app_role?: Database["public"]["Enums"]["app_role"]
          cargo_nome?: string
          cargo_nome_normalizado?: string
          created_at?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      cargos: {
        Row: {
          created_at: string | null
          grau: string
          id: string
          nivel: number | null
          nome: string
          sla_treinamento_meses: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          grau: string
          id?: string
          nivel?: number | null
          nome: string
          sla_treinamento_meses?: number | null
        }
        Update: {
          created_at?: string | null
          grau?: string
          id?: string
          nivel?: number | null
          nome?: string
          sla_treinamento_meses?: number | null
        }
        Relationships: []
      }
      comandos: {
        Row: {
          created_at: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          nome: string
        }
        Update: {
          created_at?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          created_at: string
          deleted_at_a: string | null
          deleted_at_b: string | null
          id: string
          last_message_at: string | null
          last_message_preview: string | null
          participant_a: string
          participant_b: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at_a?: string | null
          deleted_at_b?: string | null
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          participant_a: string
          participant_b: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at_a?: string | null
          deleted_at_b?: string | null
          id?: string
          last_message_at?: string | null
          last_message_preview?: string | null
          participant_a?: string
          participant_b?: string
          updated_at?: string
        }
        Relationships: []
      }
      criterios_avaliacao: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          id: string
          nome: string
          ordem: number
          peso: number
          peso_manual: boolean
          regional_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          ordem?: number
          peso?: number
          peso_manual?: boolean
          regional_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          ordem?: number
          peso?: number
          peso_manual?: boolean
          regional_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      dados_atualizacao_dispensa: {
        Row: {
          created_at: string
          dispensado_por: string
          id: string
          tipo_dado: string
          valido_ate: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dispensado_por: string
          id?: string
          tipo_dado: string
          valido_ate: string
        }
        Update: {
          created_at?: string
          dispensado_por?: string
          id?: string
          tipo_dado?: string
          valido_ate?: string
        }
        Relationships: []
      }
      deltas_pendentes: {
        Row: {
          carga_id: string | null
          cargo_grau_texto: string | null
          created_at: string
          dados_adicionais: Json | null
          divisao_id: string | null
          divisao_texto: string
          id: string
          nome_colete: string
          observacao_admin: string | null
          prioridade: number
          registro_id: number
          resolvido_em: string | null
          resolvido_por: string | null
          status: string
          tipo_delta: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          carga_id?: string | null
          cargo_grau_texto?: string | null
          created_at?: string
          dados_adicionais?: Json | null
          divisao_id?: string | null
          divisao_texto: string
          id?: string
          nome_colete: string
          observacao_admin?: string | null
          prioridade?: number
          registro_id: number
          resolvido_em?: string | null
          resolvido_por?: string | null
          status?: string
          tipo_delta: string
          updated_at?: string
        }
        Update: {
          carga_id?: string | null
          cargo_grau_texto?: string | null
          created_at?: string
          dados_adicionais?: Json | null
          divisao_id?: string | null
          divisao_texto?: string
          id?: string
          nome_colete?: string
          observacao_admin?: string | null
          prioridade?: number
          registro_id?: number
          resolvido_em?: string | null
          resolvido_por?: string | null
          status?: string
          tipo_delta?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deltas_pendentes_carga_id_fkey"
            columns: ["carga_id"]
            isOneToOne: false
            referencedRelation: "cargas_historico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deltas_pendentes_carga_id_fkey"
            columns: ["carga_id"]
            isOneToOne: false
            referencedRelation: "vw_movimentacoes_integrantes"
            referencedColumns: ["carga_id"]
          },
          {
            foreignKeyName: "deltas_pendentes_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deltas_pendentes_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
        ]
      }
      divisoes: {
        Row: {
          created_at: string | null
          id: string
          nome: string
          nome_ascii: string | null
          regional_id: string
          slug: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          nome: string
          nome_ascii?: string | null
          regional_id: string
          slug?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          nome?: string
          nome_ascii?: string | null
          regional_id?: string
          slug?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "divisoes_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "divisoes_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      email_logs: {
        Row: {
          body_preview: string | null
          created_at: string
          error_message: string | null
          id: string
          metadata: Json | null
          related_divisao_id: string | null
          related_user_id: string | null
          resend_message_id: string | null
          status: string
          subject: string
          tipo: string
          to_email: string
          to_nome: string | null
        }
        ComputedFields: never
        Insert: {
          body_preview?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          metadata?: Json | null
          related_divisao_id?: string | null
          related_user_id?: string | null
          resend_message_id?: string | null
          status?: string
          subject: string
          tipo: string
          to_email: string
          to_nome?: string | null
        }
        Update: {
          body_preview?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          metadata?: Json | null
          related_divisao_id?: string | null
          related_user_id?: string | null
          resend_message_id?: string | null
          status?: string
          subject?: string
          tipo?: string
          to_email?: string
          to_nome?: string | null
        }
        Relationships: []
      }
      estagios_historico: {
        Row: {
          cargo_estagio_id: string | null
          created_at: string
          data_encerramento: string
          data_inicio: string | null
          divisao_id: string | null
          encerrado_por: string | null
          encerrado_por_cargo: string | null
          encerrado_por_divisao: string | null
          encerrado_por_nome_colete: string | null
          grau_estagio: string
          id: string
          integrante_id: string
          observacoes: string | null
          regional_id: string | null
          solicitacao_id: string | null
          tipo_encerramento: string
        }
        ComputedFields: never
        Insert: {
          cargo_estagio_id?: string | null
          created_at?: string
          data_encerramento?: string
          data_inicio?: string | null
          divisao_id?: string | null
          encerrado_por?: string | null
          encerrado_por_cargo?: string | null
          encerrado_por_divisao?: string | null
          encerrado_por_nome_colete?: string | null
          grau_estagio: string
          id?: string
          integrante_id: string
          observacoes?: string | null
          regional_id?: string | null
          solicitacao_id?: string | null
          tipo_encerramento: string
        }
        Update: {
          cargo_estagio_id?: string | null
          created_at?: string
          data_encerramento?: string
          data_inicio?: string | null
          divisao_id?: string | null
          encerrado_por?: string | null
          encerrado_por_cargo?: string | null
          encerrado_por_divisao?: string | null
          encerrado_por_nome_colete?: string | null
          grau_estagio?: string
          id?: string
          integrante_id?: string
          observacoes?: string | null
          regional_id?: string | null
          solicitacao_id?: string | null
          tipo_encerramento?: string
        }
        Relationships: [
          {
            foreignKeyName: "estagios_historico_cargo_estagio_id_fkey"
            columns: ["cargo_estagio_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estagios_historico_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estagios_historico_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "estagios_historico_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estagios_historico_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estagios_historico_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
          {
            foreignKeyName: "estagios_historico_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_estagio"
            referencedColumns: ["id"]
          },
        ]
      }
      evento_autoria: {
        Row: {
          calendar_id: string
          created_at: string | null
          divisao_id: string | null
          flyer_url: string | null
          google_event_id: string
          id: string
          regional_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          calendar_id: string
          created_at?: string | null
          divisao_id?: string | null
          flyer_url?: string | null
          google_event_id: string
          id?: string
          regional_id?: string | null
          user_id: string
        }
        Update: {
          calendar_id?: string
          created_at?: string | null
          divisao_id?: string | null
          flyer_url?: string | null
          google_event_id?: string
          id?: string
          regional_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evento_autoria_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_autoria_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "evento_autoria_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evento_autoria_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      eventos_agenda: {
        Row: {
          created_at: string | null
          data_evento: string
          divisao_id: string | null
          evento_id: string
          id: string
          regional_id: string | null
          status: string | null
          tipo_evento: string | null
          tipo_evento_peso: string | null
          titulo: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          data_evento: string
          divisao_id?: string | null
          evento_id: string
          id?: string
          regional_id?: string | null
          status?: string | null
          tipo_evento?: string | null
          tipo_evento_peso?: string | null
          titulo: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          data_evento?: string
          divisao_id?: string | null
          evento_id?: string
          id?: string
          regional_id?: string | null
          status?: string | null
          tipo_evento?: string | null
          tipo_evento_peso?: string | null
          titulo?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "eventos_agenda_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_agenda_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "eventos_agenda_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_agenda_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      eventos_agenda_historico: {
        Row: {
          data_evento: string
          divisao_id: string | null
          evento_created_at: string | null
          evento_google_id: string
          evento_original_id: string
          excluido_em: string | null
          excluido_por: string
          id: string
          motivo_exclusao: string
          regional_id: string | null
          status_original: string
          tipo_evento: string | null
          tipo_evento_peso: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          data_evento: string
          divisao_id?: string | null
          evento_created_at?: string | null
          evento_google_id: string
          evento_original_id: string
          excluido_em?: string | null
          excluido_por: string
          id?: string
          motivo_exclusao: string
          regional_id?: string | null
          status_original: string
          tipo_evento?: string | null
          tipo_evento_peso?: string | null
          titulo: string
        }
        Update: {
          data_evento?: string
          divisao_id?: string | null
          evento_created_at?: string | null
          evento_google_id?: string
          evento_original_id?: string
          excluido_em?: string | null
          excluido_por?: string
          id?: string
          motivo_exclusao?: string
          regional_id?: string | null
          status_original?: string
          tipo_evento?: string | null
          tipo_evento_peso?: string | null
          titulo?: string
        }
        Relationships: []
      }
      expansao_candidatos: {
        Row: {
          anexo_path: string | null
          baixa_em: string | null
          baixa_observacao: string | null
          baixa_por: string | null
          cadastrado_por: string | null
          cadastrado_por_nome: string | null
          colete_tipo: string | null
          comando_responsavel: string | null
          contato_em: string | null
          contato_emergencia: string | null
          cpf: string | null
          created_at: string
          dados_extraidos: Json | null
          data_recebimento: string | null
          diretor_regional_responsavel: string | null
          divisao_id: string | null
          email: string | null
          endereco_bairro: string | null
          endereco_cep: string | null
          endereco_cidade: string | null
          endereco_estado: string | null
          endereco_rua: string | null
          enviado_em: string | null
          enviado_para_nome: string | null
          enviado_para_telefone: string | null
          enviado_por: string | null
          expansao_nome: string | null
          expansao_telefone: string | null
          ficha_raw: string | null
          forma_pagamento: string | null
          id: string
          nascimento: string | null
          nome_colete: string | null
          nome_completo: string | null
          profissao: string | null
          regional_id: string | null
          reportado_em: string | null
          reportado_por: string | null
          retorno_dd_em: string | null
          retorno_dd_observacao: string | null
          retorno_dd_por: string | null
          retorno_dd_por_nome: string | null
          retorno_dd_status: string | null
          rg: string | null
          status: Database["public"]["Enums"]["expansao_status"]
          tamanho_camiseta: string | null
          tamanho_colete: string | null
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anexo_path?: string | null
          baixa_em?: string | null
          baixa_observacao?: string | null
          baixa_por?: string | null
          cadastrado_por?: string | null
          cadastrado_por_nome?: string | null
          colete_tipo?: string | null
          comando_responsavel?: string | null
          contato_em?: string | null
          contato_emergencia?: string | null
          cpf?: string | null
          created_at?: string
          dados_extraidos?: Json | null
          data_recebimento?: string | null
          diretor_regional_responsavel?: string | null
          divisao_id?: string | null
          email?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_cidade?: string | null
          endereco_estado?: string | null
          endereco_rua?: string | null
          enviado_em?: string | null
          enviado_para_nome?: string | null
          enviado_para_telefone?: string | null
          enviado_por?: string | null
          expansao_nome?: string | null
          expansao_telefone?: string | null
          ficha_raw?: string | null
          forma_pagamento?: string | null
          id?: string
          nascimento?: string | null
          nome_colete?: string | null
          nome_completo?: string | null
          profissao?: string | null
          regional_id?: string | null
          reportado_em?: string | null
          reportado_por?: string | null
          retorno_dd_em?: string | null
          retorno_dd_observacao?: string | null
          retorno_dd_por?: string | null
          retorno_dd_por_nome?: string | null
          retorno_dd_status?: string | null
          rg?: string | null
          status?: Database["public"]["Enums"]["expansao_status"]
          tamanho_camiseta?: string | null
          tamanho_colete?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          anexo_path?: string | null
          baixa_em?: string | null
          baixa_observacao?: string | null
          baixa_por?: string | null
          cadastrado_por?: string | null
          cadastrado_por_nome?: string | null
          colete_tipo?: string | null
          comando_responsavel?: string | null
          contato_em?: string | null
          contato_emergencia?: string | null
          cpf?: string | null
          created_at?: string
          dados_extraidos?: Json | null
          data_recebimento?: string | null
          diretor_regional_responsavel?: string | null
          divisao_id?: string | null
          email?: string | null
          endereco_bairro?: string | null
          endereco_cep?: string | null
          endereco_cidade?: string | null
          endereco_estado?: string | null
          endereco_rua?: string | null
          enviado_em?: string | null
          enviado_para_nome?: string | null
          enviado_para_telefone?: string | null
          enviado_por?: string | null
          expansao_nome?: string | null
          expansao_telefone?: string | null
          ficha_raw?: string | null
          forma_pagamento?: string | null
          id?: string
          nascimento?: string | null
          nome_colete?: string | null
          nome_completo?: string | null
          profissao?: string | null
          regional_id?: string | null
          reportado_em?: string | null
          reportado_por?: string | null
          retorno_dd_em?: string | null
          retorno_dd_observacao?: string | null
          retorno_dd_por?: string | null
          retorno_dd_por_nome?: string | null
          retorno_dd_status?: string | null
          rg?: string | null
          status?: Database["public"]["Enums"]["expansao_status"]
          tamanho_camiseta?: string | null
          tamanho_colete?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expansao_candidatos_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expansao_candidatos_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "expansao_candidatos_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expansao_candidatos_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      formularios_catalogo: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          descricao: string | null
          dias_semana: number[] | null
          global: boolean
          id: string
          limite_respostas: string
          link_interno: string | null
          periodicidade: string
          regional_id: string
          roles_permitidas: string[] | null
          tipo: string
          titulo: string
          updated_at: string | null
          url_externa: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          descricao?: string | null
          dias_semana?: number[] | null
          global?: boolean
          id?: string
          limite_respostas?: string
          link_interno?: string | null
          periodicidade?: string
          regional_id: string
          roles_permitidas?: string[] | null
          tipo: string
          titulo: string
          updated_at?: string | null
          url_externa?: string | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          descricao?: string | null
          dias_semana?: number[] | null
          global?: boolean
          id?: string
          limite_respostas?: string
          link_interno?: string | null
          periodicidade?: string
          regional_id?: string
          roles_permitidas?: string[] | null
          tipo?: string
          titulo?: string
          updated_at?: string | null
          url_externa?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "formularios_catalogo_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "formularios_catalogo_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      funcoes: {
        Row: {
          created_at: string | null
          id: string
          nome: string
          ordem: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          nome: string
          ordem?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          nome?: string
          ordem?: number | null
        }
        Relationships: []
      }
      insight_participacoes: {
        Row: {
          cargo_grau_texto_snapshot: string | null
          created_at: string
          divisao_id_snapshot: string | null
          grau_snapshot: string | null
          id: string
          insight_id: string
          integrante_id: string
          nome_colete_snapshot: string
          status: Database["public"]["Enums"]["insight_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cargo_grau_texto_snapshot?: string | null
          created_at?: string
          divisao_id_snapshot?: string | null
          grau_snapshot?: string | null
          id?: string
          insight_id: string
          integrante_id: string
          nome_colete_snapshot: string
          status?: Database["public"]["Enums"]["insight_status"]
          updated_at?: string
        }
        Update: {
          cargo_grau_texto_snapshot?: string | null
          created_at?: string
          divisao_id_snapshot?: string | null
          grau_snapshot?: string | null
          id?: string
          insight_id?: string
          integrante_id?: string
          nome_colete_snapshot?: string
          status?: Database["public"]["Enums"]["insight_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "insight_participacoes_insight_id_fkey"
            columns: ["insight_id"]
            isOneToOne: false
            referencedRelation: "insights"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "insight_participacoes_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
        ]
      }
      insights: {
        Row: {
          atualizado_por: string | null
          created_at: string
          criado_por: string | null
          data_insight: string
          divisao_id: string
          id: string
          numero_insight: number | null
          numero_insight_texto: string
          regional_id: string | null
          responsavel_nome: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atualizado_por?: string | null
          created_at?: string
          criado_por?: string | null
          data_insight: string
          divisao_id: string
          id?: string
          numero_insight?: number | null
          numero_insight_texto: string
          regional_id?: string | null
          responsavel_nome?: string | null
          updated_at?: string
        }
        Update: {
          atualizado_por?: string | null
          created_at?: string
          criado_por?: string | null
          data_insight?: string
          divisao_id?: string
          id?: string
          numero_insight?: number | null
          numero_insight_texto?: string
          regional_id?: string | null
          responsavel_nome?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "insights_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "insights_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "insights_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "insights_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      integrantes_afastados: {
        Row: {
          ativo: boolean
          carga_historico_id: string | null
          cargo_grau_texto: string | null
          created_at: string
          data_afastamento: string
          data_retorno_efetivo: string | null
          data_retorno_prevista: string
          divisao_id: string | null
          divisao_texto: string
          id: string
          motivo_baixa: string | null
          nome_colete: string
          observacoes: string | null
          observacoes_baixa: string | null
          registro_id: number
          tipo_afastamento: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          carga_historico_id?: string | null
          cargo_grau_texto?: string | null
          created_at?: string
          data_afastamento: string
          data_retorno_efetivo?: string | null
          data_retorno_prevista: string
          divisao_id?: string | null
          divisao_texto: string
          id?: string
          motivo_baixa?: string | null
          nome_colete: string
          observacoes?: string | null
          observacoes_baixa?: string | null
          registro_id: number
          tipo_afastamento?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          carga_historico_id?: string | null
          cargo_grau_texto?: string | null
          created_at?: string
          data_afastamento?: string
          data_retorno_efetivo?: string | null
          data_retorno_prevista?: string
          divisao_id?: string | null
          divisao_texto?: string
          id?: string
          motivo_baixa?: string | null
          nome_colete?: string
          observacoes?: string | null
          observacoes_baixa?: string | null
          registro_id?: number
          tipo_afastamento?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrantes_afastados_carga_historico_id_fkey"
            columns: ["carga_historico_id"]
            isOneToOne: false
            referencedRelation: "cargas_historico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrantes_afastados_carga_historico_id_fkey"
            columns: ["carga_historico_id"]
            isOneToOne: false
            referencedRelation: "vw_movimentacoes_integrantes"
            referencedColumns: ["carga_id"]
          },
          {
            foreignKeyName: "integrantes_afastados_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrantes_afastados_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
        ]
      }
      integrantes_historico: {
        Row: {
          acao: string
          alterado_por: string | null
          created_at: string | null
          dados_anteriores: Json | null
          dados_novos: Json | null
          id: string
          integrante_id: string | null
          observacao: string | null
          profile_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          alterado_por?: string | null
          created_at?: string | null
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          id?: string
          integrante_id?: string | null
          observacao?: string | null
          profile_id?: string | null
        }
        Update: {
          acao?: string
          alterado_por?: string | null
          created_at?: string | null
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          id?: string
          integrante_id?: string | null
          observacao?: string | null
          profile_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "integrantes_historico_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrantes_historico_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrantes_historico_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "v_user_effective_roles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      integrantes_portal: {
        Row: {
          ativo: boolean | null
          batedor: boolean | null
          cargo_estagio: string | null
          cargo_estagio_id: string | null
          cargo_grau_texto: string
          cargo_nome: string | null
          cargo_treinamento_id: string | null
          caveira: boolean | null
          caveira_suplente: boolean | null
          comando_texto: string
          combate_insano: boolean | null
          created_at: string | null
          data_entrada: string | null
          data_inativacao: string | null
          data_nascimento: string | null
          data_vinculacao: string | null
          divisao_id: string | null
          divisao_texto: string
          grau: string | null
          id: string
          lobo: boolean | null
          motivo_inativacao:
            | Database["public"]["Enums"]["motivo_inativacao"]
            | null
          nome_colete: string
          nome_colete_ascii: string | null
          observacoes: string | null
          profile_id: string | null
          regional_id: string | null
          regional_texto: string
          registro_id: number
          sgt_armas: boolean | null
          socorrista: boolean
          tem_carro: boolean | null
          tem_moto: boolean | null
          updated_at: string | null
          ursinho: boolean | null
          vinculado: boolean | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          batedor?: boolean | null
          cargo_estagio?: string | null
          cargo_estagio_id?: string | null
          cargo_grau_texto: string
          cargo_nome?: string | null
          cargo_treinamento_id?: string | null
          caveira?: boolean | null
          caveira_suplente?: boolean | null
          comando_texto: string
          combate_insano?: boolean | null
          created_at?: string | null
          data_entrada?: string | null
          data_inativacao?: string | null
          data_nascimento?: string | null
          data_vinculacao?: string | null
          divisao_id?: string | null
          divisao_texto: string
          grau?: string | null
          id?: string
          lobo?: boolean | null
          motivo_inativacao?:
            | Database["public"]["Enums"]["motivo_inativacao"]
            | null
          nome_colete: string
          nome_colete_ascii?: string | null
          observacoes?: string | null
          profile_id?: string | null
          regional_id?: string | null
          regional_texto: string
          registro_id: number
          sgt_armas?: boolean | null
          socorrista?: boolean
          tem_carro?: boolean | null
          tem_moto?: boolean | null
          updated_at?: string | null
          ursinho?: boolean | null
          vinculado?: boolean | null
        }
        Update: {
          ativo?: boolean | null
          batedor?: boolean | null
          cargo_estagio?: string | null
          cargo_estagio_id?: string | null
          cargo_grau_texto?: string
          cargo_nome?: string | null
          cargo_treinamento_id?: string | null
          caveira?: boolean | null
          caveira_suplente?: boolean | null
          comando_texto?: string
          combate_insano?: boolean | null
          created_at?: string | null
          data_entrada?: string | null
          data_inativacao?: string | null
          data_nascimento?: string | null
          data_vinculacao?: string | null
          divisao_id?: string | null
          divisao_texto?: string
          grau?: string | null
          id?: string
          lobo?: boolean | null
          motivo_inativacao?:
            | Database["public"]["Enums"]["motivo_inativacao"]
            | null
          nome_colete?: string
          nome_colete_ascii?: string | null
          observacoes?: string | null
          profile_id?: string | null
          regional_id?: string | null
          regional_texto?: string
          registro_id?: number
          sgt_armas?: boolean | null
          socorrista?: boolean
          tem_carro?: boolean | null
          tem_moto?: boolean | null
          updated_at?: string | null
          ursinho?: boolean | null
          vinculado?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "integrantes_portal_cargo_estagio_id_fkey"
            columns: ["cargo_estagio_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrantes_portal_cargo_treinamento_id_fkey"
            columns: ["cargo_treinamento_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrantes_portal_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrantes_portal_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "integrantes_portal_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrantes_portal_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "v_user_effective_roles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "integrantes_portal_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrantes_portal_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      justificativas_peso: {
        Row: {
          ativo: boolean | null
          bloqueado: boolean | null
          cor: string | null
          created_at: string | null
          descricao: string | null
          icone: string | null
          id: string
          ordem: number | null
          peso: number
          tipo: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          bloqueado?: boolean | null
          cor?: string | null
          created_at?: string | null
          descricao?: string | null
          icone?: string | null
          id?: string
          ordem?: number | null
          peso: number
          tipo: string
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          bloqueado?: boolean | null
          cor?: string | null
          created_at?: string | null
          descricao?: string | null
          icone?: string | null
          id?: string
          ordem?: number | null
          peso?: number
          tipo?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      links_uteis: {
        Row: {
          ativo: boolean
          created_at: string
          grupo_id: string
          id: string
          ordem: number
          titulo: string
          url: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          grupo_id: string
          id?: string
          ordem?: number
          titulo: string
          url: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          grupo_id?: string
          id?: string
          ordem?: number
          titulo?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "links_uteis_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "links_uteis_grupos"
            referencedColumns: ["id"]
          },
        ]
      }
      links_uteis_grupos: {
        Row: {
          ativo: boolean
          created_at: string
          icone: string
          id: string
          nome: string
          ordem: number
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          icone?: string
          id?: string
          nome: string
          ordem?: number
          slug: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          icone?: string
          id?: string
          nome?: string
          ordem?: number
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      mensalidades_atraso: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          data_carga: string
          data_liquidacao: string | null
          data_vencimento: string | null
          divisao_id: string | null
          divisao_texto: string
          id: string
          liquidado: boolean | null
          nome_colete: string
          realizado_por: string | null
          ref: string | null
          regional_id: string | null
          registro_id: number
          situacao: string | null
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          data_carga?: string
          data_liquidacao?: string | null
          data_vencimento?: string | null
          divisao_id?: string | null
          divisao_texto: string
          id?: string
          liquidado?: boolean | null
          nome_colete: string
          realizado_por?: string | null
          ref?: string | null
          regional_id?: string | null
          registro_id: number
          situacao?: string | null
          valor?: number | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          data_carga?: string
          data_liquidacao?: string | null
          data_vencimento?: string | null
          divisao_id?: string | null
          divisao_texto?: string
          id?: string
          liquidado?: boolean | null
          nome_colete?: string
          realizado_por?: string | null
          ref?: string | null
          regional_id?: string | null
          registro_id?: number
          situacao?: string | null
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "mensalidades_atraso_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mensalidades_atraso_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "mensalidades_atraso_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mensalidades_atraso_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes_whatsapp_log: {
        Row: {
          created_at: string
          destinatario_nome: string
          destinatario_profile_id: string | null
          destinatario_telefone: string
          divisao_id: string | null
          id: string
          mensagem_renderizada: string
          modulo_origem: string
          payload: Json | null
          regional_id: string | null
          remetente_nome: string | null
          remetente_profile_id: string
          template_chave: string
          template_titulo: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destinatario_nome: string
          destinatario_profile_id?: string | null
          destinatario_telefone: string
          divisao_id?: string | null
          id?: string
          mensagem_renderizada: string
          modulo_origem?: string
          payload?: Json | null
          regional_id?: string | null
          remetente_nome?: string | null
          remetente_profile_id: string
          template_chave: string
          template_titulo?: string | null
        }
        Update: {
          created_at?: string
          destinatario_nome?: string
          destinatario_profile_id?: string | null
          destinatario_telefone?: string
          divisao_id?: string | null
          id?: string
          mensagem_renderizada?: string
          modulo_origem?: string
          payload?: Json | null
          regional_id?: string | null
          remetente_nome?: string | null
          remetente_profile_id?: string
          template_chave?: string
          template_titulo?: string | null
        }
        Relationships: []
      }
      notificacoes_whatsapp_templates: {
        Row: {
          ativo: boolean
          chave: string
          corpo: string
          created_at: string
          descricao: string | null
          escopo: string
          id: string
          titulo: string
          updated_at: string
          variaveis_disponiveis: string[] | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          chave: string
          corpo: string
          created_at?: string
          descricao?: string | null
          escopo?: string
          id?: string
          titulo: string
          updated_at?: string
          variaveis_disponiveis?: string[] | null
        }
        Update: {
          ativo?: boolean
          chave?: string
          corpo?: string
          created_at?: string
          descricao?: string | null
          escopo?: string
          id?: string
          titulo?: string
          updated_at?: string
          variaveis_disponiveis?: string[] | null
        }
        Relationships: []
      }
      payment_attempts: {
        Row: {
          ativa: boolean
          created_at: string
          erro: string | null
          expira_em: string | null
          external_reference: string
          id: string
          idempotency_key: string
          liquido_centavos: number | null
          mp_order_id: string | null
          mp_payment_id: string | null
          mp_payment_status: string | null
          mp_payment_status_detail: string | null
          mp_status: string | null
          mp_status_detail: string | null
          numero: number
          pix_copia_cola: string | null
          proxima_consulta_em: string
          qr_code_base64: string | null
          request_id: string
          tarifa_centavos: number | null
          tentativas_consulta: number
          ticket_url: string | null
          ultima_consulta_em: string | null
          updated_at: string
          valor_confirmado_centavos: number | null
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          created_at?: string
          erro?: string | null
          expira_em?: string | null
          external_reference: string
          id?: string
          idempotency_key?: string
          liquido_centavos?: number | null
          mp_order_id?: string | null
          mp_payment_id?: string | null
          mp_payment_status?: string | null
          mp_payment_status_detail?: string | null
          mp_status?: string | null
          mp_status_detail?: string | null
          numero: number
          pix_copia_cola?: string | null
          proxima_consulta_em?: string
          qr_code_base64?: string | null
          request_id: string
          tarifa_centavos?: number | null
          tentativas_consulta?: number
          ticket_url?: string | null
          ultima_consulta_em?: string | null
          updated_at?: string
          valor_confirmado_centavos?: number | null
        }
        Update: {
          ativa?: boolean
          created_at?: string
          erro?: string | null
          expira_em?: string | null
          external_reference?: string
          id?: string
          idempotency_key?: string
          liquido_centavos?: number | null
          mp_order_id?: string | null
          mp_payment_id?: string | null
          mp_payment_status?: string | null
          mp_payment_status_detail?: string | null
          mp_status?: string | null
          mp_status_detail?: string | null
          numero?: number
          pix_copia_cola?: string | null
          proxima_consulta_em?: string
          qr_code_base64?: string | null
          request_id?: string
          tarifa_centavos?: number | null
          tentativas_consulta?: number
          ticket_url?: string | null
          ultima_consulta_em?: string | null
          updated_at?: string
          valor_confirmado_centavos?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_attempts_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "payment_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_config: {
        Row: {
          ambiente_ativo: string
          cron_token: string
          id: boolean
          regional_id: string
          ultima_comunicacao_em: string | null
          ultimo_teste_em: string | null
          ultimo_teste_mensagem: string | null
          ultimo_teste_ok: boolean | null
          ultimo_webhook_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ambiente_ativo?: string
          cron_token?: string
          id?: boolean
          regional_id: string
          ultima_comunicacao_em?: string | null
          ultimo_teste_em?: string | null
          ultimo_teste_mensagem?: string | null
          ultimo_teste_ok?: boolean | null
          ultimo_webhook_em?: string | null
          updated_at?: string
        }
        Update: {
          ambiente_ativo?: string
          cron_token?: string
          id?: boolean
          regional_id?: string
          ultima_comunicacao_em?: string | null
          ultimo_teste_em?: string | null
          ultimo_teste_mensagem?: string | null
          ultimo_teste_ok?: boolean | null
          ultimo_webhook_em?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_config_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_config_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      payment_config_events: {
        Row: {
          admin_user_id: string
          ambiente: string
          created_at: string
          id: string
          novas_cobrancas_habilitadas: boolean
        }
        ComputedFields: never
        Insert: {
          admin_user_id: string
          ambiente: string
          created_at?: string
          id?: string
          novas_cobrancas_habilitadas: boolean
        }
        Update: {
          admin_user_id?: string
          ambiente?: string
          created_at?: string
          id?: string
          novas_cobrancas_habilitadas?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "payment_config_events_ambiente_fkey"
            columns: ["ambiente"]
            isOneToOne: false
            referencedRelation: "payment_environment_config"
            referencedColumns: ["ambiente"]
          },
        ]
      }
      payment_environment_config: {
        Row: {
          ambiente: string
          novas_cobrancas_habilitadas: boolean
          producao_autorizada: boolean
          ultima_comunicacao_em: string | null
          ultimo_teste_em: string | null
          ultimo_teste_mensagem: string | null
          ultimo_teste_ok: boolean | null
          ultimo_webhook_em: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ambiente: string
          novas_cobrancas_habilitadas?: boolean
          producao_autorizada?: boolean
          ultima_comunicacao_em?: string | null
          ultimo_teste_em?: string | null
          ultimo_teste_mensagem?: string | null
          ultimo_teste_ok?: boolean | null
          ultimo_webhook_em?: string | null
          updated_at?: string
        }
        Update: {
          ambiente?: string
          novas_cobrancas_habilitadas?: boolean
          producao_autorizada?: boolean
          ultima_comunicacao_em?: string | null
          ultimo_teste_em?: string | null
          ultimo_teste_mensagem?: string | null
          ultimo_teste_ok?: boolean | null
          ultimo_webhook_em?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      payment_events: {
        Row: {
          admin_user_id: string | null
          attempt_id: string | null
          created_at: string
          detalhe: string | null
          id: string
          mp_order_id: string | null
          origem: string
          request_id: string | null
          resultado: string
          status_anterior: string | null
          status_novo: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          admin_user_id?: string | null
          attempt_id?: string | null
          created_at?: string
          detalhe?: string | null
          id?: string
          mp_order_id?: string | null
          origem: string
          request_id?: string | null
          resultado?: string
          status_anterior?: string | null
          status_novo?: string | null
          tipo: string
        }
        Update: {
          admin_user_id?: string | null
          attempt_id?: string | null
          created_at?: string
          detalhe?: string | null
          id?: string
          mp_order_id?: string | null
          origem?: string
          request_id?: string | null
          resultado?: string
          status_anterior?: string | null
          status_novo?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "payment_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_events_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "payment_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_requests: {
        Row: {
          ambiente: string
          codigo: string
          confirmado_em: string | null
          created_at: string
          descricao: string
          divisao_id: string | null
          id: string
          integrante_id: string | null
          metadados: NonNullable<Json>
          modulo_origem: string
          moeda: string
          origem_id: string
          regional_id: string | null
          status: string
          tentativa_confirmada_id: string | null
          updated_at: string
          user_id: string
          valor_centavos: number
        }
        ComputedFields: never
        Insert: {
          ambiente?: string
          codigo?: string
          confirmado_em?: string | null
          created_at?: string
          descricao: string
          divisao_id?: string | null
          id?: string
          integrante_id?: string | null
          metadados?: NonNullable<Json>
          modulo_origem: string
          moeda?: string
          origem_id: string
          regional_id?: string | null
          status?: string
          tentativa_confirmada_id?: string | null
          updated_at?: string
          user_id: string
          valor_centavos: number
        }
        Update: {
          ambiente?: string
          codigo?: string
          confirmado_em?: string | null
          created_at?: string
          descricao?: string
          divisao_id?: string | null
          id?: string
          integrante_id?: string | null
          metadados?: NonNullable<Json>
          modulo_origem?: string
          moeda?: string
          origem_id?: string
          regional_id?: string | null
          status?: string
          tentativa_confirmada_id?: string | null
          updated_at?: string
          user_id?: string
          valor_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "payment_requests_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_requests_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "payment_requests_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_requests_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_requests_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      payment_webhook_inbox: {
        Row: {
          acao: string | null
          ambiente: string
          erro: string | null
          event_key: string
          id: string
          mp_order_id: string
          processado_em: string | null
          proxima_tentativa_em: string
          recebido_em: string
          status: string
          tentativas: number
        }
        ComputedFields: never
        Insert: {
          acao?: string | null
          ambiente: string
          erro?: string | null
          event_key: string
          id?: string
          mp_order_id: string
          processado_em?: string | null
          proxima_tentativa_em?: string
          recebido_em?: string
          status?: string
          tentativas?: number
        }
        Update: {
          acao?: string | null
          ambiente?: string
          erro?: string | null
          event_key?: string
          id?: string
          mp_order_id?: string
          processado_em?: string | null
          proxima_tentativa_em?: string
          recebido_em?: string
          status?: string
          tentativas?: number
        }
        Relationships: []
      }
      pendencias_ajuste_roles: {
        Row: {
          alterado_por: string
          cargo_anterior: string | null
          cargo_novo: string
          created_at: string | null
          dados_adicionais: Json | null
          grau_anterior: string | null
          grau_novo: string | null
          id: string
          integrante_divisao_texto: string
          integrante_id: string
          integrante_nome_colete: string
          integrante_registro_id: number
          justificativa: string
          profile_id: string | null
          resolvido_em: string | null
          resolvido_por: string | null
          status: string
          tipo_pendencia: string | null
        }
        ComputedFields: never
        Insert: {
          alterado_por: string
          cargo_anterior?: string | null
          cargo_novo: string
          created_at?: string | null
          dados_adicionais?: Json | null
          grau_anterior?: string | null
          grau_novo?: string | null
          id?: string
          integrante_divisao_texto: string
          integrante_id: string
          integrante_nome_colete: string
          integrante_registro_id: number
          justificativa: string
          profile_id?: string | null
          resolvido_em?: string | null
          resolvido_por?: string | null
          status?: string
          tipo_pendencia?: string | null
        }
        Update: {
          alterado_por?: string
          cargo_anterior?: string | null
          cargo_novo?: string
          created_at?: string | null
          dados_adicionais?: Json | null
          grau_anterior?: string | null
          grau_novo?: string | null
          id?: string
          integrante_divisao_texto?: string
          integrante_id?: string
          integrante_nome_colete?: string
          integrante_registro_id?: number
          justificativa?: string
          profile_id?: string | null
          resolvido_em?: string | null
          resolvido_por?: string | null
          status?: string
          tipo_pendencia?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pendencias_ajuste_roles_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
        ]
      }
      pesquisa_analises: {
        Row: {
          chave: string
          created_at: string
          divisao_id: string | null
          erro: string | null
          gerado_em: string | null
          hash_dados: string | null
          hash_processando: string | null
          id: string
          lease_ate: string | null
          n_respostas: number
          periodo_fim: string
          periodo_inicio: string
          regional_id: string
          resultado: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          created_at?: string
          divisao_id?: string | null
          erro?: string | null
          gerado_em?: string | null
          hash_dados?: string | null
          hash_processando?: string | null
          id?: string
          lease_ate?: string | null
          n_respostas?: number
          periodo_fim: string
          periodo_inicio: string
          regional_id: string
          resultado?: Json | null
          updated_at?: string
        }
        Update: {
          chave?: string
          created_at?: string
          divisao_id?: string | null
          erro?: string | null
          gerado_em?: string | null
          hash_dados?: string | null
          hash_processando?: string | null
          id?: string
          lease_ate?: string | null
          n_respostas?: number
          periodo_fim?: string
          periodo_inicio?: string
          regional_id?: string
          resultado?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      pesquisa_ciclo_versoes: {
        Row: {
          ciclo_id: string
          criado_em: string
          criado_por: string
          hash_base: string
          id: string
          motivo: string | null
          pdf_base64: string
          snapshot: NonNullable<Json>
          versao: number
        }
        ComputedFields: never
        Insert: {
          ciclo_id: string
          criado_em?: string
          criado_por: string
          hash_base: string
          id?: string
          motivo?: string | null
          pdf_base64: string
          snapshot: NonNullable<Json>
          versao: number
        }
        Update: {
          ciclo_id?: string
          criado_em?: string
          criado_por?: string
          hash_base?: string
          id?: string
          motivo?: string | null
          pdf_base64?: string
          snapshot?: NonNullable<Json>
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "pesquisa_ciclo_versoes_ciclo_id_fkey"
            columns: ["ciclo_id"]
            isOneToOne: false
            referencedRelation: "pesquisa_ciclos"
            referencedColumns: ["id"]
          },
        ]
      }
      pesquisa_ciclos: {
        Row: {
          fechado_em: string
          fechado_por: string
          fim: string
          id: string
          inicio: string
          nome: string
          regional_id: string
        }
        ComputedFields: never
        Insert: {
          fechado_em?: string
          fechado_por: string
          fim: string
          id?: string
          inicio: string
          nome: string
          regional_id: string
        }
        Update: {
          fechado_em?: string
          fechado_por?: string
          fim?: string
          id?: string
          inicio?: string
          nome?: string
          regional_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pesquisa_ciclos_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pesquisa_ciclos_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      presencas: {
        Row: {
          confirmado_em: string | null
          confirmado_por: string | null
          evento_agenda_id: string
          id: string
          integrante_id: string | null
          justificativa_ausencia: string | null
          justificativa_tipo: string | null
          profile_id: string | null
          status: string
          visitante_nome: string | null
          visitante_tipo: string | null
        }
        ComputedFields: never
        Insert: {
          confirmado_em?: string | null
          confirmado_por?: string | null
          evento_agenda_id: string
          id?: string
          integrante_id?: string | null
          justificativa_ausencia?: string | null
          justificativa_tipo?: string | null
          profile_id?: string | null
          status?: string
          visitante_nome?: string | null
          visitante_tipo?: string | null
        }
        Update: {
          confirmado_em?: string | null
          confirmado_por?: string | null
          evento_agenda_id?: string
          id?: string
          integrante_id?: string | null
          justificativa_ausencia?: string | null
          justificativa_tipo?: string | null
          profile_id?: string | null
          status?: string
          visitante_nome?: string | null
          visitante_tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "presencas_evento_agenda_id_fkey"
            columns: ["evento_agenda_id"]
            isOneToOne: false
            referencedRelation: "eventos_agenda"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencas_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
        ]
      }
      presencas_historico: {
        Row: {
          confirmado_em: string | null
          confirmado_por: string | null
          evento_historico_id: string
          id: string
          integrante_id: string | null
          justificativa_ausencia: string | null
          justificativa_tipo: string | null
          presenca_original_id: string
          profile_id: string | null
          status: string
          visitante_nome: string | null
          visitante_tipo: string | null
        }
        ComputedFields: never
        Insert: {
          confirmado_em?: string | null
          confirmado_por?: string | null
          evento_historico_id: string
          id?: string
          integrante_id?: string | null
          justificativa_ausencia?: string | null
          justificativa_tipo?: string | null
          presenca_original_id: string
          profile_id?: string | null
          status: string
          visitante_nome?: string | null
          visitante_tipo?: string | null
        }
        Update: {
          confirmado_em?: string | null
          confirmado_por?: string | null
          evento_historico_id?: string
          id?: string
          integrante_id?: string | null
          justificativa_ausencia?: string | null
          justificativa_tipo?: string | null
          presenca_original_id?: string
          profile_id?: string | null
          status?: string
          visitante_nome?: string | null
          visitante_tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "presencas_historico_evento_historico_id_fkey"
            columns: ["evento_historico_id"]
            isOneToOne: false
            referencedRelation: "eventos_agenda_historico"
            referencedColumns: ["id"]
          },
        ]
      }
      processos_disciplinares: {
        Row: {
          ano: number | null
          autor_nome: string | null
          autor_profile_id: string
          cancelado_em: string | null
          cancelado_por_nome: string | null
          cancelado_por_profile_id: string | null
          cancelamento_justificativa: string | null
          conciliacao_descricao: string | null
          concluido_em: string | null
          conclusao_etapa: string | null
          conclusao_parecer: string | null
          conclusao_por_nome: string | null
          conclusao_por_profile_id: string | null
          created_at: string
          data_ocorrencia: string
          descricao: string
          devolutiva_acao: string | null
          devolutiva_decisao: string | null
          devolutiva_em: string | null
          devolutiva_observacoes: string | null
          divisao_id: string | null
          divisao_texto: string | null
          emitido_em: string | null
          encaminhado_em: string | null
          envolvidos: NonNullable<Json>
          hora_ocorrencia: string | null
          houve_conciliacao: boolean
          id: string
          local: string
          numero: number | null
          regional_atualizado_em: string | null
          regional_autor_nome: string | null
          regional_autor_profile_id: string | null
          regional_conciliacao_descricao: string | null
          regional_data_ocorrencia: string | null
          regional_descricao: string | null
          regional_envolvidos: Json | null
          regional_hora_ocorrencia: string | null
          regional_houve_conciliacao: boolean | null
          regional_id: string | null
          regional_local: string | null
          regional_parecer: string | null
          regional_texto: string | null
          regional_titulo: string | null
          status: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano?: number | null
          autor_nome?: string | null
          autor_profile_id: string
          cancelado_em?: string | null
          cancelado_por_nome?: string | null
          cancelado_por_profile_id?: string | null
          cancelamento_justificativa?: string | null
          conciliacao_descricao?: string | null
          concluido_em?: string | null
          conclusao_etapa?: string | null
          conclusao_parecer?: string | null
          conclusao_por_nome?: string | null
          conclusao_por_profile_id?: string | null
          created_at?: string
          data_ocorrencia: string
          descricao: string
          devolutiva_acao?: string | null
          devolutiva_decisao?: string | null
          devolutiva_em?: string | null
          devolutiva_observacoes?: string | null
          divisao_id?: string | null
          divisao_texto?: string | null
          emitido_em?: string | null
          encaminhado_em?: string | null
          envolvidos?: NonNullable<Json>
          hora_ocorrencia?: string | null
          houve_conciliacao?: boolean
          id?: string
          local: string
          numero?: number | null
          regional_atualizado_em?: string | null
          regional_autor_nome?: string | null
          regional_autor_profile_id?: string | null
          regional_conciliacao_descricao?: string | null
          regional_data_ocorrencia?: string | null
          regional_descricao?: string | null
          regional_envolvidos?: Json | null
          regional_hora_ocorrencia?: string | null
          regional_houve_conciliacao?: boolean | null
          regional_id?: string | null
          regional_local?: string | null
          regional_parecer?: string | null
          regional_texto?: string | null
          regional_titulo?: string | null
          status?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          ano?: number | null
          autor_nome?: string | null
          autor_profile_id?: string
          cancelado_em?: string | null
          cancelado_por_nome?: string | null
          cancelado_por_profile_id?: string | null
          cancelamento_justificativa?: string | null
          conciliacao_descricao?: string | null
          concluido_em?: string | null
          conclusao_etapa?: string | null
          conclusao_parecer?: string | null
          conclusao_por_nome?: string | null
          conclusao_por_profile_id?: string | null
          created_at?: string
          data_ocorrencia?: string
          descricao?: string
          devolutiva_acao?: string | null
          devolutiva_decisao?: string | null
          devolutiva_em?: string | null
          devolutiva_observacoes?: string | null
          divisao_id?: string | null
          divisao_texto?: string | null
          emitido_em?: string | null
          encaminhado_em?: string | null
          envolvidos?: NonNullable<Json>
          hora_ocorrencia?: string | null
          houve_conciliacao?: boolean
          id?: string
          local?: string
          numero?: number | null
          regional_atualizado_em?: string | null
          regional_autor_nome?: string | null
          regional_autor_profile_id?: string | null
          regional_conciliacao_descricao?: string | null
          regional_data_ocorrencia?: string | null
          regional_descricao?: string | null
          regional_envolvidos?: Json | null
          regional_hora_ocorrencia?: string | null
          regional_houve_conciliacao?: boolean | null
          regional_id?: string | null
          regional_local?: string | null
          regional_parecer?: string | null
          regional_texto?: string | null
          regional_titulo?: string | null
          status?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      processos_disciplinares_eventos: {
        Row: {
          acao: string
          created_at: string
          descricao: string | null
          id: string
          pd_id: string
          responsavel_nome: string | null
          responsavel_profile_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          descricao?: string | null
          id?: string
          pd_id: string
          responsavel_nome?: string | null
          responsavel_profile_id?: string | null
        }
        Update: {
          acao?: string
          created_at?: string
          descricao?: string | null
          id?: string
          pd_id?: string
          responsavel_nome?: string | null
          responsavel_profile_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "processos_disciplinares_eventos_pd_id_fkey"
            columns: ["pd_id"]
            isOneToOne: false
            referencedRelation: "processos_disciplinares"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_history: {
        Row: {
          alterado_por: string | null
          created_at: string | null
          id: string
          observacao: string | null
          profile_id: string
          status_anterior: string
          status_novo: string
        }
        ComputedFields: never
        Insert: {
          alterado_por?: string | null
          created_at?: string | null
          id?: string
          observacao?: string | null
          profile_id: string
          status_anterior: string
          status_novo: string
        }
        Update: {
          alterado_por?: string | null
          created_at?: string | null
          id?: string
          observacao?: string | null
          profile_id?: string
          status_anterior?: string
          status_novo?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          cargo: string | null
          cargo_id: string | null
          comando_id: string | null
          created_at: string
          data_entrada: string | null
          divisao: string | null
          divisao_id: string | null
          email: string | null
          funcao: string | null
          funcao_id: string | null
          grau: string | null
          id: string
          instagram: string | null
          last_access_at: string | null
          name: string
          nome_colete: string | null
          observacao: string | null
          photo_url: string | null
          profile_status: string
          regional: string | null
          regional_id: string | null
          status: string
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cargo?: string | null
          cargo_id?: string | null
          comando_id?: string | null
          created_at?: string
          data_entrada?: string | null
          divisao?: string | null
          divisao_id?: string | null
          email?: string | null
          funcao?: string | null
          funcao_id?: string | null
          grau?: string | null
          id: string
          instagram?: string | null
          last_access_at?: string | null
          name?: string
          nome_colete?: string | null
          observacao?: string | null
          photo_url?: string | null
          profile_status?: string
          regional?: string | null
          regional_id?: string | null
          status?: string
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          cargo?: string | null
          cargo_id?: string | null
          comando_id?: string | null
          created_at?: string
          data_entrada?: string | null
          divisao?: string | null
          divisao_id?: string | null
          email?: string | null
          funcao?: string | null
          funcao_id?: string | null
          grau?: string | null
          id?: string
          instagram?: string | null
          last_access_at?: string | null
          name?: string
          nome_colete?: string | null
          observacao?: string | null
          photo_url?: string | null
          profile_status?: string
          regional?: string | null
          regional_id?: string | null
          status?: string
          telefone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_comando_id_fkey"
            columns: ["comando_id"]
            isOneToOne: false
            referencedRelation: "comandos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_comando_id_fkey"
            columns: ["comando_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["comando_id"]
          },
          {
            foreignKeyName: "profiles_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "profiles_funcao_id_fkey"
            columns: ["funcao_id"]
            isOneToOne: false
            referencedRelation: "funcoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      protocolos_viagem: {
        Row: {
          acompanhado: boolean
          autor_profile_id: string
          cancelado_em: string | null
          cidade_destino: string
          cidade_origem: string
          com_cores: boolean
          created_at: string
          data_retorno: string
          data_saida: string
          destinatario_cargo: string | null
          destinatario_nome: string | null
          destinatario_telefone: string | null
          divisao_id: string | null
          divisao_texto: string | null
          grau_texto: string | null
          hora_retorno: string
          hora_saida: string
          id: string
          integrante_id: string | null
          meio_transporte: string
          meio_transporte_outro: string | null
          mensagem: string | null
          nome_colete: string
          observacoes: string | null
          paradas: string[]
          regional_id: string | null
          regional_texto: string | null
          status: string
          telefone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acompanhado?: boolean
          autor_profile_id: string
          cancelado_em?: string | null
          cidade_destino: string
          cidade_origem: string
          com_cores?: boolean
          created_at?: string
          data_retorno: string
          data_saida: string
          destinatario_cargo?: string | null
          destinatario_nome?: string | null
          destinatario_telefone?: string | null
          divisao_id?: string | null
          divisao_texto?: string | null
          grau_texto?: string | null
          hora_retorno: string
          hora_saida: string
          id?: string
          integrante_id?: string | null
          meio_transporte: string
          meio_transporte_outro?: string | null
          mensagem?: string | null
          nome_colete: string
          observacoes?: string | null
          paradas?: string[]
          regional_id?: string | null
          regional_texto?: string | null
          status?: string
          telefone: string
          updated_at?: string
        }
        Update: {
          acompanhado?: boolean
          autor_profile_id?: string
          cancelado_em?: string | null
          cidade_destino?: string
          cidade_origem?: string
          com_cores?: boolean
          created_at?: string
          data_retorno?: string
          data_saida?: string
          destinatario_cargo?: string | null
          destinatario_nome?: string | null
          destinatario_telefone?: string | null
          divisao_id?: string | null
          divisao_texto?: string | null
          grau_texto?: string | null
          hora_retorno?: string
          hora_saida?: string
          id?: string
          integrante_id?: string | null
          meio_transporte?: string
          meio_transporte_outro?: string | null
          mensagem?: string | null
          nome_colete?: string
          observacoes?: string | null
          paradas?: string[]
          regional_id?: string | null
          regional_texto?: string | null
          status?: string
          telefone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "protocolos_viagem_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocolos_viagem_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "protocolos_viagem_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocolos_viagem_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "protocolos_viagem_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      regionais: {
        Row: {
          comando_id: string
          created_at: string | null
          id: string
          nome: string
          nome_ascii: string | null
          sigla: string | null
          slug: string | null
        }
        ComputedFields: never
        Insert: {
          comando_id: string
          created_at?: string | null
          id?: string
          nome: string
          nome_ascii?: string | null
          sigla?: string | null
          slug?: string | null
        }
        Update: {
          comando_id?: string
          created_at?: string | null
          id?: string
          nome?: string
          nome_ascii?: string | null
          sigla?: string | null
          slug?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "regionais_comando_id_fkey"
            columns: ["comando_id"]
            isOneToOne: false
            referencedRelation: "comandos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "regionais_comando_id_fkey"
            columns: ["comando_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["comando_id"]
          },
        ]
      }
      relatorios_semanais_divisao: {
        Row: {
          acoes_sociais_json: Json | null
          ano_referencia: number | null
          conflitos_json: Json | null
          created_at: string | null
          divisao_relatorio_id: string | null
          divisao_relatorio_texto: string
          entradas_json: Json | null
          estatisticas_divisao_json: Json | null
          formulario_id: string | null
          id: string
          inadimplencias_json: Json | null
          integrante_portal_id: string | null
          mes_referencia: number | null
          profile_id: string
          regional_relatorio_id: string | null
          regional_relatorio_texto: string
          responsavel_cargo_nome: string | null
          responsavel_comando_texto: string
          responsavel_divisao_texto: string
          responsavel_nome_colete: string
          responsavel_regional_texto: string
          saidas_json: Json | null
          semana_fim: string
          semana_inicio: string
          semana_no_mes: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          acoes_sociais_json?: Json | null
          ano_referencia?: number | null
          conflitos_json?: Json | null
          created_at?: string | null
          divisao_relatorio_id?: string | null
          divisao_relatorio_texto: string
          entradas_json?: Json | null
          estatisticas_divisao_json?: Json | null
          formulario_id?: string | null
          id?: string
          inadimplencias_json?: Json | null
          integrante_portal_id?: string | null
          mes_referencia?: number | null
          profile_id: string
          regional_relatorio_id?: string | null
          regional_relatorio_texto: string
          responsavel_cargo_nome?: string | null
          responsavel_comando_texto: string
          responsavel_divisao_texto: string
          responsavel_nome_colete: string
          responsavel_regional_texto: string
          saidas_json?: Json | null
          semana_fim: string
          semana_inicio: string
          semana_no_mes?: number | null
          updated_at?: string | null
        }
        Update: {
          acoes_sociais_json?: Json | null
          ano_referencia?: number | null
          conflitos_json?: Json | null
          created_at?: string | null
          divisao_relatorio_id?: string | null
          divisao_relatorio_texto?: string
          entradas_json?: Json | null
          estatisticas_divisao_json?: Json | null
          formulario_id?: string | null
          id?: string
          inadimplencias_json?: Json | null
          integrante_portal_id?: string | null
          mes_referencia?: number | null
          profile_id?: string
          regional_relatorio_id?: string | null
          regional_relatorio_texto?: string
          responsavel_cargo_nome?: string | null
          responsavel_comando_texto?: string
          responsavel_divisao_texto?: string
          responsavel_nome_colete?: string
          responsavel_regional_texto?: string
          saidas_json?: Json | null
          semana_fim?: string
          semana_inicio?: string
          semana_no_mes?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "relatorios_semanais_divisao_divisao_relatorio_id_fkey"
            columns: ["divisao_relatorio_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relatorios_semanais_divisao_divisao_relatorio_id_fkey"
            columns: ["divisao_relatorio_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "relatorios_semanais_divisao_formulario_id_fkey"
            columns: ["formulario_id"]
            isOneToOne: false
            referencedRelation: "formularios_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relatorios_semanais_divisao_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relatorios_semanais_divisao_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "v_user_effective_roles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "relatorios_semanais_divisao_regional_relatorio_id_fkey"
            columns: ["regional_relatorio_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relatorios_semanais_divisao_regional_relatorio_id_fkey"
            columns: ["regional_relatorio_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      screen_permissions: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          screen_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          screen_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          screen_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "screen_permissions_screen_id_fkey"
            columns: ["screen_id"]
            isOneToOne: false
            referencedRelation: "system_screens"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitacoes_estagio: {
        Row: {
          cargo_atual_id: string | null
          cargo_estagio_id: string
          created_at: string
          data_aprovacao: string | null
          data_hora_solicitacao: string
          data_inicio_estagio: string | null
          data_termino_previsto: string | null
          divisao_id: string | null
          grau_estagio: string
          id: string
          integrante_id: string
          observacoes: string | null
          regional_id: string | null
          solicitante_cargo_id: string | null
          solicitante_divisao_id: string | null
          solicitante_integrante_id: string | null
          solicitante_nome_colete: string
          status: string
          status_flyer: string
          tempo_estagio_meses: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cargo_atual_id?: string | null
          cargo_estagio_id: string
          created_at?: string
          data_aprovacao?: string | null
          data_hora_solicitacao?: string
          data_inicio_estagio?: string | null
          data_termino_previsto?: string | null
          divisao_id?: string | null
          grau_estagio: string
          id?: string
          integrante_id: string
          observacoes?: string | null
          regional_id?: string | null
          solicitante_cargo_id?: string | null
          solicitante_divisao_id?: string | null
          solicitante_integrante_id?: string | null
          solicitante_nome_colete: string
          status?: string
          status_flyer?: string
          tempo_estagio_meses?: number | null
          updated_at?: string
        }
        Update: {
          cargo_atual_id?: string | null
          cargo_estagio_id?: string
          created_at?: string
          data_aprovacao?: string | null
          data_hora_solicitacao?: string
          data_inicio_estagio?: string | null
          data_termino_previsto?: string | null
          divisao_id?: string | null
          grau_estagio?: string
          id?: string
          integrante_id?: string
          observacoes?: string | null
          regional_id?: string | null
          solicitante_cargo_id?: string | null
          solicitante_divisao_id?: string | null
          solicitante_integrante_id?: string | null
          solicitante_nome_colete?: string
          status?: string
          status_flyer?: string
          tempo_estagio_meses?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitacoes_estagio_cargo_atual_id_fkey"
            columns: ["cargo_atual_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_estagio_cargo_estagio_id_fkey"
            columns: ["cargo_estagio_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_estagio_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_estagio_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "solicitacoes_estagio_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_estagio_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_estagio_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
          {
            foreignKeyName: "solicitacoes_estagio_solicitante_cargo_id_fkey"
            columns: ["solicitante_cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_estagio_solicitante_divisao_id_fkey"
            columns: ["solicitante_divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_estagio_solicitante_divisao_id_fkey"
            columns: ["solicitante_divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "solicitacoes_estagio_solicitante_integrante_id_fkey"
            columns: ["solicitante_integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitacoes_treinamento: {
        Row: {
          cargo_atual_id: string | null
          cargo_treinamento_id: string
          created_at: string
          data_aprovacao: string | null
          data_hora_solicitacao: string
          data_inicio_treinamento: string | null
          data_termino_previsto: string | null
          divisao_id: string | null
          id: string
          integrante_id: string
          observacoes: string | null
          regional_id: string | null
          solicitante_cargo_id: string | null
          solicitante_divisao_id: string | null
          solicitante_integrante_id: string | null
          solicitante_nome_colete: string
          status: string
          tempo_treinamento_meses: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cargo_atual_id?: string | null
          cargo_treinamento_id: string
          created_at?: string
          data_aprovacao?: string | null
          data_hora_solicitacao?: string
          data_inicio_treinamento?: string | null
          data_termino_previsto?: string | null
          divisao_id?: string | null
          id?: string
          integrante_id: string
          observacoes?: string | null
          regional_id?: string | null
          solicitante_cargo_id?: string | null
          solicitante_divisao_id?: string | null
          solicitante_integrante_id?: string | null
          solicitante_nome_colete: string
          status?: string
          tempo_treinamento_meses?: number | null
          updated_at?: string
        }
        Update: {
          cargo_atual_id?: string | null
          cargo_treinamento_id?: string
          created_at?: string
          data_aprovacao?: string | null
          data_hora_solicitacao?: string
          data_inicio_treinamento?: string | null
          data_termino_previsto?: string | null
          divisao_id?: string | null
          id?: string
          integrante_id?: string
          observacoes?: string | null
          regional_id?: string | null
          solicitante_cargo_id?: string | null
          solicitante_divisao_id?: string | null
          solicitante_integrante_id?: string | null
          solicitante_nome_colete?: string
          status?: string
          tempo_treinamento_meses?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitacoes_treinamento_cargo_atual_id_fkey"
            columns: ["cargo_atual_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_treinamento_cargo_treinamento_id_fkey"
            columns: ["cargo_treinamento_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_treinamento_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_treinamento_divisao_id_fkey"
            columns: ["divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "solicitacoes_treinamento_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_treinamento_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_treinamento_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
          {
            foreignKeyName: "solicitacoes_treinamento_solicitante_cargo_id_fkey"
            columns: ["solicitante_cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_treinamento_solicitante_divisao_id_fkey"
            columns: ["solicitante_divisao_id"]
            isOneToOne: false
            referencedRelation: "divisoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_treinamento_solicitante_divisao_id_fkey"
            columns: ["solicitante_divisao_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["divisao_id"]
          },
          {
            foreignKeyName: "solicitacoes_treinamento_solicitante_integrante_id_fkey"
            columns: ["solicitante_integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
        ]
      }
      store_campaign_batch_items: {
        Row: {
          batch_id: string
          contribution_id: string | null
          id: string
          order_id: string | null
          quantidade: number
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          contribution_id?: string | null
          id?: string
          order_id?: string | null
          quantidade: number
        }
        Update: {
          batch_id?: string
          contribution_id?: string | null
          id?: string
          order_id?: string | null
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_campaign_batch_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "store_campaign_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_campaign_batch_items_contribution_id_fkey"
            columns: ["contribution_id"]
            isOneToOne: true
            referencedRelation: "store_campaign_contributions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_campaign_batch_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "store_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      store_campaign_batches: {
        Row: {
          campaign_id: string
          created_at: string
          criado_por: string
          criado_por_nome: string | null
          id: string
          total_fabricacao: number
          total_integrantes: number
          total_reserva: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          criado_por: string
          criado_por_nome?: string | null
          id?: string
          total_fabricacao: number
          total_integrantes: number
          total_reserva: number
        }
        Update: {
          campaign_id?: string
          created_at?: string
          criado_por?: string
          criado_por_nome?: string | null
          id?: string
          total_fabricacao?: number
          total_integrantes?: number
          total_reserva?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_campaign_batches_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: true
            referencedRelation: "store_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      store_campaign_contributions: {
        Row: {
          campaign_id: string
          cancelado_em: string | null
          cancelado_por: string | null
          confirmado_em: string | null
          confirmado_por: string | null
          created_at: string
          criado_por: string
          criado_por_nome: string | null
          id: string
          justificativa: string
          quantidade: number
          status: string
          valor_destinado_centavos: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          cancelado_em?: string | null
          cancelado_por?: string | null
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          criado_por: string
          criado_por_nome?: string | null
          id?: string
          justificativa: string
          quantidade: number
          status?: string
          valor_destinado_centavos: number
        }
        Update: {
          campaign_id?: string
          cancelado_em?: string | null
          cancelado_por?: string | null
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          criado_por?: string
          criado_por_nome?: string | null
          id?: string
          justificativa?: string
          quantidade?: number
          status?: string
          valor_destinado_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_campaign_contributions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "store_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      store_campaigns: {
        Row: {
          abertura_em: string | null
          ambiente: string
          arquivada_em: string | null
          codigo: string
          created_at: string
          criado_por: string
          descricao: string | null
          encerrada_em: string | null
          encerramento_previsto_em: string | null
          id: string
          limite_pagamento_em: string | null
          limite_pedidos_em: string | null
          lote_minimo: number
          nome: string
          preco_centavos: number
          product_id: string
          regional_id: string
          status: string
          status_fabricacao: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          abertura_em?: string | null
          ambiente?: string
          arquivada_em?: string | null
          codigo?: string
          created_at?: string
          criado_por: string
          descricao?: string | null
          encerrada_em?: string | null
          encerramento_previsto_em?: string | null
          id?: string
          limite_pagamento_em?: string | null
          limite_pedidos_em?: string | null
          lote_minimo: number
          nome: string
          preco_centavos: number
          product_id: string
          regional_id: string
          status?: string
          status_fabricacao?: string
          updated_at?: string
        }
        Update: {
          abertura_em?: string | null
          ambiente?: string
          arquivada_em?: string | null
          codigo?: string
          created_at?: string
          criado_por?: string
          descricao?: string | null
          encerrada_em?: string | null
          encerramento_previsto_em?: string | null
          id?: string
          limite_pagamento_em?: string | null
          limite_pedidos_em?: string | null
          lote_minimo?: number
          nome?: string
          preco_centavos?: number
          product_id?: string
          regional_id?: string
          status?: string
          status_fabricacao?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_campaigns_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_campaigns_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_campaigns_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      store_config: {
        Row: {
          id: boolean
          updated_at: string
          vendas_reais_liberadas: boolean
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          updated_at?: string
          vendas_reais_liberadas?: boolean
        }
        Update: {
          id?: boolean
          updated_at?: string
          vendas_reais_liberadas?: boolean
        }
        Relationships: []
      }
      store_events: {
        Row: {
          campaign_id: string | null
          created_at: string
          detalhe: NonNullable<Json>
          id: string
          order_id: string | null
          product_id: string | null
          tipo: string
          user_id: string | null
          user_nome: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id?: string | null
          created_at?: string
          detalhe?: NonNullable<Json>
          id?: string
          order_id?: string | null
          product_id?: string | null
          tipo: string
          user_id?: string | null
          user_nome?: string | null
        }
        Update: {
          campaign_id?: string | null
          created_at?: string
          detalhe?: NonNullable<Json>
          id?: string
          order_id?: string | null
          product_id?: string | null
          tipo?: string
          user_id?: string | null
          user_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_events_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "store_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "store_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_events_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_order_deliveries: {
        Row: {
          chave: string
          created_at: string
          estornado_em: string | null
          estornado_por: string | null
          id: string
          observacao: string | null
          order_id: string
          quantidade: number
          registrado_por: string
          registrado_por_nome: string | null
        }
        ComputedFields: never
        Insert: {
          chave: string
          created_at?: string
          estornado_em?: string | null
          estornado_por?: string | null
          id?: string
          observacao?: string | null
          order_id: string
          quantidade: number
          registrado_por: string
          registrado_por_nome?: string | null
        }
        Update: {
          chave?: string
          created_at?: string
          estornado_em?: string | null
          estornado_por?: string | null
          id?: string
          observacao?: string | null
          order_id?: string
          quantidade?: number
          registrado_por?: string
          registrado_por_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_order_deliveries_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "store_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      store_orders: {
        Row: {
          analise_motivo: string | null
          analise_nota: string | null
          analise_pendente: boolean
          analise_resolvida_em: string | null
          analise_resolvida_por: string | null
          campaign_id: string
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          cancelamento_ciente_em: string | null
          chave: string
          codigo: string
          created_at: string
          divisao_id: string | null
          divisao_texto: string | null
          id: string
          integrante_id: string | null
          nome_colete: string
          pago_em: string | null
          payment_request_id: string
          preco_unitario_centavos: number
          product_id: string
          quantidade: number
          regional_id: string
          registro_id: number | null
          user_id: string
          valor_total_centavos: number
        }
        ComputedFields: never
        Insert: {
          analise_motivo?: string | null
          analise_nota?: string | null
          analise_pendente?: boolean
          analise_resolvida_em?: string | null
          analise_resolvida_por?: string | null
          campaign_id: string
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cancelamento_ciente_em?: string | null
          chave: string
          codigo: string
          created_at?: string
          divisao_id?: string | null
          divisao_texto?: string | null
          id?: string
          integrante_id?: string | null
          nome_colete: string
          pago_em?: string | null
          payment_request_id: string
          preco_unitario_centavos: number
          product_id: string
          quantidade: number
          regional_id: string
          registro_id?: number | null
          user_id: string
          valor_total_centavos: number
        }
        Update: {
          analise_motivo?: string | null
          analise_nota?: string | null
          analise_pendente?: boolean
          analise_resolvida_em?: string | null
          analise_resolvida_por?: string | null
          campaign_id?: string
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          cancelamento_ciente_em?: string | null
          chave?: string
          codigo?: string
          created_at?: string
          divisao_id?: string | null
          divisao_texto?: string | null
          id?: string
          integrante_id?: string | null
          nome_colete?: string
          pago_em?: string | null
          payment_request_id?: string
          preco_unitario_centavos?: number
          product_id?: string
          quantidade?: number
          regional_id?: string
          registro_id?: number | null
          user_id?: string
          valor_total_centavos?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_orders_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "store_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_orders_payment_request_id_fkey"
            columns: ["payment_request_id"]
            isOneToOne: true
            referencedRelation: "payment_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_product_images: {
        Row: {
          created_at: string
          criado_por: string | null
          id: string
          ordem: number
          product_id: string
          storage_path: string | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          id?: string
          ordem?: number
          product_id: string
          storage_path?: string | null
          url?: string | null
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          id?: string
          ordem?: number
          product_id?: string
          storage_path?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_products: {
        Row: {
          ativo: boolean
          cor: string | null
          created_at: string
          criado_por: string | null
          descricao: string | null
          id: string
          logo: string | null
          modelo: string | null
          nome: string
          prefixo_pedido: string
          proximo_numero: number
          proximo_numero_teste: number
          regional_id: string
          tamanho: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cor?: string | null
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          logo?: string | null
          modelo?: string | null
          nome: string
          prefixo_pedido: string
          proximo_numero?: number
          proximo_numero_teste?: number
          regional_id: string
          tamanho?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cor?: string | null
          created_at?: string
          criado_por?: string | null
          descricao?: string | null
          id?: string
          logo?: string | null
          modelo?: string | null
          nome?: string
          prefixo_pedido?: string
          proximo_numero?: number
          proximo_numero_teste?: number
          regional_id?: string
          tamanho?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_products_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_products_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "vw_estrutura_completa"
            referencedColumns: ["regional_id"]
          },
        ]
      }
      system_logs: {
        Row: {
          created_at: string
          detalhes: Json | null
          id: string
          mensagem: string | null
          notificacao_enviada: boolean
          origem: string
          rota: string | null
          tipo: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detalhes?: Json | null
          id?: string
          mensagem?: string | null
          notificacao_enviada?: boolean
          origem: string
          rota?: string | null
          tipo: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          detalhes?: Json | null
          id?: string
          mensagem?: string | null
          notificacao_enviada?: boolean
          origem?: string
          rota?: string | null
          tipo?: string
          user_id?: string | null
        }
        Relationships: []
      }
      system_screens: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          descricao: string | null
          icone: string | null
          id: string
          nome: string
          ordem: number | null
          rota: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          descricao?: string | null
          icone?: string | null
          id?: string
          nome: string
          ordem?: number | null
          rota: string
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          descricao?: string | null
          icone?: string | null
          id?: string
          nome?: string
          ordem?: number | null
          rota?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          chave: string
          created_at: string | null
          descricao: string | null
          id: string
          updated_at: string | null
          valor: boolean
          valor_texto: string | null
        }
        ComputedFields: never
        Insert: {
          chave: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          updated_at?: string | null
          valor?: boolean
          valor_texto?: string | null
        }
        Update: {
          chave?: string
          created_at?: string | null
          descricao?: string | null
          id?: string
          updated_at?: string | null
          valor?: boolean
          valor_texto?: string | null
        }
        Relationships: []
      }
      tipos_delta_config: {
        Row: {
          ativo: boolean | null
          bloqueado: boolean | null
          codigo: string
          cor: string | null
          created_at: string | null
          descricao: string | null
          icone: string | null
          id: string
          nome: string
          ordem: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          bloqueado?: boolean | null
          codigo: string
          cor?: string | null
          created_at?: string | null
          descricao?: string | null
          icone?: string | null
          id?: string
          nome: string
          ordem?: number | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          bloqueado?: boolean | null
          codigo?: string
          cor?: string | null
          created_at?: string | null
          descricao?: string | null
          icone?: string | null
          id?: string
          nome?: string
          ordem?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      tipos_evento_peso: {
        Row: {
          ativo: boolean | null
          cor: string | null
          created_at: string | null
          descricao: string | null
          icone: string | null
          id: string
          ordem: number | null
          peso: number
          tipo: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          cor?: string | null
          created_at?: string | null
          descricao?: string | null
          icone?: string | null
          id?: string
          ordem?: number | null
          peso: number
          tipo: string
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          cor?: string | null
          created_at?: string | null
          descricao?: string | null
          icone?: string | null
          id?: string
          ordem?: number | null
          peso?: number
          tipo?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      treinamentos_historico: {
        Row: {
          cargo_treinamento_id: string
          created_at: string
          data_encerramento: string
          data_inicio: string | null
          encerrado_por: string | null
          encerrado_por_cargo: string | null
          encerrado_por_divisao: string | null
          encerrado_por_nome_colete: string | null
          id: string
          integrante_id: string
          observacoes: string
          solicitacao_id: string | null
          tipo_encerramento: string
        }
        ComputedFields: never
        Insert: {
          cargo_treinamento_id: string
          created_at?: string
          data_encerramento?: string
          data_inicio?: string | null
          encerrado_por?: string | null
          encerrado_por_cargo?: string | null
          encerrado_por_divisao?: string | null
          encerrado_por_nome_colete?: string | null
          id?: string
          integrante_id: string
          observacoes: string
          solicitacao_id?: string | null
          tipo_encerramento: string
        }
        Update: {
          cargo_treinamento_id?: string
          created_at?: string
          data_encerramento?: string
          data_inicio?: string | null
          encerrado_por?: string | null
          encerrado_por_cargo?: string | null
          encerrado_por_divisao?: string | null
          encerrado_por_nome_colete?: string | null
          id?: string
          integrante_id?: string
          observacoes?: string
          solicitacao_id?: string | null
          tipo_encerramento?: string
        }
        Relationships: [
          {
            foreignKeyName: "treinamentos_historico_cargo_treinamento_id_fkey"
            columns: ["cargo_treinamento_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treinamentos_historico_encerrado_por_fkey"
            columns: ["encerrado_por"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treinamentos_historico_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treinamentos_historico_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_treinamento"
            referencedColumns: ["id"]
          },
        ]
      }
      user_access_logs: {
        Row: {
          created_at: string
          extras: Json | null
          id: string
          origem: string
          rota: string | null
          tipo_evento: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          extras?: Json | null
          id?: string
          origem?: string
          rota?: string | null
          tipo_evento: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          extras?: Json | null
          id?: string
          origem?: string
          rota?: string | null
          tipo_evento?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      v_user_effective_roles: {
        Row: {
          effective_role: Database["public"]["Enums"]["app_role"] | null
          role_source: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_deltas_resolvidos: {
        Row: {
          carga_id: string | null
          carga_realizada_por: string | null
          created_at: string | null
          dados_adicionais: Json | null
          data_carga: string | null
          divisao_texto: string | null
          id: string | null
          nome_colete: string | null
          observacao_admin: string | null
          prioridade: number | null
          registro_id: number | null
          resolvido_em: string | null
          resolvido_por: string | null
          status: string | null
          tipo_delta: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "deltas_pendentes_carga_id_fkey"
            columns: ["carga_id"]
            isOneToOne: false
            referencedRelation: "cargas_historico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deltas_pendentes_carga_id_fkey"
            columns: ["carga_id"]
            isOneToOne: false
            referencedRelation: "vw_movimentacoes_integrantes"
            referencedColumns: ["carga_id"]
          },
        ]
      }
      vw_devedores_ativos: {
        Row: {
          divisao_texto: string | null
          meses_devendo: number | null
          nome_colete: string | null
          registro_id: number | null
          total_devido: number | null
          total_parcelas: number | null
          ultima_carga: string | null
          ultimo_vencimento: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_devedores_cronicos: {
        Row: {
          divisao_texto: string | null
          nome_colete: string | null
          primeira_divida: string | null
          registro_id: number | null
          total_historico_devido: number | null
          total_meses_historico: number | null
          ultima_divida: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_estrutura_completa: {
        Row: {
          comando: string | null
          comando_id: string | null
          divisao: string | null
          divisao_id: string | null
          regional: string | null
          regional_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_movimentacoes_integrantes: {
        Row: {
          campo_alterado: string | null
          carga_id: string | null
          data_carga: string | null
          data_movimentacao: string | null
          id: string | null
          integrante_id: string | null
          nome_colete: string | null
          registro_id: number | null
          tipo_movimentacao: string | null
          valor_anterior: string | null
          valor_novo: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "atualizacoes_carga_integrante_id_fkey"
            columns: ["integrante_id"]
            isOneToOne: false
            referencedRelation: "integrantes_portal"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      cadastro_destinatarios: {
        Args: { _canal: string; _user_id: string }
        Returns: {
          email: string
          nome: string
          profile_id: string
          telefone: string
        }[]
      }
      cadastro_selecionar_destinatarios: {
        Args: {
          _canal: string
          _candidatos: Json
          _regional: string
          _responsavel: string
        }
        Returns: Json
      }
      cargo_normalize: { Args: { cargo_texto: string }; Returns: string }
      delete_conversation: {
        Args: { _conversation_id: string }
        Returns: boolean
      }
      existe_decisao_divisao: {
        Args: { _integrante_id: string; _periodo_id: string }
        Returns: boolean
      }
      expansao_registrar_retorno: {
        Args: {
          _candidato_id: string
          _observacao?: string
          _resultado: string
        }
        Returns: string
      }
      get_admins_contato: {
        Args: Record<PropertyKey, never>
        Returns: {
          nome: string
          profile_id: string
          telefone: string
        }[]
      }
      get_or_create_conversation: {
        Args: { _other_user_id: string }
        Returns: string
      }
      get_unread_messages_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      has_permission: {
        Args: {
          _divisao_id?: string
          _permission_code: string
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      insight_divisao_no_escopo: {
        Args: { _divisao_id: string }
        Returns: boolean
      }
      is_conversation_participant: {
        Args: { _conversation_id: string }
        Returns: boolean
      }
      is_diretor_divisao_do_integrante: {
        Args: { _integrante_id: string; _user_id: string }
        Returns: boolean
      }
      is_diretor_regional_do_integrante: {
        Args: { _integrante_id: string; _user_id: string }
        Returns: boolean
      }
      is_integrante_ativo: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_integrante_avaliado_por_dr: {
        Args: { _integrante_id: string }
        Returns: boolean
      }
      is_integrante_diretor_divisao: {
        Args: { _integrante_id: string }
        Returns: boolean
      }
      is_usuario_cadastrado: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      mark_conversation_read: {
        Args: { _conversation_id: string }
        Returns: number
      }
      normalizar_divisao_texto: { Args: { texto: string }; Returns: string }
      normalize_divisao_text: { Args: { texto: string }; Returns: string }
      payment_ao_confirmar: {
        Args: { _request_id: string }
        Returns: undefined
      }
      payment_armar_conciliacao: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      payment_controlar_producao: {
        Args: { _habilitar: boolean; _user_id: string }
        Returns: boolean
      }
      payment_criar_solicitacao: {
        Args: {
          _descricao: string
          _divisao_id?: string
          _integrante_id?: string
          _metadados?: Json
          _modulo_origem: string
          _origem_id: string
          _regional_id?: string
          _user_id: string
          _valor_centavos: number
        }
        Returns: string
      }
      payment_desarmar_conciliacao: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      payment_pode_gerar: { Args: { _request_id: string }; Returns: string }
      payment_registrar_estado: {
        Args: {
          _admin_user_id?: string
          _attempt_id: string
          _detalhe?: string
          _novo_status: string
          _origem: string
          _request_id: string
          _tipo?: string
        }
        Returns: Json
      }
      pd_acao: {
        Args: { _acao: string; _dados?: Json; _id: string }
        Returns: {
          ano: number | null
          autor_nome: string | null
          autor_profile_id: string
          cancelado_em: string | null
          cancelado_por_nome: string | null
          cancelado_por_profile_id: string | null
          cancelamento_justificativa: string | null
          conciliacao_descricao: string | null
          concluido_em: string | null
          conclusao_etapa: string | null
          conclusao_parecer: string | null
          conclusao_por_nome: string | null
          conclusao_por_profile_id: string | null
          created_at: string
          data_ocorrencia: string
          descricao: string
          devolutiva_acao: string | null
          devolutiva_decisao: string | null
          devolutiva_em: string | null
          devolutiva_observacoes: string | null
          divisao_id: string | null
          divisao_texto: string | null
          emitido_em: string | null
          encaminhado_em: string | null
          envolvidos: NonNullable<Json>
          hora_ocorrencia: string | null
          houve_conciliacao: boolean
          id: string
          local: string
          numero: number | null
          regional_atualizado_em: string | null
          regional_autor_nome: string | null
          regional_autor_profile_id: string | null
          regional_conciliacao_descricao: string | null
          regional_data_ocorrencia: string | null
          regional_descricao: string | null
          regional_envolvidos: Json | null
          regional_hora_ocorrencia: string | null
          regional_houve_conciliacao: boolean | null
          regional_id: string | null
          regional_local: string | null
          regional_parecer: string | null
          regional_texto: string | null
          regional_titulo: string | null
          status: string
          titulo: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "processos_disciplinares"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      pd_pendencias_responsavel: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      pd_pode_tratar: {
        Args: { _divisao_id: string; _regional_id: string }
        Returns: boolean
      }
      pd_responsavel_pendencia: {
        Args: {
          _cargo: string
          _divisao_pd: string
          _divisao_usuario: string
          _grau: string
          _regional_pd: string
          _regional_usuario: string
        }
        Returns: boolean
      }
      pesquisa_registrar_ciclo: {
        Args: {
          _autor: string
          _fim: string
          _hash: string
          _inicio: string
          _motivo?: string
          _nome: string
          _pdf: string
          _regional: string
          _revisar?: string
          _snapshot: Json
        }
        Returns: string
      }
      protocolo_viagem_no_escopo: {
        Args: { _divisao_id: string; _regional_id: string }
        Returns: boolean
      }
      resolver_cargo_id_integrante: {
        Args: {
          p_cargo_grau_texto: string
          p_cargo_nome: string
          p_grau: string
        }
        Returns: string
      }
      store_ao_confirmar_pagamento: {
        Args: { _request_id: string }
        Returns: undefined
      }
      store_cancelar_pedido: {
        Args: {
          _motivo: string
          _order_id: string
          _user_id: string
          _user_nome: string
        }
        Returns: string
      }
      store_consolidar_lote: {
        Args: { _campaign_id: string; _user_id: string; _user_nome: string }
        Returns: Json
      }
      store_criar_pedido: {
        Args: {
          _campaign_id: string
          _chave: string
          _quantidade: number
          _user_id: string
        }
        Returns: Json
      }
      store_meus_alertas: { Args: Record<PropertyKey, never>; Returns: Json }
      store_pedidos_situacao: {
        Args: { _campaign_id: string }
        Returns: {
          entregue: number
          no_lote: boolean
          order_id: string
          pagamento_status: string
          situacao: string
        }[]
      }
      store_progresso: { Args: { _campaign_id: string }; Returns: Json }
      store_registrar_entrega: {
        Args: {
          _chave: string
          _observacao: string
          _order_id: string
          _quantidade: number
          _user_id: string
          _user_nome: string
        }
        Returns: Json
      }
      unaccent: { Args: { "": string }; Returns: string }
      user_grau_num: { Args: { _user_id: string }; Returns: number }
      user_has_screen_permission:
        | { Args: { _rota: string; _user_id: string }; Returns: boolean }
        | {
            Args: { _screen_route: string; _user_id: string }
            Returns: boolean
          }
    }
    Enums: {
      app_role:
        | "admin"
        | "moderator"
        | "user"
        | "diretor_regional"
        | "diretor_divisao"
        | "regional"
        | "app.authenticated"
        | "presence.view_division"
        | "presence.view_region"
        | "social_divisao"
        | "adm_divisao"
        | "adm_regional"
        | "comando"
      expansao_status:
        | "pendente"
        | "enviado"
        | "efetivado"
        | "efetivado_reportado"
        | "desistente"
        | "desistente_reportado"
        | "cancelado"
      insight_status: "RESPONDEU" | "NAO_RESPONDEU" | "NAO_APLICAVEL"
      motivo_inativacao:
        | "transferido"
        | "falecido"
        | "desligado"
        | "expulso"
        | "afastado"
        | "promovido"
        | "outro"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "moderator",
        "user",
        "diretor_regional",
        "diretor_divisao",
        "regional",
        "app.authenticated",
        "presence.view_division",
        "presence.view_region",
        "social_divisao",
        "adm_divisao",
        "adm_regional",
        "comando",
      ],
      expansao_status: [
        "pendente",
        "enviado",
        "efetivado",
        "efetivado_reportado",
        "desistente",
        "desistente_reportado",
        "cancelado",
      ],
      insight_status: ["RESPONDEU", "NAO_RESPONDEU", "NAO_APLICAVEL"],
      motivo_inativacao: [
        "transferido",
        "falecido",
        "desligado",
        "expulso",
        "afastado",
        "promovido",
        "outro",
      ],
    },
  },
} as const
