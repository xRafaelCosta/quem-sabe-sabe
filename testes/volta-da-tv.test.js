// A TV recarregou no meio do jogo: a partida tem de voltar igual e seguir sozinha até o pódio.
// Aqui roda o roteiro de verdade, num relógio de mentira, com robôs no lugar dos celulares, e a "TV"
// recarrega na entrada de cada etapa de cada rodada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Partida, ESPERA_VOLTA_MS, FOLGA_VOLTA_MS, SAIR_MS } from '../site/js/core/partida.js';
import { guardarPartida, restaurarPartida, achatar, desachatar } from '../site/js/core/guardar.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { RODADAS } from '../site/js/core/conteudo.js';
import { MINIS_RELAMPAGO } from '../site/js/core/relampago.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { criarRoteiro } from '../site/js/tv/roteiro.js';

const pasta = new URL('../site/dados/perguntas/', import.meta.url);
const BANCO = readdirSync(pasta).flatMap((a) => JSON.parse(readFileSync(new URL(a, pasta), 'utf8')));

/** Passa pelo texto, como no navegador. */
const recarregar = (p, agora, op = {}) => restaurarPartida(
  JSON.parse(JSON.stringify(guardarPartida(p))),
  { banco: p.banco, historico: p.historico, rng: p.rng, em: op.em ?? agora, agora },
);

/** O que cada robô faz quando é a vez dele (os erros não importam: o motor recusa o que não vale). */
function robo(p, id, k, rng, agora) {
  const um = (n) => Math.floor(rng() * n);
  switch (p.fase) {
    case 'apostando': p.apostar(id, p.modo === 'berlinda' ? rng() < 0.5 : p.opcoesDe(id).at(-1)); break;
    case 'roubando': p.roubar(id, um(p.resultado?.roubo?.alvos?.length || 1)); break;
    case 'desafiando': p.desafiar(id, 0); break;
    case 'x1Votando': case 'pistasVotando': p.votarDuelo(id, um(2)); break;
    case 'coringa': p.escolherTema(id, 0); break;
    case 'escolhendoCodigo': p.definirCodigo(id, [1, 2, 3, 4 + k]); break;
    case 'chutandoBoom': p.chutar(id, [1 + um(4), 5, 6, 7]); break;
    case 'geniusJogando': p.responderGenius(id, p.genius.volta > 1 + k ? [9] : p.genius.sequencia.slice()); break;
    case 'impostorEscrevendo': p.responderImpostor(id, `coisa${'abcdef'[k]}${p.impostor.volta}`); break;
    case 'impostorVotando': p.responderImpostor(id, 0); break;
    case 'qeEscrevendo': p.responderQE(id, `resposta do ${id}`); break;
    case 'qeVotando': p.responderQE(id, um(2)); break;
    case 'cassinoMinima': case 'cassinoAposta': p.decidirCassino(id, 50); break;
    case 'cassinoIr': p.decidirCassino(id, 'ir'); break;
    case 'cassinoPaga': p.decidirCassino(id, 'pagar'); break;
    case 'presenteEntregando': case 'presenteDecidindo': p.responderPresente(id, rng() < 0.3 ? 'ficar' : um(p.grego.alvos.length || 1)); break;
    case 'relampago': p.responderRelampago(id, { toques: 10 + k, ms: 900 + k, palpite: 5 + k, queimou: false, acertos: k, erros: 0 }, agora); break;
    case 'respondendo': {
      if (p.campainha && !p.campainha.vez) { if (rng() < 0.3) p.apertar(id, agora); break; }
      const q = p.pergunta;
      const certa = rng() < 0.6;
      if (p.bomba) { p.responder(id, certa ? p.perguntaBomba.resposta : 1, agora); break; }
      if (p.lorota) { p.responder(id, p.lorota.etapa === 'votar' ? um(p.lorota.opcoes.length) : `mentira do ${id}`, agora); break; }
      const errada = { multipla: 0, logica: 0, memoria: 0, ditado: 0, foto: 0 };
      const valor = q.tipo === 'vf' ? um(2) === 0 : q.tipo === 'maioria' || q.tipo === 'provavel' || q.tipo === 'antesdepois' ? um(2)
        : q.tipo === 'ordenar' ? [0, 1, 2, 3] : q.tipo === 'local' ? { lat: -10, lon: -50 }
          : q.tipo === 'rabisco' ? (certa ? q.palavra ?? q.resposta : 'nada') : certa ? q.correta ?? q.resposta : errada[q.tipo] ?? 'xis';
      p.responder(id, valor, agora);
      break;
    }
    default: break;
  }
}

/** Em que passo o jogo está: a TV recarrega uma vez em cada um. */
const passo = (p) => [p.fase, p.rodadaIdx, p.modo, p.mini?.tipo, p.mini?.etapa, p.imagem?.etapa, p.lorota?.etapa, p.genius?.etapa, p.relampago?.tipo, p.relampago?.etapa,
  p.cassino?.etapa, p.impostor?.etapa, p.impostor?.revelado, p.qe?.etapa, p.qe?.revelado, p.times?.revelado, p.x1?.repescagem, p.votosDuelo?.fechado, p.duelo?.vez, p.resultado?.roubo?.feito,
  p.grego?.n, p.grego?.caminho.length, p.grego?.revelado,
  p.campainha?.tentativas.length, p.bomba?.qIdx > 0, p.respostas.size > 0, p.prazo != null, p.desempate != null].join('|');

const placar = (p) => Object.fromEntries([...p.jogadores.values()].map((j) => [j.id, j.pontos]));

/**
 * Joga uma partida inteira. `recarrega(p, passo)` diz se a TV recarrega agora.
 * @returns {{fase, erros, voltas, passos}}
 */
async function jogar({ rodadas, semente = 5, recarrega = () => false, atraso = 400, relampago = null, miniGames = true, nomes = ['a', 'b', 'c', 'd', 'e'] }) {
  const real = { setTimeout, clearTimeout, setImmediate, now: Date.now, perf: performance.now, erro: console.error };
  let agora = 1_000_000;
  let n = 0;
  const fila = new Map();
  const erros = [];
  globalThis.setTimeout = (f, ms = 0) => { n += 1; fila.set(n, { f, em: agora + ms }); return n; };
  globalThis.clearTimeout = (id) => { fila.delete(id); };
  Date.now = () => agora;
  performance.now = () => agora;
  console.error = (e) => erros.push(e?.stack ?? String(e));
  try {
    const rng = criarRng(semente);
    let p = new Partida({ banco: BANCO, rng, historico: new Set() });
    nomes.forEach((x) => p.entrar(x, x.toUpperCase()));
    assert.ok(p.configurar('a', { pacote: 'personalizado', rodadas, tempo: 'normal', miniGames }).ok);
    assert.ok(p.iniciar('a').ok);
    if (relampago) p.rodadas[0].relampagoDepois = relampago;
    const ligar = () => criarRoteiro({ partida: p, aoCena() {}, aoPodio() {} });
    let roteiro = ligar();
    let ultimoPasso = '';
    let entrou = agora;
    let voltas = 0;
    let conferir = null;
    const passos = new Set();
    const limite = agora + 60 * 60_000;
    while (p.fase !== 'podio' && agora < limite) {
      agora += 50;
      p.tique(agora);
      roteiro.verificar();
      for (const [id, x] of [...fila]) if (x.em <= agora) { fila.delete(id); x.f(); }
      await new Promise((r) => { real.setImmediate(r); });
      const s = passo(p);
      if (s !== ultimoPasso) {
        // a etapa que voltou já tinha sido paga: ninguém ganha (nem perde) duas vezes
        if (conferir && p.fase !== conferir.fase) { if (conferir.pagas) assert.deepEqual(placar(p), conferir.placar, `pontos mudaram ao repetir ${conferir.passo}`); conferir = null; }
        ultimoPasso = s;
        entrou = agora;
        passos.add(s);
      }
      // no meio da etapa a TV recarrega: tudo o que ela tinha na memória some
      if (agora - entrou === atraso && recarrega(p, s)) {
        voltas += 1;
        const antes = placar(p);
        const [fase, pergunta] = [p.fase, p.numeroPergunta];
        const guardado = roteiro.guardar();
        fila.clear();
        const em = agora;
        agora += 6000; // a página carregando
        p = recarregar(p, agora, { em });
        roteiro = ligar();
        roteiro.restaurar(JSON.parse(JSON.stringify(guardado)));
        assert.deepEqual([p.fase, p.numeroPergunta, placar(p)], [fase, pergunta, antes], s);
        for (const id of nomes) { agora += 300; p.tique(agora); assert.equal(p.podeContinuar(agora), false, s); p.entrar(id, id); vistaCelular(p, id, agora); }
        assert.equal(p.podeContinuar(agora), true, s);
        assert.ok(p.continuarVolta(agora), s);
        assert.equal(p.pausa, null);
        assert.equal(p.ativos().length, nomes.length, s);
        // revelação que ainda ia pagar (impostor, quem escreveu, times) paga depois da volta
        conferir = { passo: s, fase: p.fase, placar: antes, pagas: ['revelando', 'revelandoBoom', 'boomFinal', 'geniusResultado', 'ranking', 'fimRodada'].includes(p.fase) };
        entrou = agora - atraso - 50;
        ultimoPasso = passo(p);
      }
      if (agora % 700 === 0) nomes.forEach((id, k) => robo(p, id, k, rng, agora));
    }
    return { fase: p.fase, erros, voltas, passos, p };
  } finally {
    globalThis.setTimeout = real.setTimeout;
    globalThis.clearTimeout = real.clearTimeout;
    Date.now = real.now;
    performance.now = real.perf;
    console.error = real.erro;
  }
}

/** Recarrega uma vez em cada passo novo. */
const emCadaPasso = () => {
  const vistos = new Set();
  return (p, s) => { if (vistos.has(s)) return false; vistos.add(s); return true; };
};

for (const tipo of Object.keys(RODADAS)) {
  test(`volta da TV: ${tipo}, recarregando em cada etapa, chega ao pódio`, async () => {
    const perguntas = ['pistas', 'x1', 'rabisco'].includes(tipo) ? 2 : 3;
    const r = await jogar({ rodadas: [{ tipo, perguntas }], recarrega: emCadaPasso() });
    assert.deepEqual(r.erros, []);
    assert.equal(r.fase, 'podio');
    assert.ok(r.voltas >= 3, `recarregou ${r.voltas} vezes`);
  });
}

for (const tipo of MINIS_RELAMPAGO) {
  test(`volta da TV: mini-game relâmpago ${tipo} recomeça e segue`, async () => {
    const r = await jogar({ rodadas: [{ tipo: 'vf', perguntas: 2 }, { tipo: 'vf', perguntas: 2 }], relampago: tipo, recarrega: ((f) => (p, s) => p.fase === 'relampago' && f(p, s))(emCadaPasso()) });
    assert.deepEqual(r.erros, []);
    assert.equal(r.fase, 'podio');
    assert.ok(r.voltas >= 2, `recarregou ${r.voltas} vezes`);
  });
}

test('volta da TV: o que é guardado volta igual, e o mesmo objeto volta como um só', () => {
  const lista = [1, null, 'x', Infinity];
  const o = { a: lista, b: lista, m: new Map([['k', lista], [2, new Set([lista])]]), v: undefined, f() {} };
  o.eu = o;
  const d = desachatar(JSON.parse(JSON.stringify(achatar(o))));
  assert.deepEqual(d.a, lista);
  assert.equal(d.a, d.b);
  assert.equal(d.m.get('k'), d.a);
  assert.ok(d.m.get(2).has(d.a));
  assert.equal(d.eu, d);
  assert.equal('f' in d || 'v' in d, false);
});

function emPergunta() {
  const p = new Partida({ banco: BANCO, rng: criarRng(3), historico: new Set() });
  ['a', 'b', 'c'].forEach((x) => p.entrar(x, x.toUpperCase()));
  p.configurar('a', { pacote: 'personalizado', rodadas: [{ tipo: 'multipla', perguntas: 3 }], tempo: 'normal', miniGames: false });
  p.iniciar('a');
  p.avancar();
  p.abrirRespostas(1000);
  return p;
}

test('volta da TV: a resposta já dada fica, e o relógio volta com um tempo mínimo', () => {
  const p = emPergunta();
  p.responder('b', p.pergunta.correta, 2000);
  const quase = p.prazo - 1500; // faltava 1,5 s
  const v = recarregar(p, quase + 9000, { em: quase });
  assert.equal(v.pausa.inicio, quase);
  assert.equal(v.responder('a', 0, quase + 9000).ok, false, 'parado, ninguém responde');
  ['a', 'b', 'c'].forEach((x) => v.entrar(x));
  const agora = quase + 12000;
  v.continuarVolta(agora);
  assert.equal(v.prazo, agora + FOLGA_VOLTA_MS);
  assert.equal(v.abertura, v.prazo - v.duracao);
  assert.equal(v.respostas.get('b').ms, 1000);
  assert.equal(v.responder('b', 0, agora).erro, 'ja-respondeu');
  assert.ok(v.responder('a', 0, agora).ok);
});

test('volta da TV: com tempo de sobra, o relógio só para enquanto a TV esteve fora', () => {
  const p = emPergunta();
  const resta = p.prazo - 3000;
  const v = recarregar(p, 9000, { em: 3000 });
  ['a', 'b', 'c'].forEach((x) => v.entrar(x));
  v.continuarVolta(20000);
  assert.equal(v.prazo, 20000 + resta);
});

test('volta da TV: espera todos; quem não volta não segura o jogo nem sai antes da hora', () => {
  const p = emPergunta();
  const v = recarregar(p, 10000, { em: 3000 });
  assert.equal(v.podeContinuar(500000), false, 'sem ninguém, espera o quanto for');
  assert.equal(v.jogador('a').saiu, null, 'parada, ninguém é tirado');
  v.entrar('c');
  assert.equal(v.diretor, 'c', 'quem voltou primeiro dirige enquanto a dona não volta');
  assert.equal(v.podeContinuar(500100), false);
  v.entrar('a');
  assert.equal(v.diretor, 'a');
  assert.equal(v.podeContinuar(500100 + ESPERA_VOLTA_MS - 1), false);
  assert.equal(v.podeContinuar(500100 + ESPERA_VOLTA_MS), true);
  const t = 530000;
  v.continuarVolta(t);
  v.tirarQuemCaiu(t + SAIR_MS - 1);
  assert.equal(v.jogador('b').saiu, null);
  v.tirarQuemCaiu(t + SAIR_MS);
  assert.equal(v.jogador('b').saiu, 'caiu');
});

test('volta da TV: quem já estava fora não é esperado, e quem foi tirado continua tirado', () => {
  const p = emPergunta();
  p.desconectar('b', 1500);
  p.tirar('a', 'C');
  const v = recarregar(p, 9000, { em: 3000 });
  assert.equal(v.jogador('c').saiu, 'lider');
  assert.deepEqual(v.volta.esperando, ['a']);
  v.entrar('a');
  assert.equal(v.podeContinuar(9100), true);
});

test('volta da TV: quem dirige continua pelo celular; se já estava pausado, segue pausado', () => {
  const p = emPergunta();
  let v = recarregar(p, 9000, { em: 3000 });
  v.entrar('a');
  assert.ok(vistaCelular(v, 'a', 9000).voltando);
  assert.ok(v.retomar('a', 9500).ok);
  assert.equal(v.volta, null);
  assert.equal(v.pausa, null);
  p.pausar('a', 2500);
  // recarregou duas vezes seguidas, ainda esperando
  v = recarregar(recarregar(p, 9000, { em: 3000 }), 15000, { em: 12000 });
  assert.deepEqual(v.volta.esperando, ['a', 'b', 'c']);
  v.entrar('a');
  v.continuarVolta(16000);
  assert.equal(v.pausa.inicio, 2500);
  assert.ok(v.retomar('a', 17000).ok);
  assert.equal(v.prazo, p.prazo + 14500);
});

test('volta da TV: no início e no pódio não há o que esperar', () => {
  const p = new Partida({ banco: BANCO, rng: criarRng(3), historico: new Set() });
  p.entrar('a', 'Ana');
  p.escolherPersonagem('a', p.personagensLivres()[0]);
  let v = recarregar(p, 5000);
  assert.equal(v.volta, null);
  assert.equal(v.pausa, null);
  assert.equal(v.jogador('a').personagem, p.jogador('a').personagem);
  p.fase = 'podio';
  v = recarregar(p, 5000);
  assert.equal(v.volta, null);
  assert.equal(v.fase, 'podio');
});

test('volta da TV: texto estragado não vira partida', () => {
  const op = { banco: [], historico: new Set(), em: 1, agora: 1 };
  assert.throws(() => restaurarPartida({ raiz: { r: 0 }, nos: [{ o: {} }] }, op));
  assert.throws(() => restaurarPartida(null, op));
});
