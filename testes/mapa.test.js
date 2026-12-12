import { test } from 'node:test';
import assert from 'node:assert/strict';
import { geometria, projetar, desprojetar, distanciaKm, pontosLocal, dentroDoMapa } from '../site/js/core/mapa.js';

test('mapa: projetar e desprojetar voltam ao mesmo ponto', () => {
  for (const [mapa, lat, lon] of [['brasil', -12.5, -41.4], ['brasil', -3.85, -32.42], ['mundo', 48.86, 2.29], ['mundo', -33.86, 151.21]]) {
    const { x, y } = projetar(mapa, lat, lon);
    const g = geometria(mapa);
    assert.ok(x >= 0 && x <= g.largura && y >= 0 && y <= g.altura, `${mapa} ${lat},${lon} dentro do desenho`);
    const p = desprojetar(mapa, x, y);
    assert.ok(Math.abs(p.lat - lat) < 0.01 && Math.abs(p.lon - lon) < 0.01);
  }
});

test('mapa: distância e pontos', () => {
  const km = distanciaKm(-23.55, -46.63, -22.91, -43.17);
  assert.ok(km > 340 && km < 380, `SP-Rio deu ${km}`);
  assert.equal(pontosLocal(10, 'brasil'), 1000);
  assert.equal(pontosLocal(30, 'brasil'), 1000);
  const p200 = pontosLocal(200, 'brasil');
  assert.ok(p200 > 500 && p200 < 700 && p200 % 10 === 0, `200 km = ${p200}`);
  assert.equal(pontosLocal(3000, 'brasil'), 0);
  assert.ok(pontosLocal(1000, 'mundo') > pontosLocal(1000, 'brasil'));
  assert.ok(dentroDoMapa('brasil', -15.8, -47.9));
  assert.ok(!dentroDoMapa('brasil', 48.8, 2.3));
  assert.ok(!dentroDoMapa('mundo', -70, 0));
});
