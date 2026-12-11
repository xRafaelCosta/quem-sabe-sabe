import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  pontosVelocidade, bonusSequencia, pontosPistas, pontosVF, pontosEstimativa,
} from '../site/js/core/pontuacao.js';
import { confereTexto, lerNumero, ordemCerta, limpar } from '../site/js/core/respostas.js';
import { normalizarConfig, configDoPacote, tempoRespostaMs, tempoPistaMs } from '../site/js/core/config.js';
import { gerarMemoria, gerarConta } from '../site/js/core/gerados.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { CATEGORIAS } from '../site/js/core/conteudo.js';

test('velocidade: 1000 na hora, 500 no fim, nunca fora disso', () => {
  assert.equal(pontosVelocidade(0, 20000), 1000);
  assert.equal(pontosVelocidade(10000, 20000), 750);
  assert.equal(pontosVelocidade(20000, 20000), 500);
  assert.equal(pontosVelocidade(99999, 20000), 500);
});

test('sequência: 2º acerto +100, teto +500', () => {
  assert.equal(bonusSequencia(1), 0);
  assert.equal(bonusSequencia(2), 100);
  assert.equal(bonusSequencia(6), 500);
  assert.equal(bonusSequencia(20), 500);
});

test('pistas, V ou F e estimativa', () => {
  assert.deepEqual([0, 1, 2].map(pontosPistas), [1000, 700, 400]);
  assert.deepEqual([1, 2, 3, 5, 9].map(pontosVF), [200, 400, 600, 1000, 1000]);
  assert.equal(pontosEstimativa(100, 100), 1000);
  assert.equal(pontosEstimativa(75, 100), 500);
  assert.equal(pontosEstimativa(40, 100), 0);
});

test('três pistas aceita acento, artigo, erro de digitação e variação', () => {
  const certas = ['Pão de queijo', 'pao de queijo'];
  assert.ok(confereTexto('pao de queijo', certas));
  assert.ok(confereTexto('É o PÃO DE QUEIJO!', certas));
  assert.ok(confereTexto('pão de quiejo', certas));
  assert.ok(confereTexto('paodequeijo', certas));
  assert.ok(!confereTexto('pão', certas));
  assert.ok(!confereTexto('', certas));
  assert.ok(confereTexto('churras', ['Churrasco', 'churras']));
  assert.ok(!confereTexto('gato', ['Pato']), 'palavra curta não tolera erro');
  assert.equal(limpar('A Feijoada'), 'feijoada');
});

test('números digitados no celular', () => {
  assert.equal(lerNumero('1.234,5'), 1234.5);
  assert.equal(lerNumero('1.234'), 1234);
  assert.equal(lerNumero('12.5'), 12.5);
  assert.equal(lerNumero(' 42 '), 42);
  assert.equal(lerNumero('abc'), null);
  assert.equal(lerNumero(''), null);
});

test('ordenar só vale na ordem exata', () => {
  assert.ok(ordemCerta([0, 1, 2, 3]));
  assert.ok(!ordemCerta([1, 0, 2, 3]));
  assert.ok(!ordemCerta([0, 1, 2]));
});

test('configuração do diretor é sempre corrigida para algo válido', () => {
  const c = normalizarConfig({
    rodadas: [{ tipo: 'multipla', perguntas: 99 }, { tipo: 'nada', perguntas: 3 }, { tipo: 'vf', perguntas: 1 }],
    tempo: 'turbo',
    categorias: ['brasil', 'inexistente'],
  });
  assert.deepEqual(c.rodadas, [{ tipo: 'multipla', perguntas: 15 }, { tipo: 'vf', perguntas: 5 }]);
  assert.equal(c.tempo, 'normal');
  assert.deepEqual(c.categorias, ['brasil']);
  assert.equal(c.pacote, 'personalizado');
  assert.equal(normalizarConfig({ rodadas: [], categorias: [] }).rodadas.length, configDoPacote().rodadas.length);
  assert.equal(normalizarConfig(null).categorias.length, Object.keys(CATEGORIAS).length);
});

test('tempos: V ou F não estica, pistas soma as três', () => {
  assert.equal(tempoRespostaMs('multipla', 'normal'), 20000);
  assert.equal(tempoRespostaMs('multipla', 'longo'), 30000);
  assert.equal(tempoRespostaMs('vf', 'longo'), 5000);
  assert.equal(tempoRespostaMs('pistas', 'normal'), 3 * tempoPistaMs('normal'));
});

test('memória e conta geradas são coerentes', () => {
  const rng = criarRng(7);
  for (let i = 0; i < 300; i += 1) {
    const dif = ['facil', 'media', 'dificil'][i % 3];
    const m = gerarMemoria(dif, rng);
    assert.equal(m.alternativas.length, 4);
    assert.equal(new Set(m.alternativas).size, 4, `alternativas repetidas: ${m.alternativas}`);
    assert.ok(m.correta >= 0 && m.correta <= 3);
    if (m.modo === 'contagem') {
      const alvo = m.enunciado.match(/apareceu (\S+)/)[1];
      assert.equal(String(m.sequencia.filter((e) => e === alvo).length), m.alternativas[m.correta]);
    }
    if (m.modo === 'ausente') assert.ok(!m.sequencia.includes(m.alternativas[m.correta].split(' ')[0]));
    if (m.modo === 'posicao') {
      const k = ['primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto'].findIndex((o) => m.enunciado.includes(o));
      assert.equal(m.alternativas[m.correta].split(' ')[0], m.sequencia[k]);
    }
    const c = gerarConta(dif, rng);
    assert.ok(Number.isInteger(c.resposta) && c.resposta > 0);
  }
});
