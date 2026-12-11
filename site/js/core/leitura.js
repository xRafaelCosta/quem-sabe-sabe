// O que o apresentador lê em voz alta, e a chave do áudio gravado de cada trecho.
// Serve ao jogo (toca o mp3 se existir) e ao script que gera as vozes.
export const LETRAS = ['A', 'B', 'C', 'D'];
const ORDINAIS = ['Primeira', 'Segunda', 'Terceira'];

/** Perguntas geradas na hora (memória, conta) não têm áudio gravado. */
export function temAudio(q) {
  return Boolean(q.id) && !q.id.startsWith('gerada');
}

export function chaveAudio(q, parte = '') {
  return `q/${q.id}${parte ? `-${parte}` : ''}`;
}

function alternativas(q) {
  return q.alternativas.map((a, i) => `${LETRAS[i]}: ${a}.`).join(' ');
}

export function textoLeitura(q) {
  switch (q.tipo) {
    case 'multipla': return `${q.pergunta} ${alternativas(q)}`;
    case 'logica': case 'memoria': return `${q.enunciado} ${alternativas(q)}`;
    case 'vf': return q.afirmacao;
    case 'pistas': return `O tema é: ${q.tema}.`;
    default: return q.enunciado;
  }
}

export function textoPista(q, i) {
  return `${ORDINAIS[i]} pista: ${q.pistas[i]}.`;
}

export function formatarNumero(n) {
  return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

export function textoResposta(q) {
  switch (q.tipo) {
    case 'multipla': case 'logica': case 'memoria': return q.alternativas[q.correta];
    case 'vf': return q.verdadeiro ? 'Verdadeiro' : 'Falso';
    case 'pistas': return q.resposta;
    case 'ordenar': return q.itens.join(', ');
    default: return `${formatarNumero(q.resposta)}${q.unidade ? ` ${q.unidade}` : ''}`;
  }
}

export function textoRevelacao(q) {
  if (q.tipo === 'vf') return q.verdadeiro ? 'Verdadeiro!' : `Falso! ${q.explicacao ?? ''}`.trim();
  if (q.tipo === 'ordenar') return `A ordem certa é: ${q.itens.join(', ')}.`;
  if (q.tipo === 'multipla' || q.tipo === 'logica' || q.tipo === 'memoria') {
    return `A resposta certa é a ${LETRAS[q.correta]}: ${q.alternativas[q.correta]}!`;
  }
  return `A resposta certa é: ${textoResposta(q)}!`;
}

/** Todos os trechos com áudio de uma pergunta do banco: [{chave, texto}]. */
export function trechosDaPergunta(q) {
  const t = [{ chave: chaveAudio(q), texto: textoLeitura(q) }];
  if (q.tipo === 'pistas') q.pistas.forEach((_, i) => t.push({ chave: chaveAudio(q, `p${i + 1}`), texto: textoPista(q, i) }));
  if (q.tipo !== 'vf' || !q.verdadeiro) t.push({ chave: chaveAudio(q, 'r'), texto: textoRevelacao(q) });
  return t;
}
