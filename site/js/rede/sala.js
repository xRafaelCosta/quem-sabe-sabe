// Lado da TV: abre a sala no PeerJS e conversa com cada celular por WebRTC.
// Protocolo (JSON):
//   celular → TV: {t:'ola', id, nome, aparelho, voltar} na conexão; depois {t:'acao', acao, ...dados}; {t:'ping', oculto}
//   TV → celular: {t:'vista', vista}; {t:'pong'}; {t:'recusado', motivo}; {t:'tirado'} (quem dirige tirou);
//     {t:'reacao', ...}; {t:'desenho', acao, geracao} (cada traço do Rabisco); {t:'som'|'musica', nome} (só com o som ligado)
/* global Peer */
import { configRede, prepararRede } from './ice.js';

export const PREFIXO_SALA = 'qss-';
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const SILENCIO_MAX_MS = 9000;
// celular com o jogo fora da tela (bolso, outro app): em muitos aparelhos a conexão continua viva,
// mas a pessoa não está jogando. Depois deste tempo conta como quem caiu, até a tela voltar.
const OCULTO_MAX_MS = 15000;
// a TV recarregou: o servidor de salas pode levar mais de um minuto para soltar o código antigo
const RETOMAR_MS = 3000;
const MAX_RETOMAR = 35;
const SEM_RESPOSTA_MS = 4000;
const RENOVAR_REDE_MS = 6 * 3600 * 1000; // a senha da retransmissão vence

function gerarCodigo() {
  let s = '';
  for (let i = 0; i < 4; i += 1) s += LETRAS[Math.floor(Math.random() * LETRAS.length)];
  return s;
}

/** Senha da sala no servidor: com ela, a TV que recarregou pega o mesmo código de volta na hora. */
const gerarChave = () => Array.from({ length: 3 }, () => Math.random().toString(36).slice(2)).join('').slice(0, 24);

/**
 * @param {{aoAbrir:(codigo:string)=>void, aoOla:(id:string,nome:string,aparelho?:string,voltar?:boolean)=>boolean|string,
 *          aoAcao:(id:string,msg:object)=>void, aoSair:(id:string)=>void, aoVoltar?:(id:string)=>boolean, contaOculto?:()=>boolean, aoErro:(texto:string)=>void}} h
 * `contaOculto` devolve false enquanto sair da tela do jogo não atrapalha ninguém (antes de começar a partida).
 * `aoOla` devolve true (entrou), 'tirado' (quem dirige tirou e a pessoa ainda não pediu para voltar) ou o motivo da recusa.
 * @param {{codigo:string, chave:string}|null} antiga  sala de antes de a página recarregar (volta com o mesmo código)
 */
export function abrirSala(h, antiga = null) {
  const conexoes = new Map(); // id do jogador -> {conn, visto, ocultoDesde, ausente}
  let peer = null;
  let codigo = antiga?.codigo ?? null;
  let chave = antiga?.chave ?? gerarChave();
  let retomando = Boolean(antiga);
  let tentativas = 0;
  let abriu = false; // o código já está na tela: não pode mais mudar
  let fechada = false;

  function iniciar() {
    if (!abriu && !retomando) codigo = gerarCodigo();
    const p = new Peer(PREFIXO_SALA + codigo, { debug: 0, config: configRede, token: chave });
    peer = p;
    const abrir = () => { tentativas = 0; abriu = true; retomando = false; h.aoAbrir(codigo); };
    p.on('open', abrir);
    p.on('connection', (conn) => {
      if (retomando && p === peer) abrir(); // um celular já achou a sala: ela é nossa de novo
      receber(conn);
    });
    if (retomando) vigiarRetomada(p);
    // o PeerJS avisa 'disconnected' em toda queda do servidor, até nas de erro
    p.on('disconnected', () => setTimeout(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 1500));
    p.on('error', (e) => {
      if (e.type === 'unavailable-id' && retomando) {
        // os celulares estão procurando este código: insiste nele antes de abrir uma sala nova
        p.destroy();
        tentativas += 1;
        if (tentativas > MAX_RETOMAR) { retomando = false; tentativas = 0; chave = gerarChave(); }
        setTimeout(() => { if (!fechada) iniciar(); }, retomando ? RETOMAR_MS : 0);
        return;
      }
      if (e.type === 'unavailable-id' && !abriu && tentativas < 5) { tentativas += 1; peer.destroy(); iniciar(); return; }
      if (e.type === 'peer-unavailable') return;
      h.aoErro(e.type || String(e));
    });
  }

  /**
   * TV desligada da tomada: o servidor ainda acha que ela está lá. Com a mesma senha ele passa o código
   * para a TV nova, mas não avisa que abriu. Fechar e abrir de novo faz a sala nascer do zero.
   */
  let esperaRetomada = SEM_RESPOSTA_MS;
  function vigiarRetomada(p) {
    setTimeout(() => {
      if (fechada || !retomando || p !== peer || p.destroyed) return;
      esperaRetomada = Math.min(esperaRetomada * 1.5, 15000); // internet lenta: dá mais tempo na próxima
      p.destroy();
      setTimeout(() => { if (!fechada) iniciar(); }, 300);
    }, esperaRetomada);
  }

  const fecharLogo = (conn) => setTimeout(() => { try { conn.close(); } catch { /* já fechada */ } }, 500);

  /** O celular avisa se o jogo está na tela. Voltou para a tela: volta para o jogo. */
  function marcarTela(id, c, oculto) {
    if (oculto) { c.ocultoDesde ??= Date.now(); return; }
    c.ocultoDesde = null;
    if (!c.ausente) return;
    c.ausente = false;
    // a partida já não conhece mais este jogador: fecha, e o celular entra de novo sozinho
    if (h.aoVoltar?.(id) === false) c.conn.close();
  }

  function receber(conn) {
    let id = null;
    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (!id) {
        if (msg.t !== 'ola' || typeof msg.id !== 'string') return;
        const resposta = h.aoOla(msg.id, msg.nome, typeof msg.aparelho === 'string' ? msg.aparelho.slice(0, 80) : '', msg.voltar === true);
        if (resposta !== true) { conn.send(resposta === 'tirado' ? { t: 'tirado' } : { t: 'recusado', motivo: resposta || 'recusado' }); fecharLogo(conn); return; }
        id = msg.id;
        const antiga = conexoes.get(id);
        // registra a nova ANTES de fechar a antiga: o 'close' dela pode disparar na hora
        conexoes.set(id, { conn, visto: Date.now(), ocultoDesde: null, ausente: false });
        if (antiga && antiga.conn !== conn) { try { antiga.conn.close(); } catch { /* já fechada */ } }
        return;
      }
      const c = conexoes.get(id);
      if (!c || c.conn !== conn) return;
      c.visto = Date.now();
      if (msg.t === 'ping') {
        conn.send({ t: 'pong' });
        marcarTela(id, c, Boolean(msg.oculto));
      } else if (msg.t === 'acao') h.aoAcao(id, msg);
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
      } else if (!c.ausente && c.ocultoDesde != null && agora - c.ocultoDesde > OCULTO_MAX_MS && h.contaOculto?.() !== false) {
        c.ausente = true;
        h.aoSair(id);
      }
    }
  }, 2000);

  prepararRede();
  const renovar = setInterval(prepararRede, RENOVAR_REDE_MS);
  iniciar();

  return {
    get codigo() { return codigo; },
    get chave() { return chave; },
    conectados: () => [...conexoes.keys()],
    enviar(id, msg) {
      const c = conexoes.get(id);
      if (c && c.conn.open) { try { c.conn.send(msg); } catch { /* conexão caindo */ } }
    },
    /** Quem dirige tirou: avisa o celular (que para de tentar entrar) e fecha a conexão. */
    tirar(id) {
      const c = conexoes.get(id);
      if (!c) return;
      conexoes.delete(id);
      try { c.conn.send({ t: 'tirado' }); } catch { /* conexão caindo */ }
      fecharLogo(c.conn);
    },
    fechar() { fechada = true; clearInterval(vigia); clearInterval(renovar); if (peer) peer.destroy(); },
  };
}
