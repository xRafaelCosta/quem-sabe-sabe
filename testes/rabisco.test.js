import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aplicarAcao, contarPontos, CORES, ESPESSURAS, LARGURA, ALTURA } from '../site/js/comum/rabisco.js';

const traco = (n, p, cor = 0, esp = 1) => ({ op: 'traco', n, cor, esp, p });

test('constantes', () => {
  assert.equal(CORES.length, 9);
  assert.equal(CORES[0], '#1b1b1b');
  assert.equal(CORES[8], '#ffffff');
  assert.deepEqual(ESPESSURAS, [6, 14, 30]);
});

test('cria traço e acrescenta pontos sem mutar', () => {
  const a = [];
  const b = aplicarAcao(a, traco(0, [10, 20, 30, 40], 2, 0));
  assert.deepEqual(a, []);
  assert.deepEqual(b, [{ cor: 2, esp: 0, p: [10, 20, 30, 40] }]);
  const c = aplicarAcao(b, traco(0, [50, 60], 5, 2));
  assert.deepEqual(c[0], { cor: 2, esp: 0, p: [10, 20, 30, 40, 50, 60] });
  assert.deepEqual(b[0].p, [10, 20, 30, 40]);
  const d = aplicarAcao(c, traco(1, [1, 1]));
  assert.equal(d.length, 2);
});

test('ignora n fora de ordem e ação inválida', () => {
  const a = aplicarAcao([], traco(0, [1, 1]));
  assert.equal(aplicarAcao(a, traco(2, [1, 1])), a);
  assert.equal(aplicarAcao(a, traco(-1, [1, 1])), a);
  assert.equal(aplicarAcao(a, traco(1.5, [1, 1])), a);
  assert.equal(aplicarAcao(a, traco(1, [1, 1, 2], 0, 0)), a);
  assert.equal(aplicarAcao(a, traco(1, [1, 1], 9, 0)), a);
  assert.equal(aplicarAcao(a, traco(1, [1, 1], 0, 3)), a);
  assert.equal(aplicarAcao(a, traco(1, [])), a);
  assert.equal(aplicarAcao(a, traco(1, ['a', 1])), a);
  assert.equal(aplicarAcao(a, { op: 'xis' }), a);
  assert.equal(aplicarAcao(a, null), a);
});

test('desfazer e limpar', () => {
  let t = aplicarAcao([], traco(0, [1, 1]));
  t = aplicarAcao(t, traco(1, [2, 2]));
  t = aplicarAcao(t, { op: 'desfazer' });
  assert.equal(t.length, 1);
  const vazio = aplicarAcao(t, { op: 'limpar' });
  assert.deepEqual(vazio, []);
  assert.equal(aplicarAcao(vazio, { op: 'limpar' }), vazio);
  assert.equal(aplicarAcao(vazio, { op: 'desfazer' }), vazio);
});

test('recorta e arredonda coordenadas', () => {
  const t = aplicarAcao([], traco(0, [-5, 9999, 10.6, 20.4]));
  assert.deepEqual(t[0].p, [0, ALTURA, 11, 20]);
  assert.equal(aplicarAcao([], traco(0, [LARGURA + 50, 3]))[0].p[0], LARGURA);
  assert.equal(aplicarAcao([], traco(0, [NaN, 3])).length, 0);
});

test('limites de traços e de pontos', () => {
  let t = [];
  for (let i = 0; i < 305; i += 1) t = aplicarAcao(t, traco(i, [1, 1]));
  assert.equal(t.length, 300);
  const grande = [];
  for (let i = 0; i < 13000; i += 1) grande.push(5, 5);
  const u = aplicarAcao([], traco(0, grande));
  assert.equal(contarPontos(u), 12000);
  assert.equal(aplicarAcao(u, traco(0, [1, 1])), u);
  assert.equal(aplicarAcao(u, traco(1, [1, 1])), u);
});
