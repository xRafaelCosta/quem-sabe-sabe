// Contas do menu da partida (sem DOM): grupos de jogos, ordem das rodadas e quem falta na sala.
import { RODADAS, TEMAS } from './conteudo.js';
import { MIN_JOGADORES, SEM_DOBRO, ajustarAoGrupo } from './config.js';
import { FORA_DAS_EQUIPES } from './equipes.js';

/** Os jogos separados por jeito de jogar. Um jogo novo que não estiver aqui cai em "Mais jogos". */
export const GRUPOS = [
  { id: 'perguntas', nome: 'Perguntas', icone: '🧠', tipos: ['multipla', 'pistas', 'emoji', 'ditado', 'fotos', 'ondefica'] },
  { id: 'rapidos', nome: 'Rapidez', icone: '⚡', tipos: ['vf', 'antesdepois', 'campainha', 'bomba'] },
  { id: 'turma', nome: 'A turma', icone: '🎭', tipos: ['impostor', 'presente', 'quemescreveu', 'lorota', 'rabisco', 'provavel', 'pensou', 'fuja'] },
  { id: 'disputa', nome: 'Disputa', icone: '⚔️', tipos: ['x1', 'times', 'cassino', 'aposta', 'berlinda', 'ladrao', 'ultimo'] },
  { id: 'memoria', nome: 'Memória e lógica', icone: '🧩', tipos: ['genius', 'jogodamemoria', 'codeboom', 'raciocinio'] },
];

/** Só os grupos com jogos que existem, e no fim os jogos que ainda não têm grupo. */
export function gruposDeJogos(existentes = Object.keys(RODADAS)) {
  const grupos = GRUPOS.map((g) => ({ ...g, tipos: g.tipos.filter((t) => existentes.includes(t)) })).filter((g) => g.tipos.length);
  const sobra = existentes.filter((t) => !GRUPOS.some((g) => g.tipos.includes(t)));
  return sobra.length ? [...grupos, { id: 'mais', nome: 'Mais jogos', icone: '✨', tipos: sobra }] : grupos;
}

/** Quantos jogadores faltam na sala para este jogo (0: já dá para jogar). */
export const quantosFaltam = (tipo, n) => Math.max(0, (MIN_JOGADORES[tipo] ?? 1) - n);

/** Na partida montada à mão, este jogo sai se faltar gente? (pergunta para a regra que a TV usa) */
export function saiSemGente(tipo, n) {
  const teste = { pacote: 'personalizado', rodadas: [{ tipo, perguntas: 1 }, { tipo: 'multipla', perguntas: 5 }] };
  return ajustarAoGrupo(teste, n).rodadas.length < 2;
}

/** No modo Equipes, os jogos que já são de times não aparecem para escolher. */
export function jogosDoModo(equipes, existentes = Object.keys(RODADAS)) {
  return equipes ? existentes.filter((t) => !FORA_DAS_EQUIPES.has(t)) : existentes;
}

/** Um nome fixo para cada rodada da fila (o mesmo jogo pode aparecer duas vezes). */
export function chavesDasRodadas(rodadas) {
  const vezes = {};
  return rodadas.map(({ tipo }) => { vezes[tipo] = (vezes[tipo] ?? 0) + 1; return `${tipo}-${vezes[tipo]}`; });
}

export function moverRodada(rodadas, de, para) {
  const nova = rodadas.slice();
  const [r] = nova.splice(de, 1);
  nova.splice(Math.min(Math.max(para, 0), nova.length), 0, r);
  return nova;
}

/** A última rodada vale o dobro (menos a Aposta e o Cassino, e partida de uma rodada só). */
export function ultimaDobra(rodadas) {
  return rodadas.length > 1 && !SEM_DOBRO.has(rodadas[rodadas.length - 1].tipo);
}

/** Na TV, até 6 cartazes cabem numa fileira; com mais, eles se dividem em duas. */
export function fileirasDeCartazes(n) {
  const fileiras = n > 6 ? 2 : 1;
  return { fileiras, colunas: Math.ceil(n / fileiras) };
}

/** "Tempo normal · Mini-games ligados · Todos os temas" */
export function resumoAjustes(cfg) {
  const tempo = { curto: 'Tempo curto', longo: 'Tempo longo' }[cfg.tempo] ?? 'Tempo normal';
  const total = Object.keys(TEMAS).length;
  const n = cfg.categorias?.length ?? total;
  const temas = n >= total ? 'Todos os temas' : n === 1 ? `Só ${TEMAS[cfg.categorias[0]]}` : `${n} temas`;
  return [tempo, `Mini-games ${cfg.miniGames === false ? 'desligados' : 'ligados'}`, temas].join(' · ');
}

/** As duas configurações dão a mesma partida? (a que o celular mandou e a que a TV devolveu) */
export function mesmaConfig(a, b) {
  const ficha = (c) => JSON.stringify([c.pacote, Boolean(c.equipes), c.tempo, c.miniGames !== false, [...(c.categorias ?? [])].sort(), (c.rodadas ?? []).map((r) => [r.tipo, r.perguntas])]);
  return ficha(a) === ficha(b);
}
