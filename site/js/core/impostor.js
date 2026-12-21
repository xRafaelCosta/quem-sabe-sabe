// Jogo do Impostor: as peças puras (validação da palavra, apuração dos votos, sorteio do par).
// Todos recebem a mesma palavra secreta; um impostor recebe só o tema.

export const IMPOSTOR_MIN_JOGADORES = 4;
export const IMPOSTOR_JOGOS_PADRAO = 2;
export const IMPOSTOR_TAMANHO_PALAVRA = 20;
/** Segundos para escrever uma palavra e para votar (multiplicados pelo tempo escolhido). */
export const TEMPO_PALAVRA_IMPOSTOR = 25;
export const TEMPO_VOTO_IMPOSTOR = 35;

/** Sem acento, sem maiúscula, sem espaço nem pontuação: "Pão de Queijo" → "paodequeijo". */
export function normalizarPalavra(texto) {
  return String(texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Limpa o que o jogador digitou: uma linha só, espaços únicos, no máximo 20 letras. */
export function limparPalavra(texto) {
  return String(texto ?? '').replace(/\s+/g, ' ').trim().slice(0, IMPOSTOR_TAMANHO_PALAVRA);
}

/**
 * A palavra escrita vale? Não pode ser a palavra secreta nem conter ela (sem olhar acento,
 * maiúscula ou espaço). Devolve { ok } ou { ok:false, erro } com erro 'vazia' | 'proibida'.
 */
export function validarPalavraImpostor(texto, secreta) {
  const t = limparPalavra(texto);
  const n = normalizarPalavra(t);
  if (n.length < 2) return { ok: false, erro: 'vazia' };
  const s = normalizarPalavra(secreta);
  if (s && n.includes(s)) return { ok: false, erro: 'proibida' };
  return { ok: true, texto: t };
}

/**
 * Apura os votos: `votos` é { quem votou: em quem }. O impostor foi descoberto só se ficou
 * sozinho no topo (empate no topo conta como não descoberto; sem nenhum voto, também não).
 */
export function apurarImpostor(ids, votos, impostor) {
  const contagem = {};
  for (const id of ids) contagem[id] = 0;
  for (const alvo of Object.values(votos)) if (alvo in contagem) contagem[alvo] += 1;
  const max = Math.max(0, ...Object.values(contagem));
  const topo = max > 0 ? ids.filter((id) => contagem[id] === max) : [];
  const descoberto = topo.length === 1 && topo[0] === impostor;
  const acertaram = Object.entries(votos).filter(([quem, alvo]) => alvo === impostor && quem !== impostor).map(([quem]) => quem);
  return { contagem, topo, descoberto, acertaram };
}

/** Id do par no histórico das vistas: "im-" + a palavra normalizada. */
export const idDoPar = (palavra) => `im-${normalizarPalavra(palavra)}`;
