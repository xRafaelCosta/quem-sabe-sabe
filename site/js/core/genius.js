// Genius: as peças que o mini-game "Genius Relâmpago" e a rodada "Genius" têm em comum
// (cores, notas, tempo de cada passo, conferência dos toques) e as regras da rodada completa.
// Módulo puro (sem DOM): a TV, o celular e os testes usam o mesmo código.

export const COR_GENIUS = ['#ef476f', '#ffd23f', '#06d6a0', '#1fb6ff'];
export const NOME_COR_GENIUS = ['vermelho', 'amarelo', 'verde', 'azul'];
export const PASSO_GENIUS_MS = 700;
export const INICIO_GENIUS_MS = 500; // a TV espera um pouco antes de acender a primeira cor
/** Quanto de cada passo a cor fica acesa. */
const FRACAO_ACESA = 0.65;

// ------------------------------------------------------------ peças comuns

/** Quantas cores da sequência o jogador repetiu certo, do começo (para no primeiro erro). */
export function acertosGenius(sequencia, toques) {
  let acertos = 0;
  while (acertos < toques.length && acertos < sequencia.length && toques[acertos] === sequencia[acertos]) acertos += 1;
  return acertos;
}

/** Lista de toques que o celular mandou: só cores de 0 a 3 e no máximo `max` toques; senão null. */
export function toquesGeniusValidos(toques, max) {
  if (!Array.isArray(toques) || toques.length > max) return null;
  if (!toques.every((c) => Number.isInteger(c) && c >= 0 && c <= 3)) return null;
  return toques.slice();
}

/** Qual passo da sequência está na vez (negativo antes de começar) depois de `decorridoMs`. */
export const passoGenius = (decorridoMs, passoMs) => Math.floor((decorridoMs - INICIO_GENIUS_MS) / passoMs);

/** A cor acesa agora (0 a 3) ou -1: cada cor fica acesa na maior parte do seu passo e apaga no fim. */
export function corAcesaGenius(decorridoMs, passoMs, sequencia) {
  const t = decorridoMs - INICIO_GENIUS_MS;
  if (t < 0) return -1;
  const passo = Math.floor(t / passoMs);
  if (passo >= sequencia.length) return -1;
  return t % passoMs < passoMs * FRACAO_ACESA ? sequencia[passo] : -1;
}

// ------------------------------------------------------------ rodada completa

/** Cores da primeira volta; cada volta seguinte acrescenta uma. */
export const GENIUS_TAMANHO_INICIAL = 3;
/** Teto de segurança (e padrão da configuração): a rodada acaba aqui, com os que restarem empatados. */
export const GENIUS_VOLTAS_PADRAO = 12;
export const GENIUS_PASSO_MIN_MS = 380;

export const tamanhoDaVolta = (volta) => GENIUS_TAMANHO_INICIAL + volta - 1;

/** A sequência acelera um pouco a cada volta, sem passar do mínimo. */
export const passoDaVolta = (volta) => Math.max(GENIUS_PASSO_MIN_MS, PASSO_GENIUS_MS - 25 * (volta - 1));

/** Tempo que a TV leva para acender a sequência inteira. */
export const mostrarMsGenius = (n, passoMs) => INICIO_GENIUS_MS + n * passoMs + 300;

/** Tempo para repetir (cresce com o tamanho da sequência; `fator` é o do tempo escolhido). */
export const repetirMsGenius = (n, fator = 1) => Math.round((4000 + n * 1100) * fator);

export const corGeniusAleatoria = (rng) => Math.floor(rng() * 4);

/**
 * Confere uma volta. `toques`: o que cada vivo mandou ({ id: [cores] }); quem não mandou, caiu.
 * Passou quem repetiu a sequência inteira.
 * @returns {{ passaram: string[], erraram: Array<{id:string, acertos:number}> }}
 */
export function avaliarVoltaGenius(sequencia, vivos, toques) {
  const passaram = [];
  const erraram = [];
  for (const id of vivos) {
    const lista = toques[id] ?? [];
    const acertos = acertosGenius(sequencia, lista);
    if (lista.length === sequencia.length && acertos === sequencia.length) passaram.push(id);
    else erraram.push({ id, acertos });
  }
  return { passaram, erraram };
}

/**
 * A rodada acaba? Sobrou um só (com mais de um jogador no começo), ninguém passou (os que
 * estavam de pé empatam) ou chegou à última volta (os que passaram empatam).
 * @returns {{ fim: boolean, vencedores: string[] }}
 */
export function fimDoGenius({ volta, maxVoltas, nJogadores, vivosAntes, passaram }) {
  if (!passaram.length) return { fim: true, vencedores: vivosAntes.slice() };
  if (passaram.length === 1 && nJogadores > 1) return { fim: true, vencedores: passaram.slice() };
  if (volta >= maxVoltas) return { fim: true, vencedores: passaram.slice() };
  return { fim: false, vencedores: [] };
}
