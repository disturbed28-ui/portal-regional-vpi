// Uses the caller's client and only current active membership in the requested scope.
export async function lerMetricasEfetivo(client: any, escopo: { regionalId?: string; divisaoId?: string }) {
  const membros: any[] = [];
  for (let offset = 0; ; ) {
    let q = client.from('integrantes_portal').select('id,registro_id,divisao_id,divisao_texto').eq('ativo', true);
    if (escopo.regionalId) q = q.eq('regional_id', escopo.regionalId);
    if (escopo.divisaoId) q = q.eq('divisao_id', escopo.divisaoId);
    const { data, error } = await q.order('id').range(offset, offset + 999);
    if (error) throw error;
    if (!data?.length) break;
    membros.push(...data); offset += data.length;
  }
  const devedores = new Set<number>();
  const afastados = new Set<number>();
  for (let i = 0; i < membros.length; i += 100) {
    const ids = membros.slice(i, i + 100).map(m => m.registro_id);
    for (const tabela of ['mensalidades_atraso', 'integrantes_afastados']) {
      for (let offset = 0; ; ) {
        let q = client.from(tabela).select('id,registro_id').eq('ativo', true).in('registro_id', ids);
        if (tabela === 'mensalidades_atraso') q = q.eq('liquidado', false);
        const { data, error } = await q.order('id').range(offset, offset + 999);
        if (error) throw error;
        if (!data?.length) break;
        data.forEach((r: any) => (tabela === 'mensalidades_atraso' ? devedores : afastados).add(r.registro_id));
        offset += data.length;
      }
    }
  }
  const porDivisao: Record<string, { total: number; devedores: number; afastados: number }> = {};
  for (const m of membros) {
    const chave = m.divisao_id || m.divisao_texto;
    const d = porDivisao[chave] ||= { total: 0, devedores: 0, afastados: 0 };
    d.total++; if (devedores.has(m.registro_id)) d.devedores++; if (afastados.has(m.registro_id)) d.afastados++;
  }
  return { total: membros.length, devedores: devedores.size, afastados: afastados.size, porDivisao };
}
