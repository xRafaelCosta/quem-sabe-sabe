// Quem cai não segura o jogo: em poucos segundos ninguém mais espera por ele e, se não voltar, sai da
// partida sozinho. Quem dirige também pode tirar alguém.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida, SAIR_MS, MAX_JOGADORES } from '../site/js/core/partida.js';
import { GRACA_MS } from '../site/js/core/relampago.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';

const banco = Array.from({ length: 80 }, (_, i) => ({
  id: `mc-gerais-${i}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'media',
  pergunta: `P${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 0,
}));

/** Partida começada, com quem as letras disserem (a primeira dirige). */
function partida(rodadas, letras = 'abcd') {
  const p = new Partida({ banco, rng: criarRng(3), historico: new Set() });
  for (const l of letras) p.entrar(l, l.toUpperCase());
  const r = p.configurar('a', { pacote: 'personalizado', rodadas, tempo: 'normal', miniGames: false });
  assert.ok(r.ok, JSON.stringify(r));
  assert.ok(p.iniciar('a').ok);
  return p;
}
const MULTIPLA = [{ tipo: 'multipla', perguntas: 3 }, { tipo: 'multipla', perguntas: 3 }];
/** Avança a partida até a fase pedida. */
function ate(p, fase) {
  for (let i = 0; i < 60; i += 1) { if (p.fase === fase) return; p.avancar(); }
  assert.fail(`não chegou em ${fase}: parou em ${p.fase}`);
}
const pergunta = (p, agora = 1000) => { ate(p, 'lendo'); p.mini = null; p.abrirRespostas(agora); };
const nomes = (p) => p.ranking().map((j) => j.id).sort().join('');
/** Anda o relógio de 100 em 100 ms até a fase mudar (ou até o limite). */
function esperarFase(p, de, ate) {
  const { fase } = p;
  for (let t = de; t <= ate; t += 100) { p.tique(t); if (p.fase !== fase) return t; }
  return null;
}

test('sair: quem faltava responder caiu → a pergunta fecha em segundos, não no fim do tempo', () => {
  const p = partida(MULTIPLA);
  pergunta(p);
  for (const l of 'abc') p.responder(l, 0, 2000);
  p.desconectar('d', 2500);
  assert.equal(esperarFase(p, 2500, 60000), 2500 + GRACA_MS);
});

test('sair: a conexão só piscou → o jogo continua esperando a resposta', () => {
  const p = partida(MULTIPLA);
  pergunta(p);
  for (const l of 'abc') p.responder(l, 0, 2000);
  p.desconectar('d', 2500);
  assert.equal(esperarFase(p, 2500, 5000), null);
  p.entrar('d', 'D');
  assert.equal(esperarFase(p, 5000, 9000), null);
  assert.ok(p.responder('d', 0, 9000).ok);
  assert.notEqual(p.fase, 'respondendo');
});

test('sair: não voltou em 30 s → sai do placar e dos sorteios, e a TV fica sabendo', () => {
  const p = partida(MULTIPLA);
  pergunta(p);
  p.jogadores.get('d').pontos = 700;
  p.desconectar('d', 2000);
  p.tique(2000 + SAIR_MS - 100);
  assert.equal(nomes(p), 'abcd');
  p.tique(2000 + SAIR_MS);
  assert.equal(nomes(p), 'abc');
  assert.ok(!p.ativos().includes('d'));
  assert.deepEqual(p.avisosSala.map((a) => [a.tipo, a.nome]), [['saiu', 'D']]);
  assert.ok(!JSON.stringify(vistaCelular(p, 'b', 40000).placar ?? []).includes('"D"'));
});

test('sair: quem voltou continua com os pontos e joga a partir da próxima pergunta', () => {
  const p = partida(MULTIPLA);
  pergunta(p);
  p.jogadores.get('d').pontos = 700;
  p.desconectar('d', 2000);
  p.tique(2000 + SAIR_MS);
  assert.deepEqual(p.entrar('d', 'D'), { ok: true, reconectou: true });
  assert.equal(p.jogadores.get('d').pontos, 700);
  assert.equal(nomes(p), 'abcd');
  assert.ok(!p.ativos().includes('d'));
  if (p.fase === 'respondendo') for (const l of 'abc') p.responder(l, 0, 40000);
  p.avancar();
  pergunta(p, 50000);
  assert.ok(p.ativos().includes('d'));
  assert.ok(p.responder('d', 0, 51000).ok);
});

test('sair: o personagem de quem saiu fica livre; quem volta ganha outro se alguém pegou', () => {
  const p = partida(MULTIPLA);
  const era = p.jogadores.get('d').personagem ?? p.personagensLivres()[0];
  p.jogadores.get('d').personagem = era;
  p.retirar('d', 'caiu');
  assert.ok(p.personagensLivres().includes(era));
  p.jogadores.get('b').personagem = era;
  p.entrar('d', 'D');
  assert.notEqual(p.jogadores.get('d').personagem, era);
});

test('sair: caíram todos juntos (internet da TV) → ninguém é tirado e o jogo não corre sozinho', () => {
  const p = partida(MULTIPLA);
  pergunta(p);
  for (const l of 'abcd') p.desconectar(l, 1500);
  for (let t = 1500; t < 15000; t += 100) p.tique(t);
  assert.equal(p.fase, 'respondendo');
  for (let t = 15000; t < 120000; t += 1000) p.tique(t);
  assert.equal(nomes(p), 'abcd');
  p.entrar('a', 'A');
  p.tique(120000 + SAIR_MS - 1100);
  assert.equal(nomes(p), 'abcd');
  p.tique(120000 + SAIR_MS);
  assert.equal(nomes(p), 'a');
});

test('sair: a pausa não conta tempo de quem caiu', () => {
  const p = partida(MULTIPLA);
  pergunta(p);
  p.desconectar('d', 2000);
  assert.ok(p.pausar('a', 3000).ok);
  p.tique(90000);
  assert.ok(p.retomar('a', 90000).ok);
  p.tique(90000 + SAIR_MS - 100);
  assert.equal(p.jogadores.get('d').saiu, null);
  p.tique(90000 + SAIR_MS);
  assert.equal(p.jogadores.get('d').saiu, 'caiu');
});

test('sair: no pódio ninguém é tirado, e a partida seguinte começa só com quem está na sala', () => {
  const p = partida(MULTIPLA);
  p.jogadores.get('d').pontos = 900;
  p.encerrar('a');
  p.fase = 'podio';
  p.desconectar('d', 1000);
  p.tique(1000 + SAIR_MS * 3);
  assert.equal(p.ranking()[0].id, 'd');
  assert.equal(p.tirar('a', 'D').ok, false);
  assert.ok(p.novaPartida('a').ok);
  assert.ok(!p.jogadores.has('d'));
});

test('tirar: só quem dirige tira, e nunca a si mesmo', () => {
  const p = partida(MULTIPLA);
  pergunta(p);
  assert.equal(p.tirar('b', 'D').ok, false);
  assert.equal(p.tirar('a', 'A').ok, false);
  assert.equal(p.tirar('a', 'Ninguém').ok, false);
  assert.equal(nomes(p), 'abcd');
  assert.deepEqual(p.tirar('a', 'D'), { ok: true, id: 'd' });
  assert.equal(p.tirar('a', 'D').ok, false);
  assert.equal(nomes(p), 'abc');
  assert.equal(p.jogadores.get('d').saiu, 'lider');
});

test('tirar: quem faltava responder foi tirado → a pergunta fecha na hora', () => {
  const p = partida(MULTIPLA);
  pergunta(p);
  for (const l of 'abc') p.responder(l, 0, 2000);
  p.tirar('a', 'D');
  p.tique(2100);
  assert.notEqual(p.fase, 'respondendo');
});

test('tirar: vale no início do jogo e com o jogo pausado', () => {
  const p = new Partida({ banco, rng: criarRng(3), historico: new Set() });
  for (const l of 'abc') p.entrar(l, l.toUpperCase());
  assert.ok(p.tirar('a', 'C').ok);
  assert.deepEqual(vistaCelular(p, 'a', 0).lobby.jogadores.map((j) => j.nome), ['A', 'B']);
  const q = partida(MULTIPLA);
  pergunta(q);
  q.pausar('a', 2000);
  assert.ok(q.tirar('a', 'D').ok);
});

test('tirar: só quem dirige recebe a lista da sala, com a situação de cada um', () => {
  const p = partida(MULTIPLA);
  pergunta(p);
  p.desconectar('b', 2000);
  p.retirar('c', 'caiu');
  p.tirar('a', 'D');
  assert.deepEqual(vistaCelular(p, 'a', 2000).sala.map((j) => [j.nome, j.estado]),
    [['A', 'dentro'], ['B', 'caiu'], ['C', 'saiu'], ['D', 'tirado']]);
  assert.equal(vistaCelular(p, 'b', 2000).sala, undefined);
});

test('sair: a sala cheia abre vaga quando alguém sai; quem saiu só volta se couber', () => {
  const p = new Partida({ banco, rng: criarRng(3), historico: new Set() });
  for (let i = 0; i < MAX_JOGADORES; i += 1) assert.ok(p.entrar(`j${i}`, `J${i}`).ok);
  assert.equal(p.entrar('novo', 'Novo').erro, 'sala-cheia');
  p.tirar('j0', 'J5');
  assert.ok(p.entrar('novo', 'Novo').ok);
  assert.equal(p.entrar('j5', 'J5').erro, 'sala-cheia');
  p.tirar('j0', 'Novo');
  assert.ok(p.entrar('j5', 'J5').ok);
});

// ------------------------------------------------------------------ rodadas que dependem de uma pessoa

const X1 = [{ tipo: 'x1', perguntas: 3 }, { tipo: 'multipla', perguntas: 3 }];

test('X1: quem ia desafiar caiu → a vez passa para outra pessoa', () => {
  const p = partida(X1, 'abcde');
  ate(p, 'desafiando');
  p.abrirDesafio(1000);
  const era = p.x1.desafiante;
  const { vez } = p.x1;
  p.desconectar(era, 1500);
  for (let t = 1500; t <= 1500 + GRACA_MS; t += 100) p.tique(t);
  assert.equal(p.fase, 'desafiando');
  assert.notEqual(p.x1.desafiante, era);
  assert.ok(p.x1.vez > vez, 'a TV precisa saber que é um desafio novo');
});

test('X1: um dos dois saiu no meio do duelo → quem ficou leva', () => {
  const p = partida(X1, 'abcde');
  ate(p, 'desafiando');
  p.abrirDesafio(1000);
  const { desafiante, alvos } = p.x1;
  const outro = alvos[0];
  p.escolherX1(outro);
  p.comecarDueloX1();
  p.abrirRespostas(2000);
  p.retirar(outro, 'caiu');
  p.tique(2100);
  assert.notEqual(p.fase, 'respondendo');
  assert.equal(p.x1.duelo.vencedor, desafiante);
});

test('X1: um dos dois saiu antes de começar → não tem duelo, e quem ficou volta para a fila', () => {
  const p = partida(X1, 'abcde');
  ate(p, 'desafiando');
  p.abrirDesafio(1000);
  const { desafiante, alvos } = p.x1;
  p.escolherX1(alvos[0]);
  p.retirar(alvos[0], 'caiu');
  p.comecarDueloX1();
  assert.equal(p.x1.duelo, null);
  assert.ok(!p.x1.usados.includes(desafiante));
});

const BOOM = [{ tipo: 'codeboom', perguntas: 3 }, { tipo: 'multipla', perguntas: 3 }];

test('Code BOOM: quem caiu sem esconder o código ganha um, e o jogo não trava no chute', () => {
  const p = partida(BOOM);
  ate(p, 'escolhendoCodigo');
  p.abrirCodigos(1000);
  p.desconectar('d', 1100);
  for (const l of 'abc') p.definirCodigo(l, [1, 2]);
  for (let t = 1100; t < 8000; t += 100) p.tique(t);
  if (p.fase === 'escolhendoCodigo') p.avancar();
  assert.equal(p.boom.codigos.d.length, 2);
  for (let i = 0; i < 40 && p.boom.alvo !== 'd'; i += 1) {
    if (p.fase === 'chutandoBoom') { p.abrirChutes(9000); p.fecharChutes(); }
    p.avancar();
  }
  p.abrirChutes(9000);
  assert.ok(p.chutar('a', [3, 4]));
});

test('Code BOOM: quem estava fora voltou logo depois que a escolha fechou → o jogo segue', () => {
  const p = partida(BOOM);
  ate(p, 'escolhendoCodigo');
  p.abrirCodigos(1000);
  assert.equal(p.avancar(), false, 'ainda falta gente escolher');
  p.desconectar('d', 1100);
  for (const l of 'abc') p.definirCodigo(l, [1, 2]);
  p.entrar('d', 'D');
  p.avancar();
  assert.equal(p.fase, 'chutandoBoom');
  assert.equal(p.boom.codigos.d.length, 2);
});

test('Code BOOM: o alvo da vez foi tirado → os chutes fecham e ele não volta a ser alvo', () => {
  const p = partida(BOOM);
  ate(p, 'escolhendoCodigo');
  p.abrirCodigos(1000);
  for (const l of 'abcd') p.definirCodigo(l, [1, 2]);
  ate(p, 'chutandoBoom');
  p.abrirChutes(2000);
  const { alvo } = p.boom;
  p.retirar(alvo, 'lider');
  assert.notEqual(p.fase, 'chutandoBoom');
  assert.ok(!p.boom.vivos.includes(alvo) && !p.boom.fila.includes(alvo));
});

test('Ladrão de Pontos: o ladrão saiu antes de escolher → ninguém é roubado e o jogo segue', () => {
  const p = partida([{ tipo: 'ladrao', perguntas: 3 }, { tipo: 'multipla', perguntas: 3 }]);
  pergunta(p);
  for (const l of 'abc') p.jogadores.get(l).pontos = 500;
  p.responder('d', p.pergunta.correta, 1500);
  for (const l of 'abc') p.responder(l, (p.pergunta.correta + 1) % 4, 2000);
  assert.equal(p.resultado.roubo.ladrao, 'd');
  ate(p, 'roubando');
  p.abrirRoubo(3000);
  const antes = 'abc'.split('').map((l) => p.jogadores.get(l).pontos);
  p.retirar('d', 'caiu');
  p.tique(3100);
  assert.notEqual(p.fase, 'roubando');
  assert.deepEqual('abc'.split('').map((l) => p.jogadores.get(l).pontos), antes);
});

for (const [tipo, campo] of [['impostor', 'impostor'], ['quemescreveu', 'qe']]) {
  test(`${tipo}: quem saiu fica fora do jogo seguinte; com menos de 3 pessoas a rodada acaba`, () => {
    const p = partida([{ tipo, perguntas: 3 }, { tipo: 'multipla', perguntas: 3 }]);
    for (let i = 0; i < 20 && !p[campo]; i += 1) p.avancar();
    const novo = () => (campo === 'qe' ? p.novaPerguntaQE() : p.novoJogoImpostor());
    p.retirar('d', 'caiu');
    novo();
    assert.deepEqual(p[campo].ids.slice().sort(), ['a', 'b', 'c']);
    p.entrar('d', 'D');
    p.retirar('c', 'caiu');
    novo();
    assert.deepEqual(p[campo].ids.slice().sort(), ['a', 'b', 'd']);
    p.retirar('b', 'caiu');
    novo();
    assert.equal(p.fase, 'fimRodada');
  });
}
