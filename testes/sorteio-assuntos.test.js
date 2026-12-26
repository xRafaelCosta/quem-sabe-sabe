// O sorteio das perguntas divide por igual entre os assuntos, não importa quantas cada um tem
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { criarRng } from '../site/js/core/aleatorio.js';
import { TEMAS, assuntoDe, temaDaPergunta, nomeDoTema } from '../site/js/core/conteudo.js';
import { montarRodadas, sortearPorAssunto } from '../site/js/core/selecao.js';

const PASTA = new URL('../site/dados/perguntas/', import.meta.url);
const banco = readdirSync(PASTA).flatMap((f) => JSON.parse(readFileSync(new URL(f, PASTA), 'utf8')));

/** Assuntos das perguntas de `partidas` partidas, cada uma numa TV sem histórico. */
function assuntosSorteados(tipo, temas, partidas = 40, perguntas = 10) {
  const rng = criarRng(3);
  const saiu = [];
  for (let i = 0; i < partidas; i += 1) {
    const { rodadas } = montarRodadas({ rodadas: [{ tipo, perguntas }], categorias: temas, miniGames: false }, banco, new Set(), rng, 4);
    saiu.push(...rodadas[0].perguntas.flatMap((q) => q.fila ?? [q]).filter((q) => q.categoria).map(assuntoDe));
  }
  return saiu;
}
const parte = (lista, assunto) => lista.filter((a) => a === assunto).length / lista.length;

test('com todos os temas, a Bíblia sai perto de uma em cada 25, mesmo com muito mais perguntas', () => {
  for (const tipo of ['multipla', 'vf']) {
    const p = parte(assuntosSorteados(tipo, Object.keys(TEMAS), 100), 'biblia');
    assert.ok(p > 0.015 && p < 0.065, `${tipo}: ${(100 * p).toFixed(1)}%`);
  }
});

test('Balão-Bomba: só tem gerais e Bíblia, e a Bíblia não vira metade das perguntas', () => {
  const p = parte(assuntosSorteados('bomba', Object.keys(TEMAS), 30, 2), 'biblia');
  assert.ok(p < 0.09, `${(100 * p).toFixed(1)}%`);
});

test('só com a Bíblia escolhida, todas as perguntas são da Bíblia', () => {
  for (const tipo of ['multipla', 'vf', 'emoji', 'rabisco']) {
    assert.deepEqual([...new Set(assuntosSorteados(tipo, ['biblia'], 5, 6))], ['biblia'], tipo);
  }
});

test('assunto sem pergunta naquele jogo cai em conhecimentos gerais; sem eles, em um dos que têm', () => {
  const q = (categoria, dificuldade = 'facil') => ({ categoria, dificuldade });
  const rng = criarRng(9);
  const saiu = (lista) => Array.from({ length: 300 }, () => sortearPorAssunto(lista, ['biblia', 'musica', 'carros', 'gerais'], rng).categoria);
  const comGerais = saiu([q('biblia'), q('gerais')]);
  assert.ok(Math.abs(parte(comGerais, 'biblia') - 0.25) < 0.08);
  assert.ok(Math.abs(parte(saiu([q('biblia'), q('musica')]), 'biblia') - 0.5) < 0.1);
  // a dificuldade segue os pesos dentro do assunto; se ele não tem aquela, vale a que tiver
  const pesos = { facil: 0, media: 0, dificil: 1 };
  for (let i = 0; i < 40; i += 1) {
    const r = sortearPorAssunto([q('biblia'), q('biblia', 'dificil'), q('musica')], ['biblia', 'musica'], rng, pesos);
    assert.equal(r.dificuldade, r.categoria === 'biblia' ? 'dificil' : 'facil');
  }
});

test('Filmes, séries, desenhos e animes: anime sai na metade dos outros, e o resto se divide por igual', () => {
  for (const tipo of ['multipla', 'vf']) {
    const saiu = assuntosSorteados(tipo, ['telas'], 100);
    assert.deepEqual([...new Set(saiu)].sort(), ['anime', 'desenhos', 'filmes', 'herois', 'series']);
    assert.ok(parte(saiu, 'anime') > 0.06 && parte(saiu, 'anime') < 0.16, `${tipo}, anime: ${parte(saiu, 'anime')}`);
    for (const a of ['filmes', 'series', 'desenhos', 'herois']) assert.ok(parte(saiu, a) > 0.16 && parte(saiu, a) < 0.29, `${tipo}, ${a}: ${parte(saiu, a)}`);
  }
});

test('a pergunta que mudou de assunto vai para o tema certo, na partida e na tela', () => {
  const beatles = banco.find((q) => q.id === 'mc-cultura-pop-107');
  assert.equal(temaDaPergunta(beatles), 'musica');
  assert.equal(nomeDoTema(beatles), 'Música');
  assert.equal(temaDaPergunta(banco.find((q) => q.id === 'mc-nerd-069')), 'telas');
  assert.equal(nomeDoTema({ tipo: 'conta' }), null, 'conta gerada não tem tema');
  assert.ok(!assuntosSorteados('multipla', ['telas'], 30).includes('musica'));
});
