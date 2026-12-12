// Regras de pontuação (spec seção 5). Erro nunca tira ponto, exceto na Aposta, no Balão-Bomba,
// na Mão na Campainha (quem aperta e erra) e no Ladrão de Pontos (quem é roubado).

export const PONTOS = {
  maximo: 1000,
  passoSequencia: 100,
  bonusSequenciaMax: 500,
  pistas: [1000, 700, 400],
  vfBase: 200,
  vfMultiplicadorMax: 5,
  estimativaMaisPerto: 200,
  estimativaAcertoRelativo: 0.1,
  apostaBase: 1000,
  berlindaSorteado: 1000,
  berlindaAposta: 500,
  bombaAcerto: 300,
  bombaEstouro: 600,
  bombaPavioMin: 35,
  bombaPavioMax: 90,
  campainhaAcerto: 800,
  campainhaErro: 300,
  ultimoSobreviveu: 200,
  ultimoBonus: 1000,
  roubo: 300,
  emojiAntesDaDica: [1000, 700],
  emojiDepoisDaDica: [500, 200],
  fujaMinoria: 600,
  fujaSozinho: 1000,
  provavelMaioria: 500,
  lorotaAcerto: 500,
  lorotaEngano: 300,
  localMaisPerto: 200,
  rabiscoAcerto: [1000, 300],
  rabiscoDesenhista: 250,
};

/** Rabisco: quem adivinha mais cedo ganha mais (de 1000 a 300, múltiplos de 10). */
export function pontosRabisco(ms, limiteMs) {
  const [de, ate] = PONTOS.rabiscoAcerto;
  const f = Math.min(Math.max(ms / Math.max(1, limiteMs), 0), 1);
  return Math.round((de - (de - ate) * f) / 10) * 10;
}

/** Emojinário: de 1000 a 700 antes da dica; depois dela, de 500 a 200 (múltiplos de 10). */
export function pontosEmoji(ms, dicaMs, limiteMs) {
  const faixa = (de, ate, f) => Math.round((de - (de - ate) * Math.min(Math.max(f, 0), 1)) / 10) * 10;
  if (ms < dicaMs) return faixa(...PONTOS.emojiAntesDaDica, ms / dicaMs);
  return faixa(...PONTOS.emojiDepoisDaDica, (ms - dicaMs) / Math.max(1, limiteMs - dicaMs));
}

/**
 * Fuja da Maioria: ganha quem ficou na opção menos escolhida (sozinho vale mais). Se todas
 * as opções escolhidas empatam (ou todo mundo foi na mesma), ninguém ganha.
 * @returns {{ vencedoras: number[], valor: number }}
 */
export function resultadoFuja(contagem) {
  const usadas = contagem.filter((c) => c > 0);
  if (usadas.length < 2) return { vencedoras: [], valor: 0 };
  const menor = Math.min(...usadas);
  if (usadas.every((c) => c === menor)) return { vencedoras: [], valor: 0 };
  return {
    vencedoras: contagem.map((c, i) => (c === menor ? i : -1)).filter((i) => i >= 0),
    valor: menor === 1 ? PONTOS.fujaSozinho : PONTOS.fujaMinoria,
  };
}

/** Quem é Mais Provável?: os mais votados (pelo menos 2 votos; senão ninguém). */
export function maisVotados(votos) {
  const max = Math.max(0, ...Object.values(votos));
  return max >= 2 ? Object.keys(votos).filter((k) => votos[k] === max) : [];
}

/** Perda que nunca deixa o placar negativo (dobra na última rodada). */
export function perdaLimitada(valor, pontosAtuais, dobro = false) {
  return Math.min(Math.max(0, pontosAtuais), valor * (dobro ? 2 : 1));
}

/** Balão-Bomba: quem está com o balão quando estoura perde (sem passar de zero). */
export function perdaEstouro(pontosAtuais, dobro = false) {
  return Math.min(Math.max(0, pontosAtuais), PONTOS.bombaEstouro * (dobro ? 2 : 1));
}

/** Aposta: frações dos pontos do jogador oferecidas no celular (a última é "tudo"). */
export const FRACOES_APOSTA = [0.1, 0.25, 0.5, 1];

/** As 4 apostas que o jogo oferece. Quem tem menos de 1000 aposta como se tivesse 1000. */
export function opcoesAposta(pontos) {
  const base = Math.max(Math.round(pontos) || 0, PONTOS.apostaBase);
  return FRACOES_APOSTA.map((f) => (f === 1 ? base : Math.round((base * f) / 10) * 10));
}

/** Aposta: acertou ganha o dobro do que apostou; errou perde a aposta (sem passar de zero). */
export function resultadoAposta(aposta, acertou, pontosAtuais) {
  return acertou ? aposta * 2 : -Math.min(aposta, Math.max(0, pontosAtuais));
}

/**
 * Pensou Igual: vale mais quanto mais gente escreveu o mesmo. `iguais` = outros jogadores
 * no mesmo grupo; `outros` = participantes menos você. Sozinho na sala: vale se a resposta
 * é uma das esperadas.
 */
export function pontosPensou(iguais, outros, conhecida = false) {
  if (outros <= 0) return conhecida ? PONTOS.maximo : 0;
  return Math.round((PONTOS.maximo * Math.min(iguais, outros)) / outros / 10) * 10;
}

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
