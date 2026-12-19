// Conferência de respostas digitadas (Três pistas, Pensou Igual, contas, estimativas).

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

// palavras que não contam na conferência por palavras
const MIUDAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'o', 'a', 'os', 'as', 'um', 'uma', 'no', 'na', 'nos', 'nas',
  'em', 'num', 'numa', 'com', 'que', 'pra', 'pro', 'para', 'por', 'se', 'so', 'mais', 'nao', 'n', 'd']);

const palavrasFortes = (t) => limpar(t).split(' ').filter((w) => w && !MIUDAS.has(w));

/**
 * Emojinário: além da conferência normal, vale acertar as palavras que importam, em
 * qualquer ordem e com erro de digitação ("cavalo dado nao olha dentes"). Em frase longa
 * (4 palavras fortes ou mais) pode faltar uma.
 */
export function confereFrase(palpite, respostasValidas) {
  if (confereTexto(palpite, respostasValidas)) return true;
  const meu = palavrasFortes(palpite);
  if (!meu.length) return false;
  return respostasValidas.some((r) => {
    const certas = palavrasFortes(r);
    if (certas.length < 2) return false;
    const achadas = certas.filter((c) => meu.some((m) => m === c || distancia(m, c) <= tolerancia(c.length))).length;
    const falta = certas.length - achadas;
    return falta === 0 || (certas.length >= 4 && falta <= 1);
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

// ------------------------------------------------------------ Pensou Igual

/** Igual a limpar(), sem o "s" do plural no fim de cada palavra ("os chinelos" -> "chinelo"). */
function chaveTexto(texto) {
  return limpar(texto).split(' ').map((p) => (p.length > 3 ? p.replace(/s$/, '') : p)).join(' ');
}

/** Duas respostas digitadas são a mesma coisa? (acento, plural e erro de digitação) */
export function mesmaResposta(a, b) {
  const ca = chaveTexto(a);
  const cb = chaveTexto(b);
  if (!ca || !cb) return false;
  if (ca === cb || ca.replace(/ /g, '') === cb.replace(/ /g, '')) return true;
  return distancia(ca, cb) <= tolerancia(Math.min(ca.length, cb.length));
}

function capitalizar(t) {
  const s = String(t).replace(/\s+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Junta as respostas iguais. `grupos` são as formas esperadas de cada resposta (a 1ª é
 * o nome mostrado na TV). Resposta fora delas junta com outra igual digitada por alguém.
 * @param {Array<{id:string, texto:string}>} respostas
 * @returns {Array<{rotulo:string, ids:string[], conhecido:boolean}>} do maior para o menor
 */
export function agruparRespostas(respostas, grupos = []) {
  const saida = [];
  const doConhecido = new Map();
  const exato = (t, g) => g.some((x) => chaveTexto(x) === chaveTexto(t) || limpar(x).replace(/ /g, '') === limpar(t).replace(/ /g, ''));
  for (const { id, texto } of respostas) {
    // 1º as formas cadastradas (primeiro a igual, depois a parecida), depois o que outros digitaram
    let gi = grupos.findIndex((g) => exato(texto, g));
    if (gi === -1) gi = grupos.findIndex((g) => g.some((x) => mesmaResposta(texto, x)));
    if (gi !== -1) {
      if (!doConhecido.has(gi)) {
        const novo = { rotulo: grupos[gi][0], ids: [], conhecido: true, ordem: gi };
        doConhecido.set(gi, novo);
        saida.push(novo);
      }
      doConhecido.get(gi).ids.push(id);
      continue;
    }
    const igual = saida.find((g) => !g.conhecido && g.textos.some((t) => mesmaResposta(texto, t)));
    if (igual) { igual.ids.push(id); igual.textos.push(texto); } else {
      saida.push({ rotulo: capitalizar(texto), ids: [id], conhecido: false, ordem: grupos.length + saida.length, textos: [texto] });
    }
  }
  return saida
    .sort((a, b) => (b.ids.length - a.ids.length) || (a.ordem - b.ordem))
    .map(({ rotulo, ids, conhecido }) => ({ rotulo, ids, conhecido }));
}
