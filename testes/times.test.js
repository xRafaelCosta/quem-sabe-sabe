// Time contra Time (rodada): sorteio dos times, aproveitamento, bônus, empate, quem cai e a vista dos celulares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { PONTOS } from '../site/js/core/pontuacao.js';
import { normalizarConfig, sortearRodadas, ajustarAoGrupo, limitesQtd, qtdPadrao, MIN_JOGADORES } from '../site/js/core/config.js';
import { temMiniGame } from '../site/js/core/selecao.js';
import { FALAS } from '../site/js/tv/falas.js';
import { QUADROS } from '../site/js/comum/quadros.js';
import { COMO_JOGAR } from '../site/js/comum/visual.js';
import { retratoPartida, desempacotar } from '../site/js/comum/espelho.js';
import { dividirTimes, mesmaDivisao, timeNaFrente, timesVencedores, textosAproveitamento } from '../site/js/core/times.js';

const banco = Array.from({ length: 30 }, (_, i) => ({
  id: `mc-gerais-${i}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2,
}));
const placar = (a, b, c, d) => [{ acertos: a, possiveis: b }, { acertos: c, possiveis: d }];

/** Partida com uma rodada de Time contra Time, já com os times sorteados. */
function partidaTimes({ n = 4, perguntas = 3, depois = true, semente = 7 } = {}) {
  const p = new Partida({ banco, rng: criarRng(semente), historico: new Set() });
  const nomes = 'abcdefghijklmnop'.slice(0, n).split('');
  nomes.forEach((x) => p.entrar(x, x.toUpperCase()));
  const rodadas = [{ tipo: 'times', perguntas }, ...(depois ? [{ tipo: 'multipla', perguntas: 2 }] : [])];
  p.configurar('a', { rodadas, tempo: 'normal', categorias: ['gerais'], miniGames: false });
  assert.ok(p.iniciar('a').ok);
  p.avancar();
  return p;
}

let relogio = 1000;
/** Joga uma pergunta: respondem os conectados; `certos` acertam e os outros erram. */
function jogar(p, certos, { calados = [] } = {}) {
  assert.equal(p.fase, 'lendo');
  relogio += 1000;
  p.abrirRespostas(relogio);
  const certa = p.pergunta.correta;
  for (const id of p.participantes()) {
    if (!p.jogador(id).conectado || calados.includes(id)) continue;
    p.responder(id, certos.includes(id) ? certa : (certa + 1) % 4, relogio + 15000);
  }
  if (p.fase === 'respondendo') p.fecharRespostas(relogio + 20000);
  assert.equal(p.fase, 'revelando');
}

test('times: divisão, empate por fração e textos', () => {
  for (const n of [4, 5, 9, 16]) {
    const ids = Array.from({ length: n }, (_, i) => `j${i}`);
    const t = dividirTimes(ids, criarRng(n));
    assert.deepEqual(t.flat().sort(), ids.slice().sort());
    assert.ok(Math.abs(t[0].length - t[1].length) <= 1);
  }
  assert.ok(mesmaDivisao([['a', 'b'], ['c', 'd']], [['d', 'c'], ['b', 'a']]));
  assert.ok(!mesmaDivisao([['a', 'b'], ['c', 'd']], [['a', 'c'], ['b', 'd']]));
  assert.equal(timeNaFrente(placar(2, 3, 4, 6)), null);
  assert.equal(timeNaFrente(placar(3, 4, 4, 6)), 0); // menos acertos, mas porcentagem maior
  assert.equal(timeNaFrente(placar(0, 0, 0, 0)), null);
  assert.deepEqual(timesVencedores(placar(1, 4, 3, 4)), [1]);
  assert.deepEqual(timesVencedores(placar(2, 4, 2, 4)), [0, 1]);
  assert.deepEqual(timesVencedores(placar(0, 4, 0, 5)), []);
  assert.deepEqual(textosAproveitamento(placar(3, 4, 1, 2)), ['75%', '50%']);
  // quase iguais: uma casa a mais, para não parecer empate
  assert.deepEqual(textosAproveitamento(placar(50, 80, 44, 70)), ['62,5%', '62,9%']);
});

test('times: configuração (4 ou mais, 5 perguntas, de 3 a 10) e textos prontos', () => {
  assert.equal(MIN_JOGADORES.times, 4);
  assert.equal(qtdPadrao('times'), 5);
  assert.deepEqual(limitesQtd('times'), { min: 3, max: 10 });
  assert.equal(normalizarConfig({ rodadas: [{ tipo: 'times', perguntas: 99 }] }).rodadas[0].perguntas, 10);
  for (let s = 0; s < 60; s += 1) assert.ok(!sortearRodadas('longa', criarRng(s), 3).some((r) => r.tipo === 'times'));
  assert.ok(Array.from({ length: 60 }, (_, s) => sortearRodadas('longa', criarRng(s), 4)).some((rs) => rs.some((r) => r.tipo === 'times')));
  const cfg = normalizarConfig({ pacote: 'personalizado', rodadas: [{ tipo: 'times', perguntas: 5 }, { tipo: 'multipla', perguntas: 5 }] });
  assert.deepEqual(ajustarAoGrupo(cfg, 3).rodadas.map((r) => r.tipo), ['multipla']);
  assert.equal(ajustarAoGrupo(cfg, 4).rodadas.length, 2);
  assert.ok(QUADROS.times && COMO_JOGAR.times);
  for (const g of ['times', 'timesSorteio', 'timesDeNovo', 'timesAzulFrente', 'timesLaranjaFrente', 'timesIguais', 'timesFinal', 'timesAzulVenceu', 'timesLaranjaVenceu', 'timesEmpate', 'timesZero', 'timesVazio']) assert.ok(FALAS[g]?.length, g);
});

test('times: a rodada não tem mini-game dentro das perguntas', () => {
  for (let s = 0; s < 30; s += 1) {
    const p = new Partida({ banco, rng: criarRng(s), historico: new Set() });
    ['a', 'b', 'c', 'd'].forEach((x) => p.entrar(x, x));
    p.configurar('a', { rodadas: [{ tipo: 'times', perguntas: 10 }], categorias: ['gerais'] });
    p.iniciar('a');
    assert.ok(!p.rodada.perguntas.some(temMiniGame));
  }
});

test('times: só quem dirige sorteia de novo, a divisão muda e só vale antes da primeira pergunta', () => {
  const p = partidaTimes();
  assert.equal(p.fase, 'timesSorteio');
  for (let k = 0; k < 10; k += 1) {
    const antes = p.times.ids;
    assert.equal(p.sortearTimes('b').ok, false);
    assert.equal(p.sortearTimes('a').ok, true);
    assert.ok(!mesmaDivisao(antes, p.times.ids));
  }
  assert.equal(p.times.sorteio, 11);
  p.avancar();
  assert.equal(p.fase, 'lendo');
  assert.equal(p.sortearTimes('a').ok, false);
});

test('times: cada um ganha os seus pontos e o time vencedor leva 500 para cada um, só na revelação', () => {
  const p = partidaTimes();
  const [azul, laranja] = p.times.ids;
  p.avancar();
  jogar(p, [...azul, laranja[0]]);
  assert.deepEqual(p.resultado.times.pergunta, placar(2, 2, 1, 2));
  assert.equal(p.jogador(azul[0]).pontos, PONTOS.acerto);
  assert.equal(p.jogador(laranja[1]).pontos, 0);
  p.avancar();
  jogar(p, azul);
  p.avancar();
  jogar(p, laranja);
  p.avancar();
  assert.equal(p.fase, 'timesResultado');
  assert.deepEqual(p.times.placar, placar(4, 6, 3, 6));
  const antes = Object.fromEntries([...azul, ...laranja].map((id) => [id, p.jogador(id).pontos]));
  assert.equal(vistaCelular(p, azul[0]).times.fim, null);
  assert.equal(p.revelarTimes(), true);
  assert.equal(p.revelarTimes(), false); // não paga duas vezes
  for (const id of azul) assert.equal(p.jogador(id).pontos, antes[id] + 500);
  for (const id of laranja) assert.equal(p.jogador(id).pontos, antes[id]);
  assert.equal(vistaCelular(p, azul[0]).times.fim.ganhei, true);
  assert.equal(vistaCelular(p, laranja[0]).times.fim.ganhei, false);
  p.avancar();
  assert.equal(p.fase, 'fimRodada');
  assert.equal(p.jogador(azul[0]).pontos, antes[azul[0]] + 500);
});

test('times: número ímpar se decide pela porcentagem, não pela soma', () => {
  const p = partidaTimes({ n: 5 });
  const maior = p.times.ids[0].length === 3 ? 0 : 1;
  const [tres, dois] = [p.times.ids[maior], p.times.ids[1 - maior]];
  p.avancar();
  for (let k = 0; k < 3; k += 1) { jogar(p, [tres[0], tres[1], ...dois]); p.avancar(); }
  p.revelarTimes();
  // 6 de 9 contra 6 de 6: mesma soma, porcentagem maior no time de dois
  assert.deepEqual(p.resultado.times.vencedores, [1 - maior]);
});

test('times: empate paga os dois times; ninguém acertou, ninguém leva; última rodada dobra', () => {
  const p = partidaTimes({ depois: false });
  p.avancar();
  for (let k = 0; k < 3; k += 1) { jogar(p, ['a', 'b', 'c', 'd']); p.avancar(); }
  const antes = p.jogador('a').pontos;
  p.revelarTimes();
  assert.equal(p.resultado.times.empate, true);
  assert.equal(p.jogador('a').pontos, antes + 1000);

  const z = partidaTimes();
  z.avancar();
  for (let k = 0; k < 3; k += 1) { jogar(z, []); z.avancar(); }
  z.avancar(); // pular a revelação também resolve
  assert.equal(z.fase, 'fimRodada');
  assert.ok(['a', 'b', 'c', 'd'].every((id) => z.jogador(id).pontos === 0));
});

test('times: quem não responde conta como erro; quem caiu não conta e só leva o bônus se voltar', () => {
  const p = partidaTimes();
  const [azul, laranja] = p.times.ids;
  p.avancar();
  jogar(p, azul, { calados: [laranja[0]] });
  assert.deepEqual(p.resultado.times.pergunta[1], { acertos: 0, possiveis: 2 });
  p.avancar();
  p.desconectar(azul[1]);
  jogar(p, azul);
  assert.deepEqual(p.resultado.times.pergunta[0], { acertos: 1, possiveis: 1 });
  p.avancar();
  p.entrar(azul[1], 'x'); // voltou com o mesmo celular: continua no time
  jogar(p, azul);
  assert.deepEqual(p.resultado.times.pergunta[0], { acertos: 2, possiveis: 2 });
  p.desconectar(azul[1]);
  p.avancar();
  const antes = azul.map((id) => p.jogador(id).pontos);
  p.revelarTimes();
  assert.deepEqual(azul.map((id) => p.jogador(id).pontos), [antes[0] + 500, antes[1]]);
});

test('times: um time inteiro caiu, a disputa acaba sem bônus; com menos de 4 a rodada é pulada', () => {
  const p = partidaTimes();
  const [azul, laranja] = p.times.ids;
  p.avancar();
  jogar(p, azul);
  laranja.forEach((id) => p.desconectar(id));
  p.avancar();
  assert.equal(p.fase, 'timesResultado');
  const antes = p.jogador(azul[0]).pontos;
  p.revelarTimes();
  assert.equal(p.resultado.times.vazio, true);
  assert.equal(p.jogador(azul[0]).pontos, antes);
  p.avancar();
  assert.equal(p.fase, 'fimRodada');

  const q = new Partida({ banco, rng: criarRng(1), historico: new Set() });
  ['a', 'b', 'c', 'd'].forEach((x) => q.entrar(x, x));
  q.configurar('a', { rodadas: [{ tipo: 'times', perguntas: 3 }], categorias: ['gerais'] });
  q.iniciar('a');
  q.desconectar('d');
  q.avancar();
  assert.equal(q.fase, 'fimRodada');
});

test('times: quem chega no meio espera a próxima rodada', () => {
  const p = partidaTimes();
  p.avancar();
  p.entrar('z', 'Zeca');
  assert.ok(!p.participantes().includes('z'));
  assert.equal(vistaCelular(p, 'z').times.minha, -1);
  jogar(p, ['a']);
  p.avancar(); jogar(p, ['a']); p.avancar(); jogar(p, ['a']); p.avancar(); p.avancar();
  p.avancar();
  assert.equal(p.jogador('z').ativo, true);
  assert.equal(p.times, null);
});

test('times: a vista leva o placar de antes e o novo, e o espelho do computador reconstrói os times', () => {
  const p = partidaTimes();
  const [azul] = p.times.ids;
  p.avancar();
  jogar(p, azul);
  const v = vistaCelular(p, azul[0]).times;
  assert.equal(v.minha, 0);
  assert.equal(v.times[0].antes.possiveis, 0);
  assert.equal(v.times[0].placar.texto, '100%');
  assert.equal(v.times[0].pergunta.acertos, 2);
  assert.equal(v.times[0].membros.filter((x) => x.eu).length, 1);
  const o = desempacotar(JSON.parse(JSON.stringify(retratoPartida(p))));
  assert.deepEqual(o.times.ids, p.times.ids);
});
