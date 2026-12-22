// Lado do celular: conecta na sala da TV e se reconecta sozinho
// (tela bloqueada, troca de Wi-Fi, TV recarregada).
/* global Peer */
import { PREFIXO_SALA } from './sala.js';
import { aparelho } from '../comum/aparelho.js';

const PING_MS = 2500;
const SEM_RESPOSTA_MS = 7000;

/** Id fixo do aparelho (para reconectar). `sufixo` separa jogadores no mesmo navegador em testes. */
export function idDoAparelho(sufixo = '') {
  const chave = `qss-id${sufixo ? `-${sufixo}` : ''}`;
  try {
    let id = localStorage.getItem(chave);
    if (!id) {
      id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`).replace(/-/g, '').slice(0, 16);
      localStorage.setItem(chave, id);
    }
    return id;
  } catch {
    return `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
  }
}

/**
 * @param {string} codigo  código da sala (4 letras)
 * @param {{id:string, nome:()=>string, aoVista:(v:object)=>void, aoStatus:(s:'conectando'|'conectado'|'sem-sala'|'recusado', detalhe?:string)=>void}} h
 */
export function conectar(codigo, h) {
  let peer = null;
  let conn = null;
  let ultimoPong = 0;
  let encerrado = false;
  let tentativa = 0;
  let timerReconexao = null;

  function agendarReconexao() {
    if (encerrado || timerReconexao) return;
    const espera = Math.min(1000 * 2 ** tentativa, 8000);
    tentativa += 1;
    timerReconexao = setTimeout(() => { timerReconexao = null; abrir(); }, espera);
  }

  function abrir() {
    if (encerrado) return;
    h.aoStatus('conectando');
    if (!peer || peer.destroyed) {
      peer = new Peer({ debug: 0 });
      peer.on('open', ligar);
      peer.on('error', (e) => {
        if (e.type === 'peer-unavailable') h.aoStatus('sem-sala');
        agendarReconexao();
      });
      peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect(); });
    } else if (peer.open) {
      ligar();
    } else if (peer.disconnected) {
      peer.reconnect();
    }
  }

  function ligar() {
    if (conn) { try { conn.close(); } catch { /* ignora */ } }
    const c = peer.connect(PREFIXO_SALA + codigo, { reliable: true });
    conn = c;
    // conexão que nunca abre (rede travada no meio do caminho): desiste e tenta de novo
    setTimeout(() => {
      if (c === conn && !c.open) { try { c.close(); } catch { /* ignora */ } conn = null; agendarReconexao(); }
    }, 12000);
    c.on('open', () => {
      tentativa = 0;
      ultimoPong = Date.now();
      c.send({ t: 'ola', id: h.id, nome: h.nome(), aparelho: aparelho() });
      h.aoStatus('conectado');
    });
    c.on('data', (msg) => {
      if (!msg || c !== conn) return;
      if (msg.t === 'pong') ultimoPong = Date.now();
      else if (msg.t === 'vista') { ultimoPong = Date.now(); h.aoVista(msg.vista); }
      else if (msg.t === 'vistas') h.aoVistas?.(msg.ids);
      else if (msg.t === 'som') h.aoSom?.(msg.nome);
      else if (msg.t === 'musica') h.aoMusica?.(msg.nome);
      else if (msg.t === 'reacao') h.aoReacao?.(msg);
      else if (msg.t === 'espelho') { h.aoEspelho?.(msg.estado); ultimoPong = Date.now(); } // depois: o espelho acerta o relógio
      else if (msg.t === 'recusado') { encerrado = true; h.aoStatus('recusado', msg.motivo); }
    });
    c.on('close', () => { if (c === conn) { conn = null; agendarReconexao(); } });
    c.on('error', () => { if (c === conn) { conn = null; agendarReconexao(); } });
  }

  const batimento = setInterval(() => {
    if (conn && conn.open) {
      try { conn.send({ t: 'ping' }); } catch { /* ignora */ }
      if (Date.now() - ultimoPong > SEM_RESPOSTA_MS) { try { conn.close(); } catch { /* ignora */ } conn = null; agendarReconexao(); }
    }
  }, PING_MS);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !(conn && conn.open)) { tentativa = 0; abrir(); }
  });

  abrir();

  return {
    acao(acao, dados = {}) {
      if (conn && conn.open) { conn.send({ t: 'acao', acao, ...dados }); return true; }
      return false;
    },
    encerrar() { encerrado = true; clearInterval(batimento); if (peer) peer.destroy(); },
  };
}
