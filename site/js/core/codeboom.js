// Code BOOM: cada um esconde um código de 2 dígitos (0 a 9, pode repetir). Em cada turno,
// cada jogador de pé vira alvo uma vez e os outros chutam o código inteiro ao mesmo tempo.
// Dígito na posição certa: verde; errado: vermelho. Acertou os dois: o alvo é destruído.
// Módulo puro (sem DOM).

export const DIGITOS_BOOM = 2;

/** Aceita [a, b] com números de 0 a 9; devolve o código limpo ou null. */
export function codigoValido(c) {
  if (!Array.isArray(c) || c.length !== DIGITOS_BOOM) return null;
  const d = c.map(Number);
  return d.every((x) => Number.isInteger(x) && x >= 0 && x <= 9) ? d : null;
}

/** Cor de cada posição do chute: 'v' (verde, certo) ou 'r' (vermelho, errado). */
export function coresDoChute(codigo, chute) {
  return chute.map((d, i) => (d === codigo[i] ? 'v' : 'r'));
}

/**
 * O que já se sabe de um alvo pelos chutes contra ele: em cada posição, o dígito confirmado
 * (verde) ou os dígitos que já saíram vermelhos.
 */
export function possibilidades(chutes) {
  const pos = Array.from({ length: DIGITOS_BOOM }, () => ({ certo: null, fora: [] }));
  for (const c of chutes) {
    c.codigo.forEach((d, i) => {
      if (c.cores[i] === 'v') pos[i].certo = d;
      else if (!pos[i].fora.includes(d)) pos[i].fora.push(d);
    });
  }
  for (const p of pos) p.fora.sort((a, b) => a - b);
  return pos;
}

export function codigoAleatorio(rng) {
  return Array.from({ length: DIGITOS_BOOM }, () => Math.floor(rng() * 10));
}
