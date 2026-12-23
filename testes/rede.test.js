import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { conectar } from '../site/js/rede/controle.js';
import { abrirSala } from '../site/js/rede/sala.js';
import { configRede, prepararRede } from '../site/js/rede/ice.js';

class Emissor {
  ouvintes = {};
  on(n, f) { (this.ouvintes[n] ??= []).push(f); }
  emit(n, ...a) { (this.ouvintes[n] ?? []).forEach((f) => f(...a)); }
}
class ConexaoFalsa extends Emissor {
  open = false; fechada = false; enviados = []; peerConnection = { remoteDescription: null };
  send(m) { this.enviados.push(m); }
  close() { const era = this.open; this.open = false; this.fechada = true; if (era) this.emit('close'); }
  abrir() { this.open = true; this.emit('open'); }
}
let peers;
class PeerFalso extends Emissor {
  open = false; destroyed = false; disconnected = false; conexoes = []; reconexoes = 0;
  constructor(id, op) { super(); this.id = typeof id === 'string' ? id : null; this.op = op ?? id; peers.push(this); }
  abrir() { this.open = true; this.disconnected = false; this.emit('open'); }
  cair(tipo = 'network') { this.open = false; this.emit('error', { type: tipo }); if (!this.destroyed) { this.disconnected = true; this.emit('disconnected'); } }
  reconnect() { this.disconnected = false; this.reconexoes += 1; }
  destroy() { this.destroyed = true; this.open = false; }
  connect() { const c = new ConexaoFalsa(); this.conexoes.push(c); return c; }
}

let resposta;
let controle;
let sala;
beforeEach(() => {
  peers = [];
  resposta = {};
  controle = sala = null;
  globalThis.Peer = PeerFalso;
  globalThis.document = { addEventListener() {}, visibilityState: 'visible' };
  globalThis.fetch = async () => ({ json: async () => resposta });
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
});
afterEach(() => { controle?.encerrar(); sala?.fechar(); mock.timers.reset(); });

function celular() {
  const status = [];
  controle = conectar('ABCD', { id: 'x', nome: () => 'Ana', aoVista() {}, aoStatus: (s) => status.push(s) });
  return status;
}
function tv() {
  const codigos = [];
  sala = abrirSala({ aoAbrir: (c) => codigos.push(c), aoOla: () => true, aoAcao() {}, aoSair() {}, aoErro() {} });
  return codigos;
}

test('celular: queda do servidor de salas não derruba a conversa com a TV', () => {
  const status = celular();
  peers[0].abrir();
  const c = peers[0].conexoes[0];
  c.abrir();
  peers[0].cair();
  mock.timers.tick(1100);
  assert.equal(peers[0].reconexoes, 1);
  peers[0].abrir();
  assert.equal(c.fechada, false);
  assert.equal(peers[0].conexoes.length, 1);
  assert.deepEqual(status, ['conectando', 'conectado']);
});

test('celular: a TV respondeu mas a ligação não abre → explica, tenta de novo e limpa ao conectar', () => {
  const status = celular();
  peers[0].abrir();
  peers[0].conexoes[0].peerConnection.remoteDescription = {};
  mock.timers.tick(12000);
  assert.equal(status.at(-1), 'sem-caminho');
  mock.timers.tick(1000);
  assert.equal(peers[0].conexoes.length, 2);
  assert.equal(status.at(-1), 'sem-caminho');
  peers[0].conexoes[1].abrir();
  assert.equal(status.at(-1), 'conectado');
});

test('celular: servidor de salas que não responde → avisa e recomeça', () => {
  const status = celular();
  mock.timers.tick(10000);
  assert.equal(status.at(-1), 'sem-servidor');
  assert.equal(peers[0].destroyed, true);
  mock.timers.tick(1000);
  assert.equal(peers.length, 2);
});

test('celular: sala que não existe', () => {
  const status = celular();
  peers[0].abrir();
  peers[0].emit('error', { type: 'peer-unavailable' });
  assert.equal(status.at(-1), 'sem-sala');
});

test('TV: código ocupado só troca antes de aparecer na tela', () => {
  const codigos = tv();
  peers[0].cair('unavailable-id');
  assert.equal(peers.length, 2);
  peers[1].abrir();
  peers[1].cair();
  mock.timers.tick(1500);
  peers[1].cair('unavailable-id');
  mock.timers.tick(1500);
  peers[1].abrir();
  assert.equal(peers.length, 2);
  assert.equal(peers[1].reconexoes, 2);
  assert.equal(codigos.length, 2);
  assert.equal(codigos[0], codigos[1]);
});

test('retransmissão: entra na configuração que o PeerJS já recebeu; resposta sem ela não muda nada', async () => {
  tv();
  resposta = { ids: [] };
  assert.equal(await prepararRede(), false);
  assert.equal(configRede.iceServers.length, 1);
  resposta = { iceServers: [{ urls: ['stun:a'] }, { urls: ['turn:b', 'turns:b:443'], username: 'u', credential: 's' }] };
  assert.equal(await prepararRede(), true);
  assert.equal(peers[0].op.config.iceServers.at(-1).username, 'u');
  assert.equal(configRede.iceServers.length, 2);
});

// ------------------------------------------------------------------ quem caiu, sumiu ou foi tirado

/** TV com um celular ligado de verdade nela: devolve a conexão e o que a TV ouviu. */
function tvComCelular(h = {}) {
  const ouviu = [];
  sala = abrirSala({
    aoAbrir() {}, aoAcao() {}, aoErro() {},
    aoOla: (id, nome, aparelho, voltar) => { ouviu.push(voltar ? 'ola-voltar' : 'ola'); return h.ola?.(voltar) ?? true; },
    aoSair: () => ouviu.push('saiu'),
    aoVoltar: () => { ouviu.push('voltou'); return h.voltar?.() ?? true; },
    contaOculto: h.contaOculto,
  });
  peers[0].abrir();
  const ligar = (ola = {}) => {
    const c = new ConexaoFalsa();
    peers[0].emit('connection', c);
    c.abrir();
    c.emit('data', { t: 'ola', id: 'x', nome: 'Ana', ...ola });
    return c;
  };
  return { ouviu, ligar };
}
/** O celular manda ping de 3 em 3 s, com o jogo na tela ou não. */
function pings(c, ms, oculto) {
  for (let t = 0; t < ms; t += 3000) { c.emit('data', { t: 'ping', ...(oculto ? { oculto } : {}) }); mock.timers.tick(3000); }
}

test('TV: celular no bolso continua ligado, mas depois de 15 s conta como quem caiu; volta com a tela', () => {
  const { ouviu, ligar } = tvComCelular();
  const c = ligar();
  pings(c, 12000, true);
  assert.deepEqual(ouviu, ['ola']);
  pings(c, 9000, true);
  assert.deepEqual(ouviu, ['ola', 'saiu']);
  pings(c, 30000, true);
  assert.deepEqual(ouviu, ['ola', 'saiu'], 'avisa uma vez só');
  c.emit('data', { t: 'ping' });
  assert.deepEqual(ouviu, ['ola', 'saiu', 'voltou']);
  assert.equal(c.fechada, false);
});

test('TV: olhar outro app por pouco tempo não conta como queda', () => {
  const { ouviu, ligar } = tvComCelular();
  const c = ligar();
  for (let i = 0; i < 4; i += 1) { pings(c, 9000, true); pings(c, 3000, false); }
  assert.deepEqual(ouviu, ['ola']);
});

test('TV: antes de a partida começar, sair do jogo para mandar o convite não conta como queda', () => {
  let comecou = false;
  const { ouviu, ligar } = tvComCelular({ contaOculto: () => comecou });
  const c = ligar();
  pings(c, 60000, true);
  assert.deepEqual(ouviu, ['ola']);
  comecou = true;
  pings(c, 3000, true);
  assert.deepEqual(ouviu, ['ola', 'saiu']);
});

test('TV: a tela voltou, mas a partida já não conhece o celular → fecha para ele entrar de novo', () => {
  const { ligar } = tvComCelular({ voltar: () => false });
  const c = ligar();
  pings(c, 21000, true);
  c.emit('data', { t: 'ping' });
  assert.equal(c.fechada, true);
});

test('TV: quem dirige tirou → avisa o celular e fecha, sem contar como queda', () => {
  const { ouviu, ligar } = tvComCelular();
  const c = ligar();
  sala.tirar('x');
  assert.deepEqual(c.enviados.at(-1), { t: 'tirado' });
  mock.timers.tick(600);
  assert.equal(c.fechada, true);
  assert.deepEqual(ouviu, ['ola']);
});

test('TV: quem foi tirado só entra de novo se pedir para voltar', () => {
  const { ouviu, ligar } = tvComCelular({ ola: (voltar) => (voltar ? true : 'tirado') });
  const c = ligar();
  assert.deepEqual(c.enviados, [{ t: 'tirado' }]);
  mock.timers.tick(600);
  assert.equal(c.fechada, true);
  const d = ligar({ voltar: true });
  assert.equal(d.enviados.length, 0);
  assert.deepEqual(ouviu, ['ola', 'ola-voltar']);
});

test('celular: foi tirado → para de tentar sozinho, e "Voltar para a partida" entra de novo', () => {
  const status = celular();
  peers[0].abrir();
  const c = peers[0].conexoes[0];
  c.abrir();
  assert.equal(c.enviados[0].voltar, undefined);
  c.emit('data', { t: 'tirado' });
  c.close();
  mock.timers.tick(60000);
  assert.equal(status.at(-1), 'tirado');
  assert.equal(peers[0].conexoes.length, 1);
  controle.voltar();
  if (!peers.at(-1).open) peers.at(-1).abrir();
  const d = peers.at(-1).conexoes.at(-1);
  assert.notEqual(d, c);
  d.abrir();
  assert.equal(d.enviados[0].voltar, true);
  assert.equal(status.at(-1), 'conectado');
});

test('celular: o ping conta para a TV se o jogo está na tela', () => {
  celular();
  peers[0].abrir();
  const c = peers[0].conexoes[0];
  c.abrir();
  mock.timers.tick(3000);
  assert.deepEqual(c.enviados.at(-1), { t: 'ping' });
  document.visibilityState = 'hidden';
  mock.timers.tick(3000);
  assert.deepEqual(c.enviados.at(-1), { t: 'ping', oculto: true });
});
