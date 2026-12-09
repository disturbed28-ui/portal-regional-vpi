// Consulta o status de uma cobrança direto no Mercado Pago (GET /v1/orders/{id})
// e atualiza o registro local pela rotina central de conciliação.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { autenticar, carregarCobrancaAutorizada, json, visaoDaCobranca } from '../_shared/pagamentos/acesso.ts';
import { conciliarTentativa, type CobrancaLocal, type TentativaLocal } from '../_shared/pagamentos/conciliacao.ts';
import { INTERVALO_MINIMO_CONSULTA_SEGUNDOS, mensagemAmigavel } from '../_shared/pagamentos/regras.ts';

const Corpo = z.object({ request_id: z.string().uuid() });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405);

  try {
    const sessao = await autenticar(req);
    if (sessao instanceof Response) return sessao;
    const { admin } = sessao;

    const corpo = Corpo.safeParse(await req.json().catch(() => null));
    if (!corpo.success) return json({ error: 'Solicitação inválida', campos: corpo.error.flatten().fieldErrors }, 400);

    const carregada = await carregarCobrancaAutorizada(sessao, corpo.data.request_id, 'consultar');
    if (carregada.resposta) return carregada.resposta;
    let cobranca = carregada.cobranca!;

    const { data: tentativas, error } = await admin.from('payment_attempts').select('*')
      .eq('request_id', cobranca.id).order('numero', { ascending: false }).limit(10);
    if (error) throw error;
    const tentativa = tentativas?.find((t) => t.id === cobranca.tentativa_confirmada_id)
      ?? tentativas?.find((t) => t.ativa) ?? tentativas?.[0] ?? null;

    let consultado = false;
    let aviso: string | null = null;
    if (tentativa?.mp_order_id) {
      // Limite de frequência: no máximo uma consulta ao Mercado Pago a cada
      // poucos segundos por cobrança; fora disso devolve o último estado gravado.
      const ultima = tentativa.ultima_consulta_em ? new Date(tentativa.ultima_consulta_em).getTime() : 0;
      if (Date.now() - ultima >= INTERVALO_MINIMO_CONSULTA_SEGUNDOS * 1000) {
        const r = await conciliarTentativa(admin, tentativa as TentativaLocal, cobranca as CobrancaLocal, 'consulta');
        consultado = r.ok;
        if (!r.ok) aviso = mensagemAmigavel(r.codigo ?? '');
        const { data: recarregada } = await admin.from('payment_requests').select('*').eq('id', cobranca.id).single();
        if (recarregada) cobranca = recarregada;
      }
    }

    const { data: atual } = tentativa
      ? await admin.from('payment_attempts').select('*').eq('id', tentativa.id).single()
      : { data: null };
    return json(visaoDaCobranca(cobranca, atual, { consultado, aviso, tem_pix: !!atual?.mp_order_id }));
  } catch (e) {
    console.error('[check-payment-status] erro', (e as Error)?.message);
    return json({ error: 'Não foi possível consultar o pagamento agora.' }, 500);
  }
});
