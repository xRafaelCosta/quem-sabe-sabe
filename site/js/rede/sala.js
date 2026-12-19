// Lado da TV: abre a sala no PeerJS e conversa com cada celular por WebRTC.
// Protocolo (JSON):
//   celular → TV: {t:'ola', id, nome, aparelho} na conexão; depois {t:'acao', acao, ...dados}; {t:'ping'}
//   TV → celular: {t:'vista', vista}; {t:'pong'}; {t:'recusado', motivo}
/* global Peer */

export const PREFIXO_SALA = 'qss-';
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const SILENCIO_MAX_MS = 9000;

function gerarCodigo() {
  let s = '';
  for (let i = 0; i < 4; i += 1) s += LETRAS[Math.floor(Math.random() * LETRAS.length)];
  return s;
}

/**
 * @param {{aoAbrir:(codigo:string)=>void, aoOla:(id:string,nome:string,aparelho?:string)=>boolean|string,
 *          aoAcao:(id:string,msg:object)=>void, aoSair:(id:string)=>void, aoErro:(texto:string)=>void}} h
 */
export function abrirSala(h) {
  const conexoes = new Map(); // id do jogador -> {conn, visto}
  let peer = null;
  let codigo = null;
  let tentativas = 0;

  function iniciar() {
    codigo = gerarCodigo();
    peer = new Peer(PREFIXO_SALA + codigo, { debug: 0 });
    peer.on('open', () => { tentativas = 0; h.aoAbrir(codigo); });
    peer.on('connection', receber);
    peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => peer.reconnect(), 1500); });
    peer.on('error', (e) => {
      if (e.type === 'unavailable-id' && tentativas < 5) { tentativas += 1; peer.destroy(); iniciar(); return; }
      if (e.type === 'peer-unavailable') return;
      h.aoErro(e.type || String(e));
      if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) {
        setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 3000);
      }
    });
  }

  function receber(conn) {
    let id = null;
    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (!id) {
        if (msg.t !== 'ola' || typeof msg.id !== 'string') return;
        const resposta = h.aoOla(msg.id, msg.nome, typeof msg.aparelho === 'string' ? msg.aparelho.slice(0, 80) : '');
        if (resposta !== true) { conn.send({ t: 'recusado', motivo: resposta || 'recusado' }); setTimeout(() => conn.close(), 500); return; }
        id = msg.id;
        const antiga = conexoes.get(id);
        // registra a nova ANTES de fechar a antiga: o 'close' dela pode disparar na hora
        conexoes.set(id, { conn, visto: Date.now() });
        if (antiga && antiga.conn !== conn) { try { antiga.conn.close(); } catch { /* já fechada */ } }
        return;
      }
      const c = conexoes.get(id);
      if (!c || c.conn !== conn) return;
      c.visto = Date.now();
      if (msg.t === 'ping') conn.send({ t: 'pong' });
      else if (msg.t === 'acao') h.aoAcao(id, msg);
    });
    conn.on('close', () => {
      if (id && conexoes.get(id)?.conn === conn) { conexoes.delete(id); h.aoSair(id); }
    });
  }

  // celular que dormiu sem fechar a conexão
  const vigia = setInterval(() => {
    const agora = Date.now();
    for (const [id, c] of conexoes) {
      if (agora - c.visto > SILENCIO_MAX_MS) {
        conexoes.delete(id);
        try { c.conn.close(); } catch { /* ignora */ }
        h.aoSair(id);
      }
    }
  }, 2000);

  iniciar();

  return {
    get codigo() { return codigo; },
    conectados: () => [...conexoes.keys()],
    enviar(id, msg) {
      const c = conexoes.get(id);
      if (c && c.conn.open) { try { c.conn.send(msg); } catch { /* conexão caindo */ } }
    },
    fechar() { clearInterval(vigia); if (peer) peer.destroy(); },
  };
}
