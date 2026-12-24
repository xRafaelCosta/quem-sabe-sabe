// Mão na Campainha, Antes ou Depois, Último de Pé e Ladrão de Pontos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { montarRodadas, paresAntesDepois } from '../site/js/core/selecao.js';
import { textoValor, textoAnos } from '../site/js/core/leitura.js';

const DIFS = ['facil', 'media', 'dificil'];

function banco() {
  const b = [];
  for (let i = 1; i <= 40; i += 1) {
    const n = String(i).padStart(3, '0');
    // a resposta certa é sempre a C (2): facilita escrever quem acerta e quem erra
    b.push({ id: `mc-gerais-${n}`, tipo: 'multipla', categoria: 'gerais', dificuldade: DIFS[i % 3], pergunta: `P ${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2 });
  }
  for (let i = 1; i <= 8; i += 1) {
    b.push({
      id: `or-gerais-${i}`, tipo: 'ordenar', categoria: 'gerais', dificuldade: 'media', enunciado: 'Do mais antigo para o mais recente.',
      itens: [`Coisa ${i}a`, `Coisa ${i}b`, `Coisa ${i}c`, `Coisa ${i}d`], valores: ['1500', '1800', '1900', '1903'],
    });
  }
  b.push({
    id: 'or-gerais-tamanho', tipo: 'ordenar', categoria: 'gerais', dificuldade: 'media', enunciado: 'Do menor para o maior.',
    itens: ['x', 'y', 'z', 'w'], valores: ['1', '2', '3', '4'],
  });
  return b;
}

function partidaCom(rodadas, nomes = ['a', 'b', 'c']) {
  const p = new Partida({ banco: banco(), rng: criarRng(11), historico: new Set() });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas, tempo: 'normal', categorias: ['gerais'], miniGames: false });
  assert.ok(p.iniciar('a').ok);
  p.avancar(); // abertura -> 1ª pergunta
  return p;
}

// ------------------------------------------------------------ Mão na Campainha

test('Campainha: só o primeiro que aperta responde; ninguém mais aperta; acertou, 750 e fecha', () => {
  const p = partidaCom([{ tipo: 'campainha', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  p.abrirRespostas(1000);
  assert.equal(p.responder('a', 2, 1100).erro, 'nao-e-sua-vez', 'sem apertar, não responde');
  assert.equal(p.apertar('b', 1200).vez, true);
  assert.equal(p.apertar('a', 1300).erro, 'ja-apertaram', 'depois do primeiro, ninguém aperta');
  assert.equal(p.campainha.vez, 'b');
  assert.equal(vistaCelular(p, 'b', 1300).campainha.minhaVez, true);
  assert.equal(vistaCelular(p, 'c', 1300).campainha.podeApertar, false);
  assert.equal(p.responder('a', 2, 1400).erro, 'nao-e-sua-vez');
  assert.equal(p.responder('b', 2, 1500).fechou, true);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.porJogador.b.pontos, 500);
  assert.equal(p.resultado.porJogador.a.pontos, 0);
  assert.equal(p.resultado.campainha.vencedor, 'b');
});

test('Campainha: quem apertou e errou perde 250 e a pergunta acaba na hora', () => {
  const p = partidaCom([{ tipo: 'campainha', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  p.jogador('a').pontos = 1000;
  p.abrirRespostas(1000);
  p.apertar('a', 1100);
  assert.equal(p.responder('a', 0, 1300).fechou, true);
  assert.equal(p.fase, 'revelando', 'errou: acabou, ninguém mais tenta');
  const r = p.resultado.porJogador;
  assert.equal(r.a.pontos, -250);
  assert.equal(r.b.pontos, 0);
  assert.equal(p.jogador('a').pontos, 750);
  assert.equal(p.resultado.campainha.vencedor, null);
});

test('Campainha: quem apertou e errou fica de castigo só na próxima pergunta da campainha', () => {
  const p = partidaCom([{ tipo: 'campainha', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  p.abrirRespostas(1000);
  p.apertar('a', 1100);
  p.responder('a', (p.pergunta.correta + 1) % 4, 1300);
  p.avancar();
  if (p.fase !== 'lendo') p.avancar();
  assert.deepEqual(p.campainha.castigo, ['a']);
  p.abrirRespostas(5000);
  assert.equal(vistaCelular(p, 'a', 5100).campainha.castigo, true);
  assert.equal(vistaCelular(p, 'a', 5100).campainha.podeApertar, false);
  assert.equal(p.apertar('a', 5100).erro, 'castigo');
  assert.ok(p.apertar('b', 5200).ok, 'os outros apertam normalmente');
  p.responder('b', p.pergunta.correta, 5300);
  p.avancar();
  if (p.fase !== 'lendo') p.avancar();
  assert.deepEqual(p.campainha.castigo, [], 'o castigo vale uma pergunta só');
  p.abrirRespostas(9000);
  assert.ok(p.apertar('a', 9100).ok);
});

test('Campainha: erro com zero pontos não fica negativo; quem apertou e demorou conta como erro', () => {
  const p = partidaCom([{ tipo: 'campainha', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  p.jogador('a').pontos = 500;
  p.abrirRespostas(0);
  p.apertar('a', 100);
  p.tique(100 + 8001);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.porJogador.a.pontos, -250);
  assert.equal(p.resultado.porJogador.a.respondeu, false);
  p.avancar();
  if (p.fase !== 'lendo') p.avancar();
  p.abrirRespostas(50000);
  p.apertar('b', 50100);
  p.responder('b', 0, 50200);
  assert.equal(p.resultado.porJogador.b.pontos, 0, 'quem tem zero não perde');
});

test('Campainha: ninguém apertou no tempo, fecha sem pontos', () => {
  const p = partidaCom([{ tipo: 'campainha', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  p.abrirRespostas(0);
  p.tique(15001);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.campainha.vencedor, null);
  assert.ok(Object.values(p.resultado.porJogador).every((r) => r.pontos === 0));
});

// ------------------------------------------------------------ Antes ou Depois

test('Antes ou Depois: pares só de linha do tempo, com 5 anos ou mais de distância', () => {
  const pares = paresAntesDepois(banco());
  assert.ok(pares.length > 0);
  assert.ok(pares.every((q) => q.origem !== 'or-gerais-tamanho'), 'Ordenar que não é linha do tempo fica de fora');
  assert.ok(pares.every((q) => Math.abs(q.anos[1] - q.anos[0]) >= 5), '1900 x 1903 fica de fora');
  assert.equal(pares.length, 8 * 5);
});

test('Antes ou Depois: a mesma linha do tempo só volta depois que todas saíram', () => {
  const b = banco();
  const historico = new Set();
  const origem = (id) => /^ad-(.+)-\d\d$/.exec(id)[1];
  const rodada = (semente) => {
    const config = { categorias: ['gerais'], rodadas: [{ tipo: 'antesdepois', perguntas: 4 }], miniGames: false };
    const { usadas } = montarRodadas(config, b, historico, criarRng(semente), 4);
    const origens = usadas.filter((id) => id.startsWith('ad-')).map(origem);
    usadas.forEach((id) => { historico.delete(id); historico.add(id); });
    return origens;
  };
  for (let semente = 1; semente <= 20; semente += 1) {
    historico.clear();
    const primeira = rodada(semente);
    const segunda = rodada(semente + 100);
    assert.equal(new Set([...primeira, ...segunda]).size, 8, 'as 8 linhas do tempo saem antes de repetir');
    const terceira = rodada(semente + 200);
    assert.ok(terceira.filter((o) => primeira.includes(o)).length >= 3, 'depois voltam as que saíram há mais tempo');
  }
});

test('Antes ou Depois: relâmpago com sequência multiplicando, como o V ou F', () => {
  const p = partidaCom([{ tipo: 'antesdepois', perguntas: 6 }, { tipo: 'multipla', perguntas: 2 }]);
  const q = p.pergunta;
  assert.equal(q.tipo, 'antesdepois');
  assert.equal(q.anos[q.correta], Math.min(...q.anos), 'a certa é a que veio primeiro');
  assert.deepEqual(vistaCelular(p, 'a', 0).pergunta.opcoes, q.opcoes);
  const seq = [];
  for (let i = 0; i < 3; i += 1) {
    p.abrirRespostas(1000);
    const c = p.pergunta.correta;
    p.responder('a', c, 1100);
    p.responder('b', 1 - c, 1100);
    p.responder('c', 7, 1100); // inválido: não conta
    p.fecharRespostas(1200);
    seq.push(p.resultado.porJogador.a.pontos);
    assert.equal(p.resultado.porJogador.b.pontos, 0);
    assert.equal(textoValor(p.pergunta, c), p.pergunta.opcoes[c]);
    assert.match(textoAnos(p.pergunta), /: \d{4} · /);
    p.avancar();
  }
  assert.deepEqual(seq, [50, 100, 250]);
});

test('V ou F e Antes ou Depois: a sequência de acertos recomeça a cada rodada', () => {
  const p = partidaCom([{ tipo: 'antesdepois', perguntas: 5 }, { tipo: 'antesdepois', perguntas: 5 }, { tipo: 'multipla', perguntas: 2 }], ['a']);
  const ganhos = { 0: [], 1: [] };
  let t = 0;
  for (let i = 0; i < 40 && p.rodadaIdx < 2; i += 1) {
    if (p.fase !== 'lendo') { assert.notEqual(p.avancar(), false, p.fase); continue; }
    p.abrirRespostas(t);
    p.responder('a', p.pergunta.correta, t + 100);
    ganhos[p.rodadaIdx].push(p.resultado.porJogador.a.pontos);
    t += 10000;
  }
  assert.deepEqual(ganhos[0], [50, 100, 250, 250, 250]);
  assert.deepEqual(ganhos[1], [50, 100, 250, 250, 250], 'a rodada seguinte começa do 50');
});

// ------------------------------------------------------------ Último de Pé

test('Último de Pé: perguntas do fácil ao difícil; quem erra sai; o último leva +500', () => {
  const p = partidaCom([{ tipo: 'ultimo', perguntas: 6 }, { tipo: 'multipla', perguntas: 2 }]);
  const ordem = p.rodada.perguntas.map((q) => q.dificuldade);
  assert.deepEqual(ordem, ordem.slice().sort((a, b) => DIFS.indexOf(a) - DIFS.indexOf(b)));
  assert.deepEqual(p.participantes(), ['a', 'b', 'c']);
  // 1ª: todos erram -> ninguém sai
  p.abrirRespostas(0);
  ['a', 'b', 'c'].forEach((id) => p.responder(id, 0, 10));
  assert.equal(p.resultado.ultimo.todosErraram, true);
  assert.deepEqual(p.resultado.ultimo.eliminados, []);
  p.avancar();
  // 2ª: c erra e sai
  p.abrirRespostas(0);
  p.responder('a', 2, 10);
  p.responder('b', 2, 10);
  p.responder('c', 1, 10);
  assert.deepEqual(p.resultado.ultimo.eliminados, ['c']);
  assert.equal(p.resultado.porJogador.a.pontos, 250);
  assert.equal(vistaCelular(p, 'c', 20).resultado.eliminado, true);
  p.avancar();
  assert.deepEqual(p.participantes(), ['a', 'b'], 'quem saiu não responde mais');
  assert.equal(vistaCelular(p, 'c', 20).pergunta.participa, false);
  // 3ª: b não responde -> a é o último de pé
  p.abrirRespostas(0);
  p.responder('a', 2, 10);
  p.fecharRespostas(20);
  assert.equal(p.resultado.ultimo.fim, true);
  assert.deepEqual(p.resultado.ultimo.campeoes, ['a']);
  assert.equal(p.resultado.porJogador.a.pontos, 750, '250 da pergunta + 500 de último de pé');
  assert.equal(p.ultimaDaRodada, true, 'a rodada acaba antes das 6 perguntas');
  p.avancar();
  assert.equal(p.fase, 'fimRodada');
  p.avancar();
  assert.equal(p.vivos, null);
  assert.equal(p.participantes().length, 3, 'na rodada seguinte todos voltam');
});

// ------------------------------------------------------------ Ladrão de Pontos

test('Ladrão: quem acertou mais rápido rouba 250 de quem escolher', () => {
  const p = partidaCom([{ tipo: 'ladrao', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  p.jogador('c').pontos = 1000;
  p.abrirRespostas(0);
  p.responder('b', 2, 500);
  p.responder('a', 2, 900);
  p.responder('c', 0, 950);
  const rb = p.resultado.roubo;
  assert.equal(rb.ladrao, 'b', 'o mais rápido');
  assert.deepEqual(rb.alvos, ['a', 'c'], 'só quem tem pontos');
  p.avancar();
  assert.equal(p.fase, 'roubando');
  p.abrirRoubo(1000);
  const vb = vistaCelular(p, 'b', 1000);
  assert.equal(vb.roubo.souLadrao, true);
  assert.equal(vb.roubo.alvos.length, 2);
  assert.equal(vistaCelular(p, 'a', 1000).roubo.alvos, null, 'só o ladrão vê os alvos');
  assert.equal(p.roubar('a', 1).erro, 'nao-e-sua-vez');
  const antes = p.jogador('b').pontos;
  assert.ok(p.roubar('b', 1).ok);
  assert.equal(p.jogador('c').pontos, 750);
  assert.equal(p.jogador('b').pontos, antes + 250);
  assert.equal(vistaCelular(p, 'c', 1100).roubo.souVitima, true);
  p.avancar();
  assert.equal(p.fase, 'lendo', 'segue para a próxima pergunta');
});

test('Ladrão: tempo esgotado rouba do líder; ninguém é roubado duas vezes seguidas', () => {
  const p = partidaCom([{ tipo: 'ladrao', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  p.jogador('a').pontos = 200;
  p.jogador('c').pontos = 5000;
  p.abrirRespostas(0);
  p.responder('b', 2, 100);
  p.fecharRespostas(200);
  p.avancar();
  p.abrirRoubo(1000);
  p.tique(1000 + 12001);
  assert.equal(p.resultado.roubo.vitima, 'c');
  assert.equal(p.resultado.roubo.automatico, true);
  p.avancar();
  // 2ª pergunta: b de novo é o ladrão; c não pode ser roubado outra vez
  p.abrirRespostas(0);
  p.responder('b', 2, 100);
  p.fecharRespostas(200);
  assert.deepEqual(p.resultado.roubo.alvos, ['a']);
});

test('Ladrão: ninguém acertou ou ninguém tem pontos, não tem roubo', () => {
  const p = partidaCom([{ tipo: 'ladrao', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  p.abrirRespostas(0);
  p.responder('a', 2, 100);
  p.fecharRespostas(200);
  assert.equal(p.resultado.roubo, null, 'b e c têm zero');
  p.avancar();
  assert.equal(p.fase, 'lendo');
});

test('Diretor pula o roubo: o jogo escolhe sozinho', () => {
  const p = partidaCom([{ tipo: 'ladrao', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  p.jogador('c').pontos = 900;
  p.abrirRespostas(0);
  p.responder('b', 2, 100);
  p.fecharRespostas(200);
  p.avancar();
  assert.ok(p.pular('a', 300).ok);
  assert.equal(p.resultado.roubo.vitima, 'c');
  assert.equal(p.fase, 'roubando');
  p.pular('a', 400);
  assert.equal(p.fase, 'lendo');
});

// ------------------------------------------------------------ partidas prontas sorteadas

test('Partidas prontas: quadros sorteados, sem repetir, e a Aposta nunca fecha a partida', async () => {
  const { sortearRodadas, configDoPacote, limitesQtd, PACOTES } = await import('../site/js/core/config.js');
  const { RODADAS } = await import('../site/js/core/conteudo.js');
  const vistos = new Set();
  for (let s = 1; s <= 200; s += 1) {
    const rng = criarRng(s);
    for (const pacote of Object.keys(PACOTES)) {
      const rs = sortearRodadas(pacote, rng);
      assert.equal(rs.length, PACOTES[pacote].qtdRodadas);
      assert.equal(new Set(rs.map((r) => r.tipo)).size, rs.length, 'sem quadro repetido');
      assert.notEqual(rs.at(-1).tipo, 'aposta');
      for (const r of rs) {
        const { min, max } = limitesQtd(r.tipo);
        assert.ok(r.perguntas >= min && r.perguntas <= max, `${r.tipo}: ${r.perguntas}`);
        vistos.add(r.tipo);
      }
    }
  }
  assert.equal(vistos.size, Object.keys(RODADAS).length, 'todo quadro aparece em algum sorteio');
  const a = configDoPacote('normal', criarRng(1)).rodadas.map((r) => r.tipo).join();
  const b = configDoPacote('normal', criarRng(2)).rodadas.map((r) => r.tipo).join();
  assert.notEqual(a, b, 'cada escolha sorteia de novo');
});

// ------------------------------------------------------------ Mini-game: quem acertar primeiro leva

test('Quem acertar primeiro leva: o primeiro acerto encerra e só ele pontua', () => {
  const p = partidaCom([{ tipo: 'multipla', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  p.pergunta.primeiroLeva = true;
  assert.equal(vistaCelular(p, 'a', 0).pergunta?.primeiroLeva ?? true, true);
  p.abrirRespostas(0);
  assert.equal(p.responder('c', (p.pergunta.correta + 1) % 4, 100).fechou, false, 'errar não encerra');
  assert.equal(p.responder('b', p.pergunta.correta, 200).fechou, true, 'o primeiro acerto encerra');
  assert.equal(p.fase, 'revelando');
  const r = p.resultado.porJogador;
  assert.equal(r.b.pontos, 500);
  assert.equal(r.a.pontos, 0);
  assert.equal(r.c.pontos, 0);
  assert.equal(p.resultado.primeiroLeva.vencedor, 'b');
  assert.equal(vistaCelular(p, 'b', 300).resultado.primeiroLeva.souEu, true);
});

test('Quem acertar primeiro leva: sai em cerca de metade das partidas, numa múltipla que não é a primeira', async () => {
  const { sortearMiniGames } = await import('../site/js/core/selecao.js');
  const rng = criarRng(3);
  let com = 0;
  for (let i = 0; i < 400; i += 1) {
    const rodadas = [{ tipo: 'multipla', perguntas: [1, 2, 3].map((k) => ({ tipo: 'multipla', id: k })) }, { tipo: 'vf', perguntas: [{ tipo: 'vf' }] }];
    sortearMiniGames(rodadas, rng);
    const marcadas = rodadas.flatMap((r) => r.perguntas).filter((q) => q.primeiroLeva);
    assert.ok(marcadas.length <= 1);
    if (marcadas.length) { com += 1; assert.notEqual(marcadas[0].id, 1, 'nunca a primeira da rodada'); assert.equal(marcadas[0].tipo, 'multipla'); }
  }
  assert.ok(com > 160 && com < 240, `saiu em ${com} de 400`);
});

// ------------------------------------------------------------ Vem pro X1

/** Partida que começa no X1, com pontos já dados para definir a ordem (d > b > a > c > e). */
function partidaX1(nomes = ['a', 'b', 'c', 'd', 'e'], dobro = false) {
  const rodadas = dobro ? [{ tipo: 'x1', perguntas: 1 }] : [{ tipo: 'x1', perguntas: 1 }, { tipo: 'multipla', perguntas: 2 }];
  const p = new Partida({ banco: banco(), rng: criarRng(11), historico: new Set() });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas, tempo: 'normal', categorias: ['gerais'], miniGames: false });
  assert.ok(p.iniciar('a').ok);
  const pts = { d: 900, b: 700, a: 500, c: 300, e: 100 };
  for (const n of nomes) p.jogador(n).pontos = pts[n] ?? 0;
  p.avancar(); // abertura -> primeiro desafio
  return p;
}

/** Responde a pergunta do duelo: `quem` acerta primeiro (o outro erra depois), ou ninguém. */
function pontoPara(p, quem, t) {
  p.abrirRespostas(t);
  const [x, y] = p.participantes();
  if (quem) p.responder(quem, 2, t + 100);
  else { p.responder(x, 0, t + 100); p.responder(y, 1, t + 200); }
  assert.equal(p.fase, 'revelando');
  return p.resultado.x1;
}

test('X1: do líder ao último, cada um chama quem ainda não duelou; melhor de 3 leva 1000', () => {
  const p = partidaX1();
  assert.equal(p.rodada.perguntas.length, 15, '5 jogadores: 2 duelos e a repescagem, até 5 perguntas cada');
  assert.equal(p.fase, 'desafiando');
  assert.equal(p.x1.desafiante, 'd', 'o líder escolhe primeiro');
  assert.deepEqual(p.x1.alvos, ['b', 'a', 'c', 'e']);
  assert.equal(p.desafiar('b', 0).erro, 'nao-e-sua-vez');
  assert.equal(vistaCelular(p, 'd', 0).x1.alvos.length, 4);
  assert.equal(vistaCelular(p, 'b', 0).x1.alvos, null, 'só quem desafia vê a lista');
  assert.ok(p.desafiar('d', 3).ok); // chama o e
  assert.equal(p.x1.escolhido, 'e');
  assert.ok(p.avancar());
  assert.equal(p.fase, 'x1Votando', 'antes do duelo, quem está de fora vota');
  assert.equal(p.avancar(), false, 'não começa antes de fechar os votos');
  assert.ok(p.pular('a', 0).ok);
  assert.ok(p.avancar());
  assert.equal(p.fase, 'lendo');
  assert.deepEqual(p.participantes(), ['d', 'e'], 'só a dupla responde');
  assert.equal(p.responder('a', 2, 0).erro, 'fora-de-hora');
  // 1ª: e acerta primeiro e fecha na hora
  p.abrirRespostas(1000);
  assert.equal(p.responder('a', 2, 1050).erro, 'nao-participa');
  assert.equal(p.responder('e', 2, 1100).fechou, true, 'o primeiro acerto encerra');
  assert.deepEqual(p.resultado.x1.placar, { d: 0, e: 1 });
  assert.equal(p.resultado.porJogador.e.pontos, 0, 'o ponto do duelo não vale pontos no placar');
  p.avancar();
  // 2ª: ninguém acerta; 3ª e 4ª: d acerta
  assert.equal(pontoPara(p, null, 2000).ponto, null);
  p.avancar();
  pontoPara(p, 'd', 3000);
  p.avancar();
  const r = pontoPara(p, 'd', 4000);
  assert.deepEqual(r.placar, { d: 2, e: 1 });
  assert.equal(r.fim, true);
  assert.equal(r.vencedor, 'd');
  assert.equal(p.resultado.porJogador.d.pontos, 500);
  assert.equal(p.jogador('d').pontos, 1400);
  assert.equal(vistaCelular(p, 'd', 4100).resultado.x1.souVencedor, true);
  // próximo desafio: b (o mais bem colocado que sobrou) escolhe entre a e c
  p.avancar();
  assert.equal(p.fase, 'desafiando');
  assert.equal(p.x1.desafiante, 'b');
  assert.deepEqual(p.x1.alvos, ['a', 'c'], 'quem já duelou não pode ser chamado');
  // demorou: o jogo sorteia
  p.abrirDesafio(10000);
  assert.equal(p.tique(10000 + 12001), true);
  assert.ok(['a', 'c'].includes(p.x1.escolhido));
  assert.equal(p.x1.automatico, true);
  p.avancar();
  assert.equal(p.fase, 'x1Votando');
  p.pular('a', 0);
  p.avancar();
  pontoPara(p, 'b', 20000);
  p.avancar();
  pontoPara(p, 'b', 21000);
  assert.equal(p.ultimaDaRodada, false, 'sobrou um: ainda tem a repescagem');
  const perdedorB = p.x1.escolhido;
  p.avancar();
  // número ímpar: quem sobrou (c ou a) escolhe qual dos perdedores enfrenta (e ou o que perdeu pro b)
  assert.equal(p.fase, 'desafiando');
  assert.equal(p.x1.repescagem, true);
  assert.equal(p.x1.desafiante, ['a', 'c'].find((i) => i !== perdedorB));
  assert.deepEqual(p.x1.alvos, ['e', perdedorB], 'só os perdedores podem ser escolhidos');
  assert.equal(p.desafiar('d', 0).erro, 'nao-e-sua-vez');
  assert.ok(p.desafiar(p.x1.desafiante, 1).ok);
  assert.equal(p.x1.escolhido, perdedorB);
  p.avancar();
  assert.equal(p.fase, 'x1Votando');
  p.pular('a', 0);
  p.avancar();
  const sobrou = p.x1.desafiante;
  pontoPara(p, sobrou, 30000);
  p.avancar();
  pontoPara(p, sobrou, 31000);
  assert.equal(p.jogador(sobrou).pontos >= 500, true, 'quem sobrou também pode ganhar');
  assert.equal(p.ultimaDaRodada, true);
  p.avancar();
  assert.equal(p.fase, 'fimRodada');
});

test('X1: sem ninguém chegar a 2, vence quem está na frente; empatado, ninguém', () => {
  const p = partidaX1(['a', 'b'], true);
  assert.equal(p.x1.desafiante, 'b');
  p.desafiar('b', 0);
  p.avancar();
  pontoPara(p, 'a', 0); p.avancar();
  pontoPara(p, 'b', 1000); p.avancar();
  pontoPara(p, null, 2000); p.avancar();
  const r = pontoPara(p, null, 3000);
  assert.equal(r.fim, true, 'duas seguidas sem ponto encerram o duelo');
  assert.equal(r.vencedor, null, '1 a 1: ninguém leva');
  p.avancar();
  assert.equal(p.fase, 'fimRodada');
});

test('X1: se os dois erram duas seguidas, quem estava na frente leva; uma só errada não encerra', () => {
  const p = partidaX1(['a', 'b'], true);
  p.desafiar('b', 0);
  p.avancar();
  pontoPara(p, 'a', 0); p.avancar();
  let r = pontoPara(p, null, 1000);
  assert.equal(r.fim, false, 'uma pergunta errada pelos dois não acaba o duelo');
  p.avancar();
  pontoPara(p, 'b', 2000); p.avancar(); // zera a contagem de erros seguidos
  pontoPara(p, null, 3000); p.avancar();
  r = pontoPara(p, null, 4000);
  assert.equal(r.fim, true);
  assert.equal(r.vencedor, null, '1 a 1');
  const q = partidaX1(['a', 'b'], true);
  q.desafiar('b', 0);
  q.avancar();
  pontoPara(q, 'a', 0); q.avancar();
  pontoPara(q, null, 1000); q.avancar();
  r = pontoPara(q, null, 2000);
  assert.equal(r.fim, true);
  assert.equal(r.vencedor, 'a', '1 a 0 quando acabam as tentativas: quem está na frente leva');
});

test('X1: na última rodada o bônus dobra', () => {
  const p = partidaX1(['a', 'b'], true);
  p.desafiar('b', 0);
  p.avancar();
  pontoPara(p, 'a', 0); p.avancar();
  const r = pontoPara(p, 'a', 1000);
  assert.equal(r.vencedor, 'a');
  assert.equal(p.resultado.porJogador.a.pontos, 1000);
});

/** Chama o primeiro alvo do desafiante e passa pela chamada: cai na votação (ou, sem ninguém de fora, no duelo). */
function chamarX1(p, alvo = 0) {
  assert.ok(p.desafiar(p.x1.desafiante, alvo).ok);
  assert.ok(p.avancar());
}

test('X1: quem está de fora vota antes do duelo; só quem votou no vencedor leva 250', () => {
  const p = partidaX1(); // d (900) desafia
  chamarX1(p, 0); // d x b
  assert.equal(p.fase, 'x1Votando');
  assert.deepEqual(p.votantesX1(), ['a', 'c', 'e'], 'os dois do duelo não votam');
  assert.equal(p.votarX1('d', 0).erro, 'nao-participa');
  assert.equal(p.votarX1('b', 1).erro, 'nao-participa');
  assert.equal(p.votarX1('a', 5).erro, 'invalido');
  // a vista do celular de quem vota e de quem duela
  p.abrirVotosX1(1000);
  assert.equal(vistaCelular(p, 'a', 2000).x1.votacao.souVotante, true);
  assert.equal(vistaCelular(p, 'a', 2000).x1.votacao.premio, 250);
  assert.equal(vistaCelular(p, 'd', 2000).x1.votacao.souVotante, false);
  assert.equal(vistaCelular(p, 'a', 2000).x1.restanteMs, 10000 - 1000);
  assert.ok(p.votarX1('a', 0).ok); // vota no d
  assert.equal(p.votarX1('a', 1).erro, 'ja-respondeu', 'só um voto por pessoa');
  assert.equal(vistaCelular(p, 'a', 2000).x1.votacao.meuVoto, 0);
  assert.equal(vistaCelular(p, 'c', 2000).x1.votacao.meuVoto, null);
  assert.ok(p.votarX1('c', 1).ok); // vota no b
  assert.equal(p.avancar(), false, 'falta o e votar');
  // o e não vota: acaba o tempo e o duelo começa sem o voto dele
  assert.equal(p.tique(1000 + 9999), false);
  assert.equal(p.tique(1000 + 10001), true);
  assert.equal(p.votarX1('e', 0).erro, 'fora-de-hora', 'depois de fechar, ninguém mais vota');
  assert.ok(p.avancar());
  assert.equal(p.fase, 'lendo');
  assert.equal(vistaCelular(p, 'a', 0).x1.meuVoto.nome, vistaCelular(p, 'a', 0).x1.duelo[0].nome, 'o voto segue na tela durante o duelo');
  assert.equal(vistaCelular(p, 'e', 0).x1.meuVoto, null);
  const antes = { a: p.jogador('a').pontos, c: p.jogador('c').pontos, e: p.jogador('e').pontos };
  pontoPara(p, 'd', 5000); p.avancar();
  const r = pontoPara(p, 'd', 6000);
  assert.equal(r.vencedor, 'd');
  assert.equal(p.jogador('a').pontos, antes.a + 250, 'votou em quem venceu');
  assert.equal(p.jogador('c').pontos, antes.c, 'votou no outro: nada');
  assert.equal(p.jogador('e').pontos, antes.e, 'não votou: nada');
  assert.equal(p.ganhoNaPergunta('a'), 250);
  assert.equal(p.ganhoNaPergunta('d'), 500, 'o vencedor segue levando 500');
  assert.equal(vistaCelular(p, 'a', 7000).resultado.x1.palpite.acertou, true);
  assert.equal(vistaCelular(p, 'a', 7000).resultado.x1.palpite.pontos, 250);
  assert.equal(vistaCelular(p, 'c', 7000).resultado.x1.palpite.acertou, false);
  assert.equal(vistaCelular(p, 'e', 7000).resultado.x1.palpite, null);
  assert.equal(vistaCelular(p, 'a', 7000).resultado.x1.acertaramVoto, 1);
  // os votos não valem de novo no duelo seguinte
  p.avancar();
  assert.equal(p.x1.votos, null);
});

test('X1: o voto só paga no fim do duelo; empate no duelo = ninguém leva', () => {
  const p = partidaX1(['a', 'b', 'c'], true);
  chamarX1(p, 0); // b (líder) desafia... c é o terceiro
  assert.equal(p.fase, 'x1Votando');
  const votante = p.votantesX1()[0];
  assert.ok(p.votarX1(votante, 0).ok);
  assert.equal(p.fase, 'x1Votando');
  assert.equal(p.x1.votos.fechado, true, 'todo mundo votou: fecha na hora');
  assert.ok(p.avancar());
  const pts = p.jogador(votante).pontos;
  pontoPara(p, p.participantes()[0], 0);
  assert.equal(p.jogador(votante).pontos, pts, 'no meio do duelo ninguém recebe');
  p.avancar();
  pontoPara(p, p.participantes()[1], 1000); p.avancar();
  pontoPara(p, null, 2000); p.avancar();
  const r = pontoPara(p, null, 3000);
  assert.equal(r.fim, true);
  assert.equal(r.vencedor, null, '1 a 1');
  assert.equal(p.jogador(votante).pontos, pts, 'empate: o voto não paga');
  assert.equal(r.palpites[votante].acertou, false);
});

test('X1: na rodada dobrada o voto certo vale 500; sem ninguém de fora, não há votação', () => {
  const p = partidaX1(['a', 'b', 'c'], true);
  chamarX1(p, 0);
  const votante = p.votantesX1()[0];
  const alvo = p.x1.desafiante; // vota no desafiante
  p.votarX1(votante, 0);
  assert.equal(vistaCelular(p, votante, 0).x1.votacao.premio, 500);
  p.avancar();
  const pts = p.jogador(votante).pontos;
  pontoPara(p, alvo, 0); p.avancar();
  const r = pontoPara(p, alvo, 1000);
  assert.equal(r.vencedor, alvo);
  assert.equal(p.jogador(votante).pontos, pts + 500);
  const d = partidaX1(['a', 'b'], true);
  assert.ok(d.desafiar('b', 0).ok);
  assert.ok(d.avancar());
  assert.equal(d.fase, 'lendo', 'só dois na sala: ninguém para votar, o duelo começa direto');
});

test('Três Pistas: com número par ou ímpar, todos começam e jogam o mesmo número de duelos', async () => {
  const { perguntasDaRodada } = await import('../site/js/core/selecao.js');
  for (const n of [2, 3, 4, 5, 6, 7]) {
    for (const voltas of [1, 2, 3]) {
      const p = new Partida({ banco: [], rng: criarRng(n * 10 + voltas), historico: new Set() });
      for (let i = 0; i < n; i += 1) p.entrar(`j${i}`, `J${i}`);
      const comeca = {}; const joga = {};
      for (let i = 0; i < perguntasDaRodada({ tipo: 'pistas', perguntas: voltas }, n); i += 1) {
        p.perguntaIdx = i;
        const d = p.montarDuelo();
        comeca[d.ids[0]] = (comeca[d.ids[0]] ?? 0) + 1;
        for (const id of d.ids) joga[id] = (joga[id] ?? 0) + 1;
      }
      assert.equal(Object.keys(joga).length, n, `${n} jogadores: ninguém fica sem jogar`);
      assert.equal(new Set(Object.values(joga)).size, 1, `${n} jogadores, ${voltas} voltas: todos jogam igual`);
      assert.equal(new Set(Object.values(comeca)).size, 1, `${n} jogadores, ${voltas} voltas: todos começam igual`);
    }
  }
});
