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
  assert.equal(pontosLocal(10, 'brasil'), 750);
  assert.equal(pontosLocal(30, 'brasil'), 750);
  const p200 = pontosLocal(200, 'brasil');
  assert.ok([250, 500].includes(p200), `200 km = ${p200}`);
  assert.equal(pontosLocal(3000, 'brasil'), 0);
  assert.ok(pontosLocal(1000, 'mundo') > pontosLocal(1000, 'brasil'));
  assert.ok(dentroDoMapa('brasil', -15.8, -47.9));
  assert.ok(!dentroDoMapa('brasil', 48.8, 2.3));
  assert.ok(!dentroDoMapa('mundo', -70, 0));
});

// ---- Onde Fica?: o celular vê as marcações no mapa só na revelação ----
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';

const bancoLocal = Array.from({ length: 6 }, (_, i) => ({
  id: `of-brasil-${i}`, tipo: 'local', categoria: 'brasil', dificuldade: 'media', lugar: `Lugar ${i}`, onde: 'Minas Gerais', mapa: 'brasil', lat: -18.24, lon: -43.6,
}));

test('Onde Fica?: marcações dos outros ficam escondidas até a revelação e aparecem no celular depois', () => {
  const p = new Partida({ banco: bancoLocal, rng: criarRng(3) });
  ['a', 'b', 'c'].forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas: [{ tipo: 'ondefica', perguntas: 2 }], tempo: 'normal', categorias: ['brasil'], miniGames: false });
  assert.ok(p.iniciar('a').ok);
  for (let i = 0; i < 5 && p.fase !== 'lendo'; i += 1) p.avancar();
  assert.equal(p.pergunta.tipo, 'local');
  p.abrirRespostas(1000);
  assert.equal(p.responder('a', { lat: -18.3, lon: -43.7 }, 2000).ok, true);
  assert.equal(p.responder('b', { lat: -3.1, lon: -60 }, 2500).ok, true);
  // ainda respondendo: nada de pinos na vista de ninguém
  for (const id of ['a', 'b', 'c']) {
    const vc = vistaCelular(p, id, 3000);
    assert.equal(vc.resultado?.mapa, undefined);
    assert.ok(!JSON.stringify(vc).includes('-3.1'), 'o pino do outro não vaza antes da hora');
  }
  assert.equal(p.responder('c', { lat: -23.5, lon: -46.6 }, 3000).ok, true);
  assert.equal(p.fase, 'revelando');
  const v = vistaCelular(p, 'b', 4000).resultado.mapa;
  assert.equal(v.mapa, 'brasil');
  assert.deepEqual(v.certo, { lat: -18.24, lon: -43.6 });
  assert.equal(v.pinos.length, 3);
  assert.deepEqual(v.pinos.filter((x) => x.eu).map((x) => x.nome), ['B']);
  const a = v.pinos.find((x) => x.nome === 'A');
  assert.equal(a.perto, true);
  assert.equal(v.pinos.find((x) => x.nome === 'B').perto, false);
  assert.ok(a.km < 30);
});
