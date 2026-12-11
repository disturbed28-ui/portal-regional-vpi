// Leituras e ações administrativas da Central de Pagamentos (Gestão ADM >
// Pagamentos). Só a regional dona da conta do Mercado Pago usa a área, e só o
// Diretor Regional dela configura e gera testes — decidido aqui no servidor; a tela nunca lê as tabelas financeiras direto.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { autenticar, cobrancaNoEscopo, escopoPagamentos, json, type EscopoPagamentos } from '../_shared/pagamentos/acesso.ts';
import { mpFetch, codigoDaFalha, segredoWebhookDoAmbiente, tokenDoAmbiente } from '../_shared/pagamentos/mp.ts';
import { mensagemAmigavel, podeCriarPrimeiraReal, PRIMEIRA_REAL_CENTAVOS, ORIGEM_PRIMEIRA_REAL, PRODUCAO_LIBERADA, resumirErroMp, STATUS_INTERNOS, VALIDADE_PIX_MINUTOS } from '../_shared/pagamentos/regras.ts';

const MODULO_TESTE = 'teste_integracao';
const PAGINA = 30;

const Filtros = z.object({
  ambiente: z.enum(['teste', 'producao']).default('teste'),
  inicio: z.string().datetime().optional(),
  fim: z.string().datetime().optional(),
  divisao_id: z.string().uuid().optional(),
  modulo: z.string().regex(/^[a-z0-9_]{2,40}$/).optional(),
  status: z.enum(STATUS_INTERNOS).optional(),
});
type FiltrosT = z.infer<typeof Filtros>;

const Corpo = z.discriminatedUnion('acao', [
  z.object({ acao: z.literal('acesso') }),
  z.object({ acao: z.literal('resumo'), filtros: Filtros }),
  z.object({ acao: z.literal('transacoes'), filtros: Filtros, pagina: z.number().int().min(0).max(1000).default(0) }),
  z.object({ acao: z.literal('detalhe'), request_id: z.string().uuid() }),
  z.object({ acao: z.literal('configuracao'), ambiente: z.enum(['teste','producao']).default('teste') }),
  z.object({ acao: z.literal('testar_integracao'), ambiente: z.enum(['teste','producao']).default('teste') }),
  z.object({ acao: z.literal('controlar_producao'), habilitar: z.boolean() }),
  z.object({ acao: z.literal('criar_primeira_real'), confirmar_dinheiro_real: z.literal(true) }),
  z.object({ acao: z.literal('reembolsar_teste'), request_id: z.string().uuid() }),
  z.object({ acao: z.literal('logs'), ambiente: z.enum(['teste','producao']).default('teste') }),
  z.object({
    acao: z.literal('criar_teste'),
    valor_centavos: z.number().int().min(1).max(100000),
    descricao: z.string().trim().min(3).max(120),
    simular_aprovacao: z.boolean().default(false),
  }),
]);

function aplicarFiltros(q: any, f: FiltrosT, escopo: EscopoPagamentos) {
  q = q.eq('ambiente', f.ambiente);
  q = q.eq('regional_id', escopo.regionalConta);
  if (f.inicio) q = q.gte('created_at', f.inicio);
  if (f.fim) q = q.lte('created_at', f.fim);
  if (f.divisao_id) q = q.eq('divisao_id', f.divisao_id);
  if (f.modulo) q = q.eq('modulo_origem', f.modulo);
  if (f.status) q = q.eq('status', f.status);
  return q;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405);

  try {
    const sessao = await autenticar(req);
    if (sessao instanceof Response) return sessao;
    const { admin, user } = sessao;

    const escopo = await escopoPagamentos(admin, user.id);
    const lido = Corpo.safeParse(await req.json().catch(() => null));
    if (!lido.success) return json({ error: 'Solicitação inválida', campos: lido.error.flatten().fieldErrors }, 400);
    const corpo = lido.data;

    // A tela pergunta o que pode mostrar; a resposta nunca libera nada por si só.
    if (corpo.acao === 'acesso') return json({ ver: escopo.permitido, gerenciar: escopo.gestor });

    if (!escopo.permitido || !escopo.regionalConta) return json({ error: 'Sem permissão para a área de pagamentos' }, 403);
    const SO_GESTOR = ['configuracao', 'testar_integracao', 'criar_teste', 'controlar_producao', 'criar_primeira_real', 'reembolsar_teste'];
    if (SO_GESTOR.includes(corpo.acao) && !escopo.gestor) {
      return json({ error: 'Apenas o Diretor Regional pode acessar as configurações e gerar cobranças de teste.' }, 403);
    }

    if (corpo.acao === 'resumo') {
      const linhas: any[] = [];
      for (let de = 0; ; de += 1000) {
        const { data, error } = await aplicarFiltros(
          admin.from('payment_requests').select('id, status, valor_centavos, tentativa_confirmada_id'), corpo.filtros, escopo,
        ).order('created_at', { ascending: false }).range(de, de + 999);
        if (error) throw error;
        linhas.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }

      // Valores realmente recebidos vêm da tentativa que confirmou cada cobrança.
      const idsConfirmadas = linhas.filter((l) => l.status === 'confirmado' && l.tentativa_confirmada_id).map((l) => l.tentativa_confirmada_id);
      const recebidos = new Map<string, any>();
      for (let i = 0; i < idsConfirmadas.length; i += 200) {
        const { data, error } = await admin.from('payment_attempts')
          .select('id, valor_confirmado_centavos, tarifa_centavos, liquido_centavos').in('id', idsConfirmadas.slice(i, i + 200));
        if (error) throw error;
        for (const t of data ?? []) recebidos.set(t.id, t);
      }

      const r = {
        total_cobrancas: linhas.length, confirmados: 0, bruto_centavos: 0,
        tarifas_centavos: 0, confirmados_com_tarifa: 0, liquido_centavos: 0, confirmados_com_liquido: 0,
        pendente_centavos: 0, pendentes: 0, divergencias: 0,
      };
      for (const l of linhas) {
        if (l.status === 'confirmado') {
          r.confirmados++;
          const t = recebidos.get(l.tentativa_confirmada_id);
          r.bruto_centavos += t?.valor_confirmado_centavos ?? 0;
          if (t?.tarifa_centavos != null) { r.tarifas_centavos += t.tarifa_centavos; r.confirmados_com_tarifa++; }
          if (t?.liquido_centavos != null) { r.liquido_centavos += t.liquido_centavos; r.confirmados_com_liquido++; }
        } else if (l.status === 'aguardando' || l.status === 'processando') {
          r.pendentes++;
          r.pendente_centavos += l.valor_centavos;
        } else if (l.status === 'divergencia') r.divergencias++;
      }

      let qDiv: any = admin.from('divisoes').select('id, nome').order('nome');
      qDiv = qDiv.eq('regional_id', escopo.regionalConta);
      const [{ data: divisoes }, { data: mods }] = await Promise.all([
        qDiv,
        aplicarFiltros(admin.from('payment_requests').select('modulo_origem'), { ambiente: corpo.filtros.ambiente }, escopo).limit(1000),
      ]);
      const modulos = [...new Set((mods ?? []).map((m: any) => m.modulo_origem))].sort();
      return json({ resumo: r, divisoes: divisoes ?? [], modulos, ambiente: corpo.filtros.ambiente });
    }

    if (corpo.acao === 'transacoes') {
      const de = corpo.pagina * PAGINA;
      const { data, error, count } = await aplicarFiltros(
        admin.from('payment_requests').select(
          'id, codigo, descricao, valor_centavos, ambiente, status, modulo_origem, created_at, confirmado_em, divisao:divisoes(nome)',
          { count: 'exact' },
        ), corpo.filtros, escopo,
      ).order('created_at', { ascending: false }).range(de, de + PAGINA - 1);
      if (error) throw error;
      return json({ transacoes: data ?? [], total: count ?? 0, pagina: corpo.pagina, por_pagina: PAGINA });
    }

    if (corpo.acao === 'detalhe') {
      const { data: cobranca, error } = await admin.from('payment_requests')
        .select('id, codigo, descricao, valor_centavos, moeda, ambiente, status, modulo_origem, origem_id, user_id, regional_id, created_at, updated_at, confirmado_em, divisao:divisoes(nome)')
        .eq('id', corpo.request_id).maybeSingle();
      if (error) throw error;
      if (!cobranca || !cobrancaNoEscopo(escopo, cobranca.regional_id)) return json({ error: 'Cobrança não encontrada' }, 404);
      const [{ data: tentativas }, { data: eventos }, { data: solicitante }] = await Promise.all([
        admin.from('payment_attempts')
          .select('id, numero, ativa, mp_order_id, mp_payment_id, external_reference, mp_status, mp_status_detail, mp_payment_status, mp_payment_status_detail, expira_em, valor_confirmado_centavos, tarifa_centavos, liquido_centavos, ultima_consulta_em, tentativas_consulta, erro, created_at')
          .eq('request_id', cobranca.id).order('numero', { ascending: false }),
        admin.from('payment_events')
          .select('id, origem, tipo, status_anterior, status_novo, resultado, detalhe, mp_order_id, created_at')
          .eq('request_id', cobranca.id).order('created_at', { ascending: false }).limit(100),
        admin.from('profiles').select('nome_colete').eq('id', cobranca.user_id).maybeSingle(),
      ]);
      const { user_id: _u, regional_id: _r, ...publica } = cobranca as any;
      return json({ cobranca: { ...publica, solicitante: solicitante?.nome_colete ?? null }, tentativas: tentativas ?? [], eventos: eventos ?? [] });
    }

    if (corpo.acao === 'configuracao' || corpo.acao === 'testar_integracao') {
      if (corpo.acao === 'testar_integracao') {
        const r = await mpFetch(corpo.ambiente, '/users/me', { timeoutMs: 10000 });
        const ok = r.ok && r.corpo?.site_id === 'MLB';
        const mensagem = ok
          ? `Credencial de ${corpo.ambiente === 'teste' ? 'teste' : 'produção'} aceita pelo Mercado Pago (conta do Brasil).`
          : r.ok ? 'A credencial foi aceita, mas a conta não é do Brasil (MLB).'
          : `${mensagemAmigavel(codigoDaFalha(r))} (${resumirErroMp(r.status, null)})`;
        await admin.from('payment_environment_config').update({
          ultimo_teste_em: new Date().toISOString(), ultimo_teste_ok: ok, ultimo_teste_mensagem: mensagem,
          ...(r.ok ? { ultima_comunicacao_em: new Date().toISOString() } : {}),
        }).eq('ambiente', corpo.ambiente);
      }
      const { data: config, error } = await admin.from('payment_environment_config')
        .select('ambiente, novas_cobrancas_habilitadas, producao_autorizada, ultima_comunicacao_em, ultimo_webhook_em, ultimo_teste_em, ultimo_teste_ok, ultimo_teste_mensagem')
        .eq('ambiente', corpo.ambiente).single();
      if (error) throw error;
      // Só informa SE cada chave existe — nunca o conteúdo.
      const credenciais = {
        teste_access_token: !!tokenDoAmbiente('teste'),
        teste_webhook_secret: !!segredoWebhookDoAmbiente('teste'),
        producao_access_token: !!tokenDoAmbiente('producao'),
        producao_webhook_secret: !!segredoWebhookDoAmbiente('producao'),
      };
      return json({
        ...config,
        credenciais,
        ambiente_ativo: corpo.ambiente,
        producao_liberada: PRODUCAO_LIBERADA && config.producao_autorizada,
        integracao_pronta: corpo.ambiente === 'teste' ? credenciais.teste_access_token && credenciais.teste_webhook_secret : credenciais.producao_access_token && credenciais.producao_webhook_secret,
        webhook_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/${corpo.ambiente === 'teste' ? 'mercadopago-webhook' : 'mercadopago-webhook-producao'}`,
        validade_pix_minutos: VALIDADE_PIX_MINUTOS,
      });
    }

    if (corpo.acao === 'logs') {
      const qEventos = admin.from('payment_events')
        .select('id, origem, tipo, status_anterior, status_novo, resultado, detalhe, mp_order_id, created_at, cobranca:payment_requests!inner(codigo, ambiente, regional_id)')
        .eq('cobranca.regional_id', escopo.regionalConta).eq('cobranca.ambiente', corpo.ambiente)
        .order('created_at', { ascending: false }).limit(100);
      const [{ data: eventos, error: e1 }, { data: avisos, error: e2 }] = await Promise.all([
        qEventos,
        admin.from('payment_webhook_inbox')
          .select('id, mp_order_id, acao, ambiente, recebido_em, status, tentativas, processado_em, erro')
          .eq('ambiente', corpo.ambiente).order('recebido_em', { ascending: false }).limit(100),
      ]);
      if (e1) throw e1;
      if (e2) throw e2;

      // Avisos só aparecem para quem pode ver a cobrança correspondente;
      // avisos sem cobrança conhecida (ex.: envio de teste do painel) só para o Diretor Regional.
      let avisosVisiveis = avisos ?? [];
      if (!escopo.gestor) {
        const ordens = [...new Set(avisosVisiveis.map((a) => a.mp_order_id))];
        const permitidas = new Set<string>();
        if (ordens.length) {
          const { data } = await admin.from('payment_attempts')
            .select('mp_order_id, cobranca:payment_requests!inner(regional_id)')
            .in('mp_order_id', ordens).eq('cobranca.regional_id', escopo.regionalConta).eq('cobranca.ambiente', corpo.ambiente);
          for (const t of data ?? []) if (t.mp_order_id) permitidas.add(t.mp_order_id);
        }
        avisosVisiveis = avisosVisiveis.filter((a) => permitidas.has(a.mp_order_id));
      }
      return json({
        eventos: (eventos ?? []).map(({ cobranca, ...e }: any) => ({ ...e, codigo: cobranca?.codigo ?? null, ambiente: cobranca?.ambiente ?? null })),
        avisos: avisosVisiveis,
      });
    }

    if (corpo.acao === 'reembolsar_teste') {
      // Recurso oficial de validação: nunca reembolsa dinheiro real nesta etapa.
      const { data: cobranca, error } = await admin.from('payment_requests').select('id, ambiente, regional_id, status, tentativa_confirmada_id, modulo_origem')
        .eq('id', corpo.request_id).eq('ambiente', 'teste').eq('modulo_origem', MODULO_TESTE).maybeSingle();
      if (error) throw error;
      if (!cobranca || !cobrancaNoEscopo(escopo, cobranca.regional_id)) return json({ error: 'Cobrança de teste não encontrada.' }, 404);
      if (cobranca.status !== 'confirmado') return json({ error: 'Somente teste já confirmado pode ser reembolsado.' }, 409);
      const { data: tentativa } = await admin.from('payment_attempts').select('mp_order_id').eq('id', cobranca.tentativa_confirmada_id).maybeSingle();
      if (!tentativa?.mp_order_id) return json({ error: 'Order de teste não encontrada.' }, 409);
      const r = await mpFetch('teste', `/v1/orders/${encodeURIComponent(tentativa.mp_order_id)}/refund`, {
        method: 'POST', body: {}, idempotencyKey: `refund-test-${cobranca.id}-1`,
      });
      if (!r.ok) return json({ error: mensagemAmigavel(codigoDaFalha(r)), detalhe: resumirErroMp(r.status, r.corpo), status: r.status }, 502);
      // Pedido não é confirmação; o webhook/consulta lê a order autenticada.
      return json({ solicitado: true });
    }

    if (corpo.acao === 'controlar_producao') {
      if (corpo.habilitar && !PRODUCAO_LIBERADA) return json({ error: 'Aguardando autorização expressa para liberar produção.' }, 403);
      if (corpo.habilitar && (!tokenDoAmbiente('producao') || !segredoWebhookDoAmbiente('producao'))) {
        return json({ error: 'Faltam credenciais de produção.' }, 409);
      }
      const { data, error } = await admin.rpc('payment_controlar_producao', { _user_id: user.id, _habilitar: corpo.habilitar });
      if (error) {
        console.error('controlar_producao falhou:', error.code, error.message);
        return json({ error: 'Não foi possível alterar o controle de produção; verifique a autorização.' }, 403);
      }
      return json({ novas_cobrancas_habilitadas: data });
    }
    if (corpo.acao === 'criar_primeira_real') {
      const { data: controle, error: erroControle } = await admin.from('payment_environment_config')
        .select('producao_autorizada, novas_cobrancas_habilitadas').eq('ambiente', 'producao').single();
      if (erroControle) throw erroControle;
      if (!podeCriarPrimeiraReal({ gestor: escopo.gestor, liberacaoExpressa: PRODUCAO_LIBERADA,
        autorizada: controle.producao_autorizada, habilitada: controle.novas_cobrancas_habilitadas,
        credenciaisProntas: !!tokenDoAmbiente('producao') && !!segredoWebhookDoAmbiente('producao'),
      })) return json({ error: 'Cobrança real bloqueada; aguarde autorização expressa e habilitação pelo Diretor Regional.' }, 403);
      // Uma única solicitação, mesmo com cliques simultâneos; valor fixo no servidor.
      const { data: perfil } = await admin.from('profiles').select('divisao_id').eq('id', user.id).maybeSingle();
      const { data: nova, error } = await admin.from('payment_requests').upsert({
        user_id: user.id, regional_id: escopo.regionalConta, divisao_id: perfil?.divisao_id ?? null,
        modulo_origem: 'validacao_producao', origem_id: ORIGEM_PRIMEIRA_REAL,
        descricao: 'Primeira cobrança real — validação VP1', valor_centavos: PRIMEIRA_REAL_CENTAVOS, ambiente: 'producao',
      }, { onConflict: 'ambiente,modulo_origem,origem_id', ignoreDuplicates: true }).select('id').maybeSingle();
      if (error) throw error;
      if (nova) return json({ request_id: nova.id });
      const { data: existente, error: erroExistente } = await admin.from('payment_requests').select('id')
        .eq('ambiente', 'producao').eq('modulo_origem', 'validacao_producao').eq('origem_id', ORIGEM_PRIMEIRA_REAL).single();
      if (erroExistente) throw erroExistente;
      return json({ request_id: existente.id });
    }

    if (corpo.acao === 'criar_teste') {
      // Tela de testes: sempre no ambiente de teste, nunca em produção.
      const { data: perfil } = await admin.from('profiles').select('divisao_id').eq('id', user.id).maybeSingle();
      const { data: nova, error } = await admin.from('payment_requests').insert({
        user_id: user.id,
        regional_id: escopo.regionalConta,
        divisao_id: perfil?.divisao_id ?? null,
        modulo_origem: MODULO_TESTE,
        origem_id: crypto.randomUUID(),
        descricao: corpo.descricao,
        valor_centavos: corpo.valor_centavos,
        ambiente: 'teste',
        metadados: { simular_aprovacao: corpo.simular_aprovacao },
      }).select('id, codigo').single();
      if (error) throw error;
      await admin.from('payment_events').insert({
        request_id: nova.id, origem: 'admin', tipo: 'solicitacao_criada', status_novo: 'aguardando', admin_user_id: user.id,
        detalhe: corpo.simular_aprovacao ? 'Teste com aprovação simulada pelo Mercado Pago (pagador APRO)' : 'Teste sem simulação',
      });
      return json({ request_id: nova.id, codigo: nova.codigo });
    }

    return json({ error: 'Ação desconhecida' }, 400);
  } catch (e) {
    console.error('[payments-admin] erro', (e as Error)?.message);
    return json({ error: 'Não foi possível carregar os dados de pagamentos.' }, 500);
  }
});
