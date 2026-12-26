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

const contar = (lista) => lista.reduce((c, a) => ({ ...c, [a]: (c[a] ?? 0) + 1 }), {});

test('Filmes, séries, desenhos e animes: os cinco assuntos se revezam, e em toda rodada saem iguais', () => {
  for (const tipo of ['multipla', 'vf', 'antesdepois']) {
    const saiu = assuntosSorteados(tipo, ['telas'], 20, 10);
    for (let i = 0; i < saiu.length; i += 10) {
      assert.deepEqual(contar(saiu.slice(i, i + 10)), contar([...'12'].flatMap(() => ['filmes', 'series', 'desenhos', 'herois', 'anime'])), tipo);
    }
  }
});

test('os outros temas com vários assuntos também se dividem por igual; fitness fica com um terço de Esportes', () => {
  assert.deepEqual(contar(assuntosSorteados('multipla', ['mundo'], 5, 12)), { brasil: 15, mundo: 15, historia: 15, folclore: 15 });
  assert.deepEqual(contar(assuntosSorteados('vf', ['ciencia'], 5, 12)), { ciencia: 20, tecnologia: 20, corpo: 20 });
  assert.deepEqual(contar(assuntosSorteados('multipla', ['esportes'], 5, 12)), { esportes: 40, fitness: 20 });
});

test('com todos os temas, nenhum assunto volta antes de os outros saírem', () => {
  const saiu = assuntosSorteados('multipla', Object.keys(TEMAS), 5, 20);
  for (let i = 0; i < saiu.length; i += 20) assert.equal(new Set(saiu.slice(i, i + 20)).size, 20);
});

test('a pergunta que mudou de assunto vai para o tema certo, na partida e na tela', () => {
  const beatles = banco.find((q) => q.id === 'mc-cultura-pop-107');
  assert.equal(temaDaPergunta(beatles), 'musica');
  assert.equal(nomeDoTema(beatles), 'Música');
  assert.equal(temaDaPergunta(banco.find((q) => q.id === 'mc-nerd-069')), 'telas');
  assert.equal(nomeDoTema({ tipo: 'conta' }), null, 'conta gerada não tem tema');
  assert.ok(!assuntosSorteados('multipla', ['telas'], 30).includes('musica'));
});
