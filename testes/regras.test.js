import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  pontosVelocidade, bonusSequencia, pontosPistas, pontosVF, pontosEstimativa,
} from '../site/js/core/pontuacao.js';
import { confereTexto, lerNumero, ordemCerta, limpar } from '../site/js/core/respostas.js';
import { normalizarConfig, configDoPacote, tempoRespostaMs } from '../site/js/core/config.js';
import { gerarMemoria, gerarConta } from '../site/js/core/gerados.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { TEMAS } from '../site/js/core/conteudo.js';

test('velocidade: acerto 500 + bônus de rapidez (100 no 1º terço, 50 no 2º)', () => {
  assert.equal(pontosVelocidade(0, 30000), 600);
  assert.equal(pontosVelocidade(9999, 30000), 600);
  assert.equal(pontosVelocidade(10000, 30000), 550);
  assert.equal(pontosVelocidade(20000, 30000), 500);
  assert.equal(pontosVelocidade(99999, 30000), 500);
});

test('sequência ("pegando fogo"): do 2º acerto seguido em diante, só +100', () => {
  assert.equal(bonusSequencia(1), 0);
  assert.equal(bonusSequencia(2), 100);
  assert.equal(bonusSequencia(6), 100);
});

test('pistas, V ou F e estimativa: valores redondos', () => {
  assert.deepEqual([0, 1, 2].map(pontosPistas), [750, 500, 250]);
  assert.deepEqual([1, 2, 3, 4, 9].map(pontosVF), [150, 300, 450, 450, 450]);
  assert.equal(pontosEstimativa(100, 100), 750);
  assert.equal(pontosEstimativa(90, 100), 500);
  assert.equal(pontosEstimativa(75, 100), 250);
  assert.equal(pontosEstimativa(60, 100), 100);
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
  assert.deepEqual(c.categorias, ['mundo'], 'Brasil entrou no tema do mundo');
  assert.equal(c.pacote, 'personalizado');
  assert.equal(normalizarConfig({ rodadas: [], categorias: [] }).rodadas.length, configDoPacote().rodadas.length);
  assert.equal(normalizarConfig(null).categorias.length, Object.keys(TEMAS).length);
  assert.deepEqual(normalizarConfig({ categorias: ['infantil', 'nerd', 'anime', 'cultura-pop'] }).categorias, ['telas'], 'categorias antigas viram o tema que as junta');
  assert.equal(Object.keys(TEMAS).length, 11);
});

test('tempos: V ou F não estica; nas pistas o tempo é de cada vez do duelo', () => {
  assert.equal(tempoRespostaMs('multipla', 'normal'), 20000);
  assert.equal(tempoRespostaMs('multipla', 'longo'), 30000);
  assert.equal(tempoRespostaMs('vf', 'longo'), 5000);
  assert.equal(tempoRespostaMs('pistas', 'normal'), 20000);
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
