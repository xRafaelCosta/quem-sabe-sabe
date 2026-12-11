// Regras de pontuação (spec seção 5). Erro nunca tira ponto.

export const PONTOS = {
  maximo: 1000,
  passoSequencia: 100,
  bonusSequenciaMax: 500,
  pistas: [1000, 700, 400],
  vfBase: 200,
  vfMultiplicadorMax: 5,
  estimativaMaisPerto: 200,
  estimativaAcertoRelativo: 0.1,
};

/** Acerto vale de 1000 (na hora) a 500 (no último instante). */
export function pontosVelocidade(ms, limiteMs) {
  const f = limiteMs > 0 ? Math.min(Math.max(ms / limiteMs, 0), 1) : 0;
  return Math.round(PONTOS.maximo * (1 - f / 2));
}

/** Bônus pelo N-ésimo acerto seguido: 2º = +100, 3º = +200 ... até +500. */
export function bonusSequencia(sequencia) {
  return sequencia >= 2 ? Math.min((sequencia - 1) * PONTOS.passoSequencia, PONTOS.bonusSequenciaMax) : 0;
}

/** Três pistas: acertar na 1ª pista vale mais. */
export function pontosPistas(pistaIdx) {
  return PONTOS.pistas[pistaIdx] ?? 0;
}

/** V ou F: acertos seguidos multiplicam (1x, 2x ... 5x). */
export function pontosVF(sequenciaVF) {
  const mult = Math.min(Math.max(sequenciaVF, 1), PONTOS.vfMultiplicadorMax);
  return PONTOS.vfBase * mult;
}

export function erroRelativo(palpite, resposta) {
  const ref = Math.abs(resposta) > 1e-9 ? Math.abs(resposta) : 1;
  return Math.abs(palpite - resposta) / ref;
}

/** Estimativa: quanto mais perto, mais pontos (errar pela metade ou mais = 0). */
export function pontosEstimativa(palpite, resposta) {
  return Math.round(PONTOS.maximo * Math.max(0, 1 - 2 * erroRelativo(palpite, resposta)));
}
