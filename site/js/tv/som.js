// Som da TV: efeitos e músicas sintetizados na hora (originais, sem arquivo)
// e a voz do apresentador (mp3 gravado, quando existir no manifesto).

let ctx = null;
let mestre;
let canalMusica;
let canalEfeitos;
let ruido;
let manifesto = new Set();
const BASE_AUDIO = 'audio/';

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const NOTAS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(nome) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(nome);
  return 12 * (Number(m[3]) + 1) + NOTAS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

/** Precisa ser chamado num clique (o navegador só libera som assim). */
export function iniciarAudio() {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  mestre = ctx.createGain();
  mestre.gain.value = 0.9;
  mestre.connect(ctx.destination);
  canalMusica = ctx.createGain();
  canalMusica.gain.value = 0.16;
  canalMusica.connect(mestre);
  canalEfeitos = ctx.createGain();
  canalEfeitos.gain.value = 0.5;
  canalEfeitos.connect(mestre);
  ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = ruido.getChannelData(0);
  for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
}

export async function carregarManifesto() {
  try {
    const r = await fetch(`${BASE_AUDIO}manifesto.json`, { cache: 'no-cache' });
    if (r.ok) manifesto = new Set(await r.json());
  } catch { /* sem vozes gravadas ainda */ }
  return manifesto.size;
}

// ------------------------------------------------------------ síntese

function nota(freq, t, dur, { tipo = 'square', vol = 0.2, destino = canalEfeitos, ataque = 0.005, deslize = null } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(freq, t);
  if (deslize) o.frequency.exponentialRampToValueAtTime(deslize, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(destino);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function chiado(t, dur, { vol = 0.15, freq = 8000, destino = canalEfeitos } = {}) {
  const s = ctx.createBufferSource();
  s.buffer = ruido;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(destino);
  s.start(t);
  s.stop(t + dur + 0.02);
}

function bumbo(t, destino = canalMusica, vol = 0.9) {
  nota(150, t, 0.18, { tipo: 'sine', vol, destino, deslize: 45 });
}

function arpejo(notas, t, passo, opcoes) {
  notas.forEach((n, i) => nota(hz(midi(n)), t + i * passo, passo * 1.6, opcoes));
}

const EFEITOS = {
  entrou: (t) => arpejo(['C5', 'G5'], t, 0.07, { tipo: 'triangle', vol: 0.3 }),
  resposta: (t) => nota(hz(midi('A5')), t, 0.08, { tipo: 'triangle', vol: 0.18 }),
  tic: (t) => { nota(1800, t, 0.04, { tipo: 'square', vol: 0.12 }); chiado(t, 0.03, { vol: 0.08 }); },
  pista: (t) => arpejo(['E5', 'A5', 'C#6'], t, 0.06, { tipo: 'triangle', vol: 0.25 }),
  tempo: (t) => { nota(330, t, 0.35, { tipo: 'sawtooth', vol: 0.15 }); nota(220, t + 0.12, 0.5, { tipo: 'sawtooth', vol: 0.15 }); },
  revela: (t) => {
    for (let i = 0; i < 14; i += 1) chiado(t + i * 0.055, 0.05, { vol: 0.05 + i * 0.012, freq: 2500 });
    arpejo(['C5', 'E5', 'G5', 'C6'], t + 0.8, 0.05, { tipo: 'square', vol: 0.16 });
  },
  acerto: (t) => arpejo(['C5', 'E5', 'G5', 'C6', 'E6'], t, 0.07, { tipo: 'square', vol: 0.16 }),
  erro: (t) => { nota(311, t, 0.25, { tipo: 'sawtooth', vol: 0.15 }); nota(233, t + 0.22, 0.45, { tipo: 'sawtooth', vol: 0.15 }); },
  rodada: (t) => {
    arpejo(['G4', 'C5', 'E5', 'G5'], t, 0.09, { tipo: 'square', vol: 0.18 });
    nota(hz(midi('C6')), t + 0.4, 0.6, { tipo: 'square', vol: 0.18 });
    chiado(t + 0.4, 0.5, { vol: 0.12, freq: 5000 });
  },
  placar: (t) => arpejo(['G5', 'A5', 'B5', 'D6'], t, 0.05, { tipo: 'triangle', vol: 0.2 }),
  vitoria: (t) => {
    arpejo(['C5', 'C5', 'C5', 'G5'], t, 0.13, { tipo: 'square', vol: 0.2 });
    arpejo(['E5', 'G5', 'C6'], t + 0.6, 0.12, { tipo: 'square', vol: 0.2 });
    nota(hz(midi('E6')), t + 0.98, 0.9, { tipo: 'square', vol: 0.2 });
    for (let i = 0; i < 8; i += 1) chiado(t + 0.98 + i * 0.1, 0.1, { vol: 0.08 });
  },
  whoosh: (t) => chiado(t, 0.35, { vol: 0.12, freq: 1200 }),
};

export function efeito(nome) {
  if (!ctx || !EFEITOS[nome]) return;
  EFEITOS[nome](ctx.currentTime + 0.01);
}

// ------------------------------------------------------------ música
// Loops originais de 4 compassos (16 passos de semicolcheia cada).
// Melodia em texto: uma nota (ex. "E5") ou "." (nada) por passo.

const MUSICAS = {
  lobby: {
    bpm: 116,
    acordes: [['C3', 'E4', 'G4'], ['A2', 'C4', 'E4'], ['F2', 'A3', 'C4'], ['G2', 'B3', 'D4']],
    melodia: 'C5 . E5 . G5 . E5 . A5 . G5 . E5 . . . '
      + 'A4 . C5 . E5 . C5 . D5 . C5 . A4 . . . '
      + 'F4 . A4 . C5 . A4 . D5 . C5 . A4 . F4 . '
      + 'G4 . B4 . D5 . G5 . F5 . D5 . B4 . . . ',
    bateria: true,
  },
  pensando: {
    bpm: 100,
    acordes: [['A2', 'C4', 'E4'], ['F2', 'A3', 'C4'], ['D2', 'F3', 'A3'], ['E2', 'G#3', 'B3']],
    melodia: null,
    relogio: true,
  },
  podio: {
    bpm: 132,
    acordes: [['F2', 'A3', 'C4'], ['Bb2', 'D4', 'F4'], ['C3', 'E4', 'G4'], ['F2', 'A3', 'C4']],
    melodia: 'F5 . . . A5 . C6 . . . A5 . C6 . . . '
      + 'D6 . . . C6 . Bb5 . A5 . . . F5 . . . '
      + 'G5 . . . A5 . Bb5 . C6 . . . E5 . G5 . '
      + 'F5 . A5 . C6 . F6 . . . . . . . . . ',
    bateria: true,
  },
};

let tocando = null;
let timerMusica = null;

function agendarPasso(m, passo, t, dur) {
  const compasso = Math.floor(passo / 16) % 4;
  const p = passo % 16;
  const [baixo, ...acorde] = m.acordes[compasso];
  if (m.bateria) {
    if (p % 4 === 0) bumbo(t);
    if (p % 4 === 2) chiado(t, 0.04, { vol: 0.25, destino: canalMusica });
    if (p === 4 || p === 12) chiado(t, 0.12, { vol: 0.35, freq: 1500, destino: canalMusica });
  }
  if (p % 2 === 0) nota(hz(midi(baixo)) * (p % 4 === 2 ? 2 : 1), t, dur * 1.8, { tipo: 'triangle', vol: 0.55, destino: canalMusica });
  if (m.relogio) {
    if (p % 4 === 0) nota(p % 8 === 0 ? 2093 : 1568, t, 0.05, { tipo: 'square', vol: 0.12, destino: canalMusica });
    if (p % 4 === 2) nota(hz(midi(acorde[(p / 2) % 2])), t, dur * 3, { tipo: 'sine', vol: 0.25, destino: canalMusica });
  } else if (p === 4 || p === 12 || p === 10) {
    acorde.forEach((n) => nota(hz(midi(n)), t, dur * 1.5, { tipo: 'square', vol: 0.07, destino: canalMusica }));
  }
  if (m.notas) {
    const n = m.notas[passo % 64];
    if (n && n !== '.') nota(hz(midi(n)), t, dur * 1.9, { tipo: 'square', vol: 0.16, destino: canalMusica });
  }
}

export function musica(nome) {
  if (!ctx) return;
  if (tocando === nome) return;
  clearInterval(timerMusica);
  timerMusica = null;
  tocando = nome;
  if (!nome) return;
  const m = MUSICAS[nome];
  if (m.melodia && !m.notas) m.notas = m.melodia.trim().split(/\s+/);
  const dur = 60 / m.bpm / 4;
  let passo = 0;
  let proximo = ctx.currentTime + 0.1;
  timerMusica = setInterval(() => {
    while (proximo < ctx.currentTime + 0.15) {
      agendarPasso(m, passo, proximo, dur);
      passo += 1;
      proximo += dur;
    }
  }, 30);
}

function abaixarMusica(sim) {
  if (!ctx) return;
  canalMusica.gain.setTargetAtTime(sim ? 0.05 : 0.16, ctx.currentTime, 0.12);
}

// ------------------------------------------------------------ voz

/**
 * Toca a voz gravada da chave, se existir. Devolve null se não houver arquivo;
 * senão um controle {fim: Promise, pausar(), continuar(), parar()}.
 */
export function voz(chave) {
  if (!manifesto.has(chave)) return null;
  const audio = new Audio(`${BASE_AUDIO}${chave}.mp3`);
  abaixarMusica(true);
  const fim = new Promise((resolve) => {
    const acabar = () => { abaixarMusica(false); resolve(); };
    audio.addEventListener('ended', acabar);
    audio.addEventListener('error', acabar);
  });
  audio.play().catch(() => audio.dispatchEvent(new Event('error')));
  return {
    fim,
    pausar: () => audio.pause(),
    continuar: () => { if (audio.paused && !audio.ended) audio.play().catch(() => {}); },
    parar: () => { audio.pause(); audio.dispatchEvent(new Event('ended')); },
  };
}

/** Pausa do diretor: congela música e efeitos agendados. */
export function pausarSom(sim) {
  if (!ctx) return;
  if (sim && ctx.state === 'running') ctx.suspend();
  if (!sim && ctx.state === 'suspended') ctx.resume();
}
