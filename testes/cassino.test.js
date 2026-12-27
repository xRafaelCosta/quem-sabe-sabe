// Cassino (rodada): rodízio de quem abre, ir / não ir, mesa pela maior aposta, pagar / correr,
// ganhar sozinho sem pergunta, divisão do pote, pote que some, padrões por tempo esgotado, saldo,
// sigilo da vista e do espelho, configuração e partidas prontas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { RODADAS } from '../site/js/core/conteudo.js';
import {
  normalizarConfig, sortearRodadas, ajustarAoGrupo, limitesQtd, qtdPadrao, rotuloQtd, MIN_JOGADORES, DEMORADAS,
} from '../site/js/core/config.js';
import {
  VALORES_CASSINO, quemAbreCassino, mesaDasApostas, pontosDaMao, dividirPote, perguntasPadraoCassino,
} from '../site/js/core/cassino.js';
import { todasAsFalas } from '../site/js/tv/falas.js';
import { QUADROS } from '../site/js/comum/quadros.js';
import { COMO_JOGAR } from '../site/js/comum/visual.js';
import { retratoPartida, desempacotar } from '../site/js/comum/espelho.js';

const banco = Array.from({ length: 12 }, (_, i) => ({
  id: `mc-gerais-${i}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2,
}));
const NOMES = ['a', 'b', 'c', 'd'];

/** Partida com a rodada do Cassino (e uma de múltipla escolha depois), na abertura da 1ª mão. */
function partidaCassino({ nomes = NOMES, perguntas = 4, semente = 5, depois = true, pontos = 1000 } = {}) {
  const rodadas = [{ tipo: 'cassino', perguntas }, ...(depois ? [{ tipo: 'multipla', perguntas: 2 }] : [])];
  const p = new Partida({ banco, rng: criarRng(semente) });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar(nomes[0], { rodadas, tempo: 'normal', categorias: ['gerais'], miniGames: false });
  assert.ok(p.iniciar(nomes[0]).ok);
  for (const j of p.jogadores.values()) j.pontos = pontos;
  p.avancar(); // abertura -> mão 1
  return p;
}

const abre = (p) => p.cassino.abre;
const total = (p) => [...p.jogadores.values()].reduce((a, j) => a + j.pontos, 0);
const pts = (p) => Object.fromEntries([...p.jogadores.values()].map((j) => [j.id, j.pontos]));

/** Abre o relógio e todos decidem (mapa id → valor; quem falta fica de fora para valer o padrão do tempo). */
function passo(p, decisoes, t = 1000) {
  assert.equal(p.abrirCassino(t), true);
  for (const [id, v] of Object.entries(decisoes)) assert.equal(p.decidirCassino(id, v).ok, true, `${id} decide ${v}`);
}

/** Fase do tema: quem abre põe `minima`; `vao` vão e os outros ficam de fora. Para na tela de resultado do "ir". */
function fasetema(p, minima, vao, t = 1000) {
  assert.equal(p.fase, 'cassinoMinima');
  passo(p, { [abre(p)]: minima }, t);
  assert.equal(p.fase, 'cassinoIr');
  const outros = p.cassino.ids.filter((x) => x !== abre(p));
  passo(p, Object.fromEntries(outros.map((x) => [x, vao.includes(x) ? 'ir' : 'fora'])), t);
  assert.equal(p.cassino.etapa, 'resultado');
}

/** Fase da pergunta: apostas de cada um; quem ficou abaixo da mesa decide pagar ou correr. */
function fasePergunta(p, apostas, paga = {}, t = 2000) {
  assert.equal(p.avancar(), true);
  assert.equal(p.fase, 'cassinoAposta');
  passo(p, apostas, t);
  assert.equal(p.cassino.etapa, 'resultado');
  p.avancar();
  if (p.fase === 'cassinoPaga') {
    passo(p, paga, t);
    p.avancar();
  }
}

/** Quem ficou lê e responde: `respostas` é id → alternativa; `quando` é o instante de cada resposta. */
function responder(p, respostas, quando = {}, t0 = 5000) {
  assert.equal(p.fase, 'lendo');
  p.abrirRespostas(t0);
  for (const [id, alt] of Object.entries(respostas)) assert.equal(p.responder(id, alt, t0 + (quando[id] ?? 1000)).ok, true);
  if (p.fase === 'respondendo') p.fecharRespostas(t0 + 20000);
  assert.equal(p.fase, 'revelando');
}

// ------------------------------------------------------------ peças puras

test('cassino: rodízio, mesa, o que entra no pote e a divisão com arredondamento', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((k) => quemAbreCassino(['a', 'b', 'c'], k)), ['a', 'b', 'c', 'a', 'b', 'c']);
  assert.equal(quemAbreCassino(['a', 'b', 'c'], 1, (id) => id !== 'b'), 'c', 'quem saiu da sala é pulado');
  assert.equal(quemAbreCassino(['a'], 0, () => false), null);
  assert.deepEqual(VALORES_CASSINO, [50, 100, 250, 500]);
  assert.equal(mesaDasApostas({ a: 50, b: 250, c: 100 }), 250);
  assert.equal(pontosDaMao(0, 500, 1000), -500, 'perdeu o que pôs');
  assert.equal(pontosDaMao(0, 500, 120), -120, 'a perda nunca passa dos pontos (como na Aposta)');
  assert.equal(pontosDaMao(0, 500, 0), 0, 'sem pontos não perde nada');
  assert.equal(pontosDaMao(1500, 500, 0), 1500, 'quem ganha leva a parte inteira, sem descontar o que pôs');
  assert.equal(pontosDaMao(500, 500, 1000), 500, 'todos acertaram: cada um ganha o que pôs');
  assert.equal(pontosDaMao(0, 0, 1000), 0);
  assert.deepEqual(dividirPote(400, ['x', 'y', 'z']), { x: 140, y: 130, z: 130 }, 'partes de 10; sobra para o mais rápido');
  assert.deepEqual(dividirPote(300, ['x', 'y', 'z']), { x: 100, y: 100, z: 100 });
  assert.deepEqual(dividirPote(400, ['x']), { x: 400 });
  assert.deepEqual(dividirPote(5, ['x', 'y']), { x: 5, y: 0 }, 'pote pequeno vai todo para o mais rápido');
  assert.deepEqual(dividirPote(400, []), {});
  assert.equal(perguntasPadraoCassino(2), 3);
  assert.equal(perguntasPadraoCassino(4), 4);
  assert.equal(perguntasPadraoCassino(12), 6);
});

// ------------------------------------------------------------ configuração

test('cassino: configuração, mínimo de jogadores, quantidade padrão e partidas prontas', () => {
  assert.ok(RODADAS.cassino);
  assert.equal(MIN_JOGADORES.cassino, 2);
  assert.ok(DEMORADAS.has('cassino'), 'fora da partida Rápida');
  assert.equal(qtdPadrao('cassino', 4), 4);
  assert.equal(qtdPadrao('cassino', 2), 3);
  assert.equal(qtdPadrao('cassino', 9), 6);
  assert.deepEqual(limitesQtd('cassino'), { min: 2, max: 8 });
  assert.equal(rotuloQtd({ tipo: 'cassino', perguntas: 4 }), '4 mãos');
  const c = normalizarConfig({ rodadas: [{ tipo: 'cassino', perguntas: 99 }, { tipo: 'cassino', perguntas: 0 }] });
  assert.deepEqual(c.rodadas.map((r) => r.perguntas), [8, 2]);
  // sem 2 jogadores o Cassino sai do sorteio; a personalizada perde a rodada (se houver outra)
  for (let s = 1; s <= 30; s += 1) assert.ok(!sortearRodadas('festa', criarRng(s), 1).some((r) => r.tipo === 'cassino'));
  const pers = { pacote: 'personalizado', rodadas: [{ tipo: 'multipla', perguntas: 3 }, { tipo: 'cassino', perguntas: 3 }], tempo: 'normal', categorias: ['gerais'] };
  assert.deepEqual(ajustarAoGrupo(pers, 1).rodadas.map((r) => r.tipo), ['multipla']);
  assert.equal(ajustarAoGrupo(pers, 2).rodadas.length, 2);
  const sozinha = { ...pers, rodadas: [{ tipo: 'cassino', perguntas: 3 }] };
  assert.equal(ajustarAoGrupo(sozinha, 1), sozinha, 'única rodada: fica, e a TV pula');
  // partida pronta: uma pergunta por jogador (3 a 6)
  let achou = 0;
  for (let s = 1; s <= 60; s += 1) {
    const rodadas = sortearRodadas('longa', criarRng(s), 9);
    const i = rodadas.findIndex((r) => r.tipo === 'cassino');
    if (i < 0) continue;
    achou += 1;
    assert.notEqual(i, rodadas.length - 1, 'o Cassino não dobra: não fecha a partida');
    const ajustada = ajustarAoGrupo({ pacote: 'longa', rodadas, tempo: 'normal', categorias: ['gerais'] }, 5, criarRng(s));
    assert.equal(ajustada.rodadas.find((r) => r.tipo === 'cassino').perguntas, 5);
  }
  assert.ok(achou > 3, 'o Cassino aparece no sorteio das partidas prontas');
});

test('cassino: identidade (quadro, como jogar, falas) e rodada sem dobro mesmo sendo a última', () => {
  assert.ok(QUADROS.cassino?.nome && QUADROS.cassino.cores.length === 3);
  assert.ok(COMO_JOGAR.cassino.length > 200, 'explica bem');
  const grupos = new Set(todasAsFalas().map((f) => f.chave.replace(/^f\//, '').replace(/-\d+$/, '')));
  for (const g of ['cassino', 'cassinoMinima', 'cassinoIr', 'cassinoTodosForam', 'cassinoNinguemFoi', 'cassinoAposta', 'cassinoMesa', 'cassinoMesaIgual', 'cassinoPaga',
    'cassinoCorreram', 'cassinoTodosPagaram', 'cassinoSozinho', 'cassinoAlternativas', 'cassinoGanhou', 'cassinoUmGanhou', 'cassinoPoteSumiu']) assert.ok(grupos.has(g), g);
  const p = partidaCassino({ depois: false });
  assert.equal(p.rodadas[0].dobro, false);
  assert.equal(p.rodadas[0].perguntas.length, 4);
  assert.ok(p.rodadas[0].perguntas.every((q) => q.tipo === 'multipla'), 'usa a múltipla escolha do banco');
});

// ------------------------------------------------------------ rodízio

test('cassino: quem abre reveza a cada pergunta, em ordem, e todos abrem o mesmo número de vezes', () => {
  const p = partidaCassino({ perguntas: 4 });
  const abriram = [];
  for (let k = 0; k < 4; k += 1) {
    assert.equal(p.fase, 'cassinoMinima');
    abriram.push(abre(p));
    fasetema(p, 50, []); // ninguém vai: a mão acaba na hora
    p.avancar(); // resultado do "ir" -> sem ninguém: revelando
    assert.equal(p.fase, 'revelando');
    p.avancar();
  }
  assert.deepEqual(abriram, ['a', 'b', 'c', 'd']);
  assert.equal(p.fase, 'fimRodada');
  // seis perguntas com quatro jogadores: volta a abrir quem abriu primeiro
  const q = partidaCassino({ perguntas: 6 });
  const seq = [];
  for (let k = 0; k < 6; k += 1) { seq.push(abre(q)); fasetema(q, 50, []); q.avancar(); q.avancar(); }
  assert.deepEqual(seq, ['a', 'b', 'c', 'd', 'a', 'b']);
});

test('cassino: quem saiu da sala não abre (o próximo da ordem abre)', () => {
  const p = partidaCassino({ perguntas: 3 });
  fasetema(p, 50, []); p.avancar(); p.avancar();
  assert.equal(abre(p), 'b');
  fasetema(p, 50, []); p.avancar();
  p.jogadores.get('c').conectado = false; // c cairia na vez de abrir, mas saiu da sala
  p.avancar();
  assert.equal(abre(p), 'd', 'c saiu: abre o seguinte');
  assert.ok(!p.cassino.ids.includes('c'));
});

// ------------------------------------------------------------ fase do tema

test('cassino: só quem abre escolhe a aposta mínima; os outros vão (põem o mesmo valor) ou ficam fora sem perder', () => {
  const p = partidaCassino();
  assert.equal(p.fase, 'cassinoMinima');
  assert.equal(p.cassino.etapa, 'espera');
  assert.equal(p.decidirCassino('a', 100).erro, 'fora-de-hora', 'o relógio ainda não abriu');
  p.abrirCassino(1000);
  assert.equal(p.decidirCassino('b', 100).erro, 'nao-participa', 'só quem abre escolhe');
  assert.equal(p.decidirCassino('a', 77).erro, 'invalido');
  assert.equal(p.decidirCassino('a', 'ir').erro, 'invalido');
  assert.equal(p.decidirCassino('a', 250).ok, true);
  assert.equal(p.decidirCassino('a', 100).erro, 'fora-de-hora', 'o passo já fechou');
  assert.equal(p.fase, 'cassinoIr');
  assert.equal(p.cassino.minima, 250);
  assert.equal(p.poteCassino(), 250, 'quem abre já pôs');
  p.abrirCassino(2000);
  assert.equal(p.decidirCassino('a', 'ir').erro, 'nao-participa', 'quem abre está sempre dentro');
  assert.equal(p.decidirCassino('b', 'talvez').erro, 'invalido');
  assert.equal(p.decidirCassino('b', 'ir').ok, true);
  assert.equal(p.decidirCassino('b', 'fora').erro, 'ja-decidiu');
  assert.equal(p.decidirCassino('c', 'fora').ok, true);
  assert.equal(p.cassino.etapa, 'aberta');
  assert.equal(p.decidirCassino('d', 'ir').fechou, true);
  assert.equal(p.cassino.etapa, 'resultado');
  assert.deepEqual(p.cassino.foram, ['a', 'b', 'd']);
  assert.deepEqual(p.cassino.recusaram, ['c']);
  assert.equal(p.poteCassino(), 750, 'cada um que foi pôs o mesmo valor');
  assert.deepEqual(pts(p), { a: 1000, b: 1000, c: 1000, d: 1000 }, 'o pote só sai dos pontos na resolução da mão');
  // quem não foi não aparece mais na mesa
  p.avancar();
  assert.equal(p.fase, 'cassinoAposta');
  assert.deepEqual(p.participantes(), ['a', 'b', 'd']);
  assert.equal(p.decidirCassino('c', 50).erro, 'fora-de-hora');
});

test('cassino: a decisão dos outros é segredo enquanto o passo está aberto (vista e espelho)', () => {
  const p = partidaCassino();
  passo(p, { a: 100 });
  p.abrirCassino(2000);
  p.decidirCassino('b', 'ir');
  const vc = vistaCelular(p, 'c', 2100).cassino;
  assert.equal(vc.possoDecidir, true);
  assert.equal(vc.jogadores.find((j) => j.nome === 'B').decidiu, true, 'só se sabe QUE decidiu');
  assert.equal(vc.jogadores.find((j) => j.nome === 'B').estado, 'esperando', 'não se sabe o quê');
  assert.equal(vc.jogadores.find((j) => j.nome === 'D').decidiu, false);
  assert.equal(vc.minhaDecisao, null);
  assert.equal(vistaCelular(p, 'b', 2100).cassino.minhaDecisao, 'ir', 'a própria decisão sim');
  const espelho = desempacotar(retratoPartida(p));
  assert.deepEqual(espelho.cassino.pendentes, { b: true });
});

// ------------------------------------------------------------ fase da pergunta

test('cassino: só o tema aparece na fase do tema; o enunciado (sem alternativas) na fase da pergunta', () => {
  const p = partidaCassino();
  const tema = (id) => vistaCelular(p, id, 0);
  assert.equal(tema('b').cassino.tema, 'Conhecimentos gerais');
  assert.equal(tema('b').cassino.enunciado, null);
  assert.equal(tema('b').pergunta, undefined, 'nada da pergunta no celular');
  fasetema(p, 100, ['b', 'c']);
  p.avancar();
  assert.equal(p.fase, 'cassinoAposta');
  const v = vistaCelular(p, 'a', 0);
  assert.equal(v.cassino.enunciado, p.pergunta.pergunta);
  assert.equal(v.pergunta, undefined, 'sem alternativas');
  assert.ok(!JSON.stringify(v).includes('"alternativas"'));
  const espelho = desempacotar(retratoPartida(p));
  assert.deepEqual(espelho.pergunta.alternativas, []);
  assert.equal(espelho.pergunta.correta, undefined, 'o computador não sabe mais que a TV');
});

test('cassino: a maior aposta vira a mesa; quem apostou o máximo está dentro, com empate todos', () => {
  const p = partidaCassino();
  fasetema(p, 50, ['b', 'c', 'd']);
  p.avancar();
  passo(p, { a: 100, b: 250, c: 250, d: 50 }, 3000);
  assert.equal(p.cassino.mesa, 250);
  assert.deepEqual(p.cassino.ficaram, ['b', 'c'], 'empate no máximo: os dois estão dentro');
  assert.deepEqual(p.cassino.decidem, ['a', 'd']);
  assert.deepEqual(p.cassino.apostas, { a: 100, b: 250, c: 250, d: 50 });
  assert.equal(p.poteCassino(), 4 * 50 + 2 * 250, 'quem fez a maior aposta já pôs a mesa');
  // todos apostando igual: ninguém decide e vai direto à pergunta
  const q = partidaCassino();
  fasetema(q, 50, ['b']);
  q.avancar();
  passo(q, { a: 100, b: 100 }, 3000);
  assert.equal(q.cassino.mesa, 100);
  assert.deepEqual(q.cassino.decidem, []);
  q.avancar();
  assert.equal(q.fase, 'lendo');
  assert.deepEqual(q.participantes(), ['a', 'b']);
});

test('cassino: pagar completa até a mesa; correr sai e perde o que pôs na fase do tema', () => {
  const p = partidaCassino();
  fasetema(p, 100, ['b', 'c', 'd']);
  p.avancar();
  passo(p, { a: 500, b: 100, c: 250, d: 50 }, 3000);
  assert.equal(p.cassino.mesa, 500);
  p.avancar();
  assert.equal(p.fase, 'cassinoPaga');
  assert.deepEqual(p.participantes(), ['a', 'b', 'c', 'd']);
  p.abrirCassino(4000);
  assert.equal(p.decidirCassino('a', 'pagar').erro, 'nao-participa', 'quem fez a maior aposta não decide');
  assert.equal(p.decidirCassino('b', 'ir').erro, 'invalido');
  for (const [id, v] of Object.entries({ b: 'pagar', c: 'correr', d: 'pagar' })) assert.equal(p.decidirCassino(id, v).ok, true);
  assert.deepEqual(p.cassino.ficaram, ['a', 'b', 'd']);
  assert.deepEqual(p.cassino.correram, ['c']);
  // pote: 4 × 100 (tema) + 3 × 500 (mesa)
  assert.equal(p.poteCassino(), 400 + 1500);
  p.avancar();
  assert.equal(p.fase, 'lendo');
  assert.deepEqual(p.participantes(), ['a', 'b', 'd']);
  // a (rápido) e d acertam; b erra; c correu
  responder(p, { a: 2, b: 0, d: 2 }, { a: 1000, d: 3000, b: 500 });
  const r = p.resultado;
  assert.equal(r.cassino.pote, 1900);
  assert.deepEqual(r.cassino.ganhadores, ['a', 'd']);
  assert.deepEqual(r.cassino.partes, { a: 950, d: 950 });
  assert.equal(r.porJogador.a.pontos, 950, 'leva a parte inteira: o que pôs não é descontado');
  assert.equal(r.porJogador.d.pontos, 950);
  assert.equal(r.porJogador.b.pontos, -600, 'errou: perde o que pôs');
  assert.equal(r.porJogador.c.pontos, -100, 'correu: perde só a aposta do tema');
  assert.equal(r.porJogador.c.correu, true);
  assert.deepEqual(pts(p), { a: 1950, b: 400, c: 900, d: 1950 });
});

test('cassino: quem correu (ou não foi) acompanha a pergunta e as alternativas, sem poder responder', () => {
  const p = partidaCassino();
  fasetema(p, 100, ['b', 'c']); // d fica de fora
  p.avancar();
  passo(p, { a: 500, b: 100, c: 250 }, 3000);
  p.avancar();
  passo(p, { b: 'pagar', c: 'correr' }, 4000);
  p.avancar();
  assert.equal(p.fase, 'lendo');
  for (const id of ['c', 'd']) {
    const v = vistaCelular(p, id, 5000);
    assert.equal(v.pergunta.participa, false, `${id} não responde`);
    assert.ok(v.pergunta.texto, `${id} vê o enunciado já na leitura`);
    assert.deepEqual(v.pergunta.alternativas, ['a', 'b', 'c', 'd'], `${id} vê as alternativas`);
  }
  p.abrirRespostas(5000);
  for (const id of ['c', 'd']) assert.equal(p.responder(id, 2, 5050).erro, 'nao-participa');
  assert.deepEqual(vistaCelular(p, 'c', 5100).pergunta.alternativas, ['a', 'b', 'c', 'd'], 'e durante a resposta');
});

test('cassino: se todos correrem, quem apostou mais leva o pote sozinho, sem pergunta', () => {
  const p = partidaCassino();
  fasetema(p, 50, ['b', 'c']);
  p.avancar();
  passo(p, { a: 250, b: 100, c: 50 }, 3000);
  p.avancar();
  passo(p, { b: 'correr', c: 'correr' }, 4000);
  assert.deepEqual(p.cassino.ficaram, ['a']);
  p.avancar();
  assert.equal(p.fase, 'revelando', 'sem pergunta, sem alternativas');
  const r = p.resultado;
  assert.equal(r.cassino.semPergunta, true);
  assert.equal(r.cassino.motivo, 'sozinho');
  assert.equal(r.cassino.pote, 3 * 50 + 250);
  assert.deepEqual(r.cassino.ganhadores, ['a']);
  assert.equal(r.porJogador.a.pontos, 400, 'o pote inteiro');
  assert.equal(r.porJogador.b.pontos, -50);
  assert.equal(r.porJogador.c.pontos, -50);
  assert.equal(r.porJogador.d.pontos, 0, 'quem não foi não ganha nem perde');
  assert.deepEqual(pts(p), { a: 1400, b: 950, c: 950, d: 1000 });
  const v = vistaCelular(p, 'a', 0);
  assert.equal(v.pergunta, undefined, 'a pergunta nem chega ao celular');
  assert.equal(v.resultado.certo, '');
  assert.equal(v.resultado.cassino.ganhei, true);
  assert.equal(v.resultado.cassino.liquido, 400);
  assert.equal(vistaCelular(p, 'b', 0).resultado.cassino.liquido, -50);
  assert.equal(vistaCelular(p, 'b', 0).resultado.cassino.correu, true);
  p.avancar();
  assert.equal(p.fase, 'cassinoMinima', 'segue para a próxima mão');
  assert.equal(abre(p), 'b');
});

test('cassino: ninguém quis ir: quem abriu recupera a aposta e a mão acaba sem pergunta', () => {
  const p = partidaCassino();
  fasetema(p, 500, []);
  p.avancar();
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.cassino.motivo, 'ninguemFoi');
  assert.deepEqual(pts(p), { a: 1000, b: 1000, c: 1000, d: 1000 });
});

// ------------------------------------------------------------ divisão do pote

test('cassino: o que entra no placar de quem ganha é o pote que está na tela, sem descontar a própria aposta', () => {
  const casos = [
    [{ a: 2, b: 0, c: 0, d: 0 }, { a: 1400, b: -350, c: -350, d: -350 }], // só um acertou
    [{ a: 2, b: 2, c: 0, d: 0 }, { a: 700, b: 700, c: -350, d: -350 }], // dois dividem
    [{ a: 2, b: 2, c: 2, d: 2 }, { a: 350, b: 350, c: 350, d: 350 }], // todos acertaram: ninguém sai no zero
  ];
  for (const [respostas, esperado] of casos) {
    const p = partidaCassino();
    fasetema(p, 100, ['b', 'c', 'd']);
    fasePergunta(p, { a: 250, b: 50, c: 50, d: 50 }, { b: 'pagar', c: 'pagar', d: 'pagar' });
    responder(p, respostas);
    const r = p.resultado;
    assert.equal(r.cassino.pote, 1400);
    assert.deepEqual(Object.fromEntries(Object.entries(r.porJogador).map(([id, x]) => [id, x.pontos])), esperado);
    const ganhos = r.cassino.ganhadores.reduce((s, id) => s + r.porJogador[id].pontos, 0);
    assert.equal(ganhos, r.cassino.pote, 'os ganhadores somam o pote inteiro');
    assert.equal(vistaCelular(p, 'a', 0).resultado.pontos, esperado.a, 'e o celular mostra o mesmo');
  }
});

test('cassino: o pote é dividido entre quem acertou em partes de 10; a sobra vai para o mais rápido', () => {
  const p = partidaCassino();
  fasetema(p, 50, ['b', 'c', 'd']);
  p.avancar();
  passo(p, { a: 50, b: 50, c: 50, d: 50 }, 3000);
  p.avancar();
  assert.equal(p.fase, 'lendo');
  assert.equal(p.poteCassino(), 400);
  // acertam a, c, d; c é o mais rápido; b erra
  responder(p, { a: 2, b: 1, c: 2, d: 2 }, { a: 5000, c: 1000, d: 3000, b: 500 });
  assert.deepEqual(p.resultado.cassino.ganhadores, ['c', 'd', 'a'], 'do mais rápido para o mais lento');
  assert.deepEqual(p.resultado.cassino.partes, { c: 140, d: 130, a: 130 });
  assert.equal(p.resultado.porJogador.c.pontos, 140);
  assert.equal(p.resultado.porJogador.a.pontos, 130);
  assert.equal(p.resultado.porJogador.b.pontos, -100);
  assert.deepEqual(pts(p), { a: 1130, b: 900, c: 1140, d: 1130 });
});

test('cassino: se ninguém acertar, o pote some e todos perdem o que puseram', () => {
  const p = partidaCassino();
  fasetema(p, 100, ['b', 'c']);
  p.avancar();
  passo(p, { a: 250, b: 250, c: 100 }, 3000);
  p.avancar();
  passo(p, { c: 'pagar' }, 4000);
  p.avancar();
  responder(p, { a: 0, b: 1, c: 3 });
  const r = p.resultado.cassino;
  assert.equal(r.nenhumAcertou, true);
  assert.equal(r.motivo, 'ninguemAcertou');
  assert.deepEqual(r.ganhadores, []);
  assert.equal(r.pote, 3 * 100 + 3 * 250);
  assert.deepEqual(pts(p), { a: 650, b: 650, c: 650, d: 1000 });
  assert.equal(total(p), 4000 - 1050, 'o pote sumiu');
});

test('cassino: quem ficou e não respondeu no tempo conta como erro', () => {
  const p = partidaCassino({ nomes: ['a', 'b'], perguntas: 2 });
  fasetema(p, 50, ['b']);
  p.avancar();
  passo(p, { a: 50, b: 50 }, 3000);
  p.avancar();
  responder(p, { a: 2 });
  assert.equal(p.resultado.porJogador.b.respondeu, false);
  assert.equal(p.resultado.porJogador.b.pontos, -100);
  assert.equal(p.resultado.porJogador.a.pontos, 200);
});

// ------------------------------------------------------------ tempo esgotado

test('cassino: tempo esgotado: abertura 50, não ir, aposta 50, correr', () => {
  const p = partidaCassino();
  // abertura: quem abre não escolheu = 50
  assert.equal(p.tique(1), false, 'o relógio ainda não abriu');
  p.abrirCassino(1000);
  assert.equal(p.tique(1000 + p.duracao - 1), false);
  assert.equal(p.tique(1000 + p.duracao), true);
  assert.equal(p.cassino.minima, 50);
  assert.equal(p.fase, 'cassinoIr');
  // tema: b vai, o resto não decidiu = não ir
  p.abrirCassino(20000);
  p.decidirCassino('b', 'ir');
  assert.equal(p.tique(20000 + p.duracao), true);
  assert.deepEqual(p.cassino.foram, ['a', 'b']);
  assert.deepEqual(p.cassino.recusaram, ['c', 'd']);
  assert.equal(p.cassino.etapa, 'resultado');
  // pergunta: a aposta 500, b não aposta (= 50); b não decide (= correr)
  p.avancar();
  p.abrirCassino(40000);
  p.decidirCassino('a', 500);
  p.tique(40000 + p.duracao);
  assert.deepEqual(p.cassino.apostas, { a: 500, b: 50 });
  assert.equal(p.cassino.mesa, 500);
  p.avancar();
  assert.equal(p.fase, 'cassinoPaga');
  p.abrirCassino(60000);
  p.tique(60000 + p.duracao);
  assert.deepEqual(p.cassino.correram, ['b']);
  p.avancar();
  assert.equal(p.resultado.cassino.motivo, 'sozinho', 'só sobrou quem apostou mais');
  assert.equal(p.resultado.porJogador.a.pontos, 50 + 50 + 500, 'as duas entradas e a própria aposta');
  assert.equal(p.resultado.porJogador.b.pontos, -50);
});

test('cassino: o diretor pode pular cada passo (abrir, fechar com os padrões, seguir)', () => {
  const p = partidaCassino();
  assert.equal(p.pular('a', 1000).ok, true); // abre o relógio
  assert.equal(p.cassino.etapa, 'aberta');
  assert.equal(p.pular('a', 1100).ok, true); // fecha com o padrão
  assert.equal(p.fase, 'cassinoIr');
  assert.equal(p.cassino.minima, 50);
  p.pular('a', 1200); p.pular('a', 1300); // ninguém decidiu: ninguém foi
  assert.equal(p.cassino.etapa, 'resultado');
  p.pular('a', 1400);
  assert.equal(p.fase, 'revelando');
});

// ------------------------------------------------------------ saldo

test('cassino: ninguém fica negativo (como na Aposta): a perda para nos pontos que a pessoa tem', () => {
  const p = partidaCassino({ pontos: 1000 });
  p.jogadores.get('b').pontos = 120;
  p.jogadores.get('c').pontos = 0;
  fasetema(p, 500, ['b', 'c']);
  assert.equal(p.cassino.posto.b, 500, 'o valor entra cheio no pote, mesmo sem saldo');
  assert.equal(p.cassino.posto.c, 500);
  assert.equal(p.livreCassino('b'), 0);
  p.avancar();
  passo(p, { a: 500, b: 500, c: 500 }, 3000);
  p.avancar();
  assert.equal(p.fase, 'lendo');
  // a acerta; b e c erram
  responder(p, { a: 2, b: 0, c: 1 });
  assert.equal(p.resultado.cassino.pote, 3000);
  assert.equal(p.resultado.porJogador.a.pontos, 3000);
  assert.equal(p.resultado.porJogador.b.pontos, -120, 'só tinha 120');
  assert.equal(p.resultado.porJogador.c.pontos, 0, 'sem pontos, não perde');
  assert.deepEqual(pts(p), { a: 4000, b: 0, c: 0, d: 1000 });
  assert.ok([...p.jogadores.values()].every((j) => j.pontos >= 0));
});

test('cassino: quem está sem pontos (início da partida) aposta de graça e pode ganhar o pote', () => {
  const p = partidaCassino({ pontos: 0 });
  fasetema(p, 250, ['b', 'c']);
  p.avancar();
  passo(p, { a: 250, b: 250, c: 250 }, 3000);
  p.avancar();
  responder(p, { a: 0, b: 2, c: 1 });
  assert.equal(p.resultado.cassino.pote, 1500);
  assert.equal(p.resultado.porJogador.b.pontos, 1500);
  assert.deepEqual(pts(p), { a: 0, b: 1500, c: 0, d: 0 });
});

test('cassino: o celular mostra o saldo, o que ainda dá para pôr e as opções só quando pode decidir', () => {
  const p = partidaCassino();
  p.jogadores.get('b').pontos = 200;
  const antes = vistaCelular(p, 'a', 0).cassino;
  assert.equal(antes.opcoes, null, 'o relógio ainda não abriu');
  p.abrirCassino(1000);
  const v = vistaCelular(p, 'a', 1500).cassino;
  assert.deepEqual(v.opcoes, [50, 100, 250, 500]);
  assert.equal(v.souAbre, true);
  assert.equal(v.restanteMs, p.duracao - 500);
  assert.equal(vistaCelular(p, 'b', 1500).cassino.opcoes, null, 'só quem abre escolhe');
  p.decidirCassino('a', 250);
  assert.equal(vistaCelular(p, 'b', 0).cassino.saldo, 200);
  assert.equal(vistaCelular(p, 'a', 0).cassino.meuPosto, 250);
  assert.equal(vistaCelular(p, 'a', 0).cassino.livre, 750);
  assert.equal(vistaCelular(p, 'a', 0).cassino.pote, 250);
});

// ------------------------------------------------------------ fim da rodada

test('cassino: com menos de 2 jogadores a rodada é pulada; a rodada acaba na última mão', () => {
  const p = new Partida({ banco, rng: criarRng(3) });
  p.entrar('a', 'A');
  p.configurar('a', { rodadas: [{ tipo: 'cassino', perguntas: 3 }], tempo: 'normal', categorias: ['gerais'], miniGames: false });
  p.iniciar('a');
  p.avancar();
  assert.equal(p.fase, 'fimRodada', 'sozinho não tem pote');
  const q = partidaCassino({ nomes: ['a', 'b'], perguntas: 2 });
  for (let k = 0; k < 2; k += 1) { fasetema(q, 50, []); q.avancar(); q.avancar(); }
  assert.equal(q.fase, 'fimRodada');
  q.avancar();
  assert.equal(q.fase, 'aberturaRodada');
  assert.equal(q.cassino, null, 'a próxima rodada começa limpa');
});

test('cassino: como última rodada não dobra (os valores já são apostas)', () => {
  const p = partidaCassino({ depois: false, nomes: ['a', 'b'], perguntas: 2 });
  assert.equal(p.rodada.dobro, false);
  fasetema(p, 100, ['b']);
  p.avancar();
  passo(p, { a: 100, b: 100 }, 3000);
  p.avancar();
  responder(p, { a: 2, b: 0 });
  assert.equal(p.resultado.porJogador.a.pontos, 400, 'o pote de 400, sem dobrar');
  assert.equal(p.resultado.porJogador.b.pontos, -200);
});
