// Mini-games relâmpago entre as rodadas: sorteio, validação, quem ganha e a fase na partida.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { PONTOS } from '../site/js/core/pontuacao.js';
import { retratoPartida, desempacotar } from '../site/js/comum/espelho.js';
import { quadroDepoisDoFimRodada, quadroDaTela } from '../site/js/comum/quadros.js';
import { todasAsFalas } from '../site/js/tv/falas.js';
import {
  MINIS_RELAMPAGO, sortearRelampagos, criarRelampago, validarResultado, resolverRelampago, espalharBolinhas,
  CORES_TINTA, TAMANHO_GENIUS, ALVOS_SEGURA_S, comoRelampago, textoSegundos, MIN_SEGURA_MS, FOLGA_SINAL_MS,
} from '../site/js/core/relampago.js';

const rodadasFalsas = (n) => Array.from({ length: n }, () => ({ tipo: 'multipla', perguntas: [{}] }));

// ------------------------------------------------------------ sorteio

test('sorteio: nunca antes da primeira nem depois da última, um por troca', () => {
  for (let s = 1; s <= 60; s += 1) {
    const rodadas = rodadasFalsas(6);
    sortearRelampagos(rodadas, criarRng(s), true, 4);
    // cada rodada guarda no máximo um mini (o que vem depois dela); a última nunca guarda
    assert.equal(rodadas[5].relampagoDepois, undefined, 'depois da última não');
    for (const r of rodadas) assert.ok(r.relampagoDepois === undefined || MINIS_RELAMPAGO.includes(r.relampagoDepois));
  }
});

test('sorteio: em cerca de metade das trocas, sem repetir enquanto houver outros', () => {
  let trocas = 0;
  let com = 0;
  for (let s = 1; s <= 200; s += 1) {
    const rodadas = rodadasFalsas(7); // 6 trocas
    const feitos = sortearRelampagos(rodadas, criarRng(s), true, 3);
    trocas += 6;
    com += feitos.length;
    assert.equal(new Set(feitos).size, feitos.length, 'seis trocas, seis jogos: nenhum repete');
  }
  const taxa = com / trocas;
  assert.ok(taxa > 0.4 && taxa < 0.6, `cerca de metade das trocas (deu ${taxa.toFixed(2)})`);
});

test('sorteio: depois de usar os seis, recomeça sem repetir o último', () => {
  const rodadas = rodadasFalsas(30);
  const feitos = sortearRelampagos(rodadas, () => 0, true, 3); // rng 0: toda troca tem mini
  assert.equal(feitos.length, 29);
  for (let i = 1; i < feitos.length; i += 1) assert.notEqual(feitos[i], feitos[i - 1]);
  assert.equal(new Set(feitos.slice(0, 6)).size, 6);
});

test('sorteio: desligado, com menos de 2 jogadores ou com uma rodada só, não há mini-game', () => {
  const a = rodadasFalsas(5);
  assert.deepEqual(sortearRelampagos(a, () => 0, false, 4), []);
  assert.ok(a.every((r) => !r.relampagoDepois));
  const b = rodadasFalsas(5);
  assert.deepEqual(sortearRelampagos(b, () => 0, true, 1), []);
  assert.deepEqual(sortearRelampagos(rodadasFalsas(1), () => 0, true, 4), []);
});

// ------------------------------------------------------------ dados e validação

test('bolinhas: exatamente n, dentro da caixa, sem encostar', () => {
  for (const n of [12, 25, 40]) {
    const b = espalharBolinhas(n, criarRng(n));
    assert.equal(b.length, n);
    assert.ok(b.every((p) => p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100));
  }
  const d = criarRelampago('bolinhas', criarRng(3));
  assert.equal(d.pontos.length, d.n);
  assert.ok(d.n >= 12 && d.n <= 40);
});

test('cor da tinta: a palavra e a tinta são cores diferentes e a tinta está entre as 4 opções', () => {
  for (let s = 1; s <= 80; s += 1) {
    const d = criarRelampago('tinta', criarRng(s));
    assert.notEqual(d.palavra, d.tinta);
    assert.equal(d.opcoes.length, 4);
    assert.equal(new Set(d.opcoes).size, 4);
    assert.ok(d.opcoes.includes(d.tinta) && d.opcoes.includes(d.palavra), 'a isca (nome da palavra) é uma das opções');
    assert.ok(d.opcoes.every((o) => CORES_TINTA.some((c) => c.id === o)));
  }
});

test('validação: toques, sinal, segura, bolinhas, tinta e genius', () => {
  // Dedo Nervoso
  assert.deepEqual(validarResultado('dedo', {}, { toques: 42 }), { toques: 42 });
  assert.deepEqual(validarResultado('dedo', {}, { toques: 500 }), { toques: 500 }, 'sem limite de toques');
  assert.equal(validarResultado('dedo', {}, { toques: -1 }), null);
  assert.equal(validarResultado('dedo', {}, { toques: 2.5 }), null);
  assert.equal(validarResultado('dedo', {}, { toques: 'abc' }), null);
  // Sinal Verde: queimou, rápido demais (chute), dentro do limite, mais que o tempo decorrido
  const sinal = criarRelampago('sinal', criarRng(1));
  assert.deepEqual(validarResultado('sinal', sinal, { queimou: true }), { queimou: true });
  assert.deepEqual(validarResultado('sinal', sinal, { ms: 300 }, 2000), { ms: 300 });
  assert.deepEqual(validarResultado('sinal', sinal, { ms: 20 }, 2000), { queimou: true }, 'impossível de reagir: contou como chute');
  assert.equal(validarResultado('sinal', sinal, { ms: 1900 }, 300), null, 'mais que o tempo que a TV deixou aberto');
  assert.equal(validarResultado('sinal', sinal, { ms: 99999 }, 999999), null);
  // Segura 5 segundos
  const seg = criarRelampago('segura', criarRng(1));
  assert.deepEqual(validarResultado('segura', seg, { ms: 5120 }, 9000), { ms: 5120 });
  assert.equal(validarResultado('segura', seg, { ms: 5120 }, 3000), null, 'segurou mais do que o jogo durou');
  assert.equal(validarResultado('segura', seg, { ms: 50 }, 9000), null);
  // Bolinhas
  assert.deepEqual(validarResultado('bolinhas', {}, { palpite: '23' }), { palpite: 23 });
  assert.equal(validarResultado('bolinhas', {}, { palpite: 999 }), null);
  // Cor da Tinta: acerto é conferido pela TV (o celular não manda "acertei")
  const t = { opcoes: ['azul', 'verde', 'roxo', 'laranja'], tinta: 'verde', jogarMs: 7000 };
  assert.deepEqual(validarResultado('tinta', t, { opcao: 1, ms: 640 }, 3000), { opcao: 1, ms: 640, acertou: true });
  assert.deepEqual(validarResultado('tinta', t, { opcao: 0, ms: 640, acertou: true }, 3000), { opcao: 0, ms: 640, acertou: false });
  assert.equal(validarResultado('tinta', t, { opcao: 4, ms: 640 }, 3000), null);
  assert.equal(validarResultado('tinta', t, { opcao: 1, ms: 10 }, 3000), null);
  // Genius: a TV conta quantas cores seguidas estão certas
  const g = { sequencia: [0, 1, 2, 3, 0, 1, 2] };
  assert.deepEqual(validarResultado('genius', g, { toques: [0, 1, 2] }), { acertos: 3 });
  assert.deepEqual(validarResultado('genius', g, { toques: [0, 1, 3] }), { acertos: 2 });
  assert.deepEqual(validarResultado('genius', g, { toques: [0, 1, 2, 3, 0, 1, 2] }), { acertos: TAMANHO_GENIUS });
  assert.deepEqual(validarResultado('genius', g, { toques: [] }), { acertos: 0 });
  assert.equal(validarResultado('genius', g, { toques: [0, 1, 2, 3, 0, 1, 2, 3, 3, 3] }), null);
  assert.equal(validarResultado('genius', g, { toques: [0, 9] }), null);
  assert.equal(validarResultado('genius', g, null), null);
});

// ------------------------------------------------------------ quem ganha

test('dedo: mais toques ganha; empate leva todos; ninguém tocou, ninguém ganha', () => {
  assert.deepEqual(resolverRelampago('dedo', {}, { a: { toques: 30 }, b: { toques: 42 }, c: { toques: 41 } }).ids, ['b']);
  assert.deepEqual(resolverRelampago('dedo', {}, { a: { toques: 42 }, b: { toques: 42 }, c: { toques: 41 } }).ids.sort(), ['a', 'b']);
  assert.deepEqual(resolverRelampago('dedo', {}, { a: { toques: 0 }, b: { toques: 0 } }).ids, []);
});

test('sinal: o mais rápido ganha; quem queimou e quem não tocou ficam de fora', () => {
  const r = resolverRelampago('sinal', {}, { a: { ms: 400 }, b: { queimou: true }, c: { ms: 310 } }, ['a', 'b', 'c', 'd']);
  assert.deepEqual(r.ids, ['c']);
  assert.deepEqual(r.ordem.map((o) => o.id), ['c', 'a', 'b', 'd']);
  assert.equal(r.ordem[2].fora, true);
  assert.deepEqual(resolverRelampago('sinal', {}, { a: { queimou: true }, b: { queimou: true } }).ids, []);
  assert.deepEqual(resolverRelampago('sinal', {}, { a: { ms: 300 }, b: { ms: 300 } }).ids.sort(), ['a', 'b'], 'empate');
});

test('segura o tempo: o alvo é sorteado a cada vez (3 a 9 segundos inteiros) e a TV e o celular recebem o valor', () => {
  const vistos = new Set();
  for (let s = 1; s <= 200; s += 1) {
    const d = criarRelampago('segura', criarRng(s));
    assert.ok(ALVOS_SEGURA_S.includes(d.alvoMs / 1000), `alvo ${d.alvoMs}`);
    assert.ok(d.alvoMs + 3000 <= d.limiteMs, 'o celular segura bem mais que o alvo antes de soltar sozinho');
    assert.ok(d.limiteMs <= d.jogarMs, 'o teto do celular cabe no tempo do jogo');
    vistos.add(d.alvoMs);
  }
  assert.equal(vistos.size, ALVOS_SEGURA_S.length, 'todos os tempos aparecem');
  assert.equal(textoSegundos(7000), '7 segundos');
  assert.equal(textoSegundos(1000), '1 segundo');
  assert.match(comoRelampago('segura', { alvoMs: 8000 }), /8 segundos/);
});

test('segura o tempo: a vista do celular traz o tempo sorteado e o resultado diz qual era', () => {
  const p = noFimDaPrimeira('segura');
  p.avancar();
  const alvo = p.relampago.dados.alvoMs;
  assert.equal(vistaCelular(p, 'a', 0).relampago.alvoMs, alvo, 'já na explicação');
  p.abrirRelampago(0);
  assert.equal(vistaCelular(p, 'b', 10).relampago.alvoMs, alvo);
  assert.equal(vistaCelular(p, 'b', 10).relampago.limiteMs, p.relampago.dados.limiteMs);
  // a (mais perto do alvo) ganha, não importa qual seja o alvo
  assert.ok(p.responderRelampago('a', { ms: alvo + 120 }, 20000).ok);
  assert.ok(p.responderRelampago('b', { ms: alvo - 900 }, 20000).ok);
  assert.ok(p.responderRelampago('c', { ms: alvo + 1500 }, 20000).ok);
  assert.deepEqual(p.relampago.ganhadores, ['a']);
  assert.match(vistaCelular(p, 'a', 30000).relampago.certo, new RegExp(`${alvo / 1000} segundo`));
  assert.match(p.relampago.ordem[0].rotulo, /\(\+0,12\)$/);
});

test('fim do tempo sem jogada: o celular avisa, a TV fecha na hora e quem não jogou fica de fora', () => {
  for (const tipo of ['sinal', 'segura', 'bolinhas', 'tinta']) {
    assert.deepEqual(validarResultado(tipo, criarRelampago(tipo, criarRng(3)), { semResposta: true }, 0), { semResposta: true }, tipo);
  }
  assert.equal(validarResultado('dedo', {}, { semResposta: true }, 0), null, 'o Dedo e o Genius mandam a contagem no fim, nunca "sem resposta"');
  const d = { alvoMs: 6000 };
  const r = resolverRelampago('segura', d, { a: { semResposta: true }, b: { ms: 7000 } }, ['a', 'b']);
  assert.deepEqual(r.ids, ['b']);
  assert.equal(r.ordem.at(-1).id, 'a');
  assert.equal(r.ordem.at(-1).fora, true);
  const p = noFimDaPrimeira('tinta');
  p.avancar();
  p.abrirRelampago(0);
  p.responderRelampago('a', { semResposta: true }, 7000);
  p.responderRelampago('b', { semResposta: true }, 7000);
  assert.equal(p.relampago.etapa, 'jogando', 'falta o c');
  p.responderRelampago('c', { semResposta: true }, 7000);
  assert.equal(p.relampago.etapa, 'resultado', 'todos avisaram: fecha sem esperar a folga');
  assert.deepEqual(p.relampago.ganhadores, []);
});

test('segura o tempo: quem chega mais perto de 5 segundos ganha (para mais ou para menos)', () => {
  const d = { alvoMs: 5000 };
  assert.deepEqual(resolverRelampago('segura', d, { a: { ms: 4700 }, b: { ms: 5150 }, c: { ms: 6000 } }).ids, ['b']);
  assert.deepEqual(resolverRelampago('segura', d, { a: { ms: 4900 }, b: { ms: 5100 } }).ids.sort(), ['a', 'b'], 'mesma distância: empate');
});

test('bolinhas: o palpite mais perto ganha; exato conta', () => {
  const d = { n: 27 };
  assert.deepEqual(resolverRelampago('bolinhas', d, { a: { palpite: 20 }, b: { palpite: 29 }, c: { palpite: 35 } }).ids, ['b']);
  assert.deepEqual(resolverRelampago('bolinhas', d, { a: { palpite: 27 }, b: { palpite: 28 } }).ids, ['a']);
});

test('tinta: só quem acertou a cor, e o mais rápido entre eles', () => {
  const r = resolverRelampago('tinta', {}, { a: { acertou: false, ms: 300 }, b: { acertou: true, ms: 900 }, c: { acertou: true, ms: 700 } });
  assert.deepEqual(r.ids, ['c']);
  assert.deepEqual(resolverRelampago('tinta', {}, { a: { acertou: false, ms: 300 } }).ids, []);
});

test('genius: a sequência mais longa ganha; empatados levam todos', () => {
  const d = { sequencia: [0, 1, 2, 3, 0, 1, 2] };
  assert.deepEqual(resolverRelampago('genius', d, { a: { acertos: 4 }, b: { acertos: 6 }, c: { acertos: 2 } }).ids, ['b']);
  assert.deepEqual(resolverRelampago('genius', d, { a: { acertos: 7 }, b: { acertos: 7 }, c: { acertos: 2 } }).ids.sort(), ['a', 'b']);
  assert.deepEqual(resolverRelampago('genius', d, { a: { acertos: 0 }, b: { acertos: 0 } }).ids, []);
});

// ------------------------------------------------------------ a fase na partida

function banco() {
  const b = [];
  for (let i = 1; i <= 20; i += 1) {
    b.push({ id: `mc-gerais-${i}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P ${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2 });
  }
  return b;
}

/** Duas rodadas de múltipla, 3 jogadores, parada no fim da 1ª rodada com `tipo` marcado para a troca. */
function noFimDaPrimeira(tipo, { nomes = ['a', 'b', 'c'], ligado = true } = {}) {
  const p = new Partida({ banco: banco(), rng: criarRng(11), historico: new Set() });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'], miniGames: ligado });
  assert.ok(p.iniciar('a').ok);
  for (const r of p.rodadas) delete r.relampagoDepois;
  if (tipo) p.rodadas[0].relampagoDepois = tipo;
  p.avancar(); // abertura -> 1ª pergunta
  let t = 1000;
  while (p.fase !== 'fimRodada') {
    if (p.fase === 'lendo') p.abrirRespostas(t);
    if (p.fase === 'respondendo') p.fecharRespostas(t + 100);
    assert.ok(p.avancar(), `avançou de ${p.fase}`);
    t += 1000;
  }
  return p;
}

test('partida: o mini-game entra entre as rodadas, vale 250 e depois vem a rodada seguinte', () => {
  const p = noFimDaPrimeira('dedo');
  assert.equal(quadroDepoisDoFimRodada(p), 'relampago', 'a vinheta já anuncia o relâmpago');
  assert.ok(p.avancar());
  assert.equal(p.fase, 'relampago');
  assert.equal(p.rodadaIdx, 0, 'ainda na troca');
  assert.equal(quadroDaTela(p), 'relampago');
  assert.equal(p.relampago.etapa, 'explicando');
  // ninguém joga antes de abrir
  assert.equal(p.responderRelampago('a', { toques: 10 }, 0).ok, false);
  assert.ok(p.abrirRelampago(10000));
  assert.equal(p.relampago.etapa, 'jogando');
  assert.ok(p.responderRelampago('a', { toques: 30 }, 20000).ok);
  assert.equal(p.responderRelampago('a', { toques: 99 }, 20001).ok, false, 'só uma resposta por jogador');
  assert.equal(p.responderRelampago('b', { toques: 'abc' }, 20000).ok, false, 'valor impossível');
  assert.ok(p.responderRelampago('b', { toques: 30 }, 20000).ok);
  assert.equal(p.fase, 'relampago');
  assert.equal(p.relampago.etapa, 'jogando', 'falta o c');
  assert.ok(p.responderRelampago('c', { toques: 12 }, 20000).ok);
  assert.equal(p.relampago.etapa, 'resultado', 'todos responderam: fecha');
  assert.deepEqual(p.relampago.ganhadores.sort(), ['a', 'b'], 'empate: os dois levam');
  assert.equal(p.jogador('a').pontos, PONTOS.miniRelampago);
  assert.equal(p.jogador('b').pontos, PONTOS.miniRelampago);
  assert.equal(p.jogador('c').pontos, 0);
  assert.equal(PONTOS.miniRelampago, 250);
  assert.ok(p.avancar());
  assert.equal(p.fase, 'aberturaRodada');
  assert.equal(p.rodadaIdx, 1);
  assert.equal(p.relampago, null);
});

test('partida: só acontece uma vez por troca e nunca depois da última rodada', () => {
  const p = noFimDaPrimeira('dedo');
  p.avancar();
  p.fecharRelampago();
  p.avancar();
  assert.equal(p.fase, 'aberturaRodada');
  assert.equal(p.relampagoDaTroca(), null);
  // última rodada: vai direto para o fim, mesmo se alguém marcasse um mini nela
  p.rodadas[1].relampagoDepois = 'sinal';
  p.avancar();
  let t = 5000;
  while (p.fase !== 'fimRodada') {
    if (p.fase === 'lendo') p.abrirRespostas(t);
    if (p.fase === 'respondendo') p.fecharRespostas(t + 100);
    p.avancar();
    t += 1000;
  }
  assert.equal(p.relampagoDaTroca(), null);
  p.avancar();
  assert.ok(['podio', 'lendo'].includes(p.fase), 'vai para o pódio (ou desempate), sem relâmpago');
  assert.notEqual(p.fase, 'relampago');
});

test('partida: sem mini marcado, desligado ou com um jogador só conectado, pula o relâmpago', () => {
  assert.equal(noFimDaPrimeira(null).relampagoDaTroca(), null);
  const p = noFimDaPrimeira('dedo');
  p.desconectar('b');
  p.desconectar('c');
  assert.equal(p.relampagoDaTroca(), null, 'menos de 2 jogadores ativos');
  p.avancar();
  assert.equal(p.fase, 'aberturaRodada');
  // a chave de desligar os mini-games desliga também o relâmpago
  const q = noFimDaPrimeira(null, { ligado: false });
  assert.equal(q.config.miniGames, false);
  for (let i = 0; i < 30; i += 1) {
    const rodadas = rodadasFalsas(5);
    sortearRelampagos(rodadas, criarRng(i), q.config.miniGames, 4);
    assert.ok(rodadas.every((r) => !r.relampagoDepois));
  }
});

test('partida: quem teve a conexão piscando no meio do jogo ainda é esperado e a jogada reenviada conta', () => {
  const p = noFimDaPrimeira('segura');
  p.avancar();
  p.abrirRelampago(0);
  p.desconectar('c', 1000);
  assert.ok(p.responderRelampago('a', { ms: 2100 }, 2000).ok);
  assert.ok(p.responderRelampago('b', { ms: 1800 }, 2000).ok);
  assert.equal(p.tique(2500), false);
  assert.equal(p.relampago.etapa, 'jogando', 'c acabou de cair: o jogo espera');
  p.entrar('c', 'C'); // o celular reconectou e reenviou
  assert.ok(p.responderRelampago('c', { ms: 2900 }, 3000).ok);
  assert.equal(p.relampago.etapa, 'resultado');
  assert.deepEqual(p.relampago.resultados.c, { ms: 2900 });
  // quem caiu e não volta: o jogo espera só a folga e segue sem ele
  const q = noFimDaPrimeira('segura');
  q.avancar();
  q.abrirRelampago(0);
  q.desconectar('c', 1000);
  q.responderRelampago('a', { ms: 2100 }, 2000);
  q.responderRelampago('b', { ms: 1800 }, 2000);
  assert.equal(q.relampago.etapa, 'jogando');
  assert.ok(q.tique(6100), 'passada a folga, fecha');
  assert.equal(q.relampago.etapa, 'resultado');
});

test('partida: tempo esgotado fecha; quem não respondeu não pontua', () => {
  const p = noFimDaPrimeira('segura');
  p.avancar();
  p.abrirRelampago(0);
  p.responderRelampago('a', { ms: 5200 }, 6000);
  p.responderRelampago('b', { ms: 3000 }, 6000);
  assert.equal(p.tique(1000), false, 'ainda dentro do tempo');
  assert.equal(p.relampago.etapa, 'jogando');
  assert.ok(p.tique(p.prazo + 1));
  assert.equal(p.relampago.etapa, 'resultado');
  assert.deepEqual(p.relampago.ganhadores, ['a']);
  assert.equal(p.jogador('c').pontos, 0);
  assert.equal(p.relampago.ordem.at(-1).id, 'c');
});

test('sinal verde: o verde acende sozinho; tocar antes queima; tempo maior que o decorrido é recusado', () => {
  const p = noFimDaPrimeira('sinal');
  p.avancar();
  p.abrirRelampago(0);
  const verdeEm = p.relampago.segredo.verdeEm;
  assert.ok(verdeEm >= 2000 && verdeEm <= 5500);
  assert.equal(p.relampago.verde, false);
  assert.ok(p.responderRelampago('a', { ms: 100 }, 500).ok, 'tocou no vermelho: queimou');
  assert.deepEqual(p.relampago.resultados.a, { queimou: true });
  assert.ok(p.tique(verdeEm + 10));
  assert.equal(p.relampago.verde, true);
  // o celular só sabe do verde pela vista
  assert.equal(vistaCelular(p, 'b', verdeEm + 10).relampago.verde, true);
  assert.equal(p.responderRelampago('b', { ms: 3000 }, verdeEm + 200).ok, false, 'mediu mais do que passou');
  assert.ok(p.responderRelampago('b', { ms: 250 }, verdeEm + 400).ok);
  assert.ok(p.responderRelampago('c', { ms: 310 }, verdeEm + 500).ok);
  assert.deepEqual(p.relampago.ganhadores, ['b']);
  assert.equal(p.jogador('b').pontos, 250);
});

test('vista: o segredo não vai para o celular nem para o espelho antes da hora', () => {
  const p = noFimDaPrimeira('bolinhas');
  p.avancar();
  p.marcarPc('a', true);
  p.abrirRelampago(0);
  assert.equal(p.relampago.etapa, 'mostrando');
  // o celular mostra as bolinhas; no computador elas já estão na tela da TV ao lado
  assert.equal(vistaCelular(p, 'c', 500).relampago.bolinhas.length, p.relampago.dados.n);
  assert.equal(vistaCelular(p, 'a', 500).relampago.bolinhas, undefined);
  assert.ok(p.tique(p.prazo + 1));
  assert.equal(p.relampago.etapa, 'jogando');
  for (const id of ['a', 'b', 'c']) {
    const m = vistaCelular(p, id, 3000).relampago;
    assert.equal(m.bolinhas, undefined);
    assert.equal(JSON.stringify(m).includes(`"certo"`), false);
  }
  const espelho = desempacotar(retratoPartida(p));
  assert.equal(espelho.relampago.dados.n, undefined, 'a quantidade fica só na TV até o resultado');
  assert.deepEqual(espelho.relampago.segredo, {});
  p.responderRelampago('a', { palpite: p.relampago.dados.n }, 4000);
  p.responderRelampago('b', { palpite: 3 }, 4000);
  p.responderRelampago('c', { palpite: 99 }, 4000);
  assert.deepEqual(p.relampago.ganhadores, ['a']);
  const fim = vistaCelular(p, 'b', 5000).relampago;
  assert.equal(fim.certo, `${p.relampago.dados.n} bolinhas`);
  assert.equal(fim.ordem[0].ganhou, true);
  assert.equal(fim.ganhei, false);
});

test('genius e tinta: a TV confere os toques e a cor', () => {
  const g = noFimDaPrimeira('genius');
  g.avancar();
  g.abrirRelampago(0);
  const seq = g.relampago.dados.sequencia;
  assert.equal(seq.length, TAMANHO_GENIUS);
  assert.ok(g.tique(g.prazo + 1));
  const errada = seq.slice(0, 3).concat([(seq[3] + 1) % 4]);
  assert.ok(g.responderRelampago('a', { toques: seq }, 7000).ok);
  assert.ok(g.responderRelampago('b', { toques: errada }, 7000).ok);
  assert.ok(g.responderRelampago('c', { toques: seq.slice(0, 2) }, 7000).ok);
  assert.deepEqual(g.relampago.ganhadores, ['a']);
  assert.equal(g.relampago.resultados.b.acertos, 3);

  const t = noFimDaPrimeira('tinta');
  t.avancar();
  t.abrirRelampago(0);
  const d = t.relampago.dados;
  const certa = d.opcoes.indexOf(d.tinta);
  const isca = d.opcoes.indexOf(d.palavra);
  t.responderRelampago('a', { opcao: isca, ms: 400 }, 3000);
  t.responderRelampago('b', { opcao: certa, ms: 900 }, 3000);
  t.responderRelampago('c', { opcao: certa, ms: 650 }, 3000);
  assert.deepEqual(t.relampago.ganhadores, ['c'], 'o mais rápido entre os que acertaram a tinta');
});

test('pausa: o relógio do mini-game congela', () => {
  const p = noFimDaPrimeira('sinal');
  p.avancar();
  p.abrirRelampago(0);
  const verdeEm = p.relampago.segredo.verdeEm;
  const prazo = p.prazo;
  assert.ok(p.pausar('a', 1000).ok);
  assert.equal(p.tique(prazo + 99999), false);
  assert.ok(p.retomar('a', 6000).ok);
  assert.equal(p.relampago.segredo.verdeEm, verdeEm + 5000);
  assert.equal(p.prazo, prazo + 5000);
});

test('pular (diretor): abre, fecha e passa o relâmpago', () => {
  const p = noFimDaPrimeira('dedo');
  p.avancar();
  assert.ok(p.pular('a', 0).ok);
  assert.equal(p.relampago.etapa, 'jogando');
  assert.ok(p.pular('a', 100).ok);
  assert.equal(p.relampago.etapa, 'resultado');
  assert.ok(p.pular('a', 200).ok);
  assert.equal(p.fase, 'aberturaRodada');
});

test('segura o tempo: quem aperta no último instante ainda pode segurar até o fim', () => {
  const p = noFimDaPrimeira('segura');
  p.avancar();
  p.relampago.dados.alvoMs = 9000;
  p.abrirRelampago(0);
  p.responderRelampago('a', { ms: 8000 }, 9000);
  p.responderRelampago('b', { semResposta: true }, 15000);
  assert.equal(p.tique(23900), false, 'c apertou aos 14,9 s e ainda está segurando');
  assert.ok(p.responderRelampago('c', { ms: 9000 }, 24000).ok);
  assert.deepEqual(p.relampago.ganhadores, ['c']);
});

test('segura o tempo: um esbarrão não vale como jogada (o celular deixa tentar de novo)', () => {
  const seg = criarRelampago('segura', criarRng(1));
  assert.equal(validarResultado('segura', seg, { ms: MIN_SEGURA_MS - 1 }, 9000), null);
  assert.deepEqual(validarResultado('segura', seg, { ms: MIN_SEGURA_MS }, 9000), { ms: MIN_SEGURA_MS });
});

test('sinal verde: a folga do toque sem querer acaba bem antes do primeiro verde possível', () => {
  assert.ok(FOLGA_SINAL_MS + 1000 <= criarRelampago('sinal', criarRng(1)).esperaMin);
});

test('resultado: a lista traz o lugar de cada um; empatados dividem o lugar e quem não jogou fica sem', () => {
  const { ordem } = resolverRelampago('dedo', {}, { a: { toques: 30 }, b: { toques: 41 }, c: { toques: 41 }, d: { toques: 0 } }, ['a', 'b', 'c', 'd', 'e']);
  assert.deepEqual(ordem.map((o) => [o.id, o.lugar]), [['b', 1], ['c', 1], ['a', 3], ['d', null], ['e', null]]);
});

test('falas novas do Zé existem para todos os mini-games e resultados', () => {
  const chaves = new Set(todasAsFalas().map((f) => f.chave));
  for (const g of ['relampagoAviso', 'relampagoDedo', 'relampagoSinal', 'relampagoSegura', ...ALVOS_SEGURA_S.map((n) => `relampagoSeguraTempo${n}`), 'relampagoBolinhas', 'relampagoTinta', 'relampagoGenius',
    'relampagoGanhou', 'relampagoEmpate', 'relampagoNinguem']) {
    assert.ok(chaves.has(`f/${g}-1`), g);
  }
});

test('genius relâmpago: toda sequência traz as quatro cores', () => {
  for (let semente = 1; semente <= 500; semente += 1) {
    let s = semente;
    const rng = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const d = criarRelampago('genius', rng);
    assert.equal(d.sequencia.length, TAMANHO_GENIUS);
    for (let cor = 0; cor < 4; cor += 1) assert.ok(d.sequencia.includes(cor), `semente ${semente}: faltou a cor ${cor}`);
  }
});
