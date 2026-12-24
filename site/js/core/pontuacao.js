// Regras de pontuação (spec seção 5). Erro nunca tira ponto, exceto na Aposta, no Balão-Bomba,
// na Mão na Campainha (quem aperta e erra) e no Ladrão de Pontos (quem é roubado).

// Valores redondos (100, 250, 500, 750). O acerto vale a base; rapidez e acertos seguidos
// são só um bônus pequeno por cima. Teto: nenhuma pergunta dá mais de 750 a ninguém (antes
// da rodada final dobrar; a Aposta, escolhida pelo jogador, vai a 1000), para o placar ficar alcançável.
export const PONTOS = {
  acerto: 500,
  // bônus de rapidez por terço do tempo: 1º terço, 2º terço, último
  rapidez: [100, 50, 0],
  sequencia: 100,
  pistas: [750, 500, 250],
  // V ou F e Antes ou Depois (5 a 6 s, chute de 50%): 1º acerto, 2º seguido, 3º seguido em diante
  vfSequencia: [50, 100, 250],
  // Estimativa: errou até 5% / 15% / 30% / menos da metade
  estimativaFaixas: [[0.05, 750], [0.15, 500], [0.3, 250], [0.5, 100]],
  estimativaMaisPerto: 250,
  estimativaAcertoRelativo: 0.1,
  berlindaSorteado: 500,
  berlindaAposta: 500,
  bombaAcerto: 250,
  bombaEstouro: 500,
  bombaPavioMin: 35,
  bombaPavioMax: 90,
  campainhaAcerto: 500,
  campainhaErro: 250,
  ultimoSobreviveu: 250,
  ultimoBonus: 500,
  roubo: 250,
  // Emojinário: 1ª e 2ª metade antes da dica; depois da dica
  emojiAntesDaDica: [500, 250],
  emojiDepoisDaDica: 100,
  fujaMinoria: 250,
  fujaSozinho: 500,
  provavelMaioria: 500,
  lorotaAcerto: 500,
  lorotaEngano: 250,
  localMaisPerto: 250,
  // Rabisco: por terço do tempo
  rabiscoAcerto: [500, 250, 100],
  rabiscoDesenhista: 250,
  pensouMax: 500,
  // mini-game "Quem acertar primeiro leva": só o primeiro acerto pontua
  primeiroLeva: 500,
  // Mini-games
  sumindo: [500, 250, 100], // Alternativas Sumindo: respondeu com 4, 3 ou 2 opções na tela
  relampago: 500, // Pergunta Relâmpago (sem bônus de rapidez)
  equipe: 250, // Todos ou Ninguém: cada um da equipe que acertou inteira
  derruba: 250, // Derruba o Líder
  dueloSurpresa: 500, // quem acertar primeiro no duelo
  palpiteDuelo: 500, // quem votou em quem ganhou o duelo
  emojiRelampago: 500, // Emoji Relâmpago: o primeiro acerto
  ouro: 500, // Frase de Ouro: prêmio fixo da frase especial, sem depender da sequência
  // Vem pro X1: quem vence o duelo (melhor de 3)
  x1: 500,
  // Vem pro X1 e Três Pistas: quem votou, antes do duelo, em quem venceu
  votoDuelo: 250,
  // Code BOOM: cada um que descobrir um código; quem sobrar com o código inteiro
  boomDestruir: 250,
  boomSobrevivente: 750,
  // Time contra Time: cada um do time vencedor (no empate, os dois times)
  times: 500,
  // Genius (rodada): cada volta sobrevivida rende pouco; o último de pé (ou os que empatam no fim) leva o bônus
  geniusVolta: 50,
  geniusUltimo: 750,
  // Jogo do Impostor: o impostor que não foi pego leva o grande prêmio; quem votar nele leva o seu (pegou, perdeu: sem chute)
  impostorVenceu: 1000,
  impostorAcerto: 500,
  // Quem Escreveu?: quem adivinha o autor de uma resposta; o autor, por cada um que chutou outra pessoa
  quemEscreveuAcerto: 250,
  quemEscreveuEnganou: 150,
  // Presente de Grego: quem fica com o presente ganha (pontos) ou perde (bomba) sempre isto
  presente: 500,
  // Mini-games relâmpago entre as rodadas: quem ganhar (empate: todos os empatados)
  miniRelampago: 250,
};

/** Em qual terço do tempo (0, 1 ou 2) a resposta chegou. */
function terco(ms, limiteMs) {
  const f = limiteMs > 0 ? Math.min(Math.max(ms / limiteMs, 0), 1) : 0;
  return f < 1 / 3 ? 0 : f < 2 / 3 ? 1 : 2;
}

/** Rabisco: quem adivinha mais cedo ganha mais (500, 250 ou 100, por terço do tempo). */
export function pontosRabisco(ms, limiteMs) {
  return PONTOS.rabiscoAcerto[terco(ms, limiteMs)];
}

/** Emojinário: 500 na 1ª metade antes da dica, 250 na 2ª; depois da dica, 100. */
export function pontosEmoji(ms, dicaMs, limiteMs) { // eslint-disable-line no-unused-vars
  if (ms < dicaMs) return PONTOS.emojiAntesDaDica[ms < dicaMs / 2 ? 0 : 1];
  return PONTOS.emojiDepoisDaDica;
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

/** Aposta: os 4 valores fixos oferecidos no celular (iguais para todos, tenha quanto tiver). */
export const VALORES_APOSTA = [250, 500, 750, 1000];

export function opcoesAposta() {
  return VALORES_APOSTA.slice();
}

/** Aposta: acertou ganha o que apostou; errou perde a aposta (sem passar de zero). */
export function resultadoAposta(aposta, acertou, pontosAtuais) {
  return acertou ? aposta : -Math.min(aposta, Math.max(0, pontosAtuais));
}

/**
 * Pensou Igual: vale mais quanto mais gente escreveu o mesmo. `iguais` = outros jogadores
 * no mesmo grupo; `outros` = participantes menos você. Sozinho na sala: vale se a resposta
 * é uma das esperadas.
 */
export function pontosPensou(iguais, outros, conhecida = false) {
  if (outros <= 0) return conhecida ? PONTOS.acerto : 0;
  const n = Math.min(iguais, outros);
  if (n <= 0) return 0;
  // de 250 em 250, até 500; quem combinou com alguém leva pelo menos 250
  return Math.max(250, Math.round((PONTOS.pensouMax * n) / outros / 250) * 250);
}

/** Acerto vale 500, mais o bônus de rapidez: +100 no 1º terço do tempo, +50 no 2º. */
export function pontosVelocidade(ms, limiteMs) {
  return PONTOS.acerto + PONTOS.rapidez[terco(ms, limiteMs)];
}

/** "Pegando fogo": do 2º acerto seguido em diante, +100 por acerto. */
export function bonusSequencia(sequencia) {
  return sequencia >= 2 ? PONTOS.sequencia : 0;
}

/** Três pistas: acertar na 1ª pista vale mais. */
export function pontosPistas(pistaIdx) {
  return PONTOS.pistas[pistaIdx] ?? 0;
}

/** V ou F e Antes ou Depois: acertos seguidos valem mais (50, 100, 250; para no 250). */
export function pontosVF(sequenciaVF) {
  const i = Math.min(Math.max(sequenciaVF, 1), PONTOS.vfSequencia.length) - 1;
  return PONTOS.vfSequencia[i];
}

export function erroRelativo(palpite, resposta) {
  const ref = Math.abs(resposta) > 1e-9 ? Math.abs(resposta) : 1;
  return Math.abs(palpite - resposta) / ref;
}

/** Estimativa: quanto mais perto, mais pontos, por faixa (errar pela metade ou mais = 0). */
export function pontosEstimativa(palpite, resposta) {
  const e = erroRelativo(palpite, resposta);
  return PONTOS.estimativaFaixas.find(([lim]) => e <= lim)?.[1] ?? 0;
}
