// Reações do palco: emotes, frases, combo da plateia, dancinha e o jeito de cada personagem
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as palco from '../site/js/tv/palco.js';
import { EMOTES, FRASES, movimento } from '../site/js/comum/visual.js';
import { IDS_PERSONAGENS } from '../site/js/core/personagens.js';

const info = (ids) => ({ nome: 'X', ids });
// cada teste usa um instante bem distante do outro: o estado do módulo não vaza entre eles
let base = 1e12;
const novoInstante = () => { base += 1e7; return base; };

test('emote: só da lista e no máximo um a cada 1,5 s por pessoa', () => {
  const t = novoInstante();
  const ids = ['a', 'b'];
  assert.equal(palco.emote('a', '🍕', info(ids), t), false);
  assert.equal(palco.emote('a', EMOTES[0], info(ids), t), true);
  assert.equal(palco.emote('a', EMOTES[1], info(ids), t + 1000), false);
  assert.equal(palco.emote('b', EMOTES[1], info(ids), t + 1000), true);
  assert.equal(palco.emote('a', EMOTES[1], info(ids), t + 1600), true);
  assert.equal(palco.haReacoes(t + 1700), true);
  assert.equal(palco.haReacoes(t + 9000), false);
});

test('combo: 3 pessoas com o mesmo emoji em 3 s', () => {
  const t = novoInstante();
  const ids = ['a', 'b', 'c', 'd'];
  const e = EMOTES[2];
  assert.equal(palco.emote('a', e, info(ids), t), true);
  assert.equal(palco.emote('b', e, info(ids), t + 500), true);
  assert.equal(palco.emote('c', e, info(ids), t + 900), 'combo');
  // a quarta pessoa aumenta o combo
  assert.equal(palco.emote('d', e, info(ids), t + 1200), 'combo');
  // a mesma pessoa de novo não aumenta
  assert.equal(palco.emote('a', e, info(ids), t + 2000), true);
});

test('combo: a mesma pessoa repetindo não conta, nem fora da janela', () => {
  const t = novoInstante();
  const ids = ['a', 'b', 'c'];
  const e = EMOTES[3];
  palco.emote('a', e, info(ids), t);
  palco.emote('a', e, info(ids), t + 1600);
  assert.equal(palco.emote('a', e, info(ids), t + 3200), true);
  palco.emote('b', e, info(ids), t + 10000);
  assert.equal(palco.emote('c', e, info(ids), t + 14000), true);
});

test('frases: só as prontas, uma por pessoa e no máximo 3 na tela', () => {
  const t = novoInstante();
  const ids = ['a', 'b', 'c', 'd'];
  assert.equal(palco.frase('a', 99, info(ids), t), false);
  assert.equal(palco.frase('a', -1, info(ids), t), false);
  for (const [k, id] of ids.entries()) assert.equal(palco.frase(id, k, info(ids), t + k), true);
  assert.equal(palco.frase('a', 1, info(ids), t + 1000), false); // espera entre frases
  assert.equal(FRASES.length, 8);
});

test('dancinha: tocar de novo estica sem recomeçar; a próxima troca o passo', () => {
  const t = novoInstante();
  assert.equal(palco.dancar('a', t), true);
  const d1 = palco.dancaDe('a', t + 10);
  assert.equal(palco.dancar('a', t + 100), false); // intervalo mínimo entre toques
  assert.equal(palco.dancar('a', t + 2000), true);
  const meio = palco.dancaDe('a', t + 3000);
  assert.equal(meio.k, d1.k); // mesma dança, esticada
  assert.equal(palco.dancaDe('a', t + 4300), null);
  assert.equal(palco.dancar('a', t + 5000), true);
  const d2 = palco.dancaDe('a', t + 5010);
  assert.notEqual(d1.giro, d2.giro);
  assert.notEqual(d1.k, d2.k);
});

test('cada personagem tem um jeito de se mexer, e os jeitos se espalham', () => {
  const jeitos = new Set();
  for (const id of IDS_PERSONAGENS) {
    const m = movimento(id);
    assert.match(m, /^mov-[a-z]+$/);
    jeitos.add(m);
  }
  assert.ok(jeitos.size >= 8, `só ${jeitos.size} jeitos`);
  assert.equal(EMOTES.length, 8);
});
