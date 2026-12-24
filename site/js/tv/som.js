// Som da TV: efeitos e músicas sintetizados na hora (originais, sem arquivo)
// e a voz do apresentador: mp3 gravado quando existir no manifesto; senão a voz
// do próprio sistema (Web Speech), a mais natural em português que o aparelho tiver.
import { frasesParaVoz } from '../core/leitura.js';

let ctx = null;
let jaTocou = false; // o navegador já liberou o som alguma vez nesta página
let volumeBase = 0.16; // volume da música (o celular usa um mais baixo)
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
  destravarVozSistema();
  iniciarEfeitos();
}

/** Só o som dos efeitos (sem a voz do sistema): é o que o celular usa. */
export function iniciarEfeitos() {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  ctx.addEventListener?.('statechange', () => {
    if (ctx.state === 'running') jaTocou = true;
    window.dispatchEvent(new Event('som-mudou'));
  });
  mestre = ctx.createGain();
  mestre.gain.value = 0.9;
  mestre.connect(ctx.destination);
  canalMusica = ctx.createGain();
  canalMusica.gain.value = volumeBase;
  canalMusica.connect(mestre);
  canalEfeitos = ctx.createGain();
  canalEfeitos.gain.value = 0.5;
  canalEfeitos.connect(mestre);
  ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = ruido.getChannelData(0);
  for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
}

/**
 * Toda tecla do controle e todo toque passam por aqui: se a TV travou o som
 * (Fire TV e afins seguram o áudio até haver um gesto), destrava de novo.
 */
export function destravarSom() {
  if (!ctx) { iniciarAudio(); return; }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  if (!vozDestravada) destravarVozSistema();
}

/** Para o aviso na TV: 'ok', 'travado' (precisa de um OK no controle) ou 'sem' (aparelho sem áudio). */
export function estadoSom() {
  if (!ctx) return (window.AudioContext || window.webkitAudioContext) ? 'travado' : 'sem';
  return ctx.state === 'running' ? 'ok' : 'travado';
}

/** O navegador ainda não liberou o som (na pausa do jogo ele também para, mas já esteve liberado). */
export const somTravado = () => Boolean(ctx) && !jaTocou && ctx.state !== 'running';

/** Botão "Testar o som": efeito, música curta e a voz, para conferir tudo de uma vez. */
let gravadaTocou = false;
const CHAVE_TESTE = 'f/boasVindas-1';

export function testarSom() {
  vozComecou = false;
  gravadaTocou = false;
  destravarSom();
  efeito('jingle-podio');
  // com voz gravada, o teste toca a gravada: é ela que narra o jogo (e a única no Fire TV)
  if (manifesto.has(CHAVE_TESTE)) {
    const a = new Audio(`${BASE_AUDIO}${CHAVE_TESTE}.mp3`);
    a.addEventListener('playing', () => { gravadaTocou = true; });
    a.play().catch(() => {});
    return { efeitos: estadoSom(), gravada: true };
  }
  const v = vozDoSistema('Som ligado! Bem-vindos ao Quem Sabe, Sabe!');
  return { efeitos: estadoSom(), voz: nomeDaVozSistema(), falando: Boolean(v) };
}

/** Voz gravada: quantos áudios há e se o teste conseguiu tocar um. */
export function infoGravada() {
  return { total: manifesto.size, tocou: gravadaTocou };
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
  // Cassino: fichas batendo na mesa
  ficha: (t) => { [0, 0.07, 0.15].forEach((x) => nota(2600 + x * 3000, t + x, 0.05, { tipo: 'square', vol: 0.09 })); chiado(t, 0.04, { vol: 0.06 }); },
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
  // vinheta de quadro: varrida subindo e batida no fim
  vinheta: (t) => {
    varrida(t, 0.62, 350, 6500, 0.32);
    nota(110, t + 0.6, 0.5, { tipo: 'sine', vol: 0.55, deslize: 38 });
    chiado(t + 0.6, 0.4, { vol: 0.18, freq: 2800 });
    arpejo(['C5', 'G5', 'C6'], t + 0.62, 0.035, { tipo: 'square', vol: 0.11 });
  },
  corte: (t) => varrida(t, 0.36, 700, 4200, 0.2),
  zap: (t) => { nota(1500, t, 0.13, { tipo: 'sawtooth', vol: 0.1, deslize: 260 }); chiado(t, 0.09, { vol: 0.1, freq: 4200 }); },
  degrau: (t) => {
    nota(80, t, 0.3, { tipo: 'sine', vol: 0.6, deslize: 40 });
    nota(hz(midi('G4')), t, 0.25, { tipo: 'square', vol: 0.14 });
    chiado(t, 0.25, { vol: 0.14, freq: 2400 });
  },
  // rufo de caixa acelerando (~1,9 s) antes do campeão
  rufar: (t) => {
    let x = 0;
    let passo = 0.075;
    while (x < 1.85) {
      chiado(t + x, 0.05, { vol: 0.06 + x * 0.07, freq: 1700 });
      x += passo;
      passo = Math.max(0.028, passo * 0.93);
    }
  },
  // assinatura sonora de cada quadro (toca quando o logo bate na tela)
  'jingle-multipla': (t) => {
    arpejo(['C5', 'E5', 'G5', 'C6'], t, 0.08, { tipo: 'square', vol: 0.15 });
    nota(hz(midi('E6')), t + 0.34, 0.55, { tipo: 'square', vol: 0.15 });
    chiado(t + 0.34, 0.4, { vol: 0.1, freq: 5000 });
  },
  'jingle-pistas': (t) => {
    arpejo(['A4', 'C5', 'E5', 'D#5', 'E5'], t, 0.12, { tipo: 'triangle', vol: 0.28 });
    nota(hz(midi('A5')), t + 0.66, 0.7, { tipo: 'triangle', vol: 0.26 });
    nota(hz(midi('A2')), t + 0.66, 0.7, { tipo: 'triangle', vol: 0.4 });
  },
  'jingle-raciocinio': (t) => {
    ['C6', 'E6', 'D6', 'G6', 'C7'].forEach((n, i) => nota(hz(midi(n)), t + i * 0.085, 0.07, { tipo: 'square', vol: 0.11 }));
    nota(hz(midi('C4')), t + 0.45, 0.5, { tipo: 'triangle', vol: 0.35 });
    nota(hz(midi('G4')), t + 0.45, 0.5, { tipo: 'triangle', vol: 0.25 });
  },
  'jingle-vf': (t) => {
    nota(2200, t, 0.16, { tipo: 'sawtooth', vol: 0.1, deslize: 180 });
    chiado(t, 0.3, { vol: 0.2, freq: 3000 });
    arpejo(['E5', 'G#5', 'B5', 'E6'], t + 0.14, 0.05, { tipo: 'square', vol: 0.14 });
    bumbo(t + 0.14, canalEfeitos, 0.7);
  },
  'jingle-relampago': (t) => {
    nota(2400, t, 0.14, { tipo: 'sawtooth', vol: 0.1, deslize: 200 });
    chiado(t, 0.25, { vol: 0.18, freq: 3200 });
    arpejo(['G5', 'B5', 'D6', 'G6'], t + 0.12, 0.05, { tipo: 'square', vol: 0.14 });
    bumbo(t + 0.12, canalEfeitos, 0.7);
  },
  // modo Equipes: uma equipe chama, a outra responde
  'jingle-equipes': (t) => {
    arpejo(['C5', 'E5', 'G5'], t, 0.08, { tipo: 'square', vol: 0.14 });
    arpejo(['F5', 'A5', 'C6'], t + 0.32, 0.08, { tipo: 'sawtooth', vol: 0.1 });
    bumbo(t + 0.64, canalEfeitos, 0.8);
    nota(hz(midi('G5')), t + 0.64, 0.6, { tipo: 'square', vol: 0.13 });
    nota(hz(midi('C6')), t + 0.64, 0.6, { tipo: 'square', vol: 0.13 });
  },
  // Genius: uma nota para cada cor
  genius0: (t) => nota(hz(midi('C5')), t, 0.3, { tipo: 'square', vol: 0.15 }),
  genius1: (t) => nota(hz(midi('E5')), t, 0.3, { tipo: 'square', vol: 0.15 }),
  genius2: (t) => nota(hz(midi('G5')), t, 0.3, { tipo: 'square', vol: 0.15 }),
  genius3: (t) => nota(hz(midi('C6')), t, 0.3, { tipo: 'square', vol: 0.15 }),
  // Sinal Verde: acendeu!
  verde: (t) => { arpejo(['E6', 'B6'], t, 0.06, { tipo: 'square', vol: 0.18 }); chiado(t, 0.08, { vol: 0.1, freq: 5000 }); },
  'jingle-desempate': (t) => {
    [0, 0.34, 0.68].forEach((x, i) => {
      bumbo(t + x, canalEfeitos, 0.9);
      nota(hz(midi(i < 2 ? 'D3' : 'A#2')), t + x, i < 2 ? 0.3 : 1.1, { tipo: 'sawtooth', vol: 0.18 });
    });
  },
  'jingle-pensou': (t) => {
    arpejo(['G4', 'B4', 'D5'], t, 0.1, { tipo: 'triangle', vol: 0.26 });
    arpejo(['G4', 'B4', 'D5'], t + 0.34, 0.1, { tipo: 'square', vol: 0.1 });
    nota(hz(midi('G5')), t + 0.68, 0.6, { tipo: 'triangle', vol: 0.26 });
  },
  'jingle-aposta': (t) => {
    [0, 0.07, 0.14, 0.21].forEach((x) => nota(3600, t + x, 0.04, { tipo: 'square', vol: 0.07 }));
    arpejo(['D5', 'F#5', 'A5', 'D6'], t + 0.3, 0.07, { tipo: 'square', vol: 0.13 });
    nota(hz(midi('D3')), t + 0.3, 0.6, { tipo: 'triangle', vol: 0.4 });
  },
  'jingle-berlinda': (t) => {
    bumbo(t, canalEfeitos, 0.8);
    nota(hz(midi('E3')), t, 0.5, { tipo: 'sawtooth', vol: 0.14 });
    nota(hz(midi('B4')), t + 0.4, 0.8, { tipo: 'triangle', vol: 0.28, deslize: hz(midi('E5')) });
  },
  'jingle-podio': (t) => arpejo(['G4', 'C5', 'E5', 'G5'], t, 0.09, { tipo: 'square', vol: 0.14 }),
  'jingle-bomba': (t) => {
    // sopro enchendo e um estalo no fim
    nota(220, t, 0.7, { tipo: 'triangle', vol: 0.22, deslize: 660 });
    chiado(t, 0.6, { vol: 0.06, freq: 2500 });
    bumbo(t + 0.72, canalEfeitos, 0.9);
    chiado(t + 0.72, 0.25, { vol: 0.25, freq: 900 });
  },
  // Balão-Bomba: o rangido da borracha esticando (tocado mais vezes quanto mais cheio)
  enche: (t) => nota(380 + Math.random() * 260, t, 0.09, { tipo: 'triangle', vol: 0.09, deslize: 520 + Math.random() * 300 }),
  // o estouro: pancada grave e ruído largo
  estouro: (t) => {
    bumbo(t, canalEfeitos, 1);
    nota(90, t, 0.35, { tipo: 'sine', vol: 0.5, deslize: 30 });
    chiado(t, 0.55, { vol: 0.5, freq: 300 });
    chiado(t + 0.02, 0.25, { vol: 0.3, freq: 3000 });
  },
  // Mão na Campainha: "plim" de campainha de balcão
  sino: (t) => {
    nota(hz(midi('E6')), t, 0.6, { tipo: 'sine', vol: 0.32 });
    nota(hz(midi('E6')) * 2.76, t, 0.35, { tipo: 'sine', vol: 0.08 });
    nota(hz(midi('B6')), t + 0.005, 0.5, { tipo: 'triangle', vol: 0.08 });
  },
  // Ladrão de Pontos: moedas tilintando
  roubo: (t) => {
    for (let i = 0; i < 7; i += 1) nota(hz(midi(['E6', 'G6', 'B6', 'E7'][i % 4])), t + i * 0.06, 0.12, { tipo: 'square', vol: 0.08 });
    chiado(t, 0.4, { vol: 0.08, freq: 6000 });
  },
  'jingle-campainha': (t) => {
    [0, 0.18, 0.36].forEach((x) => nota(hz(midi('E6')), t + x, 0.3, { tipo: 'sine', vol: 0.28 }));
    arpejo(['C5', 'E5', 'G5', 'C6'], t + 0.55, 0.06, { tipo: 'square', vol: 0.13 });
  },
  'jingle-antesdepois': (t) => {
    nota(1800, t, 0.12, { tipo: 'sawtooth', vol: 0.08, deslize: 400 });
    nota(400, t + 0.15, 0.12, { tipo: 'sawtooth', vol: 0.08, deslize: 1800 });
    arpejo(['A4', 'C#5', 'E5', 'A5'], t + 0.32, 0.06, { tipo: 'square', vol: 0.13 });
  },
  'jingle-ultimo': (t) => {
    [0, 0.3].forEach((x) => bumbo(t + x, canalEfeitos, 0.9));
    arpejo(['A3', 'C4', 'E4', 'A4', 'C5'], t + 0.55, 0.09, { tipo: 'sawtooth', vol: 0.12 });
  },
  'jingle-codeboom': (t) => {
    arpejo(['C5', 'E5', 'G5', 'C6'], t, 0.05, { tipo: 'square', vol: 0.1 });
    arpejo(['B5', 'G5', 'E5'], t + 0.3, 0.05, { tipo: 'square', vol: 0.1 });
    bumbo(t + 0.62, canalEfeitos, 1);
    chiado(t + 0.62, 0.45, { vol: 0.16, freq: 900 });
  },
  'jingle-genius': (t) => {
    [0, 1, 2, 3].forEach((c, i) => EFEITOS[`genius${c}`](t + i * 0.16));
    [3, 1, 2, 0].forEach((c, i) => EFEITOS[`genius${c}`](t + 0.8 + i * 0.12));
    bumbo(t + 1.3, canalEfeitos, 0.8);
  },
  'jingle-presente': (t) => {
    arpejo(['G5', 'E5', 'G5', 'C6'], t, 0.11, { tipo: 'triangle', vol: 0.24 }); // caixinha de presente
    nota(900, t + 0.55, 0.45, { tipo: 'sine', vol: 0.14, deslize: 220 }); // e algo caindo lá dentro
    bumbo(t + 1.02, canalEfeitos, 1);
    chiado(t + 1.02, 0.35, { vol: 0.18, freq: 700 });
  },
  'jingle-impostor': (t) => {
    arpejo(['A3', 'C4', 'E4', 'A4'], t, 0.14, { tipo: 'triangle', vol: 0.24 });
    nota(hz(midi('F4')), t + 0.62, 0.5, { tipo: 'square', vol: 0.1, deslize: hz(midi('E4')) });
    bumbo(t + 1.05, canalEfeitos, 0.8);
  },
  'jingle-cassino': (t) => {
    [0, 0.06, 0.12, 0.18, 0.24].forEach((x) => nota(3200 + x * 4000, t + x, 0.04, { tipo: 'square', vol: 0.07 }));
    arpejo(['C5', 'E5', 'G5', 'C6'], t + 0.32, 0.08, { tipo: 'triangle', vol: 0.2 });
    nota(hz(midi('C3')), t + 0.32, 0.7, { tipo: 'triangle', vol: 0.4 });
    nota(hz(midi('E6')), t + 0.75, 0.5, { tipo: 'sine', vol: 0.16 });
  },
  'jingle-quemescreveu': (t) => {
    arpejo(['D4', 'F4', 'A4', 'C5'], t, 0.1, { tipo: 'triangle', vol: 0.22 });
    nota(hz(midi('E5')), t + 0.5, 0.2, { tipo: 'square', vol: 0.1 });
    nota(hz(midi('A5')), t + 0.72, 0.4, { tipo: 'sine', vol: 0.2, deslize: hz(midi('D6')) });
  },
  'jingle-times': (t) => {
    [0, 0.14, 0.28].forEach((x) => bumbo(t + x, canalEfeitos, 0.8));
    arpejo(['C4', 'E4', 'G4'], t + 0.4, 0.08, { tipo: 'square', vol: 0.11 });
    arpejo(['F4', 'A4', 'C5'], t + 0.68, 0.08, { tipo: 'sawtooth', vol: 0.11 });
    nota(hz(midi('G5')), t + 0.98, 0.5, { tipo: 'triangle', vol: 0.22 });
  },
  'jingle-x1': (t) => {
    [0, 0.18, 0.36].forEach((x) => bumbo(t + x, canalEfeitos, 0.9));
    arpejo(['D4', 'F4', 'A4', 'D5'], t + 0.55, 0.08, { tipo: 'sawtooth', vol: 0.13 });
    nota(hz(midi('A5')), t + 0.95, 0.45, { tipo: 'square', vol: 0.12, deslize: hz(midi('D6')) });
  },
  'jingle-ladrao': (t) => {
    arpejo(['E4', 'F4', 'E4', 'D#4'], t, 0.14, { tipo: 'triangle', vol: 0.3 });
    nota(hz(midi('E5')), t + 0.6, 0.5, { tipo: 'triangle', vol: 0.25 });
    chiado(t + 0.6, 0.3, { vol: 0.1, freq: 6000 });
  },
  'jingle-emoji': (t) => {
    arpejo(['G5', 'B5', 'D6'], t, 0.07, { tipo: 'sine', vol: 0.22 });
    nota(hz(midi('G6')), t + 0.28, 0.35, { tipo: 'triangle', vol: 0.18, deslize: hz(midi('D7')) });
    arpejo(['C5', 'E5', 'G5', 'C6'], t + 0.6, 0.06, { tipo: 'square', vol: 0.12 });
  },
  'jingle-fuja': (t) => {
    arpejo(['C5', 'C5', 'C5'], t, 0.12, { tipo: 'square', vol: 0.1 });
    nota(hz(midi('F#5')), t + 0.4, 0.3, { tipo: 'triangle', vol: 0.22, deslize: hz(midi('C6')) });
    arpejo(['F5', 'A5', 'C6'], t + 0.75, 0.06, { tipo: 'square', vol: 0.12 });
  },
  'jingle-ditado': (t) => {
    arpejo(['D4', 'F#4', 'A4', 'D5'], t, 0.11, { tipo: 'triangle', vol: 0.26 });
    nota(hz(midi('A5')), t + 0.5, 0.45, { tipo: 'sine', vol: 0.2 });
  },
  'jingle-provavel': (t) => {
    [0, 0.2].forEach((x) => bumbo(t + x, canalEfeitos, 0.7));
    arpejo(['E5', 'G5', 'B5', 'E6'], t + 0.42, 0.07, { tipo: 'square', vol: 0.12 });
    nota(hz(midi('E6')), t + 0.75, 0.4, { tipo: 'sine', vol: 0.18 });
  },
  'jingle-lorota': (t) => {
    arpejo(['B3', 'D4', 'F4', 'G#4'], t, 0.12, { tipo: 'triangle', vol: 0.24 });
    nota(hz(midi('G#4')), t + 0.5, 0.35, { tipo: 'square', vol: 0.12, deslize: hz(midi('B4')) });
    nota(hz(midi('E5')), t + 0.85, 0.3, { tipo: 'sine', vol: 0.2 });
  },
  'jingle-ondefica': (t) => {
    arpejo(['C5', 'E5', 'G5'], t, 0.08, { tipo: 'sine', vol: 0.22 });
    nota(hz(midi('C6')), t + 0.3, 0.5, { tipo: 'triangle', vol: 0.2, deslize: hz(midi('G5')) });
    bumbo(t + 0.8, canalEfeitos, 0.6);
  },
  'jingle-fotos': (t) => {
    // clique de câmera e o arpejo do mapa
    chiado(t, 0.05, { vol: 0.3, freq: 3000 });
    chiado(t + 0.12, 0.04, { vol: 0.22, freq: 3000 });
    arpejo(['D5', 'F#5', 'A5', 'D6'], t + 0.3, 0.08, { tipo: 'sine', vol: 0.22 });
    bumbo(t + 0.75, canalEfeitos, 0.6);
  },
  'jingle-jogodamemoria': (t) => {
    // a melodia toca e volta mais baixinho, como uma lembrança
    arpejo(['E5', 'G5', 'C6', 'B5'], t, 0.1, { tipo: 'triangle', vol: 0.24 });
    arpejo(['E5', 'G5', 'C6', 'B5'], t + 0.55, 0.1, { tipo: 'sine', vol: 0.1 });
    nota(hz(midi('E6')), t + 1, 0.45, { tipo: 'sine', vol: 0.16 });
  },
  'jingle-rabisco': (t) => {
    [0, 0.12, 0.24].forEach((x, i) => nota(hz(midi(['G5', 'A5', 'B5'][i])), t + x, 0.08, { tipo: 'square', vol: 0.1 }));
    arpejo(['D5', 'G5', 'B5', 'D6'], t + 0.42, 0.07, { tipo: 'triangle', vol: 0.22 });
  },
  // reações do palco: emote/frase (bolhinha), combo da plateia (palmas e "uhuu"), coroa trocando de dono
  pop: (t) => nota(hz(midi('A5')), t, 0.07, { tipo: 'sine', vol: 0.12, deslize: hz(midi('E6')) }),
  plateia: (t) => {
    for (let i = 0; i < 46; i += 1) chiado(t + Math.random() * 1.5, 0.05 + Math.random() * 0.04, { vol: 0.05 + Math.random() * 0.06, freq: 1400 + Math.random() * 2200 });
    nota(hz(midi('C5')), t + 0.1, 0.9, { tipo: 'triangle', vol: 0.07, deslize: hz(midi('G5')) });
  },
  virada: (t) => {
    arpejo(['G4', 'C5', 'E5', 'G5', 'C6'], t, 0.06, { tipo: 'square', vol: 0.11 });
    nota(hz(midi('C6')), t + 0.32, 0.4, { tipo: 'triangle', vol: 0.18 });
  },
  fogo: (t) => {
    varrida(t, 0.5, 300, 2600, 0.16);
    arpejo(['E5', 'G#5', 'B5'], t + 0.25, 0.05, { tipo: 'triangle', vol: 0.15 });
  },
  apagou: (t) => varrida(t, 0.6, 2400, 300, 0.12),
  // Rabisco: alguém acertou o desenho
  adivinhou: (t) => arpejo(['E5', 'G5', 'C6'], t, 0.06, { tipo: 'triangle', vol: 0.22 }),
  // Emojinário: a dica aparece
  dica: (t) => arpejo(['A5', 'E6'], t, 0.09, { tipo: 'sine', vol: 0.22 }),
  mais: (t) => arpejo(['C5', 'G5'], t, 0.06, { tipo: 'triangle', vol: 0.2 }),
  menos: (t) => arpejo(['G5', 'C5'], t, 0.06, { tipo: 'triangle', vol: 0.2 }),
};

/** Ruído com filtro varrendo do grave ao agudo (o "vush" das vinhetas). */
function varrida(t, dur, de, ate, vol) {
  const s = ctx.createBufferSource();
  s.buffer = ruido;
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.3;
  f.frequency.setValueAtTime(de, t);
  f.frequency.exponentialRampToValueAtTime(ate, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
  s.connect(f).connect(g).connect(canalEfeitos);
  s.start(t);
  s.stop(t + dur + 0.1);
}

// quem quiser saber de cada efeito que toca (a TV repassa aos celulares com o som ligado)
let ouvinteEfeito = null;
export function ouvirEfeitos(fn) { ouvinteEfeito = fn; }

export function efeito(nome) {
  if (EFEITOS[nome] && ouvinteEfeito) { try { ouvinteEfeito(nome); } catch { /* o aviso não pode quebrar o som */ } }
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
  // Três pistas: baixo de detetive, em menor, com "ping" de suspense
  misterio: {
    bpm: 92,
    acordes: [['A2', 'C5', 'E5'], ['D2', 'F4', 'A4'], ['E2', 'G#4', 'B4'], ['A2', 'C5', 'E5']],
    estilo: 'misterio',
  },
  // Raciocínio: "máquina pensando", arpejo picado e tique de relógio
  engrenagem: {
    bpm: 118,
    acordes: [['C3', 'E5', 'G5', 'C6'], ['A2', 'C5', 'E5', 'A5'], ['F2', 'A4', 'C5', 'F5'], ['G2', 'B4', 'D5', 'G5']],
    estilo: 'maquina',
  },
  // V ou F relâmpago: pulsação rápida a rodada inteira
  relampago: {
    bpm: 150,
    acordes: [['E2', 'E4', 'G#4', 'B4'], ['C2', 'C4', 'E4', 'G4'], ['D2', 'D4', 'F#4', 'A4'], ['B1', 'B3', 'D#4', 'F#4']],
    estilo: 'relampago',
  },
  // desempate: coração batendo e um tapete grave
  coracao: {
    bpm: 68,
    acordes: [['D2', 'D3', 'F3', 'A3'], ['D2', 'D3', 'F3', 'A3'], ['A#1', 'A#2', 'D3', 'F3'], ['A1', 'A2', 'C#3', 'E3']],
    estilo: 'coracao',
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
  const M = { destino: canalMusica };
  switch (m.estilo) {
    case 'misterio':
      if (p % 2 === 0) nota(hz(midi(baixo)) * (p % 4 === 2 ? 1.5 : 1), t, dur * 0.9, { ...M, tipo: 'triangle', vol: 0.5 });
      if (p === 6 || p === 14) nota(hz(midi(acorde[p === 6 ? 0 : 1])), t, dur * 6, { ...M, tipo: 'sine', vol: 0.13 });
      if (p % 4 === 2) chiado(t, 0.03, { ...M, vol: 0.07 });
      if (p === 0 && compasso % 2 === 0) nota(hz(midi('A6')), t, dur * 3, { ...M, tipo: 'sine', vol: 0.05 });
      return;
    case 'maquina':
      nota(hz(midi(acorde[p % acorde.length])), t, dur * 0.6, { ...M, tipo: 'square', vol: 0.045 });
      if (p % 4 === 0) nota(hz(midi(baixo)), t, dur * 3, { ...M, tipo: 'triangle', vol: 0.45 });
      if (p % 4 === 2) nota(3200, t, 0.02, { ...M, tipo: 'triangle', vol: 0.12 });
      return;
    case 'relampago':
      if (p % 4 === 0) bumbo(t, canalMusica, 0.8);
      if (p % 2 === 1) chiado(t, 0.03, { ...M, vol: 0.16 });
      if (p % 2 === 0) nota(hz(midi(baixo)) * (p % 4 === 2 ? 2 : 1), t, dur * 0.8, { ...M, tipo: 'sawtooth', vol: 0.16 });
      if (p === 0 || p === 10) acorde.forEach((n) => nota(hz(midi(n)), t, dur * 1.6, { ...M, tipo: 'square', vol: 0.045 }));
      return;
    case 'coracao':
      if (p % 4 === 0) nota(64, t, 0.17, { ...M, tipo: 'sine', vol: 0.9, deslize: 40 });
      if (p % 4 === 1) nota(56, t, 0.15, { ...M, tipo: 'sine', vol: 0.6, deslize: 38 });
      if (p === 0) acorde.forEach((n) => nota(hz(midi(n)), t, dur * 15, { ...M, tipo: 'sine', vol: 0.07, ataque: 0.5 }));
      return;
    default:
      break;
  }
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

// quem quiser saber da música que muda (a TV repassa aos celulares com o som ligado)
let ouvinteMusica = null;
export function ouvirMusica(fn) { ouvinteMusica = fn; }
export const musicaAtual = () => tocando ?? null;
export function volumeMusica(v) { volumeBase = v; if (canalMusica) canalMusica.gain.value = v; }

export function musica(nome) {
  if (ouvinteMusica && tocando !== nome) { try { ouvinteMusica(nome ?? null); } catch { /* o aviso não pode quebrar o som */ } }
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

export function abaixarMusica(sim) {
  if (!ctx) return;
  canalMusica.gain.setTargetAtTime(sim ? volumeBase * 0.3 : volumeBase, ctx.currentTime, 0.12);
}

// ------------------------------------------------------------ voz

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
const vozSistemaLigada = typeof location === 'undefined' || new URLSearchParams(location.search).get('voz') !== '0';
let vozSistema;
let falaDaVez = 0;
// o Chrome perde o evento 'end' se a fala for recolhida da memória: segura a da vez aqui
let falaViva = null;
let vozDestravada = false;
// Fire TV e outros Android: a lista de vozes pode vir vazia mesmo com voz no aparelho.
// Aí tenta a voz padrão (em pt-BR); se ela não começar a falar, desiste de vez.
let padraoOk = false;
let padraoFalhou = false;
let vozComecou = false;

/** Nota de cada voz: português do Brasil primeiro, e as neurais/online antes das antigas. */
function notaDaVoz(v) {
  // alguns Android dizem "por-BRA" (código de 3 letras) em vez de "pt-BR"
  const lingua = (v.lang || '').toLowerCase().replace('_', '-').replace(/^por(?=-|$)/, 'pt').replace(/-bra$/, '-br');
  let p;
  if (lingua === 'pt-br') p = 100;
  else if (lingua.startsWith('pt')) p = 40;
  else return -1;
  const n = v.name.toLowerCase();
  if (/natural|neural/.test(n)) p += 40;
  if (/online/.test(n)) p += 10;
  if (/google/.test(n)) p += 25;
  if (/antonio|daniel|thiago|donato|fabio|humberto|julio|nicolau|valerio|masculin|male/.test(n)) p += 5; // combina com o Zé
  return p;
}

function escolherVozSistema() {
  if (!synth) return null;
  const vozes = synth.getVoices();
  if (!vozes.length) return undefined; // ainda carregando
  let melhor = null;
  for (const v of vozes) if (notaDaVoz(v) >= 0 && (!melhor || notaDaVoz(v) > notaDaVoz(melhor))) melhor = v;
  return melhor;
}

if (synth) {
  vozSistema = escolherVozSistema();
  synth.addEventListener?.('voiceschanged', () => { vozSistema = escolherVozSistema(); });
}

/** Nome da voz que vai ler (ou null se o aparelho não tem voz em português). */
export function nomeDaVozSistema() {
  if (!vozSistemaLigada || !synth) return null;
  if (vozSistema === undefined) vozSistema = escolherVozSistema();
  if (vozSistema) return vozSistema.name;
  if (vozSistema === undefined && !padraoFalhou) return 'voz padrão do aparelho';
  return null;
}

/** Para o "Testar o som": quantas vozes o aparelho lista, em que línguas, e se a narração saiu. */
export function infoVozes() {
  if (!synth) return { api: false, total: 0, linguas: [], falou: false };
  const vozes = synth.getVoices();
  return { api: true, total: vozes.length, linguas: [...new Set(vozes.map((v) => v.lang))].slice(0, 6), falou: vozComecou };
}

/** O Chrome só libera a fala depois de um clique: fala um nada no clique de abrir. */
function destravarVozSistema() {
  if (!synth || !vozSistemaLigada) return;
  vozDestravada = true;
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    synth.speak(u);
  } catch { /* sem voz */ }
}

/** Lê o texto com a voz do sistema, frase por frase. Mesmo controle da voz gravada. */
function vozDoSistema(texto) {
  if (!vozSistemaLigada || !synth || !texto) return null;
  if (vozSistema === undefined) vozSistema = escolherVozSistema();
  const semLista = vozSistema === undefined; // nenhuma voz listada: tenta a padrão do aparelho
  if (vozSistema === null || (semLista && padraoFalhou)) return null;
  const frases = frasesParaVoz(texto);
  if (!frases.length) return null;
  const minha = ++falaDaVez;
  synth.cancel(); // uma fala por vez: a nova corta a anterior
  let i = 0;
  let pausada = false;
  let rodada = 0; // invalida eventos de uma frase cancelada
  let vigia = null;
  let resolver;
  const fim = new Promise((r) => { resolver = r; });
  const acabar = () => {
    if (!resolver) return;
    clearTimeout(vigia);
    const r = resolver;
    resolver = null;
    abaixarMusica(false);
    r();
  };
  const falarFrase = () => {
    if (!resolver || pausada) return;
    if (minha !== falaDaVez || i >= frases.length) { acabar(); return; }
    const minhaRodada = ++rodada;
    const u = new SpeechSynthesisUtterance(frases[i]);
    if (vozSistema) {
      u.voice = vozSistema;
      u.lang = vozSistema.lang || 'pt-BR';
    } else {
      u.lang = 'pt-BR';
    }
    u.rate = 1.1;
    const proxima = () => {
      if (minhaRodada !== rodada || pausada || !resolver) return;
      clearTimeout(vigia);
      i += 1;
      falarFrase();
    };
    u.onend = proxima;
    u.onerror = proxima;
    // rede de segurança se o navegador esquecer o 'end' (folgada: vozes lentas levam
    // ~110 ms por letra) ou nem começar a falar
    const desistir = () => {
      if (minhaRodada !== rodada || pausada) return;
      synth.cancel();
      if (semLista && !padraoOk) {
        // a voz padrão não saiu: daqui em diante o apresentador fala só pelo balão
        padraoFalhou = true;
        acabar();
        window.dispatchEvent(new Event('som-mudou'));
        return;
      }
      proxima();
    };
    u.onstart = () => {
      vozComecou = true;
      if (semLista) padraoOk = true;
      clearTimeout(vigia);
      vigia = setTimeout(desistir, 4000 + frases[i].length * 170);
    };
    clearTimeout(vigia);
    vigia = setTimeout(desistir, semLista && !padraoOk ? 7000 : 5000);
    falaViva = u;
    synth.speak(u);
  };
  abaixarMusica(true);
  falarFrase();
  return {
    fim,
    pausar: () => { if (!resolver || pausada) return; pausada = true; rodada += 1; clearTimeout(vigia); synth.cancel(); },
    continuar: () => { if (!resolver || !pausada) return; pausada = false; falarFrase(); }, // repete a frase cortada
    parar: () => { if (!resolver) return; rodada += 1; if (minha === falaDaVez) synth.cancel(); acabar(); },
  };
}

/**
 * Toca a voz gravada da chave, se existir; senão lê `texto` com a voz do sistema.
 * Devolve null se não houver nenhuma das duas; senão um controle
 * {fim: Promise, pausar(), continuar(), parar()}.
 */
export function voz(chave, texto) {
  if (!manifesto.has(chave)) return vozDoSistema(texto);
  if (synth) { falaDaVez += 1; synth.cancel(); }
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
    posicao: () => audio.currentTime, // parada no mesmo ponto = o áudio não está chegando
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
