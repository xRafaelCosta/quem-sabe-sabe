// O relógio dos mini-games no celular: anda com o jogo e para na pausa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pausarRelogio, horaDoJogo, jogoParado } from '../site/js/celular/relogio.js';

test('relógio do celular: a pausa não conta, nem repetida, nem em duas pausas', () => {
  assert.equal(horaDoJogo(1000), 1000);
  pausarRelogio(false, 1500); // já estava andando: nada muda
  pausarRelogio(true, 2000);
  pausarRelogio(true, 2600); // o estado chega de novo durante a pausa
  assert.equal(jogoParado(), true);
  assert.equal(horaDoJogo(9000), 2000, 'parado no instante da pausa');
  pausarRelogio(false, 10000);
  assert.equal(jogoParado(), false);
  assert.equal(horaDoJogo(10500), 2500);
  pausarRelogio(true, 11000);
  pausarRelogio(false, 12000);
  assert.equal(horaDoJogo(12500), 3500);
});
