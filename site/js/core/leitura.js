// O que o apresentador lê em voz alta, e a chave do áudio gravado de cada trecho.
// Serve ao jogo (toca o mp3 se existir, senão a voz do sistema) e ao script que gera as vozes.
export const LETRAS = ['A', 'B', 'C', 'D'];
const ORDINAIS = ['Primeira', 'Segunda', 'Terceira'];

/** Perguntas geradas na hora (memória, conta, Antes ou Depois) não têm áudio gravado. */
export function temAudio(q) {
  return Boolean(q.id) && !q.id.startsWith('gerada') && q.tipo !== 'antesdepois';
}

export function chaveAudio(q, parte = '') {
  return `q/${q.id}${parte ? `-${parte}` : ''}`;
}

// O Zé lê só a pergunta: as alternativas ficam na tela (lidas em voz alta, atrasavam a resposta).
export function textoLeitura(q) {
  switch (q.tipo) {
    case 'multipla': case 'cena': return q.pergunta;
    case 'logica': case 'memoria': return q.enunciado;
    case 'vf': return q.afirmacao;
    case 'pistas': return `O tema é: ${q.tema}.`;
    case 'pensou': return `${q.tema}. O que a maioria vai escrever?`;
    case 'antesdepois': return `O que veio primeiro: ${q.opcoes[0]}, ou ${q.opcoes[1]}?`;
    case 'ditado': return `${q.inicio}...`;
    case 'maioria': case 'provavel': return q.pergunta;
    case 'emoji': return 'Que charada é essa?'; // os emojis não se leem: o Zé fala a dica depois
    case 'lorota': return `O que significa ${q.palavra}?`;
    case 'local': return `Onde fica ${q.lugar}?`;
    case 'rabisco': return 'Hora de desenhar!'; // a palavra é segredo: o Zé fala uma frase fixa
    default: return q.enunciado;
  }
}

/** Antes ou Depois: os dois anos, para a revelação ("Telefone: 1876 · Cinema: 1895"). */
export function textoAnos(q) {
  return q.opcoes.map((o, i) => `${o}: ${q.anos[i]}`).join(' · ');
}

/** Pensou Igual: o que o apresentador diz ao mostrar os grupos. */
export function textoRevelacaoPensou(grupos = []) {
  const top = grupos[0];
  if (!top) return 'Ninguém escreveu nada!';
  if (top.ids.length < 2) return 'Ninguém pensou igual!';
  if (grupos[1] && grupos[1].ids.length === top.ids.length) return `Empate entre ${top.rotulo} e ${grupos[1].rotulo}!`;
  return `A mais escrita foi: ${top.rotulo}!`;
}

export function textoPista(q, i) {
  return `${ORDINAIS[i]} pista: ${q.pistas[i]}.`;
}

export function formatarNumero(n) {
  return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

/** O número como a pergunta pede: ano não leva ponto ("Em que ano…?" mostra 1969, e não 1.969). */
export function numeroDaPergunta(q, n) {
  return /\bque ano\b/i.test(q?.enunciado ?? '') ? String(n) : formatarNumero(n);
}

export function textoResposta(q) {
  switch (q.tipo) {
    case 'multipla': case 'logica': case 'memoria': case 'ditado': case 'cena': return q.alternativas[q.correta];
    case 'vf': return q.verdadeiro ? 'Verdadeiro' : 'Falso';
    case 'pistas': case 'emoji': return q.resposta;
    case 'maioria': case 'provavel': return '';
    case 'lorota': return q.definicao;
    case 'local': return q.onde;
    case 'rabisco': return q.palavra;
    case 'pensou': return q.grupos?.[0]?.[0] ?? '';
    case 'antesdepois': return q.opcoes[q.correta];
    case 'ordenar': return q.itens.join(', ');
    default: return `${numeroDaPergunta(q, q.resposta)}${q.unidade ? ` ${q.unidade}` : ''}`;
  }
}

/**
 * Rabisco: a palavra escondida, uma marca por letra ("_ _ _ _"); espaço e hífen aparecem.
 * Com `primeira`, mostra a primeira letra de cada palavra (a dica do meio do tempo).
 */
export function mascaraPalavra(palavra, primeira = false) {
  return String(palavra).split(' ').map((p) => [...p].map((ch, i) => {
    if (ch === '-') return '-';
    return primeira && i === 0 ? ch.toUpperCase() : '_';
  }).join(' ')).join('   ');
}

/** Emojinário: a dica mostra a primeira letra de cada palavra ("O R__ L___"). */
export function dicaLetras(resposta) {
  // a primeira letra de cada palavra (e depois do hífen: "Cachorro-quente" → "C_______-Q_____")
  return String(resposta).split(' ').filter(Boolean).map((p) => [...p].map((ch, i, cs) => {
    if (i === 0 || cs[i - 1] === '-' || !/\p{L}|\p{N}/u.test(ch)) return ch.toUpperCase();
    return '_';
  }).join('')).join('  ');
}

/** O que um jogador respondeu, em texto curto (revelação no celular e na TV). */
export function textoValor(q, valor) {
  if (valor == null) return '';
  switch (q.tipo) {
    case 'multipla': case 'logica': case 'memoria': case 'ditado': return `${LETRAS[valor]} · ${q.alternativas[valor]}`;
    case 'maioria': return q.opcoes[valor] ?? '';
    case 'vf': return valor ? 'Verdadeiro' : 'Falso';
    case 'pistas': case 'pensou': case 'emoji': case 'provavel': case 'rabisco': case 'lorota': return String(valor);
    case 'local': return valor.km != null ? `${formatarNumero(valor.km)} km` : '';
    case 'antesdepois': return q.opcoes[valor] ?? '';
    case 'ordenar': return valor.map((i) => q.itens[i]).join(', ');
    default: return `${numeroDaPergunta(q, valor)}${q.unidade ? ` ${q.unidade}` : ''}`;
  }
}

export function textoRevelacao(q) {
  // Onde Fica Isso?: a ordem das alternativas é sorteada, então o Zé diz o lugar, não a letra
  if (q.tipo === 'foto' || q.imagem) return `${q.lugar}: ${q.onde}!`;
  if (q.tipo === 'vf') return q.verdadeiro ? 'Verdadeiro!' : `Falso! ${q.explicacao ?? ''}`.trim();
  if (q.tipo === 'ordenar') return `A ordem certa é: ${q.itens.join(', ')}.`;
  if (q.tipo === 'antesdepois') return `${q.opcoes[q.correta]} veio primeiro!`;
  if (q.tipo === 'ditado') return `${q.completo}!`;
  if (q.tipo === 'lorota') return `${q.palavra}: ${q.definicao}`;
  if (q.tipo === 'local') return `${q.lugar}: ${q.onde}!`;
  if (q.tipo === 'rabisco') return `A palavra era: ${q.palavra}!`;
  if (['multipla', 'logica', 'memoria', 'cena'].includes(q.tipo)) {
    return `A resposta certa é a ${LETRAS[q.correta]}: ${q.alternativas[q.correta]}!`;
  }
  return `A resposta certa é: ${textoResposta(q)}!`;
}

/** Todos os trechos com áudio de uma pergunta do banco: [{chave, texto}]. */
export function trechosDaPergunta(q) {
  // Onde Fica Isso?: a leitura é uma fala fixa do Zé; só a revelação grava
  if (q.tipo === 'foto') return [{ chave: chaveAudio(q, 'r'), texto: textoRevelacao(q) }];
  // no Emojinário a leitura é uma fala fixa do Zé (os emojis não se leem): só a resposta grava
  // no Rabisco a palavra é segredo: também só grava a revelação
  const t = q.tipo === 'emoji' || q.tipo === 'rabisco' ? [] : [{ chave: chaveAudio(q), texto: textoLeitura(q) }];
  if (q.tipo === 'pistas') q.pistas.forEach((_, i) => t.push({ chave: chaveAudio(q, `p${i + 1}`), texto: textoPista(q, i) }));
  // no Pensou Igual e nas rodadas de votar a revelação depende da turma (falas fixas)
  const semRevelacao = ['pensou', 'maioria', 'provavel'].includes(q.tipo) || (q.tipo === 'vf' && q.verdadeiro);
  if (!semRevelacao) t.push({ chave: chaveAudio(q, 'r'), texto: textoRevelacao(q) });
  return t.map((x) => ({ ...x, texto: textoFalado(x.texto) }));
}

// ------------------------------------------------------------ texto para a voz do sistema

const LETRA_FALADA = { A: 'Á', B: 'Bê', C: 'Cê', D: 'Dê' };

// "1 Samuel" se lê "Primeiro Samuel" (livro) e "1 Coríntios", "Primeira Coríntios" (carta)
const LIVROS_NUMERADOS = /(?<![\d.,])([123]) (Samuel|Reis|Crônicas|Coríntios|Tessalonicenses|Timóteo|Pedro|João)(?!\p{L})/gu;
// capítulo e versículo só depois do nome de um livro: "12:45" num relógio continua sendo hora
const VERSICULO = /((?:Gênesis|Êxodo|Salmos?|Provérbios|Eclesiastes|Isaías|Jeremias|Mateus|Marcos|Lucas|João|Atos|Romanos|Coríntios|Hebreus|Apocalipse) \d{1,3}):(\d{1,3})(?!\d)/gu;
const ORDINAL_LIVRO = { 1: 'Primeir', 2: 'Segund', 3: 'Terceir' };
const LIVRO_MASCULINO = new Set(['Samuel', 'Reis', 'Crônicas']);

/** O que se escreve de um jeito e se fala de outro: "1 Reis" → "Primeiro Reis", "João 3:16" → "João 3, 16" e "Caras & Bocas" → "Caras e Bocas". */
export function textoFalado(texto) {
  return String(texto ?? '')
    .replace(LIVROS_NUMERADOS, (_, n, livro) => `${ORDINAL_LIVRO[n]}${LIVRO_MASCULINO.has(livro) ? 'o' : 'a'} ${livro}`)
    .replace(VERSICULO, '$1, $2')
    .replace(/ & /g, ' e ');
}
const TROCAS = [
  [/km²/g, ' quilômetros quadrados'],
  [/(\d)\s*m²/g, '$1 metros quadrados'],
  [/km\/h/g, ' quilômetros por hora'],
  [/°C/g, ' graus Celsius'],
  [/°/g, ' graus'],
  [/(\d)\s*%/g, '$1 por cento'],
  [/\bkm\b/g, 'quilômetros'],
  [/\bcm\b/g, 'centímetros'],
  [/\bml\b/g, 'mililitros'],
  [/\brpm\b/g, 'rotações por minuto'],
  [/\s&\s/g, ' e '],
  [/[«»"“”]/g, ''],
];

/** Ajusta o texto para a voz sintética do navegador soar mais natural. */
export function paraVoz(texto) {
  let t = textoFalado(texto);
  // "A: Paris." vira "Á, Paris." (senão a voz lê o "A" como artigo)
  t = t.replace(/(^|[\s.!?])([ABCD]): /g, (_, antes, l) => `${antes}${LETRA_FALADA[l]}, `);
  for (const [de, para] of TROCAS) t = t.replace(de, para);
  return t.replace(/\s{2,}/g, ' ').trim();
}

/** Corta em frases de até `max` letras (vozes do Chrome param sozinhas em falas longas). */
export function frasesParaVoz(texto, max = 180) {
  const frases = paraVoz(texto).match(/[^.!?]+[.!?]*/g) ?? [];
  const pedacos = [];
  let atual = '';
  for (const f of frases.map((x) => x.trim()).filter(Boolean)) {
    if (atual && (atual.length + f.length + 1) > max) { pedacos.push(atual); atual = ''; }
    if (f.length > max) {
      // frase gigante: quebra nas vírgulas
      for (const parte of f.split(/(?<=,)\s+/)) {
        if (atual && (atual.length + parte.length + 1) > max) { pedacos.push(atual); atual = ''; }
        atual = atual ? `${atual} ${parte}` : parte;
      }
    } else {
      atual = atual ? `${atual} ${f}` : f;
    }
  }
  if (atual) pedacos.push(atual);
  return pedacos;
}
