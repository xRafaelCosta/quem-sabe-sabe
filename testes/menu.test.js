import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RODADAS, TEMAS } from '../site/js/core/conteudo.js';
import { configDoPacote, normalizarConfig, PACOTES } from '../site/js/core/config.js';
import {
  GRUPOS, gruposDeJogos, quantosFaltam, saiSemGente, chavesDasRodadas, moverRodada, ultimaDobra, fileirasDeCartazes, resumoAjustes, mesmaConfig,
} from '../site/js/core/menu.js';

const rod = (...tipos) => tipos.map((tipo) => ({ tipo, perguntas: 5 }));

test('menu: todo jogo aparece uma vez só na escolha', () => {
  const vistos = gruposDeJogos().flatMap((g) => g.tipos);
  assert.deepEqual(vistos.slice().sort(), Object.keys(RODADAS).sort());
  assert.equal(new Set(GRUPOS.flatMap((g) => g.tipos)).size, GRUPOS.flatMap((g) => g.tipos).length);
});

test('menu: jogo novo sem grupo não some, vai para "Mais jogos"', () => {
  const grupos = gruposDeJogos([...Object.keys(RODADAS), 'jogo-do-futuro']);
  assert.deepEqual(grupos.at(-1).tipos, ['jogo-do-futuro']);
  assert.equal(gruposDeJogos().some((g) => g.id === 'mais'), false);
  // grupo sem nenhum jogo existente não aparece vazio
  assert.deepEqual(gruposDeJogos(['genius']).map((g) => g.id), ['memoria']);
});

test('menu: quem sai por falta de gente é o mesmo que a TV tira', () => {
  assert.equal(saiSemGente('impostor', 3), true);
  assert.equal(saiSemGente('impostor', 4), false);
  assert.equal(saiSemGente('quemescreveu', 2), true);
  assert.equal(saiSemGente('fuja', 2), false, 'na partida montada à mão, o Fuja fica');
  assert.equal(quantosFaltam('fuja', 2), 1);
  assert.equal(quantosFaltam('multipla', 1), 0);
});

test('menu: mover rodada muda a ordem sem perder nenhuma', () => {
  const r = rod('vf', 'genius', 'emoji', 'x1');
  assert.deepEqual(moverRodada(r, 0, 2).map((x) => x.tipo), ['genius', 'emoji', 'vf', 'x1']);
  assert.deepEqual(moverRodada(r, 3, 0).map((x) => x.tipo), ['x1', 'vf', 'genius', 'emoji']);
  assert.deepEqual(moverRodada(r, 1, 99).map((x) => x.tipo), ['vf', 'emoji', 'x1', 'genius']);
  assert.deepEqual(r.map((x) => x.tipo), ['vf', 'genius', 'emoji', 'x1'], 'a lista de antes fica como estava');
});

test('menu: jogo repetido tem uma chave para cada carta', () => {
  assert.deepEqual(chavesDasRodadas(rod('vf', 'genius', 'vf')), ['vf-1', 'genius-1', 'vf-2']);
});

test('menu: "vale dobro" só na última, e nunca na Aposta, no Cassino ou em partida de uma rodada', () => {
  assert.equal(ultimaDobra(rod('vf', 'genius')), true);
  assert.equal(ultimaDobra(rod('vf', 'cassino')), false);
  assert.equal(ultimaDobra(rod('vf', 'aposta')), false);
  assert.equal(ultimaDobra(rod('vf')), false);
});

test('menu: resumo dos ajustes', () => {
  const cfg = configDoPacote('normal');
  assert.equal(resumoAjustes(cfg), 'Tempo normal · Mini-games ligados · Todos os temas');
  assert.equal(resumoAjustes({ ...cfg, tempo: 'curto', miniGames: false, categorias: ['musica'] }), `Tempo curto · Mini-games desligados · Só ${TEMAS.musica}`);
  assert.equal(resumoAjustes({ ...cfg, tempo: 'longo', categorias: ['musica', 'jogos'] }), 'Tempo longo · Mini-games ligados · 2 temas');
});

test('menu: mudar tempo, mini-games ou temas não desfaz a partida pronta', () => {
  for (const pacote of Object.keys(PACOTES)) {
    const cfg = { ...configDoPacote(pacote), tempo: 'longo', miniGames: false, categorias: ['musica', 'jogos'] };
    const naTv = normalizarConfig(cfg);
    assert.equal(naTv.pacote, pacote);
    assert.ok(mesmaConfig(cfg, naTv), 'a TV devolve a mesma partida que o celular mandou');
  }
  assert.equal(mesmaConfig(configDoPacote('normal'), { ...configDoPacote('normal'), tempo: 'curto' }), false);
});

test('menu: na TV os cartazes ficam numa fileira até 6 rodadas e em duas com mais', () => {
  assert.deepEqual([1, 5, 6, 7, 8, 10].map((n) => Object.values(fileirasDeCartazes(n))), [[1, 1], [1, 5], [1, 6], [2, 4], [2, 4], [2, 5]]);
});
