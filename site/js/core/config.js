// Configuração da partida: pacotes prontos e o "Personalizar" do diretor.
import { RODADAS, TEMAS, temaDe } from './conteudo.js';
import { PONTOS as PONTOS_PAVIO } from './pontuacao.js';
import { GENIUS_VOLTAS_PADRAO } from './genius.js';
import { IMPOSTOR_MIN_JOGADORES, IMPOSTOR_JOGOS_PADRAO } from './impostor.js';
import { QE_MIN_JOGADORES, QE_PERGUNTAS_PADRAO } from './quemescreveu.js';
import { PRESENTE_MIN_JOGADORES } from './presente.js';
import { TIMES_MIN_JOGADORES, TIMES_PERGUNTAS_PADRAO } from './times.js';
import { FORA_DAS_EQUIPES } from './equipes.js';
import { CASSINO_MIN_JOGADORES, CASSINO_PERGUNTAS_PADRAO, perguntasPadraoCassino } from './cassino.js';

/** Segundos para responder, por tipo de pergunta (pistas = segundos de cada vez no duelo). */
export const TEMPOS = {
  multipla: 20,
  logica: 30,
  ordenar: 30,
  conta: 25,
  estimativa: 25,
  memoria: 15,
  pistas: 20,
  vf: 5,
  pensou: 25,
  antesdepois: 6,
  emoji: 30,
  maioria: 12,
  ditado: 20,
  provavel: 15,
  lorota: 50,
  local: 25,
  foto: 25, // Onde Fica Isso?: olhar a foto antes de escolher o lugar
  rabisco: 70,
  cena: 15, // Jogo da Memória: responder de cabeça, sem a imagem
};

/** Jogo da Memória: segundos que a imagem fica na tela antes da pergunta. */
export const TEMPO_IMAGEM = 5;

/** Lorota: segundos para votar em qual definição é a verdadeira. */
export const TEMPO_VOTO_LOROTA = 25;

/** Rabisco: a primeira letra aparece nesta fração do tempo. */
export const DICA_RABISCO = 0.5;

/** Emojinário: a dica aparece depois destes segundos; cada um tem estas chances de chutar. */
export const DICA_EMOJI = 10;
export const CHANCES_EMOJI = 3;

/** Rodadas de votar na sala: com menos gente que isto não tem graça (cara ou coroa). */
// Vem pro X1 funciona com 2, mas só entra nas partidas prontas com 4 ou mais (mais duelos)
export const MIN_JOGADORES = { fuja: 3, provavel: 3, lorota: 3, rabisco: 2, x1: 4, codeboom: 2, genius: 2, impostor: IMPOSTOR_MIN_JOGADORES, quemescreveu: QE_MIN_JOGADORES, cassino: CASSINO_MIN_JOGADORES, times: TIMES_MIN_JOGADORES, presente: PRESENTE_MIN_JOGADORES };

/** Rodadas compridas (cada pergunta passa de um minuto): ficam fora da partida Rápida. */
export const DEMORADAS = new Set(['lorota', 'rabisco', 'codeboom', 'impostor', 'quemescreveu', 'cassino']);

/** Rodadas que não dobram na última posição (o valor já é apostado): não fecham a partida. */
export const SEM_DOBRO = new Set(['aposta', 'cassino']);

/** Mão na Campainha: segundos para alguém apertar e, depois, para quem apertou responder. */
export const TEMPO_CAMPAINHA = 15;
export const TEMPO_VEZ_CAMPAINHA = 8;

/** Ladrão de Pontos: segundos para escolher de quem roubar. */
export const TEMPO_ROUBO = 12;
/** Vem pro X1 e Três Pistas: tempo para quem está de fora votar em quem vai ganhar o duelo. */
export const TEMPO_VOTO_DUELO = 10;
/** As fases dessa votação, uma para cada jogo. */
export const FASES_VOTO_DUELO = ['x1Votando', 'pistasVotando'];

/** Mini-games: Pergunta Relâmpago, Às Cegas (alternativas antes), Alternativas Sumindo e o Coringa. */
export const TEMPO_RELAMPAGO = 5;
export const TEMPO_CEGAS = 5;
export const PASSO_SUMINDO = 4;
export const TEMPO_CORINGA = 12;

/** Code BOOM: segundos para esconder o código e para cada chute. */
export const TEMPO_CODIGO_BOOM = 30;
export const TEMPO_CHUTE_BOOM = 20;

/** Segundos para apostar (Aposta e Na Berlinda). */
export const TEMPO_APOSTA = 12;

export const FATORES_TEMPO = { curto: 0.75, normal: 1, longo: 1.5 };

export const LIMITES_CONFIG = {
  rodadasMin: 1,
  rodadasMax: 10,
  perguntasMin: 2,
  perguntasMax: 15,
  vfMin: 5,
  vfMax: 20,
  voltasMin: 1,
  voltasMax: 3,
  perguntasBerlindaMax: 30,
  baloesMin: 1,
  baloesMax: 6,
  ultimoMin: 4,
};

/** Rodadas em que a quantidade é "por pessoa" (cada um joga o mesmo número de vezes). */
export const POR_PESSOA = new Set(['berlinda', 'pistas', 'rabisco']);

/** Quantidade padrão ao escolher o tipo de rodada (Berlinda e Três Pistas: vezes por pessoa). */
export function qtdPadrao(tipo, nJogadores) {
  if (tipo === 'vf' || tipo === 'antesdepois') return 10;
  if (tipo === 'ultimo') return 8;
  if (tipo === 'bomba') return 3;
  if (tipo === 'lorota') return 4;
  if (tipo === 'fotos' || tipo === 'jogodamemoria') return 6;
  if (tipo === 'codeboom') return 6;
  if (tipo === 'genius') return GENIUS_VOLTAS_PADRAO;
  if (tipo === 'impostor') return IMPOSTOR_JOGOS_PADRAO;
  if (tipo === 'quemescreveu') return QE_PERGUNTAS_PADRAO;
  // Cassino: uma pergunta por jogador (cada um abre uma vez), de 3 a 6
  if (tipo === 'cassino') return nJogadores == null ? CASSINO_PERGUNTAS_PADRAO : perguntasPadraoCassino(nJogadores);
  if (tipo === 'times') return TIMES_PERGUNTAS_PADRAO;
  if (POR_PESSOA.has(tipo) || tipo === 'x1' || tipo === 'presente') return 1;
  return 5;
}

export function limitesQtd(tipo) {
  const L = LIMITES_CONFIG;
  if (tipo === 'vf' || tipo === 'antesdepois') return { min: L.vfMin, max: L.vfMax };
  if (tipo === 'ultimo') return { min: L.ultimoMin, max: L.perguntasMax };
  if (tipo === 'x1' || tipo === 'presente') return { min: 1, max: 1 };
  if (tipo === 'codeboom') return { min: 3, max: 10 };
  if (tipo === 'genius') return { min: 5, max: 25 };
  if (tipo === 'impostor') return { min: 1, max: 3 };
  if (tipo === 'quemescreveu') return { min: 1, max: 4 };
  if (tipo === 'cassino') return { min: 2, max: 8 };
  if (tipo === 'times') return { min: 3, max: 10 };
  if (POR_PESSOA.has(tipo)) return { min: L.voltasMin, max: L.voltasMax };
  if (tipo === 'bomba') return { min: L.baloesMin, max: L.baloesMax };
  return { min: L.perguntasMin, max: L.perguntasMax };
}

/** "6 perguntas", "10 frases", "1 por pessoa" (Berlinda e Três Pistas: quantas vezes cada um joga). */
export function rotuloQtd(r) {
  const n = r.perguntas;
  if (r.tipo === 'vf') return `${n} frases`;
  if (POR_PESSOA.has(r.tipo)) return `${n} por pessoa`;
  if (r.tipo === 'bomba') return n === 1 ? '1 balão' : `${n} balões`;
  if (r.tipo === 'pensou') return `${n} temas`;
  if (r.tipo === 'antesdepois') return `${n} duplas`;
  if (r.tipo === 'ultimo') return `até ${n} perguntas`;
  if (r.tipo === 'fotos') return `${n} fotos`;
  if (r.tipo === 'x1') return 'um duelo por dupla';
  if (r.tipo === 'presente') return 'um presente por pessoa';
  if (r.tipo === 'codeboom') return `até ${n} turnos`;
  if (r.tipo === 'genius') return `até ${n} voltas`;
  if (r.tipo === 'impostor') return n === 1 ? '1 jogo' : `${n} jogos`;
  if (r.tipo === 'quemescreveu') return n === 1 ? '1 pergunta' : `${n} perguntas`;
  if (r.tipo === 'cassino') return `${n} mãos`;
  return `${n} perguntas`;
}

// Partidas prontas: só o tamanho é fixo. Os quadros são sorteados cada vez que o diretor
// escolhe a partida (tocar de novo sorteia outros), sem repetir quadro na mesma partida.
export const PACOTES = {
  rapida: { nome: 'Rápida', minutos: 10, qtdRodadas: 3, ritmo: 0.8 },
  normal: { nome: 'Normal', minutos: 20, qtdRodadas: 5, ritmo: 1 },
  festa: { nome: 'Festa', minutos: 30, qtdRodadas: 6, ritmo: 1 },
  longa: { nome: 'Longa', minutos: 40, qtdRodadas: 8, ritmo: 1 },
};

/** Este jogo entra na partida? (tem gente para ele e, no modo Equipes, ele não é uma rodada de times) */
const cabeNaPartida = (tipo, nJogadores, equipes) => (MIN_JOGADORES[tipo] ?? 1) <= nJogadores && !(equipes && FORA_DAS_EQUIPES.has(tipo));

/** Sorteia os quadros de uma partida pronta, cada um com a quantidade padrão dele. */
export function sortearRodadas(pacote, rng = Math.random, nJogadores = Infinity, equipes = false) {
  const p = PACOTES[pacote] ?? PACOTES.normal;
  const tipos = Object.keys(RODADAS)
    .filter((t) => cabeNaPartida(t, nJogadores, equipes) && !(pacote === 'rapida' && DEMORADAS.has(t)));
  for (let i = tipos.length - 1; i > 0; i -= 1) {
    const k = Math.floor(rng() * (i + 1));
    [tipos[i], tipos[k]] = [tipos[k], tipos[i]];
  }
  const escolhidos = tipos.slice(0, Math.min(p.qtdRodadas, tipos.length));
  // a última rodada vale dobro, e a Aposta e o Cassino não dobram: elas não fecham a partida
  const ultimo = escolhidos.length - 1;
  if (ultimo > 0 && SEM_DOBRO.has(escolhidos[ultimo])) {
    const troca = escolhidos.findIndex((t) => !SEM_DOBRO.has(t));
    if (troca >= 0) [escolhidos[troca], escolhidos[ultimo]] = [escolhidos[ultimo], escolhidos[troca]];
  }
  return escolhidos.map((tipo) => {
    const { min, max } = limitesQtd(tipo);
    const n = Math.round(qtdPadrao(tipo, nJogadores) * p.ritmo);
    return { tipo, perguntas: Math.min(Math.max(n, min), max) };
  });
}

/**
 * Personalizada com pouca gente: o Jogo do Impostor e o Time contra Time precisam de 4 jogadores, e o Quem Escreveu? e o Presente de Grego, de 3;
 * sem eles a rodada sai (a não ser que fosse a única rodada da partida: aí o diretor vê o aviso
 * e a TV pula a rodada).
 */
const COM_MINIMO_NA_PERSONALIZADA = ['impostor', 'quemescreveu', 'cassino', 'times', 'presente'];
function semImpostorSeFaltaGente(config, nJogadores) {
  const falta = (r) => COM_MINIMO_NA_PERSONALIZADA.includes(r.tipo) && nJogadores < MIN_JOGADORES[r.tipo];
  if (!config.rodadas.some(falta)) return config;
  const rodadas = config.rodadas.filter((r) => !falta(r));
  return rodadas.length && rodadas.length < config.rodadas.length ? { ...config, rodadas } : config;
}

/**
 * Partida pronta com pouca gente: troca as rodadas de votar na sala por outras que ainda não
 * estão na partida. A personalizada fica como o diretor montou.
 */
export function ajustarAoGrupo(config, nJogadores, rng = Math.random) {
  if (!PACOTES[config.pacote]) return semImpostorSeFaltaGente(config, nJogadores);
  return ajustarPronta(cassinoDoGrupo(config, nJogadores), nJogadores, rng);
}

/** Partida pronta: o Cassino ganha uma pergunta por jogador (cada um abre uma vez), de 3 a 6. */
function cassinoDoGrupo(config, nJogadores) {
  if (!config.rodadas.some((r) => r.tipo === 'cassino')) return config;
  const n = qtdPadrao('cassino', nJogadores);
  return { ...config, rodadas: config.rodadas.map((r) => (r.tipo === 'cassino' ? { ...r, perguntas: n } : r)) };
}

function ajustarPronta(config, nJogadores, rng) {
  const cabe = (r) => cabeNaPartida(r.tipo, nJogadores, config.equipes);
  if (config.rodadas.every(cabe)) return config;
  const usados = new Set(config.rodadas.map((r) => r.tipo));
  const sobra = sortearRodadas(config.pacote, rng, nJogadores, config.equipes).concat(sortearRodadas('longa', rng, nJogadores, config.equipes))
    .filter((r) => !usados.has(r.tipo) && usados.add(r.tipo));
  const rodadas = config.rodadas.map((r) => (cabe(r) ? r : sobra.shift() ?? null))
    .filter(Boolean);
  // a última vale dobro e a Aposta e o Cassino não dobram: elas não fecham a partida
  const u = rodadas.length - 1;
  if (u > 0 && SEM_DOBRO.has(rodadas[u].tipo)) {
    const troca = rodadas.findIndex((r) => !SEM_DOBRO.has(r.tipo));
    if (troca >= 0) [rodadas[troca], rodadas[u]] = [rodadas[u], rodadas[troca]];
  }
  return { ...config, rodadas };
}

/**
 * Troca o modo da partida: `equipes` true (os pontos vão para a equipe) ou false (individual). No modo
 * Equipes a rodada Time contra Time sai: na partida pronta entra outra no lugar, na montada à mão ela
 * só sai da lista (se era a única, entra a Múltipla Escolha).
 */
export function comModo(config, equipes, rng = Math.random) {
  const { equipes: _, ...resto } = config; // eslint-disable-line no-unused-vars
  if (!equipes) return resto;
  const nova = { ...resto, equipes: true };
  if (!nova.rodadas.some((r) => FORA_DAS_EQUIPES.has(r.tipo))) return nova;
  if (PACOTES[nova.pacote]) return ajustarPronta(nova, Infinity, rng);
  const rodadas = nova.rodadas.filter((r) => !FORA_DAS_EQUIPES.has(r.tipo));
  return { ...nova, rodadas: rodadas.length ? rodadas : [{ tipo: 'multipla', perguntas: qtdPadrao('multipla') }] };
}

export function configDoPacote(pacote = 'normal', rng = Math.random) {
  return {
    pacote: PACOTES[pacote] ? pacote : 'normal',
    rodadas: sortearRodadas(PACOTES[pacote] ? pacote : 'normal', rng),
    tempo: 'normal',
    categorias: Object.keys(TEMAS),
  };
}

function limitar(n, min, max, padrao) {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return padrao;
  return Math.min(Math.max(v, min), max);
}

/** Aceita o que vier do celular do diretor e devolve uma configuração válida. */
export function normalizarConfig(entrada) {
  const base = configDoPacote(entrada?.pacote);
  if (!entrada || typeof entrada !== 'object') return base;
  const L = LIMITES_CONFIG;
  let rodadas = Array.isArray(entrada.rodadas) ? entrada.rodadas : base.rodadas;
  rodadas = rodadas
    .filter((r) => r && r.tipo in RODADAS)
    .slice(0, L.rodadasMax)
    .map((r) => {
      const { min, max } = limitesQtd(r.tipo);
      return { tipo: r.tipo, perguntas: limitar(r.perguntas, min, max, qtdPadrao(r.tipo)) };
    });
  if (rodadas.length < L.rodadasMin) rodadas = base.rodadas;
  const tempo = entrada.tempo in FATORES_TEMPO ? entrada.tempo : 'normal';
  let categorias = Array.isArray(entrada.categorias)
    // aceita também as categorias antigas (configuração guardada antes da união dos temas)
    ? [...new Set(entrada.categorias.map(temaDe).filter((c) => c in TEMAS))]
    : base.categorias;
  if (!categorias.length) categorias = base.categorias;
  // mini-games ligados é o padrão; só `miniGames: false` (explícito) desliga todos, os relâmpago também
  const config = {
    pacote: entrada.pacote in PACOTES ? entrada.pacote : 'personalizado', rodadas, tempo, categorias,
    ...(entrada.miniGames === false ? { miniGames: false } : {}),
  };
  return entrada.equipes === true ? comModo(config, true) : config;
}

/** Segundos do tipo × fator do tempo escolhido, em ms. */
export function segundosMs(seg, tempo = 'normal') {
  return Math.round(seg * (FATORES_TEMPO[tempo] ?? 1) * 1000);
}

/** Milissegundos para responder esta pergunta (pistas: cada vez do duelo). */
export function tempoRespostaMs(tipo, tempo = 'normal') {
  const fator = FATORES_TEMPO[tempo] ?? 1;
  const seg = TEMPOS[tipo] ?? 20;
  if (tipo === 'vf') return seg * 1000; // relâmpago não estica
  return Math.round(seg * fator * 1000);
}

/** Balão-Bomba: o pavio é sorteado e ninguém vê (estica com o tempo longo). */
export function pavioMs(tempo = 'normal', rng = Math.random) {
  const fator = FATORES_TEMPO[tempo] ?? 1;
  const { bombaPavioMin: a, bombaPavioMax: b } = PONTOS_PAVIO;
  return Math.round((a + rng() * (b - a)) * fator * 1000);
}

export function tempoApostaMs(tempo = 'normal') {
  return Math.round(TEMPO_APOSTA * (FATORES_TEMPO[tempo] ?? 1) * 1000);
}
