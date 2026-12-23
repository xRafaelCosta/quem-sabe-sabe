// Lado da TV: abre a sala no PeerJS e conversa com cada celular por WebRTC.
// Protocolo (JSON):
//   celular → TV: {t:'ola', id, nome, aparelho} na conexão; depois {t:'acao', acao, ...dados}; {t:'ping'}
//   TV → celular: {t:'vista', vista}; {t:'pong'}; {t:'recusado', motivo}; {t:'reacao', ...};
//     {t:'desenho', acao, geracao} (cada traço do Rabisco); {t:'som'|'musica', nome} (só com o som ligado)
/* global Peer */
import { configRede, prepararRede } from './ice.js';

export const PREFIXO_SALA = 'qss-';
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const SILENCIO_MAX_MS = 9000;
const RENOVAR_REDE_MS = 6 * 3600 * 1000; // a senha da retransmissão vence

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
  let abriu = false; // o código já está na tela: não pode mais mudar

  function iniciar() {
    if (!abriu) codigo = gerarCodigo();
    const p = new Peer(PREFIXO_SALA + codigo, { debug: 0, config: configRede });
    peer = p;
    p.on('open', () => { tentativas = 0; abriu = true; h.aoAbrir(codigo); });
    p.on('connection', receber);
    // o PeerJS avisa 'disconnected' em toda queda do servidor, até nas de erro
    p.on('disconnected', () => setTimeout(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 1500));
    p.on('error', (e) => {
      if (e.type === 'unavailable-id' && !abriu && tentativas < 5) { tentativas += 1; peer.destroy(); iniciar(); return; }
      if (e.type === 'peer-unavailable') return;
      h.aoErro(e.type || String(e));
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

  prepararRede();
  const renovar = setInterval(prepararRede, RENOVAR_REDE_MS);
  iniciar();

  return {
    get codigo() { return codigo; },
    conectados: () => [...conexoes.keys()],
    enviar(id, msg) {
      const c = conexoes.get(id);
      if (c && c.conn.open) { try { c.conn.send(msg); } catch { /* conexão caindo */ } }
    },
    fechar() { clearInterval(vigia); clearInterval(renovar); if (peer) peer.destroy(); },
  };
}
