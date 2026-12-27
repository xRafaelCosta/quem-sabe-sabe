// Cassino (rodada): as peças puras. Pote com duas rodadas de apostas: na primeira só o tema
// aparece (quem abre fixa o valor, os outros vão ou não); na segunda, a pergunta (sem as
// alternativas): a maior aposta vira o valor da mesa, e os outros pagam ou correm.

export const CASSINO_MIN_JOGADORES = 2;
/** Valores de aposta nas duas fases. */
export const VALORES_CASSINO = [50, 100, 250, 500];
/** Quantidade padrão = um jogador por pergunta (cada um abre uma vez), de 3 a 6. */
export const CASSINO_PERGUNTAS_MIN = 3;
export const CASSINO_PERGUNTAS_MAX = 6;

/** Fases do motor que pertencem ao Cassino antes da pergunta (o resto usa lendo/respondendo/revelando). */
export const FASES_CASSINO = ['cassinoMinima', 'cassinoIr', 'cassinoAposta', 'cassinoPaga'];

/** Quantas perguntas por padrão para esta sala (nJogadores desconhecido: o mínimo). */
export function perguntasPadraoCassino(nJogadores) {
  const n = Number.isFinite(nJogadores) ? nJogadores : CASSINO_PERGUNTAS_MIN;
  return Math.min(CASSINO_PERGUNTAS_MAX, Math.max(CASSINO_PERGUNTAS_MIN, Math.round(n)));
}
export const CASSINO_PERGUNTAS_PADRAO = CASSINO_PERGUNTAS_MIN;

/** Quem abre a pergunta `k` (0, 1, 2…): revezando na ordem da sala, pulando quem não está. */
export function quemAbreCassino(ordem, k, presente = () => true) {
  const n = ordem.length;
  for (let i = 0; i < n; i += 1) {
    const id = ordem[(Math.max(0, k) + i) % n];
    if (presente(id)) return id;
  }
  return null;
}

/** A mesa é a maior aposta da segunda fase. */
export function mesaDasApostas(apostas) {
  const v = Object.values(apostas);
  return v.length ? Math.max(...v) : 0;
}

/**
 * Pontos de uma mão para quem pôs `posto` no pote e recebeu `parte`. É a regra da Aposta: quem ganha
 * soma a parte inteira (o que pôs não é descontado, porque nunca saiu do placar), e quem perde fica
 * sem o que pôs, mas nunca abaixo de zero. Assim quem está sem pontos (a primeira rodada começa em
 * zero) aposta de graça e ainda pode ganhar.
 */
export function pontosDaMao(parte, posto, pontos) {
  return parte > 0 ? parte : 0 - Math.min(posto, Math.max(0, pontos));
}

/**
 * Divide o pote entre quem acertou (ordem: o mais rápido primeiro). Cada parte é múltiplo de
 * 10; a sobra do arredondamento fica com o mais rápido. Devolve { id: parte }.
 */
export function dividirPote(pote, ganhadores) {
  if (!ganhadores.length || pote <= 0) return {};
  const base = Math.floor(pote / ganhadores.length / 10) * 10;
  const sobra = pote - base * ganhadores.length;
  return Object.fromEntries(ganhadores.map((id, i) => [id, base + (i === 0 ? sobra : 0)]));
}
