// Regras puras da Loja Virtual por campanhas (sem rede e sem banco), usadas
// pela função de servidor e pelos testes.

export type NivelLoja = 'gestor' | 'regional' | 'divisao' | null;

export interface FatosAcessoLoja {
  perfilAtivo: boolean;
  regionalDoPerfil: string | null;
  /** Regional dona da conta do Mercado Pago — a única atendida pela loja. */
  regionalDaConta: string | null;
  /** Vínculo ativo de integrante na regional da conta. */
  integranteDaRegional: boolean;
  divisaoDoIntegrante: string | null;
  temTelaLoja: boolean;
  temTelaVendas: boolean;
  temTelaDistribuicao: boolean;
  /** Tela "Registrar entregas": desligada na matriz até autorização do Diretor Regional. */
  temTelaEntregas: boolean;
  diretorRegional: boolean;
  admRegional: boolean;
  diretorDivisao: boolean;
}

export interface AcessoLoja {
  /** Pertence à regional atendida (perfil ativo). */
  daRegional: boolean;
  /** Pode ver campanhas, pedir e pagar. */
  comprar: boolean;
  /** gestor = Diretor Regional; regional = ADM Regional (consulta); divisao = Diretor de Divisão (só a própria). */
  nivel: NivelLoja;
  vendas: boolean;
  distribuicao: boolean;
  /** Pode registrar entregas. */
  entregar: boolean;
}

/**
 * A loja atende uma única regional. Quem é de outra regional não vê nada,
 * qualquer que seja o papel (administrador de sistema não é exceção).
 */
export function nivelAcessoLoja(f: FatosAcessoLoja): AcessoLoja {
  const daRegional = f.perfilAtivo && !!f.regionalDaConta && f.regionalDoPerfil === f.regionalDaConta;
  const nada: AcessoLoja = { daRegional, comprar: false, nivel: null, vendas: false, distribuicao: false, entregar: false };
  if (!daRegional) return nada;
  const temArea = f.temTelaVendas || f.temTelaDistribuicao;
  let nivel: NivelLoja = null;
  if (f.diretorRegional && f.temTelaVendas) nivel = 'gestor';
  else if (f.admRegional && temArea) nivel = 'regional';
  else if (f.diretorDivisao && temArea && f.integranteDaRegional && !!f.divisaoDoIntegrante) nivel = 'divisao';
  return {
    daRegional,
    comprar: f.integranteDaRegional && f.temTelaLoja,
    nivel,
    vendas: nivel !== null && f.temTelaVendas,
    distribuicao: nivel !== null && (f.temTelaDistribuicao || nivel === 'gestor'),
    entregar: nivel === 'gestor' || (nivel !== null && f.temTelaEntregas),
  };
}

/** Pedido visível para quem consulta a área administrativa. */
export function pedidoNoEscopo(nivel: NivelLoja, divisaoDoUsuario: string | null, divisaoDoPedido: string | null): boolean {
  if (nivel === 'gestor' || nivel === 'regional') return true;
  return nivel === 'divisao' && !!divisaoDoUsuario && divisaoDoUsuario === divisaoDoPedido;
}

export const FABRICACAO_POS_LOTE = ['enviado_fabricante', 'em_confeccao', 'recebido_regional', 'em_distribuicao', 'concluida'] as const;

/** Cancelamento em massa só depois do encerramento ou do prazo de pagamento. */
export function podeCancelarPendentesEmMassa(c: { status: string; limite_pagamento_em: string | null }, agora = Date.now()): boolean {
  if (c.status === 'encerrada') return true;
  return c.status === 'aberta' && !!c.limite_pagamento_em && new Date(c.limite_pagamento_em).getTime() <= agora;
}

const MENSAGENS: Record<string, string> = {
  quantidade_invalida: 'Informe uma quantidade entre 1 e 99.',
  campanha_inexistente: 'Campanha não encontrada.',
  campanha_fechada: 'Esta campanha não está aberta para novos pedidos.',
  prazo_pedidos_encerrado: 'O prazo para novos pedidos desta campanha terminou.',
  prazo_pagamento_encerrado: 'O prazo de pagamento desta campanha terminou.',
  lote_fechado: 'O lote desta campanha já foi fechado para fabricação.',
  integrante_fora_da_regional: 'Somente integrantes ativos da Regional podem fazer pedidos.',
  producao_bloqueada: 'Os pagamentos reais desta campanha ainda não foram liberados.',
  primeira_real_nao_autorizada: 'Os pagamentos reais desta campanha ainda não foram liberados.',
  vendas_reais_nao_liberadas: 'A abertura de campanha com dinheiro real ainda depende de liberação expressa.',
  campanha_com_pedidos_valores_travados: 'Preço, lote mínimo e produto não podem ser alterados depois do primeiro pedido.',
  regional_nao_autorizada: 'A loja atende somente a Regional titular da conta de pagamentos.',
  campanha_nao_encerrada: 'Encerre a campanha antes de enviar o lote ao fabricante.',
  lote_ja_consolidado: 'O lote desta campanha já foi consolidado.',
  pendencias_financeiras: 'Ainda há pedidos aguardando pagamento, em processamento ou com divergência. Resolva-os antes de enviar ao fabricante.',
  complementacao_pendente: 'Há uma complementação da Regional ainda não confirmada nem cancelada.',
  lote_minimo_nao_atingido: 'O total pago mais a complementação da Regional ainda não atinge o lote mínimo.',
  lote_nao_consolidado: 'O andamento da fabricação só pode ser alterado depois da consolidação do lote.',
  produtos_nao_recebidos: 'As entregas só podem ser registradas depois que a Regional receber os produtos.',
  pedido_fora_do_lote: 'Este pedido não faz parte do lote fabricado.',
  quantidade_acima_do_pedido: 'A quantidade entregue não pode passar da quantidade adquirida.',
  pedido_inexistente: 'Pedido não encontrado.',
  pedido_cancelado: 'Este pedido foi cancelado e não pode mais ser pago.',
  campanha_indisponivel: 'Esta campanha não está mais disponível para pagamento.',
  prefixo_travado: 'O prefixo não pode mudar depois do primeiro pedido.',
};

/** Traduz o código devolvido pelo banco em uma frase para a tela. */
export function mensagemLoja(erro: string | null | undefined, padrao = 'Não foi possível concluir a operação.'): string {
  if (!erro) return padrao;
  for (const [codigo, texto] of Object.entries(MENSAGENS)) if (erro.includes(codigo)) return texto;
  if (erro.includes('store_products_prefixo_pedido_key')) return 'Já existe um produto com esse prefixo de pedido.';
  return padrao;
}

const NAO_CANCELADO: Record<string, string> = {
  ja_cancelado: 'já estava cancelado',
  pagamento_confirmado: 'pagamento confirmado',
  pagamento_processando: 'pagamento em processamento',
  pagamento_divergencia: 'divergência financeira — análise administrativa',
  pagamento_reembolso_parcial: 'reembolso parcial — análise administrativa',
  pagamento_reembolsado: 'pagamento reembolsado',
  cobranca_ainda_pagavel: 'há um Pix ainda válido que não pôde ser encerrado',
  consulta_indisponivel: 'não foi possível consultar o Mercado Pago',
};
export const motivoNaoCancelado = (codigo: string) => NAO_CANCELADO[codigo] ?? codigo;
