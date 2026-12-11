// Loja Virtual por campanhas (uso interno da Regional dona da conta de
// pagamentos). Toda leitura e escrita passa por aqui: o servidor deriva a
// regional, o cargo e a matriz de quem chama; a tela nunca lê as tabelas direto.
// Pagamentos usam exclusivamente a Central de Pagamentos (payment_requests).
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';
import { autenticar, json } from '../_shared/pagamentos/acesso.ts';
import { conciliarTentativa, type CobrancaLocal, type TentativaLocal } from '../_shared/pagamentos/conciliacao.ts';
import { mpFetch } from '../_shared/pagamentos/mp.ts';
import {
  FABRICACAO_POS_LOTE, mensagemLoja, motivoNaoCancelado, nivelAcessoLoja, pedidoNoEscopo,
  podeCancelarPendentesEmMassa, type AcessoLoja,
} from '../_shared/loja/regras.ts';

const BUCKET = 'loja-produtos';
const MAX_CANCELAMENTOS_POR_CHAMADA = 20;

const uuid = z.string().uuid();
const dataOpcional = z.string().datetime({ offset: true }).nullable();
const texto = (min: number, max: number) => z.string().trim().min(min).max(max);
const textoOpcional = (max: number) => z.string().trim().max(max).nullable().optional();

const Corpo = z.discriminatedUnion('acao', [
  z.object({ acao: z.literal('acesso') }),
  z.object({ acao: z.literal('inicio') }),
  z.object({ acao: z.literal('meus_pedidos') }),
  z.object({ acao: z.literal('criar_pedido'), campaign_id: uuid, quantidade: z.number().int().min(1).max(99), chave: uuid }),
  z.object({ acao: z.literal('ciente_cancelamento'), order_id: uuid }),
  z.object({ acao: z.literal('admin_painel') }),
  z.object({ acao: z.literal('admin_campanha'), campaign_id: uuid }),
  z.object({
    acao: z.literal('salvar_produto'), id: uuid.optional(), nome: texto(3, 120), descricao: textoOpcional(2000),
    modelo: textoOpcional(80), cor: textoOpcional(80), tamanho: textoOpcional(80), logo: textoOpcional(120),
    prefixo_pedido: z.string().regex(/^[A-Z]{2,5}$/).optional(),
  }),
  z.object({ acao: z.literal('imagem_upload'), product_id: uuid, content_type: z.enum(['image/jpeg', 'image/png', 'image/webp']) }),
  z.object({ acao: z.literal('imagem_registrar'), product_id: uuid, path: z.string().max(200) }),
  z.object({ acao: z.literal('imagem_remover'), image_id: uuid }),
  z.object({
    acao: z.literal('salvar_campanha'), id: uuid.optional(), product_id: uuid, nome: texto(3, 120), descricao: textoOpcional(2000),
    preco_centavos: z.number().int().min(1).max(10_000_000), lote_minimo: z.number().int().min(1).max(100_000),
    ambiente: z.enum(['teste', 'producao']),
  }),
  z.object({ acao: z.literal('abrir_campanha'), campaign_id: uuid }),
  z.object({ acao: z.literal('encerrar_campanha'), campaign_id: uuid }),
  z.object({ acao: z.literal('cancelar_campanha'), campaign_id: uuid }),
  z.object({
    acao: z.literal('definir_prazos'), campaign_id: uuid, encerramento_previsto_em: dataOpcional,
    limite_pedidos_em: dataOpcional, limite_pagamento_em: dataOpcional,
  }),
  z.object({ acao: z.literal('cancelar_pedidos'), campaign_id: uuid, order_ids: z.array(uuid).min(1).max(MAX_CANCELAMENTOS_POR_CHAMADA).optional(), motivo: textoOpcional(300) }),
  z.object({ acao: z.literal('resolver_analise'), order_id: uuid, nota: texto(5, 500) }),
  z.object({ acao: z.literal('complementacao_salvar'), campaign_id: uuid, quantidade: z.number().int().min(1).max(100_000), valor_destinado_centavos: z.number().int().min(0).max(1_000_000_000), justificativa: texto(5, 500) }),
  z.object({ acao: z.literal('complementacao_confirmar'), id: uuid }),
  z.object({ acao: z.literal('complementacao_cancelar'), id: uuid }),
  z.object({ acao: z.literal('consolidar_lote'), campaign_id: uuid }),
  z.object({ acao: z.literal('atualizar_fabricacao'), campaign_id: uuid, status: z.enum(FABRICACAO_POS_LOTE) }),
  z.object({ acao: z.literal('registrar_entrega'), order_id: uuid, quantidade: z.number().int().min(1).max(99), observacao: textoOpcional(300), chave: uuid }),
  z.object({ acao: z.literal('estornar_entrega'), delivery_id: uuid }),
]);

const SO_GESTOR = new Set([
  'salvar_produto', 'imagem_upload', 'imagem_registrar', 'imagem_remover', 'salvar_campanha', 'abrir_campanha',
  'encerrar_campanha', 'cancelar_campanha', 'definir_prazos', 'cancelar_pedidos', 'resolver_analise',
  'complementacao_salvar', 'complementacao_confirmar', 'complementacao_cancelar', 'consolidar_lote',
  'atualizar_fabricacao', 'estornar_entrega',
]);

interface Escopo extends AcessoLoja {
  regionalConta: string | null;
  integrante: { id: string; nome_colete: string; divisao_id: string | null; divisao_texto: string | null; registro_id: number | null } | null;
  nome: string;
}

async function escopoLoja(admin: SupabaseClient, userId: string): Promise<Escopo> {
  const tela = (rota: string) => admin.rpc('user_has_screen_permission', { _user_id: userId, _screen_route: rota });
  const papel = (role: string) => admin.rpc('has_role', { _user_id: userId, _role: role });
  const [loja, vendas, distribuicao, entregas, dr, adm, dd, { data: perfil }, { data: config }] = await Promise.all([
    tela('/formularios/loja-virtual'), tela('/gestao-adm-loja-vendas'), tela('/gestao-adm-loja-distribuicao'),
    tela('/gestao-adm-loja-entregas'), papel('diretor_regional'), papel('adm_regional'), papel('diretor_divisao'),
    admin.from('profiles').select('regional_id, profile_status, nome_colete, name').eq('id', userId).maybeSingle(),
    admin.from('payment_config').select('regional_id').eq('id', true).maybeSingle(),
  ]);
  const regionalConta = (config?.regional_id as string | null) ?? null;
  const { data: integrante } = regionalConta
    ? await admin.from('integrantes_portal').select('id, nome_colete, divisao_id, divisao_texto, registro_id')
      .eq('profile_id', userId).eq('ativo', true).eq('regional_id', regionalConta).limit(1).maybeSingle()
    : { data: null };
  const acesso = nivelAcessoLoja({
    perfilAtivo: perfil?.profile_status === 'Ativo',
    regionalDoPerfil: (perfil?.regional_id as string | null) ?? null,
    regionalDaConta: regionalConta,
    integranteDaRegional: !!integrante,
    divisaoDoIntegrante: integrante?.divisao_id ?? null,
    temTelaLoja: loja.data === true, temTelaVendas: vendas.data === true,
    temTelaDistribuicao: distribuicao.data === true, temTelaEntregas: entregas.data === true,
    diretorRegional: dr.data === true, admRegional: adm.data === true, diretorDivisao: dd.data === true,
  });
  return { ...acesso, regionalConta, integrante: integrante ?? null, nome: integrante?.nome_colete ?? perfil?.nome_colete ?? perfil?.name ?? 'Usuário' };
}

const falhou = (e: { message?: string } | null, padrao?: string) => json({ error: mensagemLoja(e?.message, padrao) }, 400);

async function progresso(admin: SupabaseClient, campaignId: string) {
  const { data, error } = await admin.rpc('store_progresso', { _campaign_id: campaignId });
  if (error) throw error;
  return data;
}

/** Fotos por produto, com endereço assinado para as enviadas pelo gestor. */
async function imagensPorProduto(admin: SupabaseClient, productIds: string[]) {
  const mapa = new Map<string, Array<{ id: string; url: string }>>();
  if (!productIds.length) return mapa;
  const { data, error } = await admin.from('store_product_images').select('id, product_id, url, storage_path')
    .in('product_id', productIds).order('ordem').order('created_at');
  if (error) throw error;
  const caminhos = (data ?? []).filter((i) => !i.url && i.storage_path).map((i) => i.storage_path as string);
  const assinadas = new Map<string, string>();
  if (caminhos.length) {
    const { data: urls } = await admin.storage.from(BUCKET).createSignedUrls(caminhos, 3600);
    for (const u of urls ?? []) if (u.path && u.signedUrl) assinadas.set(u.path, u.signedUrl);
  }
  for (const i of data ?? []) {
    const url = i.url ?? assinadas.get(i.storage_path ?? '');
    if (!url) continue;
    const lista = mapa.get(i.product_id) ?? [];
    lista.push({ id: i.id, url });
    mapa.set(i.product_id, lista);
  }
  return mapa;
}

const CAMPOS_CAMPANHA = 'id, codigo, nome, descricao, preco_centavos, lote_minimo, ambiente, status, status_fabricacao, abertura_em, encerramento_previsto_em, limite_pedidos_em, limite_pagamento_em, encerrada_em, product_id, created_at';
const CAMPOS_PRODUTO = 'id, nome, descricao, modelo, cor, tamanho, logo, prefixo_pedido, ativo';

async function montarCampanhas(admin: SupabaseClient, campanhas: any[]) {
  const ids = [...new Set(campanhas.map((c) => c.product_id))];
  const [{ data: produtos, error }, imagens, lotes] = await Promise.all([
    ids.length ? admin.from('store_products').select(CAMPOS_PRODUTO).in('id', ids) : Promise.resolve({ data: [], error: null }),
    imagensPorProduto(admin, ids),
    campanhas.length
      ? admin.from('store_campaign_batches').select('campaign_id, total_integrantes, total_reserva, total_fabricacao, criado_por_nome, created_at').in('campaign_id', campanhas.map((c) => c.id))
      : Promise.resolve({ data: [] }),
  ]);
  if (error) throw error;
  const porId = new Map((produtos ?? []).map((p: any) => [p.id, p]));
  const lotePorCampanha = new Map(((lotes as any).data ?? []).map((l: any) => [l.campaign_id, l]));
  return Promise.all(campanhas.map(async (c) => ({
    ...c,
    produto: porId.get(c.product_id) ?? null,
    imagens: (imagens.get(c.product_id) ?? []).map((i) => i.url),
    progresso: await progresso(admin, c.id),
    lote: lotePorCampanha.get(c.id) ?? null,
  })));
}

async function situacoes(admin: SupabaseClient, campaignId: string) {
  const mapa = new Map<string, { situacao: string; no_lote: boolean; entregue: number; pagamento_status: string }>();
  for (let de = 0; ; de += 1000) {
    const { data, error } = await admin.rpc('store_pedidos_situacao', { _campaign_id: campaignId }).range(de, de + 999);
    if (error) throw error;
    for (const s of data ?? []) mapa.set(s.order_id, s);
    if (!data || data.length < 1000) break;
  }
  return mapa;
}

async function evento(admin: SupabaseClient, e: { campaign_id?: string | null; order_id?: string | null; product_id?: string | null; tipo: string; detalhe?: unknown }, userId: string, nome: string) {
  const { error } = await admin.from('store_events').insert({ ...e, detalhe: e.detalhe ?? {}, user_id: userId, user_nome: nome });
  if (error) console.error('[loja-virtual] histórico não gravado', error.code);
}

/** Campanha da regional atendida, ou null. */
async function campanhaDaConta(admin: SupabaseClient, id: string, escopo: Escopo) {
  const { data, error } = await admin.from('store_campaigns').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data && data.regional_id === escopo.regionalConta ? data : null;
}

/**
 * Confere no Mercado Pago que não houve pagamento, encerra o Pix ainda válido
 * quando a API permite e só então cancela o pedido.
 */
async function cancelarComConciliacao(admin: SupabaseClient, pedido: any, userId: string, nome: string, motivo: string | null) {
  const { data: cobranca, error } = await admin.from('payment_requests').select('id, valor_centavos, ambiente, status').eq('id', pedido.payment_request_id).single();
  if (error) throw error;
  const { data: tentativas } = await admin.from('payment_attempts')
    .select('id, request_id, ativa, mp_order_id, external_reference, tentativas_consulta, expira_em')
    .eq('request_id', cobranca.id).not('mp_order_id', 'is', null).order('numero', { ascending: false }).limit(5);
  let atual = cobranca as CobrancaLocal;
  for (const t of (tentativas ?? []) as TentativaLocal[]) {
    const r = await conciliarTentativa(admin, t, atual, 'admin');
    if (!r.ok) return 'consulta_indisponivel';
    if (r.status) atual = { ...atual, status: r.status };
    const valida = t.ativa && atual.status === 'aguardando' && (!t.expira_em || new Date(t.expira_em).getTime() > Date.now());
    if (valida) {
      await mpFetch(atual.ambiente, `/v1/orders/${encodeURIComponent(t.mp_order_id!)}/cancel`, { method: 'POST', idempotencyKey: `cancelar-${t.id}`, timeoutMs: 10000 });
      const depois = await conciliarTentativa(admin, { ...t, tentativas_consulta: t.tentativas_consulta + 1 }, atual, 'admin');
      if (!depois.ok) return 'consulta_indisponivel';
      if (depois.status) atual = { ...atual, status: depois.status };
    }
  }
  const { data: resultado, error: erroCancelar } = await admin.rpc('store_cancelar_pedido', {
    _order_id: pedido.id, _user_id: userId, _user_nome: nome, _motivo: motivo ?? '',
  });
  if (erroCancelar) throw erroCancelar;
  return resultado as string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405);

  try {
    const sessao = await autenticar(req);
    if (sessao instanceof Response) return sessao;
    const { admin, user } = sessao;
    const lido = Corpo.safeParse(await req.json().catch(() => null));
    if (!lido.success) return json({ error: 'Solicitação inválida', campos: lido.error.flatten().fieldErrors }, 400);
    const corpo = lido.data;
    const escopo = await escopoLoja(admin, user.id);
    const gestor = escopo.nivel === 'gestor';

    if (corpo.acao === 'acesso') {
      return json({ comprar: escopo.comprar, nivel: escopo.nivel, vendas: escopo.vendas, distribuicao: escopo.distribuicao, entregar: escopo.entregar });
    }
    if (!escopo.daRegional || !escopo.regionalConta) return json({ error: 'A Loja Virtual atende somente a Regional Vale do Paraíba I – SP.', codigo: 'fora_da_regional' }, 403);
    if (SO_GESTOR.has(corpo.acao) && !gestor) return json({ error: 'Apenas o Diretor Regional pode fazer esta alteração.' }, 403);

    // ---------------- Integrante ----------------
    if (corpo.acao === 'inicio') {
      if (!escopo.comprar) return json({ error: 'Somente integrantes ativos da Regional acessam a Loja Virtual.', codigo: 'sem_vinculo' }, 403);
      let q = admin.from('store_campaigns').select(CAMPOS_CAMPANHA).eq('regional_id', escopo.regionalConta)
        .in('status', ['aberta', 'encerrada']).is('arquivada_em', null).order('created_at', { ascending: false }).limit(50);
      // Campanhas de teste só aparecem para o Diretor Regional.
      if (!gestor) q = q.eq('ambiente', 'producao');
      const { data, error } = await q;
      if (error) throw error;
      return json({
        eu: { nome_colete: escopo.integrante!.nome_colete, divisao: escopo.integrante!.divisao_texto, registro_id: escopo.integrante!.registro_id },
        campanhas: await montarCampanhas(admin, data ?? []),
      });
    }

    if (corpo.acao === 'meus_pedidos') {
      const { data: todos, error } = await admin.from('store_orders')
        .select('id, codigo, campaign_id, quantidade, preco_unitario_centavos, valor_total_centavos, payment_request_id, created_at, pago_em, cancelado_em, cancelado_motivo, cancelamento_ciente_em, divisao_texto')
        .eq('user_id', user.id).order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      const idsTodas = [...new Set((todos ?? []).map((p) => p.campaign_id))];
      // Campanhas arquivadas (testes encerrados) saem das listagens.
      const { data: campanhas, error: erroC } = idsTodas.length
        ? await admin.from('store_campaigns').select(CAMPOS_CAMPANHA).in('id', idsTodas).is('arquivada_em', null)
        : { data: [], error: null };
      if (erroC) throw erroC;
      const idsCampanha = (campanhas ?? []).map((c: any) => c.id as string);
      const pedidos = (todos ?? []).filter((p) => idsCampanha.includes(p.campaign_id));
      const montadas = await montarCampanhas(admin, campanhas ?? []);
      const sit = new Map<string, any>();
      for (const id of idsCampanha) for (const [k, v] of await situacoes(admin, id)) sit.set(k, v);
      return json({
        pedidos: (pedidos ?? []).map((p) => ({ ...p, ...(sit.get(p.id) ?? { situacao: 'aguardando', no_lote: false, entregue: 0 }), pagamento_status: undefined })),
        campanhas: montadas,
      });
    }

    if (corpo.acao === 'criar_pedido') {
      if (!escopo.comprar) return json({ error: 'Somente integrantes ativos da Regional podem fazer pedidos.' }, 403);
      const campanha = await campanhaDaConta(admin, corpo.campaign_id, escopo);
      if (!campanha || (campanha.ambiente === 'teste' && !gestor)) return json({ error: 'Campanha não encontrada.' }, 404);
      const { data, error } = await admin.rpc('store_criar_pedido', {
        _user_id: user.id, _campaign_id: campanha.id, _quantidade: corpo.quantidade, _chave: corpo.chave,
      });
      if (error) {
        console.error('[loja-virtual] criar_pedido', error.message);
        return falhou(error, 'Não foi possível registrar o pedido.');
      }
      return json(data);
    }

    if (corpo.acao === 'ciente_cancelamento') {
      const { error } = await admin.from('store_orders').update({ cancelamento_ciente_em: new Date().toISOString() })
        .eq('id', corpo.order_id).eq('user_id', user.id).not('cancelado_em', 'is', null).is('cancelamento_ciente_em', null);
      if (error) throw error;
      return json({ ok: true });
    }

    // ---------------- Área administrativa ----------------
    if (!escopo.nivel) return json({ error: 'Sem permissão para a área administrativa da Loja Virtual.' }, 403);
    const completo = escopo.nivel === 'gestor' || escopo.nivel === 'regional';
    const divisaoUsuario = escopo.integrante?.divisao_id ?? null;

    if (corpo.acao === 'admin_painel') {
      const [{ data: campanhas, error }, { data: produtos, error: erroP }, { data: config }] = await Promise.all([
        admin.from('store_campaigns').select(CAMPOS_CAMPANHA).eq('regional_id', escopo.regionalConta).is('arquivada_em', null).order('created_at', { ascending: false }).limit(200),
        completo ? admin.from('store_products').select(CAMPOS_PRODUTO).eq('regional_id', escopo.regionalConta).order('nome') : Promise.resolve({ data: [], error: null }),
        admin.from('store_config').select('vendas_reais_liberadas').eq('id', true).maybeSingle(),
      ]);
      if (error || erroP) throw error ?? erroP;
      // Campanhas de teste: só o Diretor Regional e o ADM Regional veem.
      const visiveis = (campanhas ?? []).filter((c) => completo || (c.ambiente === 'producao' && c.status !== 'rascunho'));
      const imagens = await imagensPorProduto(admin, (produtos ?? []).map((p: any) => p.id));
      return json({
        nivel: escopo.nivel, entregar: escopo.entregar,
        vendas_reais_liberadas: config?.vendas_reais_liberadas === true,
        campanhas: await montarCampanhas(admin, visiveis),
        produtos: (produtos ?? []).map((p: any) => ({ ...p, imagens: imagens.get(p.id) ?? [] })),
      });
    }

    if (corpo.acao === 'admin_campanha') {
      const campanha = await campanhaDaConta(admin, corpo.campaign_id, escopo);
      if (!campanha || (!completo && (campanha.ambiente === 'teste' || campanha.status === 'rascunho'))) return json({ error: 'Campanha não encontrada.' }, 404);
      const pedidos: any[] = [];
      for (let de = 0; ; de += 1000) {
        let q = admin.from('store_orders')
          .select('id, codigo, user_id, nome_colete, registro_id, divisao_id, divisao_texto, quantidade, preco_unitario_centavos, valor_total_centavos, payment_request_id, created_at, pago_em, cancelado_em, cancelado_motivo, analise_pendente, analise_motivo, analise_nota')
          .eq('campaign_id', campanha.id).order('created_at', { ascending: true }).range(de, de + 999);
        if (!completo) q = q.eq('divisao_id', divisaoUsuario);
        const { data, error } = await q;
        if (error) throw error;
        pedidos.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      const sit = await situacoes(admin, campanha.id);
      const idsPedidos = pedidos.map((p) => p.id);

      const entregas: any[] = [];
      for (let i = 0; i < idsPedidos.length; i += 200) {
        const { data, error } = await admin.from('store_order_deliveries')
          .select('id, order_id, quantidade, observacao, registrado_por_nome, created_at, estornado_em').in('order_id', idsPedidos.slice(i, i + 200)).order('created_at');
        if (error) throw error;
        entregas.push(...(data ?? []));
      }

      // Tarifas e líquido: somente o que o Mercado Pago informou na cobrança confirmada.
      const financeiro = { tarifas_centavos: 0, pagos_com_tarifa: 0, liquido_centavos: 0, pagos_com_liquido: 0, pagos: 0 };
      const codigosCobranca = new Map<string, string>();
      if (completo) {
        const idsReq = pedidos.map((p) => p.payment_request_id);
        for (let i = 0; i < idsReq.length; i += 200) {
          const { data: reqs, error } = await admin.from('payment_requests').select('id, codigo, tentativa_confirmada_id').in('id', idsReq.slice(i, i + 200));
          if (error) throw error;
          for (const r of reqs ?? []) codigosCobranca.set(r.id, r.codigo);
          const idsTent = (reqs ?? []).filter((r) => r.tentativa_confirmada_id).map((r) => r.tentativa_confirmada_id);
          if (!idsTent.length) continue;
          const { data: tents, error: erroT } = await admin.from('payment_attempts').select('request_id, tarifa_centavos, liquido_centavos').in('id', idsTent);
          if (erroT) throw erroT;
          const pagos = new Set(pedidos.filter((p) => sit.get(p.id)?.situacao === 'pago').map((p) => p.payment_request_id));
          for (const t of tents ?? []) {
            if (!pagos.has(t.request_id)) continue;
            financeiro.pagos++;
            if (t.tarifa_centavos != null) { financeiro.tarifas_centavos += t.tarifa_centavos; financeiro.pagos_com_tarifa++; }
            if (t.liquido_centavos != null) { financeiro.liquido_centavos += t.liquido_centavos; financeiro.pagos_com_liquido++; }
          }
        }
      }

      const [{ data: complementacoes }, { data: eventos }, { data: divisoes }, montada] = await Promise.all([
        completo
          ? admin.from('store_campaign_contributions').select('id, quantidade, valor_destinado_centavos, justificativa, status, criado_por_nome, confirmado_em, cancelado_em, created_at').eq('campaign_id', campanha.id).order('created_at')
          : Promise.resolve({ data: [] }),
        completo
          ? admin.from('store_events').select('id, tipo, detalhe, user_nome, created_at, order_id').eq('campaign_id', campanha.id).order('created_at', { ascending: false }).limit(60)
          : Promise.resolve({ data: [] }),
        admin.from('divisoes').select('id, nome').eq('regional_id', escopo.regionalConta).order('nome'),
        montarCampanhas(admin, [Object.fromEntries(CAMPOS_CAMPANHA.split(', ').map((k) => [k, (campanha as any)[k]]))]),
      ]);

      return json({
        nivel: escopo.nivel, entregar: escopo.entregar,
        campanha: montada[0],
        pedidos: pedidos.map(({ payment_request_id, user_id: _u, ...p }) => ({
          ...p, ...(sit.get(p.id) ?? { situacao: 'aguardando', no_lote: false, entregue: 0, pagamento_status: 'aguardando' }),
          cobranca_codigo: codigosCobranca.get(payment_request_id) ?? null,
        })),
        entregas,
        complementacoes: complementacoes ?? [],
        eventos: eventos ?? [],
        divisoes: (divisoes ?? []).filter((d: any) => completo || d.id === divisaoUsuario),
        financeiro: completo ? financeiro : null,
      });
    }

    // ---------------- Entregas ----------------
    if (corpo.acao === 'registrar_entrega') {
      if (!escopo.entregar) return json({ error: 'O registro de entregas ainda não foi liberado para o seu cargo.' }, 403);
      const { data: pedido, error } = await admin.from('store_orders').select('id, divisao_id, regional_id').eq('id', corpo.order_id).maybeSingle();
      if (error) throw error;
      if (!pedido || pedido.regional_id !== escopo.regionalConta || !pedidoNoEscopo(escopo.nivel, divisaoUsuario, pedido.divisao_id)) {
        return json({ error: 'Pedido não encontrado.' }, 404);
      }
      const { data, error: erroE } = await admin.rpc('store_registrar_entrega', {
        _order_id: pedido.id, _quantidade: corpo.quantidade, _observacao: corpo.observacao ?? '', _chave: corpo.chave,
        _user_id: user.id, _user_nome: escopo.nome,
      });
      if (erroE) return falhou(erroE, 'Não foi possível registrar a entrega.');
      return json(data);
    }

    // Daqui em diante: somente o Diretor Regional (conferido acima).
    if (corpo.acao === 'estornar_entrega') {
      const { data: entrega, error } = await admin.from('store_order_deliveries').select('id, order_id, quantidade, estornado_em').eq('id', corpo.delivery_id).maybeSingle();
      if (error) throw error;
      if (!entrega || entrega.estornado_em) return json({ error: 'Registro de entrega não encontrado.' }, 404);
      const { data: pedido } = await admin.from('store_orders').select('campaign_id, regional_id').eq('id', entrega.order_id).single();
      if (pedido?.regional_id !== escopo.regionalConta) return json({ error: 'Registro de entrega não encontrado.' }, 404);
      const { error: erroU } = await admin.from('store_order_deliveries').update({ estornado_em: new Date().toISOString(), estornado_por: user.id }).eq('id', entrega.id).is('estornado_em', null);
      if (erroU) throw erroU;
      await evento(admin, { campaign_id: pedido.campaign_id, order_id: entrega.order_id, tipo: 'entrega_estornada', detalhe: { quantidade: entrega.quantidade } }, user.id, escopo.nome);
      return json({ ok: true });
    }

    if (corpo.acao === 'salvar_produto') {
      const campos = { nome: corpo.nome, descricao: corpo.descricao || null, modelo: corpo.modelo || null, cor: corpo.cor || null, tamanho: corpo.tamanho || null, logo: corpo.logo || null };
      if (corpo.id) {
        const { data, error } = await admin.from('store_products').update(campos).eq('id', corpo.id).eq('regional_id', escopo.regionalConta).select('id').maybeSingle();
        if (error) return falhou(error);
        if (!data) return json({ error: 'Produto não encontrado.' }, 404);
        await evento(admin, { product_id: data.id, tipo: 'produto_alterado', detalhe: campos }, user.id, escopo.nome);
        return json({ id: data.id });
      }
      if (!corpo.prefixo_pedido) return json({ error: 'Informe o prefixo dos pedidos (2 a 5 letras maiúsculas).' }, 400);
      const { data, error } = await admin.from('store_products')
        .insert({ ...campos, prefixo_pedido: corpo.prefixo_pedido, regional_id: escopo.regionalConta, criado_por: user.id }).select('id').single();
      if (error) return falhou(error);
      await evento(admin, { product_id: data.id, tipo: 'produto_criado', detalhe: campos }, user.id, escopo.nome);
      return json({ id: data.id });
    }

    if (corpo.acao === 'imagem_upload' || corpo.acao === 'imagem_registrar') {
      const { data: produto } = await admin.from('store_products').select('id').eq('id', corpo.product_id).eq('regional_id', escopo.regionalConta).maybeSingle();
      if (!produto) return json({ error: 'Produto não encontrado.' }, 404);
      if (corpo.acao === 'imagem_upload') {
        const ext = corpo.content_type === 'image/png' ? 'png' : corpo.content_type === 'image/webp' ? 'webp' : 'jpg';
        const path = `${produto.id}/${crypto.randomUUID()}.${ext}`;
        const { data, error } = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
        if (error) throw error;
        return json({ path, token: data.token });
      }
      if (!corpo.path.startsWith(`${produto.id}/`) || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(corpo.path)) return json({ error: 'Arquivo inválido.' }, 400);
      const { data: existe } = await admin.storage.from(BUCKET).list(produto.id, { search: corpo.path.split('/')[1] });
      if (!existe?.length) return json({ error: 'O envio da foto não foi concluído.' }, 400);
      const { count } = await admin.from('store_product_images').select('id', { count: 'exact', head: true }).eq('product_id', produto.id);
      if ((count ?? 0) >= 12) return json({ error: 'Cada produto aceita até 12 fotos.' }, 400);
      const { error } = await admin.from('store_product_images').insert({ product_id: produto.id, storage_path: corpo.path, ordem: (count ?? 0) + 1, criado_por: user.id });
      if (error) throw error;
      await evento(admin, { product_id: produto.id, tipo: 'foto_adicionada' }, user.id, escopo.nome);
      return json({ ok: true });
    }

    if (corpo.acao === 'imagem_remover') {
      const { data: imagem } = await admin.from('store_product_images').select('id, product_id, storage_path, produto:store_products!inner(regional_id)').eq('id', corpo.image_id).maybeSingle();
      if (!imagem || (imagem.produto as any)?.regional_id !== escopo.regionalConta) return json({ error: 'Foto não encontrada.' }, 404);
      const { error } = await admin.from('store_product_images').delete().eq('id', imagem.id);
      if (error) throw error;
      if (imagem.storage_path) await admin.storage.from(BUCKET).remove([imagem.storage_path]);
      await evento(admin, { product_id: imagem.product_id, tipo: 'foto_removida' }, user.id, escopo.nome);
      return json({ ok: true });
    }

    if (corpo.acao === 'salvar_campanha') {
      const campos = { product_id: corpo.product_id, nome: corpo.nome, descricao: corpo.descricao || null, preco_centavos: corpo.preco_centavos, lote_minimo: corpo.lote_minimo, ambiente: corpo.ambiente };
      if (corpo.id) {
        const atual = await campanhaDaConta(admin, corpo.id, escopo);
        if (!atual) return json({ error: 'Campanha não encontrada.' }, 404);
        if (atual.status === 'cancelada') return json({ error: 'Campanha cancelada não pode ser alterada.' }, 409);
        const { error } = await admin.from('store_campaigns').update(campos).eq('id', atual.id);
        if (error) return falhou(error);
        await evento(admin, { campaign_id: atual.id, tipo: 'campanha_alterada', detalhe: { antes: { nome: atual.nome, preco_centavos: atual.preco_centavos, lote_minimo: atual.lote_minimo, ambiente: atual.ambiente }, depois: campos } }, user.id, escopo.nome);
        return json({ id: atual.id });
      }
      const { data, error } = await admin.from('store_campaigns')
        .insert({ ...campos, regional_id: escopo.regionalConta, status: 'rascunho', criado_por: user.id }).select('id').single();
      if (error) return falhou(error);
      await evento(admin, { campaign_id: data.id, tipo: 'campanha_criada', detalhe: campos }, user.id, escopo.nome);
      return json({ id: data.id });
    }

    if (corpo.acao === 'complementacao_confirmar' || corpo.acao === 'complementacao_cancelar') {
      const { data: comp } = await admin.from('store_campaign_contributions').select('id, campaign_id, status, quantidade').eq('id', corpo.id).maybeSingle();
      const campanha = comp ? await campanhaDaConta(admin, comp.campaign_id, escopo) : null;
      if (!comp || !campanha) return json({ error: 'Complementação não encontrada.' }, 404);
      const { count } = await admin.from('store_campaign_batches').select('id', { count: 'exact', head: true }).eq('campaign_id', campanha.id);
      if (count) return json({ error: 'O lote já foi consolidado; a complementação não pode mais ser alterada.' }, 409);
      const confirmar = corpo.acao === 'complementacao_confirmar';
      if (comp.status === 'cancelada' || (confirmar && comp.status !== 'registrada')) return json({ error: 'Esta complementação não pode mais ser alterada.' }, 409);
      const agora = new Date().toISOString();
      const { error } = await admin.from('store_campaign_contributions')
        .update(confirmar ? { status: 'confirmada', confirmado_em: agora, confirmado_por: user.id } : { status: 'cancelada', cancelado_em: agora, cancelado_por: user.id })
        .eq('id', comp.id).eq('status', comp.status);
      if (error) throw error;
      await evento(admin, { campaign_id: campanha.id, tipo: confirmar ? 'complementacao_confirmada' : 'complementacao_cancelada', detalhe: { quantidade: comp.quantidade } }, user.id, escopo.nome);
      return json({ ok: true });
    }

    if (corpo.acao === 'resolver_analise') {
      const { data: pedido } = await admin.from('store_orders').select('id, campaign_id, regional_id, analise_pendente, analise_motivo, cancelado_em').eq('id', corpo.order_id).maybeSingle();
      if (!pedido || pedido.regional_id !== escopo.regionalConta) return json({ error: 'Pedido não encontrado.' }, 404);
      if (!pedido.analise_pendente) return json({ error: 'Este pedido não tem análise pendente.' }, 409);
      if (pedido.cancelado_em) return json({ error: 'Pedido cancelado com pagamento recebido: a regularização é o reembolso pelo Mercado Pago.' }, 409);
      const { error } = await admin.from('store_orders').update({ analise_pendente: false, analise_resolvida_em: new Date().toISOString(), analise_resolvida_por: user.id, analise_nota: corpo.nota }).eq('id', pedido.id);
      if (error) throw error;
      await evento(admin, { campaign_id: pedido.campaign_id, order_id: pedido.id, tipo: 'analise_resolvida', detalhe: { motivo: pedido.analise_motivo, nota: corpo.nota } }, user.id, escopo.nome);
      return json({ ok: true });
    }

    // Demais ações recebem campaign_id.
    const campanha = await campanhaDaConta(admin, (corpo as { campaign_id: string }).campaign_id, escopo);
    if (!campanha) return json({ error: 'Campanha não encontrada.' }, 404);
    const { count: temLote } = await admin.from('store_campaign_batches').select('id', { count: 'exact', head: true }).eq('campaign_id', campanha.id);

    if (corpo.acao === 'abrir_campanha') {
      if (!['rascunho', 'encerrada'].includes(campanha.status)) return json({ error: 'Esta campanha não pode ser aberta.' }, 409);
      if (temLote) return json({ error: 'O lote já foi enviado ao fabricante; a campanha não pode ser reaberta.' }, 409);
      const { count: fotos } = await admin.from('store_product_images').select('id', { count: 'exact', head: true }).eq('product_id', campanha.product_id);
      const { error } = await admin.from('store_campaigns')
        .update({ status: 'aberta', abertura_em: campanha.abertura_em ?? new Date().toISOString(), encerrada_em: null }).eq('id', campanha.id).eq('status', campanha.status);
      if (error) return falhou(error);
      await evento(admin, { campaign_id: campanha.id, tipo: campanha.status === 'rascunho' ? 'campanha_aberta' : 'campanha_reaberta', detalhe: { fotos: fotos ?? 0 } }, user.id, escopo.nome);
      return json({ ok: true });
    }

    if (corpo.acao === 'encerrar_campanha') {
      if (campanha.status !== 'aberta') return json({ error: 'Somente campanha aberta pode ser encerrada.' }, 409);
      const { error } = await admin.from('store_campaigns').update({ status: 'encerrada', encerrada_em: new Date().toISOString() }).eq('id', campanha.id).eq('status', 'aberta');
      if (error) return falhou(error);
      await evento(admin, { campaign_id: campanha.id, tipo: 'campanha_encerrada' }, user.id, escopo.nome);
      return json({ ok: true });
    }

    if (corpo.acao === 'cancelar_campanha') {
      if (temLote) return json({ error: 'Campanha com lote consolidado não pode ser cancelada.' }, 409);
      const sit = await situacoes(admin, campanha.id);
      if ([...sit.values()].some((s) => s.situacao !== 'cancelado' && s.situacao !== 'reembolsado')) {
        return json({ error: 'Há pedidos ativos nesta campanha. Cancele os pendentes e regularize os pagos antes de cancelar a campanha.' }, 409);
      }
      const { error } = await admin.from('store_campaigns').update({ status: 'cancelada', encerrada_em: campanha.encerrada_em ?? new Date().toISOString() }).eq('id', campanha.id);
      if (error) return falhou(error);
      await evento(admin, { campaign_id: campanha.id, tipo: 'campanha_cancelada' }, user.id, escopo.nome);
      return json({ ok: true });
    }

    if (corpo.acao === 'definir_prazos') {
      if (['cancelada'].includes(campanha.status) || temLote) return json({ error: 'Os prazos desta campanha não podem mais ser alterados.' }, 409);
      const prazos = { encerramento_previsto_em: corpo.encerramento_previsto_em, limite_pedidos_em: corpo.limite_pedidos_em, limite_pagamento_em: corpo.limite_pagamento_em };
      const { error } = await admin.from('store_campaigns').update(prazos).eq('id', campanha.id);
      if (error) return falhou(error);
      await evento(admin, { campaign_id: campanha.id, tipo: 'prazos_definidos', detalhe: { antes: { encerramento_previsto_em: campanha.encerramento_previsto_em, limite_pedidos_em: campanha.limite_pedidos_em, limite_pagamento_em: campanha.limite_pagamento_em }, depois: prazos } }, user.id, escopo.nome);
      return json({ ok: true });
    }

    if (corpo.acao === 'cancelar_pedidos') {
      if (temLote) return json({ error: 'O lote já foi consolidado; pedidos não podem mais ser cancelados por aqui.' }, 409);
      if (!corpo.order_ids && !podeCancelarPendentesEmMassa(campanha)) {
        return json({ error: 'Para cancelar todos os pendentes, encerre a campanha ou aguarde o fim do prazo de pagamento.' }, 409);
      }
      const sit = await situacoes(admin, campanha.id);
      const alvo = [...sit.entries()].filter(([id, s]) => s.situacao === 'aguardando' && (!corpo.order_ids || corpo.order_ids.includes(id))).map(([id]) => id);
      const lote = alvo.slice(0, MAX_CANCELAMENTOS_POR_CHAMADA);
      const { data: pedidos, error } = lote.length
        ? await admin.from('store_orders').select('id, codigo, payment_request_id').in('id', lote)
        : { data: [], error: null };
      if (error) throw error;
      const cancelados: string[] = [];
      const mantidos: Array<{ codigo: string; motivo: string }> = [];
      for (const p of pedidos ?? []) {
        const r = await cancelarComConciliacao(admin, p, user.id, escopo.nome, corpo.motivo ?? null);
        if (r === 'cancelado') cancelados.push(p.codigo);
        else mantidos.push({ codigo: p.codigo, motivo: motivoNaoCancelado(r) });
      }
      return json({ cancelados, mantidos, restantes: Math.max(0, alvo.length - lote.length) });
    }

    if (corpo.acao === 'complementacao_salvar') {
      if (temLote || campanha.status === 'cancelada') return json({ error: 'Esta campanha não aceita mais complementação.' }, 409);
      const { data, error } = await admin.from('store_campaign_contributions').insert({
        campaign_id: campanha.id, quantidade: corpo.quantidade, valor_destinado_centavos: corpo.valor_destinado_centavos,
        justificativa: corpo.justificativa, criado_por: user.id, criado_por_nome: escopo.nome,
      }).select('id').single();
      if (error) return falhou(error);
      await evento(admin, { campaign_id: campanha.id, tipo: 'complementacao_registrada', detalhe: { quantidade: corpo.quantidade, valor_destinado_centavos: corpo.valor_destinado_centavos } }, user.id, escopo.nome);
      return json({ id: data.id });
    }

    if (corpo.acao === 'consolidar_lote') {
      const { data, error } = await admin.rpc('store_consolidar_lote', { _campaign_id: campanha.id, _user_id: user.id, _user_nome: escopo.nome });
      if (error) return falhou(error, 'Não foi possível consolidar o lote.');
      return json(data);
    }

    if (corpo.acao === 'atualizar_fabricacao') {
      if (!temLote) return json({ error: mensagemLoja('lote_nao_consolidado') }, 409);
      const { error } = await admin.from('store_campaigns').update({ status_fabricacao: corpo.status }).eq('id', campanha.id);
      if (error) return falhou(error);
      await evento(admin, { campaign_id: campanha.id, tipo: 'fabricacao_atualizada', detalhe: { antes: campanha.status_fabricacao, depois: corpo.status } }, user.id, escopo.nome);
      return json({ ok: true });
    }

    return json({ error: 'Ação desconhecida' }, 400);
  } catch (e) {
    console.error('[loja-virtual] erro', (e as Error)?.message);
    return json({ error: 'Não foi possível concluir a operação agora. Tente novamente.' }, 500);
  }
});
