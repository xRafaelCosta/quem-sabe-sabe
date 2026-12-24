// Modo Equipes (a partida inteira, não uma rodada): a sala vira duas equipes e os pontos de cada um
// vão para o total da equipe. Quem dirige escolhe "Individual" ou "Equipes" antes de começar.
// Módulo puro (sem DOM): a TV, o celular e os testes usam o mesmo código.
import { TIMES } from './times.js';

export const EQUIPES_MIN_JOGADORES = 4;
export const TAMANHO_NOME_EQUIPE = 16;

/** Segundos para o líder sorteado escrever o nome da equipe. */
export const TEMPO_NOME_EQUIPE = 30;

/** O que acontece antes da primeira rodada: o sorteio, o nome de cada equipe e o confronto. */
export const FASES_EQUIPES = ['equipesSorteio', 'equipesNome', 'equipesProntas'];

/** Rodadas que já são de times: não entram na partida em equipes. */
export const FORA_DAS_EQUIPES = new Set(['times']);

/** Quantas pessoas faltam para as equipes fecharem (número par, a partir de 4). Zero: já dá. */
export function faltamParaEquipes(n) {
  if (n < EQUIPES_MIN_JOGADORES) return EQUIPES_MIN_JOGADORES - n;
  return n % 2;
}

/** Por que o modo Equipes ainda não pode começar (null: já pode). */
export function avisoEquipes(n) {
  const faltam = faltamParaEquipes(n);
  if (!faltam) return null;
  if (n < EQUIPES_MIN_JOGADORES) return `As equipes precisam de ${EQUIPES_MIN_JOGADORES} pessoas: ${faltam === 1 ? 'falta 1' : `faltam ${faltam}`}.`;
  return `As equipes precisam de número par: são ${n} pessoas, falta 1.`;
}

/** O mesmo aviso, curto, para a TV. */
export function avisoCurtoEquipes(n) {
  const faltam = faltamParaEquipes(n);
  if (!faltam) return null;
  return n < EQUIPES_MIN_JOGADORES ? (faltam === 1 ? 'Falta 1 pessoa' : `Faltam ${faltam} pessoas`) : 'Falta 1 pessoa para dar par';
}

export function limparNomeEquipe(nome) {
  // o corte no meio de um emoji deixaria meio símbolo no fim
  return String(nome ?? '').replace(/\s+/g, ' ').trim().slice(0, TAMANHO_NOME_EQUIPE).replace(/[\uD800-\uDBFF]$/, '').trim();
}

const semAcento = (nome) => nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** "Os Feras" e "os férás" são o mesmo nome. */
export const mesmoNomeEquipe = (a, b) => semAcento(a) === semAcento(b);

/** O nome que aparece: o que o líder escreveu ou a cor da equipe. */
export const nomeDaEquipe = (equipes, lado) => equipes?.nomes[lado] || `Equipe ${TIMES[lado].nome}`;

/** Um dos dois nomes é comprido? A letra encolhe nas duas equipes, para ficarem do mesmo tamanho. */
export const nomesCompridos = (equipes) => [0, 1].some((lado) => nomeDaEquipe(equipes, lado).length > 14);

/** De que lado está cada um: 0, 1 ou null (chegou no meio e ainda espera). */
export function ladoNasEquipes(equipes, id) {
  const k = equipes ? equipes.ids.findIndex((ids) => ids.includes(id)) : -1;
  return k === -1 ? null : k;
}

/** Uma pessoa de cada equipe por vez, na ordem em que vieram. Começa pela equipe do primeiro. */
export function intercalar(ids, ladoDe) {
  if (!ids.length) return [];
  const primeiro = ladoDe(ids[0]);
  const filas = [ids.filter((id) => ladoDe(id) === primeiro), ids.filter((id) => ladoDe(id) !== primeiro)];
  const ordem = [];
  for (let i = 0; i < Math.max(filas[0].length, filas[1].length); i += 1) {
    for (const f of filas) if (i < f.length) ordem.push(f[i]);
  }
  return ordem;
}

/** Quem está na frente: 0 ou 1; null se empatou. */
export const equipeNaFrente = ([a, b]) => (a === b ? null : a > b ? 0 : 1);
