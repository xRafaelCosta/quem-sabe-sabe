// Carrega o banco de perguntas e guarda, no navegador da TV, quais já saíram.
const CHAVE_HISTORICO = 'qss-historico';

export async function carregarBanco() {
  const indice = await fetch('dados/indice.json', { cache: 'no-cache' }).then((r) => r.json());
  const listas = await Promise.all(indice.arquivos.map((a) => fetch(`dados/perguntas/${a.nome}`).then((r) => r.json())));
  return listas.flat();
}

export function lerHistorico() {
  try {
    return new Set(JSON.parse(localStorage.getItem(CHAVE_HISTORICO) || '[]'));
  } catch {
    return new Set();
  }
}

/** Marca perguntas como recém-usadas: vão para o fim da fila (a mais antiga fica na frente). */
export function marcarUsadas(historico, ids) {
  for (const id of ids) { historico.delete(id); historico.add(id); }
}

/** Guarda o histórico; quando quase tudo já saiu, esquece a metade mais antiga. */
export function gravarHistorico(historico, totalBanco) {
  let ids = [...historico];
  if (totalBanco && ids.length > totalBanco * 0.85) ids = ids.slice(Math.floor(ids.length / 2));
  historico.clear();
  ids.forEach((id) => historico.add(id));
  try { localStorage.setItem(CHAVE_HISTORICO, JSON.stringify(ids)); } catch { /* sem espaço: ignora */ }
}
