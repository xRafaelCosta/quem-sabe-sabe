// Conferência de respostas digitadas (Três pistas, contas, estimativas).

export function normalizar(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const ARTIGO_INICIAL = /^(o|a|os|as|um|uma|uns|umas|e|eh)\s+/;

/** Normaliza e tira artigos do começo ("é o pão de queijo" -> "pao de queijo"). */
export function limpar(texto) {
  let n = normalizar(texto);
  for (;;) {
    const m = n.replace(ARTIGO_INICIAL, '');
    if (m === n) return n;
    n = m;
  }
}

export function distancia(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let ant = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const atual = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      atual[j] = Math.min(ant[j] + 1, atual[j - 1] + 1, ant[j - 1] + custo);
    }
    ant = atual;
  }
  return ant[b.length];
}

/** Erros de digitação tolerados conforme o tamanho da resposta certa. */
export function tolerancia(tamanho) {
  if (tamanho <= 4) return 0;
  if (tamanho <= 8) return 1;
  return 2;
}

/** O palpite bate com a resposta ou com alguma variação aceita? */
export function confereTexto(palpite, respostasValidas) {
  const p = limpar(palpite);
  if (!p) return false;
  const semEspaco = p.replace(/ /g, '');
  return respostasValidas.some((r) => {
    const c = limpar(r);
    if (!c) return false;
    if (p === c || semEspaco === c.replace(/ /g, '')) return true;
    return distancia(p, c) <= tolerancia(c.length);
  });
}

/** Lê número digitado no celular: "1.234,5", "1234.5", "1 234". */
export function lerNumero(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  let s = String(valor ?? '').trim().replace(/\s/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Ordenar: a resposta é a lista de índices (da ordem certa) na ordem que o jogador tocou. */
export function ordemCerta(ordemJogador, tamanho = 4) {
  return Array.isArray(ordemJogador)
    && ordemJogador.length === tamanho
    && ordemJogador.every((v, i) => v === i);
}
