// Reações da plateia no palco: emotes e frases que saem do personagem de cada um na TV,
// a chuva de combo quando a sala manda o mesmo emoji, e a dancinha no placar.
// Nada disso muda a partida: é só da TV, some sozinho e não vai para os celulares.
import { html } from '../../vendor/preact-htm.js';
import { EMOTES, FRASES } from '../comum/visual.js';

const INTERVALO_EMOTE = 1500; // por pessoa (criança não inunda a tela)
const INTERVALO_FRASE = 2500;
const INTERVALO_DANCA = 450;
const DANCA_MS = 2200; // uma dancinha: quatro tempos
const VIDA_EMOTE = 2200;
const VIDA_FRASE = 3000;
const MAX_FRASES = 3;
const JANELA_COMBO = 3000;
const MIN_COMBO = 3;
const VIDA_COMBO = 3200;

let seq = 0;
const ultimo = new Map(); // `${tipo}:${id}` -> quando
let emotes = []; // { k, id, emoji, x, y, nome, ate }
let frases = []; // { k, id, texto, x, y, nome, ate }
let recentes = []; // { id, emoji, t }
let combo = null; // { k, emoji, ids:Set, ate }
const dancas = new Map(); // id -> { k, giro, ate }
const passoAnterior = new Map(); // id -> giro da última dança (a próxima usa o outro passo)

/** Centro de cima do personagem do jogador, em coordenadas do palco (1920x1080). */
export function posicaoDe(id) {
  if (typeof document === 'undefined') return null;
  const palco = document.querySelector('.palco');
  if (!palco) return null;
  const alvos = [...document.querySelectorAll(`[data-jogador="${CSS.escape(id)}"]`)]
    .filter((el) => el.offsetParent !== null && !el.closest('.vinheta'));
  const el = alvos.at(-1);
  if (!el) return null;
  const p = palco.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const k = p.width / 1920 || 1;
  if (r.width === 0) return null;
  return { x: (r.left + r.width / 2 - p.left) / k, y: (r.top - p.top) / k };
}

/** Sem personagem na tela: sai de baixo, numa posição fixa por jogador, com o nome. */
function posicaoReserva(id, ids) {
  const i = Math.max(0, ids.indexOf(id));
  const n = Math.max(1, ids.length);
  return { x: 520 + ((i + 0.5) / n) * 1260, y: 1000, reserva: true };
}

function podeAgora(tipo, id, agora, intervalo) {
  const chave = `${tipo}:${id}`;
  if (agora - (ultimo.get(chave) ?? 0) < intervalo) return false;
  ultimo.set(chave, agora);
  return true;
}

function limpar(agora) {
  emotes = emotes.filter((e) => e.ate > agora);
  frases = frases.filter((f) => f.ate > agora);
  recentes = recentes.filter((r) => agora - r.t < JANELA_COMBO);
  if (combo && combo.ate <= agora) combo = null;
  for (const [id, d] of dancas) if (d.ate <= agora) dancas.delete(id);
}

/**
 * Um emote chegou. Devolve 'combo' quando ele começou (ou aumentou) uma chuva,
 * true quando entrou, false quando foi ignorado.
 */
export function emote(id, emoji, { nome, ids }, agora = Date.now()) {
  if (!EMOTES.includes(emoji)) return false;
  limpar(agora);
  if (!podeAgora('emote', id, agora, INTERVALO_EMOTE)) return false;
  const pos = posicaoDe(id) ?? posicaoReserva(id, ids);
  pos.y = Math.max(pos.y, 270); // perto do topo, sai de cima do próprio personagem (não some da tela)
  seq += 1;
  emotes.push({ k: seq, id, emoji, nome, ...pos, desvio: ((seq * 37) % 60) - 30, ate: agora + VIDA_EMOTE });
  recentes.push({ id, emoji, t: agora });
  const quem = new Set(recentes.filter((r) => r.emoji === emoji).map((r) => r.id));
  if (quem.size >= MIN_COMBO) {
    const novo = !combo || combo.emoji !== emoji;
    const cresceu = !novo && quem.size > combo.ids.size;
    if (novo) { seq += 1; combo = { k: seq, emoji, ids: quem, ate: agora + VIDA_COMBO }; }
    else { combo.ids = new Set([...combo.ids, ...quem]); combo.ate = agora + VIDA_COMBO; }
    if (novo || cresceu) return 'combo';
  }
  return true;
}

/** Frase pronta num balão saindo do personagem (no máximo 3 na tela). */
export function frase(id, i, { nome, ids }, agora = Date.now()) {
  const texto = FRASES[i];
  if (!texto) return false;
  limpar(agora);
  if (!podeAgora('frase', id, agora, INTERVALO_FRASE)) return false;
  frases = frases.filter((f) => f.id !== id);
  if (frases.length >= MAX_FRASES) frases.shift();
  const pos = posicaoDe(id) ?? posicaoReserva(id, ids);
  pos.y = Math.max(pos.y, 130);
  pos.x = Math.min(Math.max(pos.x, 120), 1800);
  seq += 1;
  frases.push({ k: seq, id, texto, nome, ...pos, ate: agora + VIDA_FRASE });
  return true;
}

/**
 * Toque no "Dançar!": o personagem sai do disco e dança (rebolado ou vira-vira, alternando).
 * Tocar de novo no meio estica a dança sem recomeçar o passo.
 */
export function dancar(id, agora = Date.now()) {
  limpar(agora);
  if (!podeAgora('danca', id, agora, INTERVALO_DANCA)) return false;
  const atual = dancas.get(id);
  if (atual) { atual.ate = agora + DANCA_MS; return true; }
  seq += 1;
  const giro = !(passoAnterior.get(id) ?? false);
  passoAnterior.set(id, giro);
  dancas.set(id, { k: seq, giro, ate: agora + DANCA_MS });
  return true;
}

/** Classe e chave do movimento de dança de um jogador agora (ou null). */
export function dancaDe(id, agora = Date.now()) {
  const d = dancas.get(id);
  return d && d.ate > agora ? d : null;
}

export function haReacoes(agora = Date.now()) {
  // um quarto de segundo a mais: a TV redesenha uma vez depois do fim, para tirar o que acabou
  const vivo = (x) => x.ate > agora - 250;
  const ha = emotes.some(vivo) || frases.some(vivo) || Boolean(combo && vivo(combo)) || [...dancas.values()].some(vivo);
  if (!ha) limpar(agora);
  return ha;
}

/** Camada por cima de tudo: emotes subindo, balões de frase e a chuva do combo. */
export function CamadaReacoes() {
  const agora = Date.now();
  limpar(agora);
  return html`<div class="tw-absolute [inset:0] [z-index:70] tw-pointer-events-none tw-overflow-hidden" aria-hidden="true">
    ${emotes.map((e) => html`<div class=${`emote-voo ${e.reserva ? 'reserva' : ''}`} key=${e.k}
        style=${`left:${e.x.toFixed(0)}px;top:${e.y.toFixed(0)}px;--desvio:${e.desvio}px`}>
      <span>${e.emoji}</span>${e.reserva ? html`<small>${e.nome}</small>` : ''}
    </div>`)}
    ${frases.map((f) => html`<div class=${`frase-balao ${f.x > 1500 ? 'esq' : ''} ${f.reserva ? 'reserva' : ''}`} key=${f.k}
        style=${`left:${f.x.toFixed(0)}px;top:${f.y.toFixed(0)}px`}>
      ${f.reserva ? html`<small>${f.nome}</small>` : ''}${f.texto}
    </div>`)}
    ${combo ? html`<div class="combo-chuva" key=${combo.k}>
      ${Array.from({ length: 26 }, (_, i) => html`<i style=${`left:${(i * 41) % 100}%;animation-delay:${((i * 7) % 13) * 0.05}s;font-size:${70 + ((i * 29) % 70)}px`}>${combo.emoji}</i>`)}
      <b class="combo-selo" key=${combo.ids.size}>COMBO <span>x${combo.ids.size}</span></b>
    </div>` : ''}
  </div>`;
}
