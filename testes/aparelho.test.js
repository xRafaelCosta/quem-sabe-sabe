import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aparelho } from '../site/js/comum/aparelho.js';
import { novoIdPartida } from '../site/js/comum/registro.js';

test('aparelho: Fire Stick, celulares e computador', () => {
  assert.match(aparelho('Mozilla/5.0 (Linux; Android 9; AFTSSS Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.3.1 like Chrome/120.0 Safari/537.36'), /^Fire TV AFTSSS · Silk$/);
  assert.equal(aparelho('Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0 Mobile Safari/537.36'), 'Celular Android SM-A546E · Samsung Internet');
  assert.equal(aparelho('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'), 'Celular Android · Chrome');
  assert.equal(aparelho('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'), 'iPhone · Safari');
  assert.equal(aparelho('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0'), 'Computador Windows · Edge');
});

test('id da partida: data, hora e sufixo', () => {
  assert.match(novoIdPartida(new Date(2026, 11, 18, 21, 5)), /^20261218-2105-[a-z0-9]{1,4}$/);
});
