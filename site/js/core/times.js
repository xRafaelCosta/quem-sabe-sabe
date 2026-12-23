// Time contra Time (rodada): dois times sorteados respondem as mesmas perguntas. Cada um soma os
// próprios pontos e, no fim, o time com o maior aproveitamento leva o bônus para todos os seus.
// Módulo puro (sem DOM): a TV, o celular e os testes usam o mesmo código.
import { embaralhar } from './aleatorio.js';

export const TIMES_MIN_JOGADORES = 4;
export const TIMES_PERGUNTAS_PADRAO = 5;

/** Os dois times, com as mesmas cores do Todos ou Ninguém. */
export const TIMES = [
  { nome: 'Azul', icone: '🔵' },
  { nome: 'Laranja', icone: '🟠' },
];

/** Sorteia os dois times. Com número ímpar, um deles (sorteado) fica com uma pessoa a mais. */
export function dividirTimes(ids, rng) {
  const e = embaralhar(ids, rng);
  const maior = Math.ceil(e.length / 2);
  const times = [e.slice(0, maior), e.slice(maior)];
  return rng() < 0.5 ? times : [times[1], times[0]];
}

/** A mesma divisão de gente? (tanto faz a cor) */
export function mesmaDivisao(a, b) {
  const chave = (t) => t.map((x) => x.slice().sort().join('|')).sort().join('#');
  return chave(a) === chave(b);
}

/** Acertos ÷ respostas possíveis, de 0 a 1. */
export const aproveitamento = ({ acertos, possiveis }) => (possiveis ? acertos / possiveis : 0);

/**
 * Quem está na frente: 0 ou 1; null se os dois têm o mesmo aproveitamento. Compara as frações
 * multiplicando em cruz (números inteiros: 2 de 3 e 4 de 6 empatam sempre).
 */
export function timeNaFrente([a, b]) {
  const x = a.acertos * (b.possiveis || 1);
  const y = b.acertos * (a.possiveis || 1);
  return x === y ? null : x > y ? 0 : 1;
}

/** Os times que levam o bônus: o da frente; no empate, os dois; ninguém acertou nada, nenhum. */
export function timesVencedores(placar) {
  if (placar.every((t) => !t.acertos)) return [];
  const frente = timeNaFrente(placar);
  return frente == null ? [0, 1] : [frente];
}

/** "75%" para cada time. Se um está na frente por menos de 1%, mostra uma casa a mais. */
export function textosAproveitamento(placar) {
  const p = placar.map((t) => aproveitamento(t) * 100);
  const casas = timeNaFrente(placar) != null && Math.round(p[0]) === Math.round(p[1]) ? 1 : 0;
  return p.map((x) => `${x.toFixed(casas).replace('.', ',')}%`);
}
