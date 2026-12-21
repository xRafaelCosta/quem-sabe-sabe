// Quem Escreveu? (rodada): as peças puras. Todos respondem uma pergunta pessoal escondido; as
// respostas aparecem embaralhadas, sem autor, e a turma tenta adivinhar quem escreveu cada uma.

export const QE_MIN_JOGADORES = 3;
export const QE_PERGUNTAS_PADRAO = 2;
export const QE_TAMANHO_RESPOSTA = 60;
/** No máximo estas respostas por pergunta vão a votação (com sala grande, sobram só algumas, sorteadas). */
export const QE_MAX_RESPOSTAS = 6;
/** Segundos para escrever a resposta e para votar em cada resposta (multiplicados pelo tempo escolhido). */
export const TEMPO_ESCREVER_QE = 40;
export const TEMPO_VOTO_QE = 15;

/** Sem acento, sem maiúscula, sem espaço nem pontuação (para comparar e fazer ids). */
export function normalizarTextoQE(texto) {
  return String(texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Limpa o que o jogador digitou: uma linha só, espaços únicos, no máximo 60 caracteres. */
export function limparRespostaQE(texto) {
  return String(texto ?? '').replace(/\s+/g, ' ').trim().slice(0, QE_TAMANHO_RESPOSTA);
}

/** A resposta vale? Vazia (ou só pontuação) não vale. Devolve { ok, texto } ou { ok:false, erro:'vazia' }. */
export function validarRespostaQE(texto) {
  const t = limparRespostaQE(texto);
  if (!normalizarTextoQE(t).length) return { ok: false, erro: 'vazia' };
  return { ok: true, texto: t };
}

/**
 * Apura uma resposta. `votos` é { quem votou: em quem } para esta resposta. Só votam os que não
 * são o autor; voto em si mesmo e em quem não está na sala não contam. Quem votou no autor
 * acertou; quem votou em outro foi enganado; quem não votou não conta nem para um nem para o outro.
 */
export function apurarRespostaQE(ids, autor, votos) {
  const validos = Object.entries(votos).filter(([quem, alvo]) => quem !== autor && quem !== alvo && ids.includes(quem) && ids.includes(alvo));
  const contagem = {};
  for (const id of ids) contagem[id] = 0;
  for (const [, alvo] of validos) contagem[alvo] += 1;
  const acertaram = validos.filter(([, alvo]) => alvo === autor).map(([quem]) => quem);
  const enganados = validos.filter(([, alvo]) => alvo !== autor).map(([quem]) => quem);
  return { contagem, acertaram, enganados };
}

/** Id da pergunta no histórico das vistas: "qe-" + o texto normalizado (cortado). */
export const idDaPerguntaQE = (texto) => `qe-${normalizarTextoQE(texto).slice(0, 48)}`;
