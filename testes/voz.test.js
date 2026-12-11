import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paraVoz, frasesParaVoz, textoLeitura, textoRevelacao } from '../site/js/core/leitura.js';

const q = { id: 'x', tipo: 'multipla', pergunta: 'Qual é a capital da França?', alternativas: ['Paris', 'Londres', 'Roma', 'Madri'], correta: 1 };

test('voz do sistema: letras das alternativas e unidades por extenso', () => {
  assert.equal(paraVoz(textoLeitura(q)), 'Qual é a capital da França? Á, Paris. Bê, Londres. Cê, Roma. Dê, Madri.');
  assert.equal(paraVoz(textoRevelacao(q)), 'A resposta certa é a Bê, Londres!');
  assert.equal(paraVoz('São 8.516.000 km² e 300 km/h a 180 °C, 50%'), 'São 8.516.000 quilômetros quadrados e 300 quilômetros por hora a 180 graus Celsius, 50 por cento');
});

test('voz do sistema: corta em frases curtas sem perder texto', () => {
  const longo = 'Primeira frase. ' + 'palavra, '.repeat(40) + 'fim.';
  const partes = frasesParaVoz(longo, 80);
  assert.ok(partes.every((p) => p.length <= 80));
  assert.equal(partes.join(' ').replace(/\s+/g, ' '), paraVoz(longo));
});
