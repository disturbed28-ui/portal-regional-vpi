import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1'
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts'
import { corsHeaders } from '../_shared/cors.ts'
import { handleDatabaseError, logError } from '../_shared/error-handler.ts'
import { resolverEscopo } from '../_shared/escopo-grau.ts'
import { mesmoRegistroIntegrante } from '../_shared/identidadeIntegrante.ts'
import { podeAtualizarIntegrante } from '../_shared/escopoAtualizacaoIntegrante.ts'

interface CampoAlterado {
  campo: string;
  anterior: string;
  novo: string;
}

interface HierarquiaIds {
  divisao_id: string | null;
  regional_id: string | null;
}

// Cache para evitar queries repetidas
const cacheHierarquia = new Map<string, HierarquiaIds>();

/**
 * Função de normalização de texto: maiúsculo + sem acentos
 */
function normalizarTexto(texto: string): string {
  if (!texto) return '';
  return texto
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Normaliza divisão para salvar no banco
 */
function normalizarDivisaoParaSalvar(texto: string): string {
  if (!texto) return '';
  let normalizado = normalizarTexto(texto);
  
  // Se contém REGIONAL (caso Grau V), manter prefixo REGIONAL
  if (normalizado.includes('REGIONAL')) {
    normalizado = normalizado.replace(/^(DIVISAO\s+)?REGIONAL\s*/i, 'REGIONAL ');
  } else {
    // Garantir prefixo DIVISAO
    if (!normalizado.startsWith('DIVISAO')) {
      normalizado = 'DIVISAO ' + normalizado;
    }
  }
  
  // Garantir sufixo - SP
  if (!normalizado.endsWith('- SP')) {
    normalizado = normalizado.replace(/\s*-?\s*SP?\s*$/, '') + ' - SP';
  }
  
  return normalizado;
}

/**
 * Normaliza regional para salvar no banco
 */
function normalizarRegionalParaSalvar(texto: string): string {
  if (!texto) return '';
  let normalizado = normalizarTexto(texto);
  
  // Remover prefixo existente e adicionar padronizado
  normalizado = normalizado.replace(/^REGIONAL\s*/, '');
  normalizado = 'REGIONAL ' + normalizado;
  
  // Garantir sufixo - SP
  if (!normalizado.endsWith('- SP')) {
    normalizado = normalizado.replace(/\s*-?\s*SP?\s*$/, '') + ' - SP';
  }
  
  return normalizado;
}

/**
 * Normaliza comando para salvar no banco
 */
function normalizarComandoParaSalvar(texto: string): string {
  if (!texto) return '';
  let normalizado = normalizarTexto(texto);
  
  // Remover prefixo existente e adicionar padronizado
  normalizado = normalizado.replace(/^COMANDO\s*/, '');
  normalizado = 'COMANDO ' + normalizado;
  
  return normalizado;
}

/**
 * Parseia cargo_grau_texto em cargo_nome e grau separados.
 * Ex: "Adm. Divisão (Grau VI)" → { cargo_nome: "Adm. Divisão", grau: "VI" }
 * Ex: "Full Grau VIII" → { cargo_nome: "Full", grau: "VIII" }
 * Ex: "Camiseta (Grau X)" → { cargo_nome: "Camiseta", grau: "X" }
 */
function parseCargoGrau(cargoGrauTexto: string): { cargo_nome: string; grau: string | null } {
  if (!cargoGrauTexto) return { cargo_nome: '', grau: null };
  
  // Padrão com parênteses: "Diretor Regional (Grau V)"
  const matchParenteses = cargoGrauTexto.match(/(.+?)\s*\(Grau\s+([IVX]+)\)/i);
  if (matchParenteses) {
    return { cargo_nome: matchParenteses[1].trim(), grau: matchParenteses[2].toUpperCase() };
  }
  
  // Padrão com espaço: "Full Grau VIII"
  const matchEspaco = cargoGrauTexto.match(/(.+?)\s+Grau\s+([IVX]+)/i);
  if (matchEspaco) {
    return { cargo_nome: matchEspaco[1].trim(), grau: matchEspaco[2].toUpperCase() };
  }
  
  // Sem grau
  return { cargo_nome: cargoGrauTexto.trim(), grau: null };
}

// Função para normalizar texto de divisão para busca (usado internamente)
function normalizarDivisaoTexto(texto: string): string {
  return texto
    .replace(/^DIVISAO\s*/i, '')
    .replace(/\s*-\s*SP$/i, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Normalizar texto de regional para busca (usado internamente)
function normalizarRegionalTexto(texto: string): string {
  return texto
    .replace(/^REGIONAL\s*/i, '')
    .replace(/\s*-\s*SP$/i, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Buscar IDs de divisão e regional baseado no texto da divisão
// IMPORTANTE: Usa matching EXATO para evitar conflitos entre regionais similares
async function buscarIdsHierarquia(
  supabase: any,
  divisaoTexto: string,
  regionalTexto?: string
): Promise<HierarquiaIds> {
  // Verificar cache primeiro - incluir regionalTexto na chave para evitar conflitos
  const cacheKey = `${divisaoTexto.toLowerCase()}|${regionalTexto?.toLowerCase() || ''}`;
  const cached = cacheHierarquia.get(cacheKey);
  if (cached) return cached;
  
  console.log(`[HIERARQUIA] Buscando IDs para divisao="${divisaoTexto}" regional="${regionalTexto}"`);
  
  // Normalizar textos para comparação EXATA
  const divisaoNormalizada = normalizarDivisaoParaSalvar(divisaoTexto).toUpperCase();
  const divisaoUpper = divisaoTexto.toUpperCase();
  
  // Buscar todas as divisões e regionais uma vez
  const { data: divisoes } = await supabase
    .from('divisoes')
    .select('id, nome, regional_id')
    .order('nome');
  
  const { data: regionais } = await supabase
    .from('regionais')
    .select('id, nome')
    .order('nome');
  
  // CASO 1: CARGO REGIONAL (divisao_texto começa com "REGIONAL")
  if (divisaoUpper.startsWith('REGIONAL ') || divisaoUpper === 'REGIONAL') {
    console.log(`[HIERARQUIA] Detectado cargo regional: "${divisaoTexto}" | Regional do Excel: "${regionalTexto}"`);
    
    // 1) Buscar divisão com nome EXATAMENTE igual (ex: "REGIONAL VALE DO PARAIBA I - SP")
    const divisaoExata = divisoes?.find((d: any) => 
      d.nome.toUpperCase() === divisaoNormalizada
    );
    
    if (divisaoExata) {
      const resultado = {
        divisao_id: divisaoExata.id,
        regional_id: divisaoExata.regional_id
      };
      cacheHierarquia.set(cacheKey, resultado);
      console.log(`[HIERARQUIA] ✅ Divisão EXATA encontrada: "${divisaoNormalizada}" -> divisao_id=${resultado.divisao_id}, regional_id=${resultado.regional_id} (${divisaoExata.nome})`);
      return resultado;
    }
    
    // 2) Se não encontrou divisão, buscar regional pelo regional_texto do Excel (EXATO)
    if (regionalTexto) {
      // Extrair nome da regional sem prefixo/sufixo
      const regionalNormalizada = regionalTexto
        .toUpperCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/^REGIONAL\s*/, '')
        .replace(/\s*-\s*SP\s*$/, '')
        .trim();
      
      const regionalExata = regionais?.find((r: any) => {
        const nomeNorm = r.nome
          .toUpperCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/\s*-\s*SP\s*$/, '')
          .trim();
        // Match EXATO: o nome normalizado deve ser igual
        return nomeNorm === regionalNormalizada;
      });
      
      if (regionalExata) {
        // Buscar se existe uma divisão "REGIONAL X - SP" para essa regional
        const divisaoRegional = divisoes?.find((d: any) => 
          d.regional_id === regionalExata.id && d.nome.toUpperCase().startsWith('REGIONAL ')
        );
        
        const resultado = {
          divisao_id: divisaoRegional?.id || null,
          regional_id: regionalExata.id
        };
        cacheHierarquia.set(cacheKey, resultado);
        console.log(`[HIERARQUIA] ✅ Regional EXATA encontrada via regional_texto: "${regionalTexto}" -> divisao_id=${resultado.divisao_id}, regional_id=${resultado.regional_id} (${regionalExata.nome})`);
        return resultado;
      }
    }
    
    console.warn(`[HIERARQUIA] ⚠️ Não encontrou divisão nem regional EXATA para: "${divisaoTexto}" / "${regionalTexto}"`);
    const resultadoVazio = { divisao_id: null, regional_id: null };
    cacheHierarquia.set(cacheKey, resultadoVazio);
    return resultadoVazio;
  }
  
  // CASO 2: DIVISÃO NORMAL (ex: "DIVISAO SAO JOSE DOS CAMPOS CENTRO - SP")
  // Primeiro tentar match EXATO
  let divisaoEncontrada = divisoes?.find((d: any) => 
    d.nome.toUpperCase() === divisaoNormalizada
  );
  
  // Se não encontrou exato, tentar match por nome normalizado sem prefixo/sufixo
  if (!divisaoEncontrada) {
    const divisaoNorm = normalizarDivisaoTexto(divisaoTexto);
    divisaoEncontrada = divisoes?.find((d: any) => {
      const nomeNorm = normalizarDivisaoTexto(d.nome);
      // Match EXATO do nome normalizado (não usar includes!)
      return nomeNorm === divisaoNorm;
    });
  }
  
  if (divisaoEncontrada) {
    const resultado = {
      divisao_id: divisaoEncontrada.id,
      regional_id: divisaoEncontrada.regional_id  // Fonte de verdade!
    };
    cacheHierarquia.set(cacheKey, resultado);
    console.log(`[HIERARQUIA] ✅ ${divisaoTexto} -> divisao_id=${resultado.divisao_id}, regional_id=${resultado.regional_id} (${divisaoEncontrada.nome})`);
    return resultado;
  }
  
  console.warn(`[HIERARQUIA] ⚠️ Divisão não encontrada: "${divisaoTexto}"`);
  const resultadoVazio = { divisao_id: null, regional_id: null };
  cacheHierarquia.set(cacheKey, resultadoVazio);
  return resultadoVazio;
}

function compararCampos(antigo: any, novo: any): CampoAlterado[] {
  const mudancas: CampoAlterado[] = [];
  
  const camposComparar = [
    'nome_colete', 'comando_texto', 'regional_texto', 'divisao_texto',
    'cargo_nome', 'cargo_grau_texto', 'grau', 'cargo_estagio',
    'ativo', 'vinculado', 'lobo', 'caveira', 'caveira_suplente',
    'ursinho', 'combate_insano', 'batedor', 'socorrista', 'sgt_armas',
    'tem_moto', 'tem_carro', 'data_entrada', 'observacoes'
  ];

  for (const campo of camposComparar) {
    // Campo não enviado pela carga = não foi alterado (evita registrar "Social → vazio")
    if (!(campo in novo) || novo[campo] === undefined) continue;
    const valorAntigo = antigo[campo];
    const valorNovo = novo[campo];
    const iguais = (typeof valorAntigo === 'string' || typeof valorNovo === 'string')
      ? normalizarTexto(String(valorAntigo ?? '')) === normalizarTexto(String(valorNovo ?? ''))
      : (valorAntigo ?? null) === (valorNovo ?? null);

    if (!iguais) {
      mudancas.push({
        campo,
        anterior: String(valorAntigo ?? ''),
        novo: String(valorNovo ?? '')
      });
    }
  }

  return mudancas;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('[admin-import-integrantes] Request received');
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseServiceRoleKey) throw new Error('Configuração indisponível');
    
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    const token = req.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return new Response(JSON.stringify({ error: 'Sessão obrigatória' }),
      { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData.user) return new Response(JSON.stringify({ error: 'Sessão inválida' }),
      { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    const requestSchema = z.object({
      admin_user_id: z.string().uuid('ID de admin inválido'),
      novos: z.array(z.object({
        registro_id: z.number().int().positive(),
        nome_colete: z.string().trim().min(1).max(100),
        comando_texto: z.string().max(100),
        regional_texto: z.string().max(100),
        divisao_texto: z.string().max(100),
        cargo_grau_texto: z.string().trim().min(1, 'cargo_grau_texto é obrigatório').max(100),
        cargo_nome: z.string().optional().nullable(),
        grau: z.string().optional().nullable(),
        cargo_estagio: z.string().optional().nullable(),
        ativo: z.boolean().optional().default(true),
        sgt_armas: z.boolean().optional(),
        caveira: z.boolean().optional(),
        caveira_suplente: z.boolean().optional(),
        batedor: z.boolean().optional(),
        socorrista: z.boolean().optional(),
        ursinho: z.boolean().optional(),
        lobo: z.boolean().optional(),
        tem_moto: z.boolean().optional(),
        tem_carro: z.boolean().optional(),
        data_entrada: z.string().optional().nullable()
      })).optional(),
      atualizados: z.array(z.any()).optional(),
      reativados: z.array(z.any()).optional(),
      removidos: z.array(z.object({
        integrante_id: z.string().uuid(),
        registro_id: z.number(),
        nome_colete: z.string(),
        motivo_inativacao: z.enum(['transferido', 'falecido', 'desligado', 'expulso', 'afastado', 'promovido', 'outro']),
        observacao_inativacao: z.string().optional()
      })).optional(),
      promovidos: z.array(z.object({
        integrante_id: z.string().uuid(),
        registro_id: z.number(),
        nome_colete: z.string(),
        novo_cargo_id: z.string().optional(),
        novo_cargo_nome: z.string().optional(),
        nova_regional: z.string().optional(),
        nova_regional_id: z.string().optional(),
        observacao: z.string().optional()
      })).optional(),
afastados_ignorados: z.array(z.object({
        integrante_id: z.string().uuid(),
        registro_id: z.number(),
        nome_colete: z.string(),
        observacao: z.string().optional()
      })).optional(),
      transferencias_internas: z.array(z.object({
        integrante_id: z.string().uuid(),
        registro_id: z.number(),
        nome_colete: z.string(),
        nova_regional_id: z.string().uuid().optional(),
        nova_regional_texto: z.string().optional(),
        nova_divisao_id: z.string().uuid().optional(),
        nova_divisao_texto: z.string().optional(),
        observacao: z.string().optional()
      })).optional(),
      user_grau: z.string().nullable().optional(),
      user_regional_id: z.string().uuid().nullable().optional(),
      user_divisao_id: z.string().uuid().nullable().optional()
    });

    const parsedBody = await req.json();
    let { admin_user_id, novos, atualizados, reativados, removidos, promovidos, afastados_ignorados, transferencias_internas, user_grau, user_regional_id, user_divisao_id } = requestSchema.parse(parsedBody);
    const skipDeltas = parsedBody.skip_deltas === true;

    if (admin_user_id !== authData.user.id) return new Response(JSON.stringify({ error: 'Usuário da operação não corresponde à sessão' }),
      { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const { data: perfilOperador, error: perfilError } = await supabase.from('profiles')
      .select('grau,regional_id,divisao_id').eq('id', authData.user.id).maybeSingle();
    if (perfilError || !perfilOperador) return new Response(JSON.stringify({ error: 'Perfil não encontrado' }),
      { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    // Scope belongs to the validated session, never to caller-supplied hierarchy.
    user_grau = perfilOperador.grau;
    user_regional_id = perfilOperador.regional_id;
    user_divisao_id = perfilOperador.divisao_id;
    cacheHierarquia.clear();

    // Resolver escopo (lança se Grau V/VI sem ID)
    let escopo;
    try {
      escopo = resolverEscopo({ user_grau, user_regional_id, user_divisao_id });
    } catch (e: any) {
      return new Response(
        JSON.stringify({ error: e.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    console.log('[admin-import-integrantes] Escopo resolvido:', escopo);

    console.log('[admin-import-integrantes] Validating admin:', admin_user_id);
    console.log('[admin-import-integrantes] Novos:', novos?.length || 0);
    console.log('[admin-import-integrantes] Atualizados:', atualizados?.length || 0);

    // Validate required parameters
    if (!admin_user_id) {
      return new Response(
        JSON.stringify({ error: 'admin_user_id is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Buscar roles do usuário
    const { data: roles, error: roleError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', admin_user_id);

    if (roleError) {
      logError('admin-import-integrantes', roleError, { admin_user_id });
      return new Response(
        JSON.stringify({ error: 'Erro ao verificar permissões' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userRoles = roles?.map((r: any) => r.role) || [];
    const isSystemAdmin = userRoles.includes('admin');

    // Validar acesso via matriz de permissões da tela associada
    const ROTA_OPERACAO = '/gestao-adm-integrantes-atualizacao';
    
    const { data: screen } = await supabase
      .from('system_screens')
      .select('id')
      .eq('rota', ROTA_OPERACAO)
      .eq('ativo', true)
      .single();

    if (screen) {
      // Buscar permissões da tela
      const { data: permissions } = await supabase
        .from('screen_permissions')
        .select('role')
        .eq('screen_id', screen.id);
      
      const allowedRoles = permissions?.map((p: any) => p.role) || [];
      const hasAccess = userRoles.some((role: string) => allowedRoles.includes(role));
      
      if (!hasAccess) {
        console.warn('[admin-import-integrantes] Acesso negado - usuário sem permissão na tela', {
          userRoles, allowedRoles, rota: ROTA_OPERACAO
        });
        return new Response(
          JSON.stringify({ error: 'Acesso negado - sem permissão para esta operação' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      console.log('[admin-import-integrantes] Acesso validado via matriz de permissões', {
        userRoles, allowedRoles, isSystemAdmin
      });
    } else {
      // Tela não cadastrada = fallback para admin only
      if (!isSystemAdmin) {
        console.warn('[admin-import-integrantes] Tela não cadastrada e usuário não é admin:', admin_user_id);
        return new Response(
          JSON.stringify({ error: 'Acesso negado - tela não configurada' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      console.log('[admin-import-integrantes] Tela não cadastrada, permitindo acesso de admin');
    }

    console.log('[admin-import-integrantes] Usuário validado:', { isSystemAdmin, userRoles });

    // ==========================================
    // FILTRO POR ESCOPO (Grau V/VI)
    // ==========================================
    let novosFiltrados = novos;
    let atualizadosFiltrados = atualizados;
    let reativadosFiltrados = reativados;
    let removidosFiltrados = removidos;
    let promovidosFiltrados = promovidos;
    let afastadosIgnoradosFiltrados = afastados_ignorados;
    let transferenciasFiltradas = transferencias_internas;
    const ignoradosPorEscopo: string[] = [];

    if (escopo.tipo !== 'comando') {
      // Para registros já existentes: lookup por registro_id em integrantes_portal
      const allRegistroIds = new Set<number>();
      atualizados?.forEach((a: any) => a.registro_id && allRegistroIds.add(a.registro_id));
      removidos?.forEach((r: any) => r.registro_id && allRegistroIds.add(r.registro_id));
      promovidos?.forEach((p: any) => p.registro_id && allRegistroIds.add(p.registro_id));
      afastados_ignorados?.forEach((a: any) => a.registro_id && allRegistroIds.add(a.registro_id));
      transferencias_internas?.forEach((t: any) => t.registro_id && allRegistroIds.add(t.registro_id));

      const mapaHierarquia = new Map<number, { divisao_id: string | null; regional_id: string | null }>();
      if (allRegistroIds.size > 0) {
        const ids = Array.from(allRegistroIds);
        for (let inicio = 0; inicio < ids.length; inicio += 200) {
          const { data: hierarquias, error } = await supabase
            .from('integrantes_portal')
            .select('registro_id, divisao_id, regional_id')
            .in('registro_id', ids.slice(inicio, inicio + 200));
          if (error) throw error;
          (hierarquias || []).forEach(h => mapaHierarquia.set(h.registro_id, {
            divisao_id: h.divisao_id, regional_id: h.regional_id
          }));
        }
      }

      const dentroDoEscopo = (registroId: number): boolean => {
        const h = mapaHierarquia.get(registroId);
        if (!h) return false;
        return escopo.tipo === 'divisao'
          ? h.divisao_id === escopo.divisao_id
          : h.regional_id === escopo.regional_id;
      };

      // Para "novos": resolver via texto (não estão no portal ainda)
      const dentroDoEscopoPorTexto = async (divisao_texto: string, regional_texto: string): Promise<boolean> => {
        const hier = await buscarIdsHierarquia(supabase, divisao_texto, regional_texto);
        if (escopo.tipo === 'divisao') return hier.divisao_id === escopo.divisao_id;
        return hier.regional_id === escopo.regional_id;
      };

      // Filtrar novos (resolução assíncrona)
      if (novos && novos.length > 0) {
        const filtrados: typeof novos = [];
        for (const n of novos) {
          if (await dentroDoEscopoPorTexto(n.divisao_texto, n.regional_texto)) {
            filtrados.push(n);
          } else {
            ignoradosPorEscopo.push(`Novo: ${n.nome_colete} (${n.registro_id})`);
          }
        }
        novosFiltrados = filtrados;
      }

      if (atualizados) {
        atualizadosFiltrados = [];
        for (const a of atualizados) {
          const destino = a.divisao_texto
            ? await buscarIdsHierarquia(supabase, a.divisao_texto, a.regional_texto)
            : undefined;
          const ok = podeAtualizarIntegrante(escopo, mapaHierarquia.get(a.registro_id), destino);
          if (ok) atualizadosFiltrados.push(a);
          else ignoradosPorEscopo.push(`Atualizado: ${a.nome_colete || a.registro_id}`);
        }
      }
      removidosFiltrados = removidos?.filter((r: any) => {
        const ok = dentroDoEscopo(r.registro_id);
        if (!ok) ignoradosPorEscopo.push(`Removido: ${r.nome_colete}`);
        return ok;
      });
      promovidosFiltrados = promovidos?.filter((p: any) => {
        const ok = dentroDoEscopo(p.registro_id);
        if (!ok) ignoradosPorEscopo.push(`Promovido: ${p.nome_colete}`);
        return ok;
      });
      afastadosIgnoradosFiltrados = afastados_ignorados?.filter((a: any) => {
        const ok = dentroDoEscopo(a.registro_id);
        if (!ok) ignoradosPorEscopo.push(`Afastado: ${a.nome_colete}`);
        return ok;
      });
      // Reativados: escopo pela hierarquia informada na carga (nova divisão/regional)
      if (reativados && reativados.length > 0) {
        const filtradosReat: any[] = [];
        for (const r of reativados) {
          if (await dentroDoEscopoPorTexto(r.divisao_texto, r.regional_texto)) {
            filtradosReat.push(r);
          } else {
            ignoradosPorEscopo.push(`Retorno: ${r.nome_colete} (${r.registro_id})`);
          }
        }
        reativadosFiltrados = filtradosReat;
      }

      if (transferencias_internas) {
        transferenciasFiltradas = [];
        for (const t of transferencias_internas) {
          let destino: HierarquiaIds | undefined;
          if (t.nova_divisao_id) {
            const { data: divisao, error } = await supabase.from('divisoes')
              .select('id,regional_id').eq('id', t.nova_divisao_id).maybeSingle();
            if (error) throw error;
            if (divisao && (!t.nova_regional_id || t.nova_regional_id === divisao.regional_id)) {
              destino = { divisao_id: divisao.id, regional_id: divisao.regional_id };
            }
          } else if (t.nova_regional_id) {
            const { data: regional, error } = await supabase.from('regionais')
              .select('id').eq('id', t.nova_regional_id).maybeSingle();
            if (error) throw error;
            if (regional) destino = { divisao_id: null, regional_id: regional.id };
          }
          const ok = podeAtualizarIntegrante(escopo, mapaHierarquia.get(t.registro_id), destino);
          if (ok) transferenciasFiltradas.push(t);
          else ignoradosPorEscopo.push(`Transferência: ${t.nome_colete}`);
        }
      }

      console.log(`[admin-import-integrantes] Escopo aplicado: ${ignoradosPorEscopo.length} registros ignorados fora do escopo`);
    }

    // Reatribuir aos nomes originais para o restante da função funcionar sem mudanças
    novos = novosFiltrados;
    atualizados = atualizadosFiltrados;
    reativados = reativadosFiltrados;
    removidos = removidosFiltrados;
    promovidos = promovidosFiltrados;
    afastados_ignorados = afastadosIgnoradosFiltrados;
    transferencias_internas = transferenciasFiltradas;

    // Validate every identity before any write, including previews from older clients.
    const alteracoesIdentidade = [
      ...(atualizados || []), ...(reativados || []),
      ...(transferencias_internas || []).map(t => ({ id: t.integrante_id, registro_id: t.registro_id })),
    ];
    for (let inicio = 0; inicio < alteracoesIdentidade.length; inicio += 200) {
      const grupo = alteracoesIdentidade.slice(inicio, inicio + 200);
      const { data: existentes, error: identidadeError } = await supabase
        .from('integrantes_portal').select('id,registro_id')
        .in('id', grupo.map(item => item.id));
      if (identidadeError) throw identidadeError;
      const registros = new Map((existentes || []).map(item => [item.id, item.registro_id]));
      if (grupo.some(item => !mesmoRegistroIntegrante(registros.get(item.id), item.registro_id))) {
        return new Response(JSON.stringify({ error: 'IDs diferentes não são a mesma pessoa. Reprocesse os arquivos; nenhuma alteração foi gravada.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
    }

    let insertedCount = 0;
    let updatedCount = 0;
    let inativadosCount = 0;
    const deltasPendentes: any[] = [];
    // Integrantes cujo texto de divisão não encontrou divisão cadastrada
    const semDivisao: Array<{ registro_id: number | null; nome_colete: string; divisao_texto: string | null; regional_texto: string | null; tipo: string }> = [];
    const registrarSemDivisao = (item: any, divisaoId: string | null, tipo: string) => {
      const texto = (item.divisao_texto || '').toUpperCase();
      if (!divisaoId && texto.includes('DIVISAO')) {
        semDivisao.push({
          registro_id: item.registro_id ?? null,
          nome_colete: item.nome_colete || '',
          divisao_texto: item.divisao_texto || null,
          regional_texto: item.regional_texto || null,
          tipo
        });
        console.log(`[SEM_DIVISAO] ${item.nome_colete} (${item.registro_id}) - divisão não encontrada: "${item.divisao_texto}"`);
      }
    };

    // Detectar novos ativos (também filtrar por escopo)
    let queryAtivos = supabase
      .from('integrantes_portal')
      .select('registro_id, divisao_id, regional_id')
      .eq('ativo', true);
    if (escopo.tipo === 'divisao' && escopo.divisao_id) {
      queryAtivos = queryAtivos.eq('divisao_id', escopo.divisao_id);
    } else if (escopo.tipo === 'regional' && escopo.regional_id) {
      queryAtivos = queryAtivos.eq('regional_id', escopo.regional_id);
    }
    const { data: ativosAtuais } = await queryAtivos;

    const registrosAtuais = new Set(ativosAtuais?.map(a => a.registro_id) || []);

    novos?.forEach(novo => {
      if (!registrosAtuais.has(novo.registro_id)) {
        console.log(`[DELTA] Novo ativo: ${novo.nome_colete} (${novo.registro_id})`);
        
        deltasPendentes.push({
          registro_id: novo.registro_id,
          nome_colete: novo.nome_colete,
          divisao_texto: normalizarDivisaoParaSalvar(novo.divisao_texto),
          tipo_delta: 'NOVO_ATIVOS',
          prioridade: 0,
          dados_adicionais: { 
            cargo: novo.cargo_grau_texto,
            data_entrada: novo.data_entrada
          }
        });
      }
    });

    // Upsert new integrantes (insert or update if registro_id exists)
    if (novos && novos.length > 0) {
      // Filter out any records with null/undefined registro_id
      const validNovos = novos.filter((item: any) => item.registro_id != null);
      
      console.log('[admin-import-integrantes] Total novos received:', novos.length);
      console.log('[admin-import-integrantes] Valid novos (non-null registro_id):', validNovos.length);
      
      // Deduplicate by registro_id (keep last occurrence)
      const seenIds = new Set();
      const uniqueNovos = [];
      const duplicates = [];
      
      for (const item of validNovos) {
        if (seenIds.has(item.registro_id)) {
          duplicates.push(item.registro_id);
        } else {
          seenIds.add(item.registro_id);
          uniqueNovos.push(item);
        }
      }
      
      if (duplicates.length > 0) {
        console.log('[admin-import-integrantes] Duplicate registro_ids found:', duplicates);
      }
      
      console.log('[admin-import-integrantes] Unique novos after dedup:', uniqueNovos.length);
      
      // Enriquecer com IDs de divisão e regional + NORMALIZAR TEXTOS
      console.log('[admin-import-integrantes] Enriquecendo registros com IDs de hierarquia e normalizando textos...');
      const novosEnriquecidos = [];
      
      for (const item of uniqueNovos) {
        // Validar cargo_grau_texto
        if (!item.cargo_grau_texto || item.cargo_grau_texto.trim() === '') {
          console.error('[admin-import-integrantes] ❌ Registro sem cargo_grau_texto:', {
            registro_id: item.registro_id,
            nome_colete: item.nome_colete,
            cargo_grau_texto: item.cargo_grau_texto,
            all_fields: Object.keys(item)
          });
        }
        
        // Buscar IDs de hierarquia baseado no texto da divisão e regional
        const hierarquia = await buscarIdsHierarquia(supabase, item.divisao_texto, item.regional_texto);
        registrarSemDivisao(item, hierarquia.divisao_id, 'novo');

        // NORMALIZAR TEXTOS ANTES DE SALVAR
        // DERIVAR cargo_nome e grau a partir de cargo_grau_texto
        const parsedCargo = parseCargoGrau(item.cargo_grau_texto);
        
        novosEnriquecidos.push({
          ...item,
          divisao_texto: normalizarDivisaoParaSalvar(item.divisao_texto),
          regional_texto: normalizarRegionalParaSalvar(item.regional_texto),
          comando_texto: normalizarComandoParaSalvar(item.comando_texto),
          divisao_id: hierarquia.divisao_id,
          regional_id: hierarquia.regional_id,
          cargo_nome: parsedCargo.cargo_nome || item.cargo_nome || null,
          grau: parsedCargo.grau || item.grau || null
        });
      }
      
      console.log('[admin-import-integrantes] Registros enriquecidos e normalizados:', novosEnriquecidos.length);
      
      const { error: upsertError } = await supabase
        .from('integrantes_portal')
        .upsert(novosEnriquecidos, { 
          onConflict: 'registro_id',
          ignoreDuplicates: false 
        });

      if (upsertError) {
        logError('admin-import-integrantes', upsertError, { count: novosEnriquecidos.length });
        return new Response(
          JSON.stringify({ error: handleDatabaseError(upsertError) }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      insertedCount = novosEnriquecidos.length;
    }

    // ==========================================
    // REATIVAÇÕES (ex-integrantes que retornaram)
    // ==========================================
    let reativadosCount = 0;
    if (reativados && reativados.length > 0) {
      console.log('[admin-import-integrantes] Processando reativações:', reativados.length);

      for (const r of reativados as any[]) {
        try {
          const hierarquia = await buscarIdsHierarquia(supabase, r.divisao_texto, r.regional_texto);
          registrarSemDivisao(r, hierarquia.divisao_id, 'reativado');
          const parsedCargo = parseCargoGrau(r.cargo_grau_texto || '');

          const { data: antes } = await supabase
            .from('integrantes_portal')
            .select('*')
            .eq('id', r.id)
            .maybeSingle();

          const { error: reativarError } = await supabase
            .from('integrantes_portal')
            .update({
              nome_colete: r.nome_colete,
              comando_texto: normalizarComandoParaSalvar(r.comando_texto),
              regional_texto: normalizarRegionalParaSalvar(r.regional_texto),
              divisao_texto: normalizarDivisaoParaSalvar(r.divisao_texto),
              divisao_id: hierarquia.divisao_id,
              regional_id: hierarquia.regional_id,
              cargo_grau_texto: r.cargo_grau_texto,
              cargo_nome: parsedCargo.cargo_nome || null,
              grau: parsedCargo.grau || null,
              cargo_estagio: r.cargo_estagio || null,
              sgt_armas: r.sgt_armas || false,
              caveira: r.caveira || false,
              caveira_suplente: r.caveira_suplente || false,
              batedor: r.batedor || false,
              ...(typeof r.socorrista === 'boolean' ? { socorrista: r.socorrista } : {}),
              ursinho: r.ursinho || false,
              lobo: r.lobo || false,
              tem_moto: r.tem_moto || false,
              tem_carro: r.tem_carro || false,
              data_entrada: r.data_entrada || null,
              // Limpar inativação para o trigger reativar o integrante
              motivo_inativacao: null,
              data_inativacao: null,
              
              ativo: true
            })
            .eq('id', r.id)
            .eq('registro_id', r.registro_id);

          if (reativarError) {
            console.error('[admin-import-integrantes] Erro ao reativar:', r.nome_colete, reativarError);
            continue;
          }

          reativadosCount++;

          await supabase.from('integrantes_historico').insert({
            integrante_id: r.id,
            acao: 'REATIVACAO_CARGA',
            dados_anteriores: antes || { ativo: false, motivo_inativacao: r.motivo_anterior },
            dados_novos: {
              ativo: true,
              registro_id: r.registro_id,
              divisao_texto: r.divisao_texto,
              cargo_grau_texto: r.cargo_grau_texto
            },
            observacao: `Retorno de ex-integrante detectado na carga (match por ${r.match_por}${
              r.registro_id_anterior && r.registro_id_anterior !== r.registro_id
                ? `, ID ${r.registro_id_anterior} → ${r.registro_id}`
                : ''
            }). Motivo anterior: ${r.motivo_anterior || 'não informado'}`,
            alterado_por: admin_user_id
          });

          console.log('[admin-import-integrantes] ♻️ Reativado:', r.nome_colete, r.registro_id);
        } catch (e) {
          console.error('[admin-import-integrantes] Falha na reativação:', r?.nome_colete, e);
        }
      }
    }



    // Update existing integrantes and save old data for comparison
    const dadosAntigos = new Map();
    
    if (atualizados && atualizados.length > 0) {
      console.log('[admin-import-integrantes] Updating atualizados:', atualizados.length);
      
      for (const update of atualizados) {
        const { id, registro_id, ...updateData } = update;
        
        // Fetch old data before updating
        const { data: oldData } = await supabase
          .from('integrantes_portal')
          .select('*')
          .eq('id', id)
          .single();
        
        if (oldData) {
          dadosAntigos.set(id, oldData);
        }
        
        // Enriquecer com IDs de hierarquia + NORMALIZAR TEXTOS se houver divisao_texto
        let updateDataEnriquecido = { ...updateData };
        
        // NORMALIZAR TEXTOS ANTES DE SALVAR
        if (updateData.divisao_texto) {
          updateDataEnriquecido.divisao_texto = normalizarDivisaoParaSalvar(updateData.divisao_texto);
        }
        if (updateData.regional_texto) {
          updateDataEnriquecido.regional_texto = normalizarRegionalParaSalvar(updateData.regional_texto);
        }
        if (updateData.comando_texto) {
          updateDataEnriquecido.comando_texto = normalizarComandoParaSalvar(updateData.comando_texto);
        }
        
        // DERIVAR cargo_nome e grau a partir de cargo_grau_texto
        if (updateData.cargo_grau_texto) {
          const parsedCargo = parseCargoGrau(updateData.cargo_grau_texto);
          updateDataEnriquecido.cargo_nome = parsedCargo.cargo_nome || null;
          updateDataEnriquecido.grau = parsedCargo.grau || null;
        }
        
        // Buscar IDs de hierarquia
        if (updateData.divisao_texto) {
          const hierarquia = await buscarIdsHierarquia(supabase, updateData.divisao_texto, updateData.regional_texto);
          registrarSemDivisao(updateData, hierarquia.divisao_id, 'atualizado');
          updateDataEnriquecido.divisao_id = hierarquia.divisao_id;
          updateDataEnriquecido.regional_id = hierarquia.regional_id;
          
          // Log se houver mudança de regional
          if (oldData && oldData.regional_id !== hierarquia.regional_id) {
            console.log(`[MUDANÇA_REGIONAL] ${updateData.nome_colete || oldData.nome_colete}: ${oldData.regional_id} -> ${hierarquia.regional_id}`);
          }
        }
        
        const { error: updateError } = await supabase
          .from('integrantes_portal')
          .update(updateDataEnriquecido)
          .eq('id', id)
          .eq('registro_id', registro_id);

        if (updateError) {
          logError('admin-import-integrantes', updateError, { id });
          return new Response(
            JSON.stringify({ error: handleDatabaseError(updateError) }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // SEMPRE sincronizar profile vinculado com regional_id e divisao_id
        if (oldData?.profile_id && (updateDataEnriquecido.regional_id || updateDataEnriquecido.divisao_id)) {
          const profileUpdate: Record<string, unknown> = { updated_at: new Date().toISOString() };
          
          if (updateDataEnriquecido.regional_id) {
            profileUpdate.regional_id = updateDataEnriquecido.regional_id;
          }
          if (updateDataEnriquecido.divisao_id) {
            profileUpdate.divisao_id = updateDataEnriquecido.divisao_id;
          }
          
          const { error: profileUpdateError } = await supabase
            .from('profiles')
            .update(profileUpdate)
            .eq('id', oldData.profile_id);
          
          if (profileUpdateError) {
            console.error('[admin-import-integrantes] Erro ao sincronizar profile:', profileUpdateError);
          } else {
            console.log(`[PROFILE_SYNC] ${oldData.profile_id} -> regional_id=${profileUpdate.regional_id}, divisao_id=${profileUpdate.divisao_id}`);
          }
        }

        updatedCount++;
      }
    }

    // Process removals (inactivations) - ONLY for motivos that should inactivate
    if (removidos && removidos.length > 0) {
      for (const removido of removidos) {
        const { error: inactivateError } = await supabase
          .from('integrantes_portal')
          .update({
            ativo: false,
            motivo_inativacao: removido.motivo_inativacao,
            data_inativacao: new Date().toISOString(),
            observacoes: removido.observacao_inativacao || null
          })
          .eq('id', removido.integrante_id);

        if (inactivateError) {
          console.error('[admin-import-integrantes] Error inactivating:', inactivateError);
        } else {
          inativadosCount++;
          
          // Log to history
          await supabase.from('integrantes_historico').insert({
            integrante_id: removido.integrante_id,
            acao: 'inativacao',
            dados_anteriores: { ativo: true },
            dados_novos: { 
              ativo: false,
              motivo_inativacao: removido.motivo_inativacao 
            },
            observacao: removido.observacao_inativacao,
            alterado_por: admin_user_id
          });
        }
      }
    }

    // Process PROMOTIONS (Grau IV) - Update integrante, DON'T inactivate
    let promovidosCount = 0;
    if (promovidos && promovidos.length > 0) {
      console.log(`[admin-import-integrantes] Processando ${promovidos.length} promoções para Grau IV...`);
      
      for (const promovido of promovidos) {
        // Buscar dados atuais para histórico
        const { data: dadosAtuais } = await supabase
          .from('integrantes_portal')
          .select('*')
          .eq('id', promovido.integrante_id)
          .single();
        
        // Determinar nova regional_id
        let novaRegionalId = promovido.nova_regional_id;
        
        // Se for "comando_nacional", precisa encontrar ou criar a estrutura
        if (promovido.nova_regional_id === 'comando_nacional') {
          // Buscar regional "COMANDO NACIONAL" ou similar
          const { data: comandoNacional } = await supabase
            .from('regionais')
            .select('id')
            .ilike('nome', '%COMANDO%NACIONAL%')
            .maybeSingle();
          
          novaRegionalId = comandoNacional?.id || null;
        }
        
        // Determinar se é comando nacional (usar "CMD" para ambos)
        const isComandoNacional = promovido.nova_regional_id === 'comando_nacional' 
          || promovido.nova_regional === 'CMD';
        
        const regionalTexto = isComandoNacional ? 'CMD' : (promovido.nova_regional || 'COMANDO');
        const divisaoTexto = isComandoNacional ? 'CMD' : 'COMANDO';
        
        // Atualizar integrante para Grau IV
        const { error: updateError } = await supabase
          .from('integrantes_portal')
          .update({
            grau: 'IV',
            cargo_nome: promovido.novo_cargo_nome,
            cargo_grau_texto: `${promovido.novo_cargo_nome} (Grau IV)`,
            regional_texto: regionalTexto,
            regional_id: novaRegionalId,
            divisao_texto: divisaoTexto,
            divisao_id: null,
            // NÃO mudar ativo - permanece true
            updated_at: new Date().toISOString()
          })
          .eq('id', promovido.integrante_id);
        
        if (updateError) {
          console.error('[admin-import-integrantes] Error promoting:', updateError);
        } else {
          promovidosCount++;
          
          // Log to history
          await supabase.from('integrantes_historico').insert({
            integrante_id: promovido.integrante_id,
            acao: 'promocao_grau4',
            dados_anteriores: dadosAtuais ? {
              cargo_grau_texto: dadosAtuais.cargo_grau_texto,
              grau: dadosAtuais.grau,
              regional_texto: dadosAtuais.regional_texto,
              divisao_texto: dadosAtuais.divisao_texto
            } : null,
            dados_novos: {
              cargo_nome: promovido.novo_cargo_nome,
              grau: 'IV',
              regional_texto: regionalTexto,
              divisao_texto: divisaoTexto
            },
            observacao: promovido.observacao || 'Promoção para Grau IV via carga',
            alterado_por: admin_user_id
          });
          
          // Criar pendência para ajuste de roles (se houver profile vinculado)
          if (dadosAtuais?.profile_id) {
            await supabase.from('pendencias_ajuste_roles').insert({
              integrante_id: promovido.integrante_id,
              integrante_nome_colete: promovido.nome_colete,
              integrante_registro_id: promovido.registro_id,
              integrante_divisao_texto: dadosAtuais.divisao_texto,
              profile_id: dadosAtuais.profile_id,
              cargo_anterior: dadosAtuais.cargo_grau_texto,
              cargo_novo: promovido.novo_cargo_nome,
              grau_anterior: dadosAtuais.grau,
              grau_novo: 'IV',
              justificativa: `Promoção para ${promovido.novo_cargo_nome} (Grau IV)`,
              alterado_por: admin_user_id,
              status: 'pendente',
              tipo_pendencia: 'promocao_grau4',
              dados_adicionais: {
                nova_regional: promovido.nova_regional,
                via_carga: true
              }
            });
            
            console.log(`[admin-import-integrantes] Pendência de role criada para promoção: ${promovido.nome_colete}`);
          }
        }
      }
    }

    // Process AFASTADOS (ignored) - Just log, DON'T inactivate
    let afastadosIgnoradosCount = 0;
    if (afastados_ignorados && afastados_ignorados.length > 0) {
      console.log(`[admin-import-integrantes] Processando ${afastados_ignorados.length} afastados (serão mantidos ativos)...`);
      
      for (const afastado of afastados_ignorados) {
        // Log to history
        await supabase.from('integrantes_historico').insert({
          integrante_id: afastado.integrante_id,
          acao: 'ignorado_carga_afastado',
          dados_anteriores: null,
          dados_novos: { mantido_ativo: true },
          observacao: afastado.observacao || 'Integrante afastado - mantido ativo na carga',
          alterado_por: admin_user_id
        });
        
        afastadosIgnoradosCount++;
        console.log(`[admin-import-integrantes] Afastado ignorado (mantido ativo): ${afastado.nome_colete}`);
      }
    }

    // ==========================================
    // ENCERRAR AFASTAMENTOS de quem voltou a aparecer como ATIVO na carga
    // ==========================================
    let afastamentosEncerradosCount = 0;
    try {
      const idsAtivosNaCarga = new Set<number>();
      (novos || []).forEach((n: any) => n.registro_id != null && idsAtivosNaCarga.add(Number(n.registro_id)));
      (atualizados || []).forEach((a: any) => a.registro_id != null && idsAtivosNaCarga.add(Number(a.registro_id)));
      (reativados || []).forEach((r: any) => r.registro_id != null && idsAtivosNaCarga.add(Number(r.registro_id)));

      // Não encerrar afastamentos de quem continua listado como afastado nesta carga
      (afastados_ignorados || []).forEach((a: any) => a.registro_id != null && idsAtivosNaCarga.delete(Number(a.registro_id)));

      if (idsAtivosNaCarga.size > 0) {
        const { data: afastamentosAtivos } = await supabase
          .from('integrantes_afastados')
          .select('id, registro_id, nome_colete, tipo_afastamento')
          .eq('ativo', true)
          .in('registro_id', Array.from(idsAtivosNaCarga));

        for (const af of afastamentosAtivos || []) {
          const { error: baixaError } = await supabase
            .from('integrantes_afastados')
            .update({
              ativo: false,
              data_retorno_efetivo: new Date().toISOString().split('T')[0],
              motivo_baixa: 'retorno_detectado_carga',
              observacoes_baixa: 'Integrante voltou a constar como ativo na carga de integrantes'
            })
            .eq('id', af.id);

          if (baixaError) {
            console.error('[admin-import-integrantes] Erro ao encerrar afastamento:', af.nome_colete, baixaError);
            continue;
          }

          afastamentosEncerradosCount++;
          console.log(`[admin-import-integrantes] ✅ Afastamento encerrado (retorno na carga): ${af.nome_colete} (${af.registro_id})`);

          const { data: integrante } = await supabase
            .from('integrantes_portal')
            .select('id')
            .eq('registro_id', af.registro_id)
            .maybeSingle();

          if (integrante?.id) {
            await supabase.from('integrantes_historico').insert({
              integrante_id: integrante.id,
              acao: 'RETORNO_AFASTAMENTO_CARGA',
              dados_anteriores: { afastado: true, tipo_afastamento: af.tipo_afastamento },
              dados_novos: { afastado: false },
              observacao: 'Afastamento encerrado automaticamente: integrante consta como ativo na carga de integrantes',
              alterado_por: admin_user_id
            });
          }
        }
      }
    } catch (e) {
      console.error('[admin-import-integrantes] Falha ao encerrar afastamentos pela carga:', e);
    }



    // Process TRANSFERENCIAS INTERNAS - Update regional/divisao, DON'T inactivate
    let transferenciasInternasCount = 0;
    if (transferencias_internas && transferencias_internas.length > 0) {
      console.log(`[admin-import-integrantes] Processando ${transferencias_internas.length} transferências internas...`);
      
      for (const transferencia of transferencias_internas) {
        // Buscar dados atuais
        const { data: dadosAtuais } = await supabase
          .from('integrantes_portal')
          .select('*')
          .eq('id', transferencia.integrante_id)
          .single();
        
        // Atualizar regional e divisão
        const updateData: any = {
          updated_at: new Date().toISOString()
        };
        
        if (transferencia.nova_regional_id) {
          updateData.regional_id = transferencia.nova_regional_id;
        }
        if (transferencia.nova_regional_texto) {
          updateData.regional_texto = normalizarRegionalParaSalvar(transferencia.nova_regional_texto);
        }
        if (transferencia.nova_divisao_id) {
          updateData.divisao_id = transferencia.nova_divisao_id;
        }
        if (transferencia.nova_divisao_texto) {
          updateData.divisao_texto = normalizarDivisaoParaSalvar(transferencia.nova_divisao_texto);
        }
        
        const { error: updateError } = await supabase
          .from('integrantes_portal')
          .update(updateData)
          .eq('id', transferencia.integrante_id)
          .eq('registro_id', transferencia.registro_id);
        
        if (updateError) {
          console.error('[admin-import-integrantes] Error updating transfer:', updateError);
        } else {
          transferenciasInternasCount++;
          
          // Log to history
          await supabase.from('integrantes_historico').insert({
            integrante_id: transferencia.integrante_id,
            acao: 'transferencia_interna',
            dados_anteriores: dadosAtuais ? {
              regional_id: dadosAtuais.regional_id,
              regional_texto: dadosAtuais.regional_texto,
              divisao_id: dadosAtuais.divisao_id,
              divisao_texto: dadosAtuais.divisao_texto
            } : null,
            dados_novos: {
              regional_id: transferencia.nova_regional_id,
              regional_texto: transferencia.nova_regional_texto,
              divisao_id: transferencia.nova_divisao_id,
              divisao_texto: transferencia.nova_divisao_texto
            },
            observacao: transferencia.observacao || 'Transferência interna efetivada via carga',
            alterado_por: admin_user_id
          });
          
          console.log(`[admin-import-integrantes] Transferência interna: ${transferencia.nome_colete} -> ${transferencia.nova_divisao_texto || transferencia.nova_regional_texto}`);
        }
      }
    }

    console.log('[admin-import-integrantes] Success - Inserted:', insertedCount, 'Updated:', updatedCount, 'Inativados:', inativadosCount, 'Promovidos:', promovidosCount, 'Afastados ignorados:', afastadosIgnoradosCount, 'Transferências:', transferenciasInternasCount);

    // Atribuir roles automaticamente aos integrantes novos e atualizados
    const integrantesParaAtribuirRoles = [
      ...(novos || []).map(n => ({ registro_id: n.registro_id, cargo_grau_texto: n.cargo_grau_texto })),
      ...(atualizados || []).map(a => ({ registro_id: a.registro_id, cargo_grau_texto: a.cargo_grau_texto }))
    ];

    // Função auxiliar para determinar roles baseado no grau e cargo
    function determinarRolesDoIntegrante(cargoGrauTexto: string): string[] | null {
      if (!cargoGrauTexto) return [];
      
      const texto = cargoGrauTexto.toLowerCase();
      
      // Graus I, II, III, IV (Comando) - NÃO ALTERAR ROLES
      if (texto.includes('grau i ') || texto.includes('grau ii') || 
          texto.includes('grau iii') || texto.includes('grau iv') ||
          texto.match(/grau\s+i[^vx]/i) || texto.endsWith('grau i')) {
        return null; // null = não mexer nas roles
      }
      
      // Grau V - Regional
      if (texto.includes('grau v') && !texto.includes('grau vi')) {
        if (texto.includes('diretor')) {
          return ['diretor_regional'];
        }
        return ['regional'];
      }
      
      // Grau VI - Divisão
      if (texto.includes('grau vi') && !texto.includes('grau vii')) {
        if (texto.includes('diretor') || texto.includes('sub diretor') || texto.includes('sub-diretor') || texto.includes('subdiretor')) {
          return ['diretor_divisao'];
        }
        if (texto.includes('social')) {
          return ['social_divisao'];
        }
        if (texto.includes('adm')) {
          return ['adm_divisao'];
        }
        // Fallback para Grau VI sem cargo específico
        return ['moderator'];
      }
      
      // Graus VII, VIII, IX, X - Remover roles especiais
      if (texto.includes('grau vii') || texto.includes('grau viii') || 
          texto.includes('grau ix') || texto.includes('grau x')) {
        return []; // Array vazio = remover roles especiais
      }
      
      return [];
    }

    // Função auxiliar para determinar roles baseado no grau do cargo (tabela cargos)
    function determinarRolesDoCargo(cargoGrau: string, cargoNome: string): string[] {
      const grauUpper = (cargoGrau || '').toUpperCase().trim();
      const nomeLower = (cargoNome || '').toLowerCase();
      
      // Graus I-IV: comando
      if (['I', 'II', 'III', 'IV'].includes(grauUpper)) {
        return ['comando'];
      }
      
      // Grau V
      if (grauUpper === 'V') {
        if (nomeLower.includes('diretor')) return ['diretor_regional'];
        if (nomeLower.includes('adm')) return ['adm_regional'];
        return ['regional'];
      }
      
      // Grau VI
      if (grauUpper === 'VI') {
        if (nomeLower.includes('diretor') || nomeLower.includes('sub diretor') || 
            nomeLower.includes('sub-diretor') || nomeLower.includes('subdiretor')) {
          return ['diretor_divisao'];
        }
        if (nomeLower.includes('social')) return ['social_divisao'];
        if (nomeLower.includes('adm')) return ['adm_divisao'];
        return ['moderator'];
      }
      
      return [];
    }

    // Roles que podem ser gerenciadas automaticamente (não mexer em admin, user, app.authenticated, etc)
    const rolesGerenciadas = ['regional', 'diretor_regional', 'diretor_divisao', 'social_divisao', 'adm_divisao', 'moderator', 'adm_regional', 'comando'];

    for (const integrante of integrantesParaAtribuirRoles) {
      try {
        // Buscar profile_id e cargo pelo registro_id
        const { data: integranteData } = await supabase
          .from('integrantes_portal')
          .select('id, profile_id, cargo_grau_texto, grau, cargo_nome, cargo_treinamento_id, cargo_estagio_id')
          .eq('registro_id', integrante.registro_id)
          .single();
        
        if (!integranteData?.profile_id) continue;
        
        const rolesCorretas = determinarRolesDoIntegrante(integranteData.cargo_grau_texto);
        
        // null = Comando (I-IV), não mexer nas roles
        if (rolesCorretas === null) {
          console.log(`[admin-import-integrantes] Role: ${integrante.registro_id} - Grau ${integranteData.grau || 'CMD'} - mantendo roles atuais`);
          continue;
        }
        
        // ========================================================================
        // VERIFICAR TREINAMENTOS E ESTÁGIOS ATIVOS para roles adicionais
        // ========================================================================
        const rolesExtras: string[] = [];
        
        // Verificar treinamento ativo
        if (integranteData.cargo_treinamento_id) {
          const { data: treinamentoAtivo } = await supabase
            .from('solicitacoes_treinamento')
            .select('id, cargo_treinamento_id')
            .eq('integrante_id', integranteData.id)
            .eq('status', 'Em Treinamento')
            .maybeSingle();
          
          if (treinamentoAtivo) {
            // Buscar dados do cargo de treinamento
            const { data: cargoTreinamento } = await supabase
              .from('cargos')
              .select('grau, nome')
              .eq('id', integranteData.cargo_treinamento_id)
              .single();
            
            if (cargoTreinamento) {
              const rolesTreinamento = determinarRolesDoCargo(cargoTreinamento.grau, cargoTreinamento.nome);
              rolesExtras.push(...rolesTreinamento);
              console.log(`[admin-import-integrantes] Role extra (treinamento): ${integrante.registro_id} - ${cargoTreinamento.nome} -> ${rolesTreinamento.join(', ')}`);
            }
          }
        }
        
        // Verificar estágio ativo
        if (integranteData.cargo_estagio_id) {
          const { data: estagioAtivo } = await supabase
            .from('solicitacoes_estagio')
            .select('id, cargo_estagio_id')
            .eq('integrante_id', integranteData.id)
            .eq('status', 'Em Estagio')
            .maybeSingle();
          
          if (estagioAtivo) {
            // Buscar dados do cargo de estágio
            const { data: cargoEstagio } = await supabase
              .from('cargos')
              .select('grau, nome')
              .eq('id', integranteData.cargo_estagio_id)
              .single();
            
            if (cargoEstagio) {
              const rolesEstagio = determinarRolesDoCargo(cargoEstagio.grau, cargoEstagio.nome);
              rolesExtras.push(...rolesEstagio);
              console.log(`[admin-import-integrantes] Role extra (estágio): ${integrante.registro_id} - ${cargoEstagio.nome} -> ${rolesEstagio.join(', ')}`);
            }
          }
        }
        
        // Unir roles do cargo atual + roles extras de treinamento/estágio (sem duplicatas)
        const todasRoles = [...new Set([...rolesCorretas, ...rolesExtras])];
        
        // Remover apenas roles gerenciadas (mantendo admin, user, app.authenticated, presence.*)
        await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', integranteData.profile_id)
          .in('role', rolesGerenciadas);
        
        // Adicionar novas roles
        for (const role of todasRoles) {
          await supabase
            .from('user_roles')
            .upsert({ 
              user_id: integranteData.profile_id, 
              role: role 
            }, { 
              onConflict: 'user_id,role' 
            });
        }
        
        console.log(`[admin-import-integrantes] Role: ${integrante.registro_id} - ${integranteData.cargo_grau_texto} -> ${todasRoles.length > 0 ? todasRoles.join(', ') : 'sem roles especiais'}${rolesExtras.length > 0 ? ' (inclui treinamento/estágio)' : ''}`);
      } catch (roleError) {
        console.error('[admin-import-integrantes] Erro ao atribuir role:', roleError);
        // Não bloquear a importação por erro de role
      }
    }

    // Fetch all active integrantes to create snapshot
    const { data: integrantesAtivos, error: fetchError } = await supabase
      .from('integrantes_portal')
      .select('*')
      .eq('ativo', true);

    if (fetchError) {
      console.error('[admin-import-integrantes] Error fetching integrantes:', fetchError);
      return new Response(
        JSON.stringify({ error: 'Erro ao buscar integrantes', details: fetchError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate snapshot aggregated by division
    const divisoesMap = new Map<string, any>();
    
    for (const integrante of integrantesAtivos || []) {
      const divisaoKey = integrante.divisao_texto;
      
      if (!divisoesMap.has(divisaoKey)) {
        divisoesMap.set(divisaoKey, {
          divisao: divisaoKey,
          regional: integrante.regional_texto,
          comando: integrante.comando_texto,
          total: 0,
          vinculados: 0,
          nao_vinculados: 0
        });
      }
      
      const divisaoStats = divisoesMap.get(divisaoKey);
      divisaoStats.total++;
      
      if (integrante.vinculado) {
        divisaoStats.vinculados++;
      } else {
        divisaoStats.nao_vinculados++;
      }
    }

    const snapshot = {
      tipo: 'completo',
      integrantes: (integrantesAtivos || []).map(i => ({
        registro_id: i.registro_id,
        nome_colete: i.nome_colete,
        divisao_texto: i.divisao_texto,
        regional_texto: i.regional_texto,
        comando_texto: i.comando_texto,
        vinculado: i.vinculado || false,
        cargo_grau_texto: i.cargo_grau_texto
      })),
      divisoes: Array.from(divisoesMap.values()),
      sem_divisao: semDivisao,
      periodo: new Date().toISOString(),
      total_integrantes: integrantesAtivos?.length || 0
    };

    // Insert into cargas_historico
    const { data: cargaData, error: cargaError } = await supabase
      .from('cargas_historico')
      .insert({
        data_carga: new Date().toISOString(),
        total_integrantes: integrantesAtivos?.length || 0,
        dados_snapshot: snapshot,
        tipo_carga: 'integrantes',
        realizado_por: admin_user_id,
        observacoes: `Importação: ${insertedCount} novos, ${updatedCount} atualizados, ${inativadosCount} inativados`
      })
      .select('id, data_carga')
      .single();

    if (cargaError) {
      console.error('[admin-import-integrantes] Error inserting carga:', cargaError);
      return new Response(
        JSON.stringify({ error: 'Erro ao salvar histórico', details: cargaError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('[admin-import-integrantes] Carga saved:', cargaData?.id);

    // Save detailed updates to atualizacoes_carga
    if (atualizados && atualizados.length > 0) {
      // Create a map of registro_id -> integrante_id for correct ID mapping
      const registroToIdMap = new Map();
      
      for (const atualizado of atualizados) {
        const antigoIntegrante = dadosAntigos.get(atualizado.id);
        if (antigoIntegrante) {
          registroToIdMap.set(antigoIntegrante.registro_id, atualizado.id);
        }
      }

      const atualizacoesDetalhadas = [];

      for (const atualizado of atualizados) {
        const antigoIntegrante = dadosAntigos.get(atualizado.id);

        if (antigoIntegrante) {
          const mudancas = compararCampos(antigoIntegrante, atualizado);
          
          for (const mudanca of mudancas) {
            atualizacoesDetalhadas.push({
              carga_historico_id: cargaData.id,
              integrante_id: registroToIdMap.get(antigoIntegrante.registro_id) || atualizado.id,
              registro_id: atualizado.registro_id || antigoIntegrante.registro_id,
              nome_colete: atualizado.nome_colete || antigoIntegrante.nome_colete,
              campo_alterado: mudanca.campo,
              valor_anterior: mudanca.anterior,
              valor_novo: mudanca.novo
            });
          }
        }
      }

      if (atualizacoesDetalhadas.length > 0) {
        const { error: atualizacoesError } = await supabase
          .from('atualizacoes_carga')
          .insert(atualizacoesDetalhadas);

        if (atualizacoesError) {
          console.error('[admin-import-integrantes] Error saving atualizacoes:', atualizacoesError);
        } else {
          console.log('[admin-import-integrantes] Saved', atualizacoesDetalhadas.length, 'detailed updates');
        }
      }
    }

    // Salvar deltas detectados no banco (skip se chamado pela Gestão ADM)
    if (deltasPendentes.length > 0 && !skipDeltas) {
      console.log(`[admin-import-integrantes] Salvando ${deltasPendentes.length} deltas...`);
      
      // Buscar relações automáticas com SUMIU_AFASTADOS nas últimas 24h
      for (const delta of deltasPendentes) {
        if (delta.tipo_delta === 'NOVO_ATIVOS') {
          // Verificar se existe SUMIU_AFASTADOS com mesmo registro_id criado hoje
          const { data: sumiuAfastado } = await supabase
            .from('deltas_pendentes')
            .select('id')
            .eq('registro_id', delta.registro_id)
            .eq('tipo_delta', 'SUMIU_AFASTADOS')
            .eq('status', 'PENDENTE')
            .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
            .maybeSingle();
          
          if (sumiuAfastado) {
            console.log(`[RELACAO_DETECTADA] ${delta.nome_colete} retornou (sumiu afastados + apareceu ativos)`);
            
            // Marcar como RESOLVIDO
            await supabase
              .from('deltas_pendentes')
              .update({ 
                status: 'RESOLVIDO', 
                observacao_admin: 'Retorno detectado automaticamente',
                resolvido_por: 'system',
                resolvido_em: new Date().toISOString()
              })
              .eq('id', sumiuAfastado.id);
            
            // Não criar o delta NOVO_ATIVOS
            continue;
          }
        }
        
        // Criar delta normal
        await supabase
          .from('deltas_pendentes')
          .insert({
            ...delta,
            carga_id: cargaData.id,
            status: 'PENDENTE'
          });
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        insertedCount, 
        updatedCount,
inativadosCount,
        reativadosCount,
        promovidosCount,
        afastadosIgnoradosCount,
        afastamentosEncerradosCount,
        transferenciasInternasCount,
        ignoradosPorEscopo: ignoradosPorEscopo.length,
        ignoradosPorEscopoDetalhe: ignoradosPorEscopo.slice(0, 20),
        semDivisaoCount: semDivisao.length,
        semDivisao: semDivisao.slice(0, 100),
        escopo: { tipo: escopo.tipo, regional_id: escopo.regional_id, divisao_id: escopo.divisao_id },
        message: `${insertedCount} novos, ${updatedCount} atualizados, ${reativadosCount} retornos, ${inativadosCount} inativados, ${promovidosCount} promovidos, ${afastadosIgnoradosCount} afastados mantidos, ${afastamentosEncerradosCount} afastamentos encerrados, ${transferenciasInternasCount} transferências`,
        carga: {
          id: cargaData.id,
          data_carga: cargaData.data_carga,
          total_atualizados: updatedCount
        },
        deltasGerados: deltasPendentes.length,
        deltas: deltasPendentes.slice(0, 5)
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    if (error instanceof z.ZodError) {
      logError('admin-import-integrantes', 'Validation error', { errors: error.errors });
      return new Response(
        JSON.stringify({ error: 'Dados inválidos fornecidos' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    logError('admin-import-integrantes', error);
    return new Response(
      JSON.stringify({ error: 'Erro ao processar solicitação' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
