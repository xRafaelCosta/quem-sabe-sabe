// Caminhos da ligação TV ↔ celular (servidores ICE do WebRTC).
// STUN só descobre o endereço de cada um: serve quando a rede deixa os dois se falarem.
// Quando o Wi-Fi separa os aparelhos (rede de visitantes, repetidor, firewall), a conversa só passa
// por uma retransmissão (TURN). A do PeerJS, que vem de fábrica na biblioteca, foi desligada; a nossa
// vem do Apps Script, com senha temporária (como ligar: ferramentas/registro-partidas.gs).
import { URL_REGISTRO } from '../comum/registro.js';

const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const ESPERA_MS = 8000;

/** O PeerJS lê este objeto a cada ligação nova: a retransmissão vale assim que chegar. */
export const configRede = { iceServers: [...STUN] };

const ehTurn = (s) => [].concat(s?.urls ?? []).some((u) => /^turns?:/.test(u)) && s.username && s.credential;

/** Busca a retransmissão. Sem ela (desligada, rede ruim) o jogo segue só com a ligação direta. */
export async function prepararRede() {
  if (!URL_REGISTRO) return false;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const tempo = setTimeout(() => ctrl?.abort(), ESPERA_MS);
  try {
    const r = await fetch(`${URL_REGISTRO}?rede=1`, { signal: ctrl?.signal });
    const d = await r.json();
    const turn = (Array.isArray(d?.iceServers) ? d.iceServers : []).filter(ehTurn);
    if (!turn.length) return false;
    configRede.iceServers = [...STUN, ...turn];
    return true;
  } catch { return false; } finally { clearTimeout(tempo); }
}
