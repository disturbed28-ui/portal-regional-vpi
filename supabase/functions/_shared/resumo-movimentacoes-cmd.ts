import { lerMovimentacoesCMD, normalizarDivisaoCMD } from './movimentacoes-cmd.ts';

export async function movimentosMensaisRegionalCMD(db: any, regionalId: string, ano: number, mes: number) {
  const inicio = new Date(Date.UTC(ano, mes - 1, 1, 3));
  const fim = new Date(Date.UTC(ano, mes, 1, 3) - 1);
  const { data: divisoes, error } = await db.from('divisoes').select('id, nome').eq('regional_id', regionalId);
  if (error) throw error;
  const relatorios: any[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.from('relatorios_semanais_divisao')
      .select('divisao_relatorio_id, divisao_relatorio_texto, entradas_json, saidas_json, updated_at')
      .eq('regional_relatorio_id', regionalId).eq('ano_referencia', ano).eq('mes_referencia', mes)
      .order('updated_at', { ascending: false }).order('id').range(offset, offset + 999);
    if (error) throw error;
    relatorios.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  const nomesRegionais = new Set((divisoes || []).map((d: any) => normalizarDivisaoCMD(d.nome)));
  const lidos = await Promise.all((divisoes || []).map(async (div: any) => ({
    div, movimentos: await lerMovimentacoesCMD(db, { divisao: div.nome, dataInicio: inicio, dataFim: fim, incluirAfastamentos: true }),
  })));
  const chaves = (campo: 'entradas' | 'saidas') => new Map<string, Set<string>>(lidos.map(l => [l.div.id, new Set<string>(l.movimentos[campo].map((m: any) => String(m.id)))]));
  const chavesEntradas = chaves('entradas');
  const chavesSaidas = chaves('saidas');
  const salvosDaDivisao = (itens: any[], divId: string, mapa: Map<string, Set<string>>) =>
    removerAutomaticosDeOutraDivisaoCMD(itens, mapa.get(divId) || new Set(), [...mapa.entries()].filter(([id]) => id !== divId).map(([, c]) => c));
  return lidos.map(({ div, movimentos }) => {
    const registros = relatorios.filter(r => r.divisao_relatorio_id === div.id || normalizarDivisaoCMD(r.divisao_relatorio_texto) === normalizarDivisaoCMD(div.nome));
    const entradasDetectadas = movimentos.entradas.map(m => ({ integrante_id: m.integrante_id, nome_colete: m.nome_colete, data_entrada: m.data_movimentacao.split('T')[0], motivo_entrada: m.detalhes === 'Novo integrante' ? 'Novo' : ['REATIVACAO', 'RETORNO_AFASTAMENTO'].includes(m.tipo) ? 'Retorno' : 'Transferido', _chave_dedup: m.id, tipo_movimentacao: m.tipo, transferencia_interna: m.tipo === 'ENTRADA' && !!m.origem_divisao && nomesRegionais.has(normalizarDivisaoCMD(m.origem_divisao)), origem_divisao: m.origem_divisao, destino_divisao: m.destino_divisao }));
    const saidasDetectadas = movimentos.saidas.map(m => ({ integrante_id: m.integrante_id, nome_colete: m.nome_colete, data_saida: m.data_movimentacao.split('T')[0], motivo_codigo: m.tipo, justificativa: m.detalhes, _chave_dedup: m.id, tipo_movimentacao: m.tipo, transferencia_interna: m.tipo === 'SAIDA' && !!m.destino_divisao && nomesRegionais.has(normalizarDivisaoCMD(m.destino_divisao)), origem_divisao: m.origem_divisao, destino_divisao: m.destino_divisao }));
    const contexto = (item: any, campo: 'data_entrada' | 'data_saida') => {
      const movimento = [...movimentos.entradas, ...movimentos.saidas].find(m => m.id === item._chave_dedup || m.integrante_id && m.integrante_id === item.integrante_id && m.data_movimentacao.split('T')[0] === item[campo]);
      return movimento ? { ...item, afastamento: movimento.afastamento, motivo_inativacao: movimento.motivo_inativacao } : item;
    };
    const entradasSalvas = salvosDaDivisao(filtrarMovimentosMesCMD(registros.flatMap(r => r.entradas_json || []), 'data_entrada', ano, mes), div.id, chavesEntradas);
    const saidasSalvas = salvosDaDivisao(filtrarMovimentosMesCMD(registros.flatMap(r => r.saidas_json || []), 'data_saida', ano, mes), div.id, chavesSaidas);
    return { divisao_id: div.id, divisao_nome: div.nome,
      entradas: unirMovimentosMensaisCMD(entradasSalvas, entradasDetectadas, 'data_entrada').map(item => contexto(item, 'data_entrada')),
      saidas: unirMovimentosMensaisCMD(saidasSalvas, saidasDetectadas, 'data_saida').map(item => contexto(item, 'data_saida')) };
  });
}

// A saved automatic item that the live reading attributes to another division
// of the regional was carried into the wrong report: it must not appear twice.
export function removerAutomaticosDeOutraDivisaoCMD<T extends Record<string, any>>(itens: T[], chavesDaDivisao: Set<string>, chavesDeOutras: Set<string>[]): T[] {
  return itens.filter(item => {
    const chave = item?._chave_dedup;
    if (!chave || chavesDaDivisao.has(chave)) return true;
    return !chavesDeOutras.some(c => c.has(chave));
  });
}

export function filtrarMovimentosMesCMD<T extends Record<string, any>>(itens: T[], campo: 'data_entrada' | 'data_saida', ano: number, mes: number): T[] {
  return itens.filter(item => {
    // Undated legacy/manual items remain attached to the saved report month.
    if (!item[campo]) return true;
    const data = new Date(item[campo]);
    if (!Number.isFinite(data.getTime())) return false;
    if (String(item[campo]).length === 10) return data.getUTCFullYear() === ano && data.getUTCMonth() + 1 === mes;
    const local = new Date(data.getTime() - 3 * 3600000);
    return local.getUTCFullYear() === ano && local.getUTCMonth() + 1 === mes;
  });
}

export function unirMovimentosMensaisCMD(manuais: any[], detectados: any[], campoData: 'data_entrada' | 'data_saida') {
  const normalizarPessoa = (item: any) => normalizarDivisaoCMD(item.nome_colete);
  const tipo = (item: any) => {
    const texto = normalizarDivisaoCMD(`${item.motivo_entrada || ''} ${item.motivo_codigo || ''} ${item.tipo_movimentacao || ''}`);
    if (texto.includes('AFAST')) return 'afastamento';
    if (texto.includes('RETOR') || texto.includes('REATIV')) return 'retorno';
    if (texto.includes('TRANSF') || ['ENTRADA', 'SAIDA'].includes(item.motivo_codigo)) return 'transferencia';
    return campoData === 'data_saida' ? 'saida' : 'novo';
  };
  const mesmaPessoa = (a: any, b: any) => a.integrante_id && b.integrante_id ? a.integrante_id === b.integrante_id : normalizarPessoa(a) === normalizarPessoa(b);
  // A hand-typed exit that describes a leave of absence is the same fact as the
  // leave recorded in the system, even when the director typed another date.
  const afastamentoRelatado = (manual: any, registrado: any) => campoData === 'data_saida' && !manual._chave_dedup && tipo(manual) === 'saida'
    && tipo(registrado) === 'afastamento' && /AFAST|SUSPENS/.test(normalizarDivisaoCMD(`${manual.justificativa || ''} ${manual.detalhes || ''}`));
  // One return produces a reactivation and the closing of the leave record.
  const retornoUnico = (a: any, b: any) => {
    if (campoData !== 'data_entrada' || !a.data_entrada || !b.data_entrada) return false;
    const tipos = [tipo(a), tipo(b)].sort().join('|');
    if (tipos !== 'afastamento|retorno') return false;
    return Math.abs(new Date(a.data_entrada).getTime() - new Date(b.data_entrada).getTime()) <= 3 * 86400000;
  };
  const itens: any[] = [];
  const digitados = new Set<any>();
  const manuaisEnriquecidos = manuais.map(item => {
    const candidatos = detectados.filter(d => mesmaPessoa(item, d) && (tipo(item) === tipo(d) || afastamentoRelatado(item, d)));
    const detectado = candidatos.find(d => d[campoData] === item[campoData]) || (candidatos.length === 1 ? candidatos[0] : undefined);
    const resultado = detectado ? { ...detectado, ...item, transferencia_interna: detectado.transferencia_interna } : item;
    if (!item._chave_dedup) digitados.add(resultado);
    return resultado;
  });
  for (const item of [...manuaisEnriquecidos, ...detectados]) {
    const indice = itens.findIndex(atual => {
      if (item._chave_dedup && item._chave_dedup === atual._chave_dedup) return true;
      if (!mesmaPessoa(item, atual)) return false;
      if (afastamentoRelatado(item, atual) || afastamentoRelatado(atual, item) || retornoUnico(item, atual)) return true;
      if (tipo(item) !== tipo(atual)) return false;
      // A manual new-member entry may have a corrected date and no ID.
      if (campoData === 'data_entrada' && item.motivo_entrada === 'Novo' && atual.motivo_entrada === 'Novo') return true;
      return item[campoData] === atual[campoData];
    });
    if (indice < 0) { itens.push(item); continue; }
    const atual = itens[indice];
    // Keep what the director typed, and the reactivation over the leave closing.
    const prefereNovo = digitados.has(item) && !digitados.has(atual) || retornoUnico(item, atual) && tipo(item) === 'retorno' && tipo(atual) === 'afastamento';
    if (prefereNovo) itens[indice] = item;
  }
  return itens;
}

export function totaisEfetivosRegionalCMD(divisoes: { entradas: any[]; saidas: any[] }[]) {
  const todasEntradas = divisoes.flatMap(d => d.entradas);
  const todasSaidas = divisoes.flatMap(d => d.saidas);
  const afastamento = (m: any) => m.afastamento === true || /AFAST|SUSPENS/.test(normalizarDivisaoCMD(`${m.tipo_movimentacao || ''} ${m.motivo_codigo || ''} ${m.motivo_entrada || ''} ${m.motivo_inativacao || ''}`));
  const transferido = (m: any) => /TRANSF/.test(normalizarDivisaoCMD(`${m.motivo_codigo || ''} ${m.motivo_entrada || ''}`)) || ['SAIDA', 'ENTRADA'].includes(m.tipo_movimentacao) && !!m.origem_divisao && !!m.destino_divisao;
  const interna = (m: any) => {
    if (m.transferencia_interna) return true;
    // Legacy manual records may not have the flag: both regional division sides
    // of the same transfer still cancel without counting as regional admissions/losses.
    if (!transferido(m)) return false;
    return todasEntradas.some(e => transferido(e) && mesmaTransferenciaCMD(m, e)) && todasSaidas.some(s => transferido(s) && mesmaTransferenciaCMD(m, s));
  };
  const entradas = todasEntradas.filter(m => !interna(m) && !afastamento(m));
  const saidas = todasSaidas.filter(m => !interna(m) && !afastamento(m));
  return { entradas: entradas.length, saidas: saidas.length, saldo: entradas.length - saidas.length };
}

function mesmaTransferenciaCMD(a: any, b: any) {
  const mesmaPessoa = a.integrante_id && b.integrante_id ? a.integrante_id === b.integrante_id : !!a.nome_colete && normalizarDivisaoCMD(a.nome_colete) === normalizarDivisaoCMD(b.nome_colete);
  if (!mesmaPessoa) return false;
  const dataA = a.data_entrada || a.data_saida;
  const dataB = b.data_entrada || b.data_saida;
  if (!dataA || dataA !== dataB) return false;
  for (const campo of ['origem_divisao', 'destino_divisao']) {
    if (a[campo] && b[campo] && normalizarDivisaoCMD(a[campo]) !== normalizarDivisaoCMD(b[campo])) return false;
  }
  return true;
}