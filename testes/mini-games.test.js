import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { temaDe } from '../site/js/core/conteudo.js';
import { PONTOS } from '../site/js/core/pontuacao.js';
import { sortearMiniGames, MINI_MULTIPLA } from '../site/js/core/selecao.js';

const TEMAS_BANCO = ['gerais', 'brasil', 'musica'];

function banco() {
  const b = [];
  for (const cat of TEMAS_BANCO) {
    for (let i = 1; i <= 12; i += 1) {
      // a certa é sempre a C (2)
      b.push({ id: `mc-${cat}-${i}`, tipo: 'multipla', categoria: cat, dificuldade: 'facil', pergunta: `P ${cat} ${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2 });
    }
  }
  for (let i = 1; i <= 6; i += 1) b.push({ id: `vf-gerais-${i}`, tipo: 'vf', categoria: 'gerais', dificuldade: 'facil', afirmacao: `F ${i}`, verdadeiro: true });
  b.push({ id: 'em-1', tipo: 'emoji', categoria: 'gerais', dificuldade: 'facil', emojis: '🦁👑', resposta: 'O Rei Leão', dica: 'Filme' });
  return b;
}

/** Partida com mini-game marcado na 1ª pergunta (tirando os sorteados). */
function comMini(marca, nomes = ['a', 'b', 'c', 'd'], rodadas = [{ tipo: 'multipla', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }], pontos = null) {
  const p = new Partida({ banco: banco(), rng: criarRng(5), historico: new Set() });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas, tempo: 'normal', categorias: TEMAS_BANCO });
  assert.ok(p.iniciar('a').ok);
  for (const r of p.rodadas) for (const q of r.perguntas) for (const m of [...MINI_MULTIPLA, 'ouro']) delete q[m];
  for (const r of p.rodadas) delete r.relampagoDepois;
  if (pontos) for (const [n, v] of Object.entries(pontos)) p.jogador(n).pontos = v;
  if (marca) p.rodadas[0].perguntas[0][marca] = true;
  p.avancar();
  return p;
}

test('sorteio: só em rodada de múltipla, nunca na 1ª pergunta, no máximo metade da rodada', () => {
  for (let s = 1; s <= 40; s += 1) {
    const rodadas = [
      { tipo: 'multipla', perguntas: Array.from({ length: 6 }, (_, i) => ({ id: `m${i}`, tipo: 'multipla', dificuldade: 'facil', pergunta: 'Curta?', alternativas: ['a', 'b', 'c', 'd'], correta: 0 })) },
      { tipo: 'campainha', perguntas: Array.from({ length: 3 }, (_, i) => ({ id: `c${i}`, tipo: 'multipla', alternativas: ['a', 'b', 'c', 'd'], correta: 0 })) },
      { tipo: 'vf', perguntas: Array.from({ length: 8 }, (_, i) => ({ id: `v${i}`, tipo: 'vf' })) },
    ];
    sortearMiniGames(rodadas, criarRng(s), true, 4);
    const marcadas = rodadas[0].perguntas.filter((q) => MINI_MULTIPLA.some((m) => q[m]));
    assert.ok(marcadas.length <= 3, 'no máximo metade');
    assert.ok(!MINI_MULTIPLA.some((m) => rodadas[0].perguntas[0][m]), 'nunca a primeira');
    assert.ok(marcadas.every((q) => MINI_MULTIPLA.filter((m) => q[m]).length === 1), 'um por pergunta');
    assert.ok(!rodadas[1].perguntas.some((q) => MINI_MULTIPLA.some((m) => q[m])), 'só na Múltipla escolha');
    const ouro = rodadas[2].perguntas.findIndex((q) => q.ouro);
    assert.ok(ouro >= 3, 'Frase de Ouro depois da 3ª');
  }
});

test('Alternativas Sumindo: some uma errada a cada 4 s; vale 500/250/100', () => {
  const p = comMini('sumindo');
  p.abrirRespostas(0);
  assert.deepEqual(p.sumidas(3999), []);
  assert.equal(p.sumidas(4000).length, 1);
  assert.equal(p.sumidas(20000).length, 2, 'sobram sempre 2');
  assert.ok(!p.sumidas(20000).includes(2), 'a certa nunca some');
  const sumiu = p.sumidas(4000)[0];
  assert.equal(p.responder('a', sumiu, 4100).erro, 'sumiu');
  p.responder('a', 2, 1000); // 4 opções
  p.responder('b', 2, 5000); // 3 opções
  p.responder('c', 2, 9000); // 2 opções
  p.responder('d', [0, 1, 3].find((i) => !p.sumidas(9500).includes(i)), 9500);
  const r = p.resultado.porJogador;
  assert.deepEqual([r.a.pontos, r.b.pontos, r.c.pontos, r.d.pontos], [500, 250, 100, 0]);
  assert.deepEqual(vistaCelular(p, 'a', 9600).pergunta.mini.tipo, 'sumindo');
});

test('Pergunta Relâmpago: 5 s e 750 fixo', () => {
  const p = comMini('relampago');
  p.abrirRespostas(0);
  assert.equal(p.prazo, 5000);
  p.responder('a', 2, 4000);
  p.tique(5001);
  assert.equal(p.resultado.porJogador.a.pontos, PONTOS.relampago);
});

test('Às Cegas: primeiro só as alternativas, depois a pergunta com botões sem texto', () => {
  const p = comMini('cegas', ['a', 'b']);
  let c = vistaCelular(p, 'a', 0).pergunta;
  assert.equal(c.texto, null);
  assert.deepEqual(c.alternativas, ['a', 'b', 'c', 'd']);
  p.mostrarPerguntaCegas();
  c = vistaCelular(p, 'a', 0).pergunta;
  assert.ok(c.texto);
  assert.deepEqual(c.alternativas, ['', '', '', '']);
});

test('Todos ou Ninguém: equipes com número par; a equipe que acerta inteira leva +500 cada', () => {
  assert.equal(comMini('equipes', ['a', 'b', 'c']).mini, null, 'número ímpar: não tem');
  const p = comMini('equipes');
  const [e1, e2] = p.mini.equipes;
  assert.equal(e1.length, 2);
  p.abrirRespostas(0);
  for (const id of e1) p.responder(id, 2, 1000);
  p.responder(e2[0], 2, 1000);
  p.responder(e2[1], 0, 1000);
  const r = p.resultado;
  assert.deepEqual(r.mini.equipes.map((e) => e.acertou), [true, false]);
  assert.equal(r.porJogador[e1[0]].bonus, PONTOS.equipe);
  assert.equal(r.porJogador[e2[0]].bonus ?? 0, 0);
});

test('Derruba o Líder: líder erra, quem acertou leva +250; acerta, ele leva', () => {
  let p = comMini('derruba', ['a', 'b', 'c'], undefined, { a: 1000, b: 500, c: 0 });
  assert.equal(p.mini.lider, 'a');
  p.abrirRespostas(0);
  p.responder('a', 0, 100); p.responder('b', 2, 100); p.responder('c', 2, 100);
  assert.equal(p.resultado.porJogador.b.bonus, PONTOS.derruba);
  assert.equal(p.resultado.porJogador.a.bonus ?? 0, 0);
  p = comMini('derruba', ['a', 'b', 'c'], undefined, { a: 1000, b: 500, c: 0 });
  p.abrirRespostas(0);
  p.responder('a', 2, 100); p.responder('b', 2, 100); p.responder('c', 0, 100);
  assert.equal(p.resultado.porJogador.a.bonus, PONTOS.derruba);
  assert.equal(p.resultado.porJogador.b.bonus ?? 0, 0);
  assert.equal(comMini('derruba', ['a', 'b'], undefined, { a: 500, b: 500 }).mini, null, 'empate no topo: sem alvo');
});

test('Escudo: o primeiro acerto ganha; a próxima perda (Campainha) não tira pontos', () => {
  const p = comMini('escudo', ['a', 'b'], [{ tipo: 'multipla', perguntas: 1 }, { tipo: 'campainha', perguntas: 1 }]);
  p.abrirRespostas(0);
  p.responder('b', 2, 100); p.responder('a', 2, 200);
  assert.equal(p.resultado.mini.ganhou, 'b');
  assert.equal(p.jogador('b').escudo, true);
  assert.equal(vistaCelular(p, 'b', 300).escudo, true);
  const antes = p.jogador('b').pontos;
  for (let i = 0; i < 12 && !(p.fase === 'lendo' && p.modo === 'campainha'); i += 1) {
    if (p.fase === 'lendo' && p.modo === 'multipla') { p.abrirRespostas(500); p.responder('a', 0, 600); p.responder('b', 0, 600); } else p.avancar();
  }
  assert.equal(p.modo, 'campainha');
  p.abrirRespostas(1000);
  assert.ok(p.apertar('b', 1100).ok);
  p.responder('b', 0, 1200);
  assert.equal(p.jogador('b').pontos, antes, 'o escudo segurou o −250');
  assert.equal(p.jogador('b').escudo, false, 'escudo gasto');
});

test('Duelo Surpresa: só os dois respondem; 500 para o vencedor e 500 para quem palpitou nele', () => {
  const p = comMini('dueloSurpresa');
  const [x, y] = p.mini.ids;
  const fora = ['a', 'b', 'c', 'd'].filter((i) => i !== x && i !== y);
  assert.deepEqual(p.participantes(), [x, y]);
  assert.ok(p.palpitar(fora[0], 0).ok);
  assert.ok(p.palpitar(fora[1], 1).ok);
  assert.equal(p.palpitar(x, 0).erro, 'nao-participa');
  assert.equal(vistaCelular(p, fora[0], 0).pergunta.mini.meuPalpite, 0);
  p.abrirRespostas(0);
  p.responder(x, 2, 100);
  p.responder(y, 2, 300);
  const r = p.resultado.porJogador;
  assert.equal(r[x].pontos, PONTOS.dueloSurpresa);
  assert.equal(r[y].pontos, 0);
  assert.equal(r[fora[0]].pontos, PONTOS.palpiteDuelo);
  assert.equal(r[fora[1]].pontos, 0);
  assert.equal(vistaCelular(p, fora[0], 400).resultado.palpiteiro, true);
});

test('Coringa do Lanterna: o último colocado escolhe o tema da próxima pergunta', () => {
  const p = comMini(null, ['a', 'b', 'c'], undefined, { a: 900, b: 500, c: 100 });
  p.rodadas[0].perguntas[1].coringa = true;
  p.abrirRespostas(0);
  for (const id of ['a', 'b', 'c']) p.responder(id, 0, 100);
  p.avancar(); // revelando -> coringa
  assert.equal(p.fase, 'coringa');
  assert.equal(p.coringa.quem, 'c');
  assert.equal(vistaCelular(p, 'a', 0).coringa.temas, null, 'só quem está em último vê os temas');
  assert.equal(p.escolherTema('a', 0).erro, 'nao-e-sua-vez');
  const tema = p.coringa.temas[1];
  assert.ok(p.escolherTema('c', 1).ok);
  p.avancar();
  assert.equal(p.fase, 'lendo');
  assert.equal(p.pergunta.coringaDe.tema, tema);
  assert.equal(temaDe(p.pergunta.categoria), tema, 'a pergunta é do tema escolhido');
  assert.equal(p.mini.tipo, 'coringa');
});

test('Frase de Ouro: vale 500 fixos, sem depender da sequência', () => {
  assert.equal(PONTOS.ouro, 500);
  const p = comMini(null, ['a'], [{ tipo: 'vf', perguntas: 5 }]);
  p.pergunta.ouro = true;
  p.abrirRespostas(0);
  p.responder('a', true, 100);
  assert.equal(p.resultado.porJogador.a.pontos, PONTOS.ouro * 2, 'última rodada: dobra também');
});

test('Emoji Relâmpago: o primeiro acerto encerra e leva 500', () => {
  const p = comMini(null, ['a', 'b'], [{ tipo: 'emoji', perguntas: 1 }]);
  p.pergunta.primeiroLeva = true;
  p.abrirRespostas(0);
  assert.equal(p.responder('b', 'o rei leao', 1000).fechou, true);
  assert.equal(p.resultado.porJogador.b.pontos, PONTOS.emojiRelampago * 2);
  assert.equal(p.resultado.porJogador.a.pontos, 0);
});

test('Quem acertar primeiro leva: quem não teve tempo de responder mantém os acertos seguidos', () => {
  const p = comMini('primeiroLeva');
  for (const id of ['a', 'b', 'c', 'd']) p.jogador(id).sequencia = 4;
  p.abrirRespostas(0);
  p.responder('a', 0, 100); // errou
  assert.equal(p.responder('b', 2, 200).fechou, true); // acertou primeiro: fecha para todos
  assert.deepEqual(['a', 'b', 'c', 'd'].map((id) => p.jogador(id).sequencia), [0, 5, 4, 4]);
  // ninguém acertou até o fim do tempo: aí, sim, todos perdem a sequência
  const q = comMini('primeiroLeva');
  for (const id of ['a', 'b', 'c', 'd']) q.jogador(id).sequencia = 4;
  q.abrirRespostas(0);
  q.responder('a', 0, 100);
  q.fecharRespostas(20000);
  assert.deepEqual(['a', 'b', 'c', 'd'].map((id) => q.jogador(id).sequencia), [0, 0, 0, 0]);
});

/** Pula as perguntas de múltipla (sem ninguém pontuar) até a rodada de `tipo`. */
function ateARodada(p, tipo) {
  for (let i = 0; i < 20 && !(p.fase === 'lendo' && p.modo === tipo) && p.fase !== 'apostando'; i += 1) {
    if (p.fase === 'lendo') { p.abrirRespostas(500); p.fecharRespostas(600); } else p.avancar();
  }
  assert.equal(p.modo, tipo);
}

test('Escudo: não se gasta com quem está zerado e não tem o que perder', () => {
  const p = comMini(null, ['a', 'b'], [{ tipo: 'multipla', perguntas: 1 }, { tipo: 'campainha', perguntas: 2 }]);
  p.jogador('b').escudo = true;
  ateARodada(p, 'campainha');
  p.abrirRespostas(1000);
  assert.ok(p.apertar('b', 1100).ok);
  p.responder('b', 0, 1200);
  assert.equal(p.jogador('b').pontos, 0);
  assert.equal(p.jogador('b').escudo, true, 'estava com zero: o escudo fica para quando fizer falta');
  assert.equal(p.resultado.porJogador.b.escudo, false);
});

test('Escudo: quando segura uma perda, o celular fica sabendo', () => {
  const p = comMini(null, ['a', 'b'], [{ tipo: 'multipla', perguntas: 1 }, { tipo: 'campainha', perguntas: 2 }], { b: 1000 });
  p.jogador('b').escudo = true;
  ateARodada(p, 'campainha');
  p.abrirRespostas(1000);
  p.apertar('b', 1100);
  p.responder('b', 0, 1200);
  assert.equal(p.jogador('b').pontos, 1000);
  assert.equal(vistaCelular(p, 'b', 1300).resultado.escudo, true);
  assert.equal(vistaCelular(p, 'a', 1300).resultado.escudo, false);
});

test('Escudo: o ladrão que ataca quem tem escudo sai de mãos vazias, e a tela diz por quê', () => {
  const p = comMini(null, ['a', 'b'], [{ tipo: 'multipla', perguntas: 1 }, { tipo: 'ladrao', perguntas: 2 }], { b: 1000 });
  p.jogador('b').escudo = true;
  ateARodada(p, 'ladrao');
  p.abrirRespostas(1000);
  p.responder('a', 2, 1100);
  p.responder('b', 0, 1200);
  p.avancar();
  assert.equal(p.fase, 'roubando');
  p.abrirRoubo(2000);
  assert.ok(p.roubar('a', 0).ok);
  assert.equal(p.jogador('b').pontos, 1000);
  const r = vistaCelular(p, 'b', 2100).roubo;
  assert.deepEqual([r.escudo, r.souVitima, r.valor], [true, true, 0]);
});
