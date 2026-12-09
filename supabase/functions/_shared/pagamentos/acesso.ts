// Autenticação e escopo da Central de Pagamentos. A regra vem da matriz de
// permissões (/gestao-adm-pagamentos) e da regional do perfil, lidas no servidor.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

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
  permitido: boolean;
  /** Administrador do sistema enxerga todas as regionais. */
  global: boolean;
  regionalId: string | null;
}

export async function escopoPagamentos(admin: SupabaseClient, userId: string): Promise<EscopoPagamentos> {
  const [{ data: temTela }, { data: ehAdmin }, { data: perfil }] = await Promise.all([
    admin.rpc('user_has_screen_permission', { _user_id: userId, _screen_route: ROTA_PAGAMENTOS }),
    admin.rpc('has_role', { _user_id: userId, _role: 'admin' }),
    admin.from('profiles').select('regional_id').eq('id', userId).maybeSingle(),
  ]);
  return {
    permitido: temTela === true,
    global: temTela === true && ehAdmin === true,
    regionalId: (perfil?.regional_id as string | null) ?? null,
  };
}

export function cobrancaNoEscopo(escopo: EscopoPagamentos, regionalDaCobranca: string | null): boolean {
  if (!escopo.permitido) return false;
  if (escopo.global) return true;
  return !!escopo.regionalId && escopo.regionalId === regionalDaCobranca;
}

/** Carrega a cobrança se quem chamou é o dono ou um administrador do escopo. */
export async function carregarCobrancaAutorizada(sessao: Sessao, requestId: string) {
  const { data: cobranca, error } = await sessao.admin
    .from('payment_requests').select('*').eq('id', requestId).maybeSingle();
  if (error) throw error;
  if (!cobranca) return { resposta: json({ error: 'Cobrança não encontrada' }, 404) };
  if (cobranca.user_id !== sessao.user.id) {
    const escopo = await escopoPagamentos(sessao.admin, sessao.user.id);
    if (!cobrancaNoEscopo(escopo, cobranca.regional_id)) {
      return { resposta: json({ error: 'Cobrança não encontrada' }, 404) };
    }
  }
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
