import { test } from 'node:test';
import assert from 'node:assert/strict';
import { efeito, ouvirEfeitos, musica, ouvirMusica } from '../site/js/tv/som.js';

// a TV avisa cada efeito e cada troca de música para os celulares com o som ligado
test('efeitos: o ouvinte recebe o nome, mesmo sem áudio na TV', () => {
  const vistos = [];
  ouvirEfeitos((nome) => vistos.push(nome));
  efeito('tic');
  efeito('acerto');
  efeito('nao-existe');
  assert.deepEqual(vistos, ['tic', 'acerto']);
  ouvirEfeitos(null);
});

test('efeitos: erro no ouvinte não derruba o som', () => {
  ouvirEfeitos(() => { throw new Error('rede caiu'); });
  assert.doesNotThrow(() => efeito('tic'));
  ouvirEfeitos(null);
});

test('música: o ouvinte recebe a música nova', () => {
  const vistas = [];
  ouvirMusica((nome) => vistas.push(nome));
  musica('lobby');
  assert.deepEqual(vistas, ['lobby']);
  ouvirMusica(null);
});
