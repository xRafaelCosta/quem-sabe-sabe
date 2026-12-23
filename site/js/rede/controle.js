// Lado do celular: conecta na sala da TV e se reconecta sozinho
// (tela bloqueada, troca de Wi-Fi, TV recarregada).
/* global Peer */
import { PREFIXO_SALA } from './sala.js';
import { configRede, prepararRede } from './ice.js';
import { aparelho } from '../comum/aparelho.js';

const PING_MS = 2500;
const SEM_RESPOSTA_MS = 7000;
const SERVIDOR_MS = 10000;
const LIGACAO_MS = 12000;
// a TV sumiu no meio do jogo (recarregou, reiniciou): por este tempo o celular procura por ela mais depressa
const PROCURA_MS = 3 * 60000;
const PROCURA_PASSO_MS = 1500;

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
 * @param {{id:string, nome:()=>string, aoVista:(v:object)=>void, aoStatus:(s:'conectando'|'conectado'|'sem-sala'|'sem-servidor'|'sem-caminho'|'recusado'|'tirado', detalhe?:string)=>void}} h
 */
export function conectar(codigo, h) {
  let peer = null;
  let conn = null;
  let ultimoPong = 0;
  let encerrado = false;
  let tentativa = 0;
  let timerReconexao = null;
  let falhou = false; // já avisou o motivo: a nova tentativa não apaga o aviso
  let perdeuEm = null; // quando a conversa com a TV caiu (null: nunca conectou, ou está conectado)
  let pediuVolta = false; // quem dirige tirou, e a pessoa tocou em "Voltar para a partida"

  const ligado = () => Boolean(conn && conn.open);
  function avisarFalha(s) {
    if (encerrado || ligado()) return;
    falhou = true;
    h.aoStatus(s);
  }

  /** A conversa que estava aberta caiu. */
  function perder() {
    conn = null;
    perdeuEm ??= Date.now();
  }

  function agendarReconexao() {
    if (encerrado || timerReconexao) return;
    const procurando = perdeuEm != null && Date.now() - perdeuEm < PROCURA_MS;
    const espera = Math.min(1000 * 2 ** tentativa, procurando ? PROCURA_PASSO_MS : 8000);
    tentativa += 1;
    timerReconexao = setTimeout(() => { timerReconexao = null; abrir(); }, espera);
  }

  function abrir() {
    if (encerrado) return;
    // só o servidor de salas caiu: a conversa com a TV é direta e segue valendo
    if (!ligado() && !falhou) h.aoStatus('conectando');
    if (!peer || peer.destroyed) {
      const p = new Peer({ debug: 0, config: configRede });
      peer = p;
      p.on('open', () => { if (p === peer && !ligado()) ligar(); });
      p.on('error', (e) => {
        if (p !== peer) return;
        avisarFalha(e.type === 'peer-unavailable' ? 'sem-sala' : 'sem-servidor');
        agendarReconexao();
      });
      p.on('disconnected', () => { if (p === peer) agendarReconexao(); });
      vigiarServidor(p);
    } else if (peer.open) {
      if (!ligado()) ligar();
    } else if (peer.disconnected) {
      peer.reconnect();
      vigiarServidor(peer);
    } else if (!ligado()) {
      vigiarServidor(peer); // ainda chamando o servidor: espera mais um pouco e recomeça
    }
  }

  // Wi-Fi que segura a ligação com o servidor sem dar erro: larga e começa de novo
  function vigiarServidor(p) {
    setTimeout(() => {
      if (encerrado || p !== peer || p.open || p.destroyed || p.disconnected || ligado()) return;
      peer = null;
      p.destroy();
      avisarFalha('sem-servidor');
      agendarReconexao();
    }, SERVIDOR_MS);
  }

  function ligar() {
    if (conn) { try { conn.close(); } catch { /* ignora */ } }
    const c = peer.connect(PREFIXO_SALA + codigo, { reliable: true });
    conn = c;
    // conexão que nunca abre (rede travada no meio do caminho): desiste e tenta de novo
    setTimeout(() => {
      if (c === conn && !c.open) semCaminho(c);
    }, LIGACAO_MS);
    c.on('open', () => {
      if (c !== conn) return;
      tentativa = 0;
      falhou = false;
      perdeuEm = null;
      ultimoPong = Date.now();
      c.send({ t: 'ola', id: h.id, nome: h.nome(), aparelho: aparelho(), ...(pediuVolta ? { voltar: true } : {}) });
      h.aoStatus('conectado');
    });
    c.on('data', (msg) => {
      if (!msg || c !== conn) return;
      if (msg.t === 'pong') ultimoPong = Date.now();
      else if (msg.t === 'vista') { ultimoPong = Date.now(); pediuVolta = false; h.aoVista(msg.vista); }
      else if (msg.t === 'vistas') h.aoVistas?.(msg.ids);
      else if (msg.t === 'som') h.aoSom?.(msg.nome);
      else if (msg.t === 'musica') h.aoMusica?.(msg.nome);
      else if (msg.t === 'reacao') h.aoReacao?.(msg);
      else if (msg.t === 'desenho') h.aoDesenho?.(msg);
      else if (msg.t === 'espelho') { h.aoEspelho?.(msg.estado); ultimoPong = Date.now(); } // depois: o espelho acerta o relógio
      else if (msg.t === 'recusado') { encerrado = true; h.aoStatus('recusado', msg.motivo); }
      else if (msg.t === 'tirado') { encerrado = true; conn = null; h.aoStatus('tirado'); }
    });
    c.on('close', () => { if (c === conn) { perder(); agendarReconexao(); } });
    c.on('error', () => { if (c === conn) { if (c.open) { perder(); agendarReconexao(); } else semCaminho(c); } });
  }

  // a TV respondeu ao convite, mas a rede não deixa os dois aparelhos se falarem
  function semCaminho(c) {
    const tvRespondeu = Boolean(c.peerConnection?.remoteDescription);
    conn = null;
    try { c.close(); } catch { /* ignora */ }
    if (tvRespondeu) avisarFalha('sem-caminho');
    agendarReconexao();
  }

  // o ping diz também se o jogo está na tela: no bolso ou em outro app a conexão pode continuar viva
  function pingar() {
    try { conn.send(document.visibilityState === 'hidden' ? { t: 'ping', oculto: true } : { t: 'ping' }); } catch { /* ignora */ }
  }
  const batimento = setInterval(() => {
    if (conn && conn.open) {
      pingar();
      if (Date.now() - ultimoPong > SEM_RESPOSTA_MS) { try { conn.close(); } catch { /* ignora */ } perder(); agendarReconexao(); }
    }
  }, PING_MS);

  document.addEventListener('visibilitychange', () => {
    if (ligado()) pingar();
    if (document.visibilityState === 'visible' && !ligado()) { tentativa = 0; abrir(); }
  });

  // fechou a aba: a TV fica sabendo na hora, sem esperar o silêncio
  globalThis.addEventListener?.('pagehide', () => { try { conn?.close(); } catch { /* ignora */ } });

  prepararRede(); // sem esperar: se a primeira ligação falhar, a próxima já tem a retransmissão
  abrir();

  return {
    acao(acao, dados = {}) {
      if (conn && conn.open) { conn.send({ t: 'acao', acao, ...dados }); return true; }
      return false;
    },
    /** Quem dirige tirou, mas a pessoa quer continuar: entra de novo com os pontos que tinha. */
    voltar() {
      if (!encerrado) return;
      encerrado = false;
      pediuVolta = true;
      tentativa = 0;
      abrir();
    },
    encerrar() { encerrado = true; clearInterval(batimento); if (peer) peer.destroy(); },
  };
}
