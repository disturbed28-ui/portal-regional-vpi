/** Missing columns preserve previously imported values; an explicit Não clears them. */
export function lerSocorrista(linha: Record<string, unknown>): boolean | undefined {
  const chave = Object.keys(linha).find(k => k.trim().toLowerCase().replace(/[_\s-]/g, '') === 'socorrista');
  if (chave === undefined) return undefined;
  const valor = linha[chave];
  if (valor === undefined || valor === null || String(valor).trim() === '') return undefined;
  return valor === true || valor === 1 || ['S', 'SIM', 'TRUE', '1'].includes(String(valor ?? '').trim().toUpperCase());
}

export function registrarSocorrista(
  grupo: { socorristas: number; nomes_socorristas: string[] },
  integrante: { ativo: boolean | null; socorrista?: boolean | null; nome_colete: string },
) {
  if (integrante.ativo !== true || integrante.socorrista !== true) return;
  grupo.socorristas++;
  grupo.nomes_socorristas.push(integrante.nome_colete);
}

export function linhasSocorristas(divisoes: { nome: string; nomes_socorristas: string[] }[]) {
  return divisoes.map(d => [d.nome, d.nomes_socorristas.length ? d.nomes_socorristas.join(', ') : '-', d.nomes_socorristas.length]);
}