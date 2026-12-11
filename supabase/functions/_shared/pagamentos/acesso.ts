// Autenticação e escopo da Central de Pagamentos. A regra vem da matriz de
// permissões (/gestao-adm-pagamentos), da regional dona da conta do Mercado Pago
// (payment_config.regional_id) e do cargo de quem chama, lidos no servidor.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { nivelAcessoPagamentos, podeGerarPixReal } from './regras.ts';

export const ROTA_PAGAMENTOS = '/gestao-adm-pagamentos';

export const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

export function clienteServidor(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
}

export interface Sessao {
  user: { id: string; email: string | null };
  admin: SupabaseClient;
}

/** Valida o token de quem chamou. Devolve a sessão ou a resposta 401 pronta. */
export async function autenticar(req: Request): Promise<Sessao | Response> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Não autenticado' }, 401);
  const comoUsuario = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
  const { data: { user } } = await comoUsuario.auth.getUser();
  if (!user) return json({ error: 'Não autenticado' }, 401);
  return { user: { id: user.id, email: user.email ?? null }, admin: clienteServidor() };
}

export interface EscopoPagamentos {
  /** Pode ver a área de pagamentos (matriz + regional dona da conta). */
  permitido: boolean;
  /** Diretor Regional da regional dona da conta: configura e gera cobranças administrativas. */
  gestor: boolean;
  /** Pertence à regional dona da conta (pode pagar as próprias cobranças). */
  daRegional: boolean;
  /** Regional dona da conta do Mercado Pago — a única atendida pela integração. */
  regionalConta: string | null;
}

export async function escopoPagamentos(admin: SupabaseClient, userId: string): Promise<EscopoPagamentos> {
  const [{ data: temTela }, { data: ehDiretor }, { data: perfil }, { data: config }] = await Promise.all([
    admin.rpc('user_has_screen_permission', { _user_id: userId, _screen_route: ROTA_PAGAMENTOS }),
    admin.rpc('has_role', { _user_id: userId, _role: 'diretor_regional' }),
    admin.from('profiles').select('regional_id, profile_status').eq('id', userId).maybeSingle(),
    admin.from('payment_config').select('regional_id').eq('id', true).maybeSingle(),
  ]);
  const regionalConta = (config?.regional_id as string | null) ?? null;
  const regionalDoPerfil = (perfil?.regional_id as string | null) ?? null;
  const perfilAtivo = perfil?.profile_status === 'Ativo';
  const nivel = nivelAcessoPagamentos({
    temTela: temTela === true, perfilAtivo, regionalDoPerfil, regionalDaConta: regionalConta, diretorRegional: ehDiretor === true,
  });
  return {
    permitido: nivel.ver,
    gestor: nivel.gerenciar,
    daRegional: perfilAtivo && !!regionalConta && regionalDoPerfil === regionalConta,
    regionalConta,
  };
}

export function cobrancaNoEscopo(escopo: EscopoPagamentos, regionalDaCobranca: string | null): boolean {
  return escopo.permitido && !!escopo.regionalConta && escopo.regionalConta === regionalDaCobranca;
}

/**
 * Carrega a cobrança para quem pode usá-la. Toda cobrança é da regional dona da
 * conta. Gerar Pix: o próprio dono (da regional) ou o Diretor Regional.
 * Consultar: também quem tem a visão administrativa da regional.
 */
export async function carregarCobrancaAutorizada(sessao: Sessao, requestId: string, acao: 'gerar' | 'consultar') {
  const naoEncontrada = { resposta: json({ error: 'Cobrança não encontrada' }, 404) };
  const { data: cobranca, error } = await sessao.admin
    .from('payment_requests').select('*').eq('id', requestId).maybeSingle();
  if (error) throw error;
  if (!cobranca) return naoEncontrada;
  const escopo = await escopoPagamentos(sessao.admin, sessao.user.id);
  if (!escopo.regionalConta || cobranca.regional_id !== escopo.regionalConta) return naoEncontrada;
  const dono = cobranca.user_id === sessao.user.id && escopo.daRegional;
  const autorizado = acao === 'gerar' && cobranca.ambiente === 'producao'
    ? podeGerarPixReal({ gestor: escopo.gestor, dono, modulo: cobranca.modulo_origem })
    : dono || escopo.gestor || (acao === 'consultar' && escopo.permitido);
  if (!autorizado) return naoEncontrada;
  return { cobranca };
}

/** O que a tela precisa para mostrar uma cobrança Pix — nada além disso. */
export function visaoDaCobranca(cobranca: any, tentativa: any | null, extra: Record<string, unknown> = {}) {
  const pendente = cobranca.status === 'aguardando';
  return {
    request_id: cobranca.id,
    codigo: cobranca.codigo,
    descricao: cobranca.descricao,
    valor_centavos: cobranca.valor_centavos,
    ambiente: cobranca.ambiente,
    status: cobranca.status,
    confirmado_em: cobranca.confirmado_em,
    pix_copia_cola: pendente ? tentativa?.pix_copia_cola ?? null : null,
    qr_code_base64: pendente ? tentativa?.qr_code_base64 ?? null : null,
    expira_em: tentativa?.expira_em ?? null,
    ...extra,
  };
}
