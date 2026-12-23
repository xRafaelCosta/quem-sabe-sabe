// O roteiro da TV de verdade, num relógio de mentira: todo mini-game relâmpago tem de chegar
// sozinho à rodada seguinte, sem ninguém apertar "Pular".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { MINIS_RELAMPAGO } from '../site/js/core/relampago.js';
import * as som from '../site/js/tv/som.js';
import { criarRoteiro } from '../site/js/tv/roteiro.js';

/** Áudio que nunca chega: não toca, não acaba e não dá erro. */
class AudioParado extends EventTarget {
  currentTime = 0; paused = false; ended = false;
  play() { return new Promise(() => {}); }
  pause() { this.paused = true; }
}

async function jogar(tipo) {
  const real = { setTimeout, clearTimeout, setImmediate, now: Date.now, perf: performance.now, erro: console.error };
  let agora = 1_000_000;
  let n = 0;
  const fila = new Map();
  const erros = [];
  globalThis.setTimeout = (f, ms = 0) => { n += 1; fila.set(n, { f, em: agora + ms }); return n; };
  globalThis.clearTimeout = (id) => { fila.delete(id); };
  Date.now = () => agora;
  performance.now = () => agora;
  console.error = (e) => erros.push(String(e));
  try {
    const p = new Partida({ rng: criarRng(7) });
    p.entrar('a', 'Ana');
    p.entrar('b', 'Beto');
    p.rodadas = [{ tipo: 'multipla', perguntas: [], relampagoDepois: tipo }, { tipo: 'multipla', perguntas: [] }];
    p.rodadaIdx = 0;
    p.fase = 'fimRodada';
    p.avancar();
    assert.equal(p.fase, 'relampago');
    const roteiro = criarRoteiro({ partida: p, aoCena() {}, aoPodio() {} });
    const limite = agora + 90_000;
    while (p.fase === 'relampago' && agora < limite) {
      agora += 50;
      p.tique(agora);
      roteiro.verificar();
      for (const [id, x] of [...fila]) if (x.em <= agora) { fila.delete(id); x.f(); }
      await new Promise((r) => { real.setImmediate(r); });
    }
    return { fase: p.fase, erros };
  } finally {
    globalThis.setTimeout = real.setTimeout;
    globalThis.clearTimeout = real.clearTimeout;
    Date.now = real.now;
    performance.now = real.perf;
    console.error = real.erro;
  }
}

for (const tipo of MINIS_RELAMPAGO) {
  test(`roteiro: o mini-game ${tipo} segue sozinho para a rodada seguinte`, async () => {
    assert.deepEqual(await jogar(tipo), { fase: 'aberturaRodada', erros: [] });
  });
}

test('roteiro: se a voz gravada não chegar pela rede, nenhum mini-game fica preso', async () => {
  const real = { fetch: globalThis.fetch, Audio: globalThis.Audio };
  const lista = JSON.parse(readFileSync(new URL('../site/audio/manifesto.json', import.meta.url), 'utf8'));
  globalThis.fetch = async () => ({ ok: true, json: async () => lista });
  globalThis.Audio = AudioParado;
  try {
    assert.ok(await som.carregarManifesto() > 0);
    for (const tipo of MINIS_RELAMPAGO) assert.deepEqual(await jogar(tipo), { fase: 'aberturaRodada', erros: [] }, tipo);
  } finally {
    globalThis.fetch = real.fetch;
    globalThis.Audio = real.Audio;
  }
});
