// Histórico de perguntas: sem repetir enquanto houver inédita; esgotou, volta a mais antiga.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maisAntigas, montarRodadas } from '../site/js/core/selecao.js';
import { criarRng } from '../site/js/core/aleatorio.js';

const lorotas = Array.from({ length: 8 }, (_, i) => ({ id: `lo-portugues-00${i + 1}`, tipo: 'lorota', categoria: 'portugues', dificuldade: 'media', palavra: `P${i}`, definicao: 'd', falsas: ['x'] }));

test('histórico: entre as já usadas, sai o quarto mais antigo', () => {
  const historico = new Set(['lo-portugues-005', 'lo-portugues-001', 'lo-portugues-008', 'lo-portugues-002']);
  const velhas = maisAntigas(lorotas.filter((q) => historico.has(q.id)), historico);
  assert.deepEqual(velhas.map((q) => q.id), ['lo-portugues-005']);
});

test('histórico: com todas usadas, a rodada pega as mais antigas, nunca as recentes', () => {
  const historico = new Set(lorotas.map((q) => q.id)); // 001 é a mais antiga
  const config = { rodadas: [{ tipo: 'lorota', perguntas: 2 }], categorias: ['portugues'] };
  const { rodadas } = montarRodadas(config, lorotas, historico, criarRng(3), 4);
  const ids = rodadas[0].perguntas.map((q) => q.id);
  assert.equal(ids.length, 2);
  for (const id of ids) assert.ok(['lo-portugues-001', 'lo-portugues-002', 'lo-portugues-003'].includes(id), id);
});
