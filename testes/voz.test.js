import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMAS_EMOJI } from '../site/js/core/conteudo.js';
import { falaDicaEmoji } from '../site/js/tv/falas.js';
import { textoFalado, paraVoz, frasesParaVoz, textoLeitura, textoRevelacao, trechosDaPergunta } from '../site/js/core/leitura.js';

const q = { id: 'x', tipo: 'multipla', pergunta: 'Qual é a capital da França?', alternativas: ['Paris', 'Londres', 'Roma', 'Madri'], correta: 1 };

test('voz: lê só a pergunta; letra da resposta e unidades por extenso', () => {
  assert.equal(paraVoz(textoLeitura(q)), 'Qual é a capital da França?');
  assert.equal(paraVoz(textoRevelacao(q)), 'A resposta certa é a Bê, Londres!');
  assert.equal(paraVoz('São 8.516.000 km² e 300 km/h a 180 °C, 50%'), 'São 8.516.000 quilômetros quadrados e 300 quilômetros por hora a 180 graus Celsius, 50 por cento');
});

test('voz do sistema: corta em frases curtas sem perder texto', () => {
  const longo = 'Primeira frase. ' + 'palavra, '.repeat(40) + 'fim.';
  const partes = frasesParaVoz(longo, 80);
  assert.ok(partes.every((p) => p.length <= 80));
  assert.equal(partes.join(' ').replace(/\s+/g, ' '), paraVoz(longo));
});

test('voz: os livros numerados da Bíblia saem por extenso, na gravação e na voz do sistema', () => {
  assert.equal(textoFalado('Está em 1 Samuel 17.'), 'Está em Primeiro Samuel 17.');
  assert.equal(textoFalado('Em 2 Reis e 1 Crônicas'), 'Em Segundo Reis e Primeiro Crônicas');
  assert.equal(textoFalado('Em 1 Coríntios 13'), 'Em Primeira Coríntios 13');
  assert.equal(textoFalado('Complete João 3:16'), 'Complete João 3, 16');
  assert.equal(textoFalado('Que animal pintava quadros em Caras & Bocas?'), 'Que animal pintava quadros em Caras e Bocas?');
  // número comum e hora ficam como estão
  assert.equal(textoFalado('Os 12 Pedros e 1 Pedrinho, no relógio que marca 12:45'), 'Os 12 Pedros e 1 Pedrinho, no relógio que marca 12:45');
  assert.equal(paraVoz('Está em 3 João.'), 'Está em Terceira João.');
  const vf = { id: 'y', tipo: 'vf', afirmacao: 'Saul foi o primeiro rei.', verdadeiro: false, explicacao: 'Está em 1 Samuel 10.' };
  assert.equal(trechosDaPergunta(vf)[1].texto, 'Falso! Está em Primeiro Samuel 10.');
});

test('Emojinário: todo tipo de charada tem a fala da dica', () => {
  for (const tipo of TEMAS_EMOJI) assert.ok(falaDicaEmoji(tipo), tipo);
  assert.equal(falaDicaEmoji('História bíblica').texto, 'É uma história bíblica!');
});
