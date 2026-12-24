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

/** Roda o roteiro num relógio de mentira enquanto `segue()` for verdade; `aCada` é chamado a cada passo. */
async function rodar(montar, { segue, aCada = () => {}, maximo = 90_000 }) {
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
    const p = montar();
    const roteiro = criarRoteiro({ partida: p, aoCena() {}, aoPodio() {} });
    const limite = agora + maximo;
    while (segue(p) && agora < limite) {
      agora += 50;
      p.tique(agora);
      roteiro.verificar();
      for (const [id, x] of [...fila]) if (x.em <= agora) { fila.delete(id); x.f(); }
      await new Promise((r) => { real.setImmediate(r); });
      aCada(p, agora, roteiro);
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

/** Partida parada na explicação do mini-game `tipo`. */
function noRelampago(tipo) {
  return () => {
    const p = new Partida({ rng: criarRng(7) });
    p.entrar('a', 'Ana');
    p.entrar('b', 'Beto');
    p.rodadas = [{ tipo: 'multipla', perguntas: [], relampagoDepois: tipo }, { tipo: 'multipla', perguntas: [] }];
    p.rodadaIdx = 0;
    p.fase = 'fimRodada';
    p.avancar();
    assert.equal(p.fase, 'relampago');
    return p;
  };
}
const jogar = (tipo) => rodar(noRelampago(tipo), { segue: (p) => p.fase === 'relampago' });

for (const tipo of MINIS_RELAMPAGO) {
  test(`roteiro: o mini-game ${tipo} segue sozinho para a rodada seguinte`, async () => {
    assert.deepEqual(await jogar(tipo), { fase: 'aberturaRodada', erros: [] });
  });
}

test('roteiro: "Pular" na explicação cala o Zé e o mini-game já começa', async () => {
  for (const tipo of MINIS_RELAMPAGO) {
    let puladoEm = null;
    let caladoEm = null;
    let voz = null;
    const inicio = 1_000_000;
    await rodar(noRelampago(tipo), {
      segue: (p) => caladoEm == null && p.relampago?.etapa !== 'resultado',
      aCada(p, agora, roteiro) {
        if (puladoEm == null && agora - inicio >= 1000) {
          assert.ok(roteiro.cena.bolha, 'o Zé estava explicando');
          assert.ok(p.pular('a', agora).ok);
          puladoEm = agora;
        } else if (puladoEm != null && !roteiro.cena.bolha && roteiro.cena.humor === 'suspense') { caladoEm = agora; voz = roteiro.cena.voz; }
      },
    });
    assert.ok(caladoEm - puladoEm <= 300, `${tipo}: calou ${caladoEm - puladoEm} ms depois`);
    assert.equal(voz.chave, null, 'os celulares que tocam a mesma voz também se calam');
  }
});

test('roteiro: "Pular" na espera do Genius acende a sequência sem o Zé falando por cima', async () => {
  let puladoEm = null;
  let falouDepois = false;
  await rodar(() => {
    const p = new Partida({ rng: criarRng(7) });
    p.entrar('a', 'Ana');
    p.entrar('b', 'Beto');
    p.configurar('a', { pacote: 'personalizado', rodadas: [{ tipo: 'genius', perguntas: 5 }, { tipo: 'genius', perguntas: 5 }], miniGames: false });
    assert.ok(p.iniciar('a').ok);
    p.avancar();
    assert.equal(p.fase, 'geniusJogando');
    return p;
  }, {
    segue: (p) => p.fase === 'geniusJogando' && p.genius.etapa !== 'repetindo',
    aCada(p, agora, roteiro) {
      if (puladoEm == null && agora >= 1_001_000) { assert.ok(p.pular('a', agora).ok); puladoEm = agora; }
      else if (puladoEm != null && agora - puladoEm > 300 && roteiro.cena.bolha) falouDepois = true;
    },
  });
  assert.ok(puladoEm);
  assert.equal(falouDepois, false);
});

test('roteiro: a coroa vai para o novo líder quando os 250 do mini-game viram o placar', async () => {
  let lider = null;
  await rodar(() => {
    const p = noRelampago('dedo')();
    p.jogador('a').pontos = 100;
    return p;
  }, {
    segue: (p) => p.fase === 'relampago',
    aCada(p, agora, roteiro) {
      if (p.relampago?.etapa === 'jogando') { p.responderRelampago('a', { toques: 5 }, agora); p.responderRelampago('b', { toques: 50 }, agora); }
      lider = roteiro.cena.lider;
    },
  });
  assert.equal(lider, 'b');
});

test('roteiro: Code BOOM segue quando cada alvo sai da partida antes de a TV mostrar a vez dele', async () => {
  const tirados = [];
  const r = await rodar(() => {
    const p = new Partida({ rng: criarRng(7) });
    for (const l of 'abcde') p.entrar(l, l.toUpperCase());
    const r = p.configurar('a', { pacote: 'personalizado', rodadas: [{ tipo: 'codeboom', perguntas: 3 }, { tipo: 'genius', perguntas: 5 }], tempo: 'curto', miniGames: false });
    assert.ok(r.ok && p.iniciar('a').ok);
    return p;
  }, {
    maximo: 900_000,
    segue: (p) => p.rodadaIdx === 0 && p.fase !== 'boomFinal',
    aCada: (p) => {
      if (p.fase === 'escolhendoCodigo') for (const l of 'abcde') p.definirCodigo(l, [1, 2]);
      if (p.fase === 'chutandoBoom' && tirados.length < 3 && !tirados.includes(p.boom.alvo)) {
        tirados.push(p.boom.alvo);
        p.retirar(p.boom.alvo, 'caiu');
      }
    },
  });
  assert.equal(tirados.length, 3);
  assert.deepEqual(r, { fase: 'boomFinal', erros: [] });
});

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
