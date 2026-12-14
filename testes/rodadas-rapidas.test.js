// Mão na Campainha, Antes ou Depois, Último de Pé e Ladrão de Pontos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { paresAntesDepois } from '../site/js/core/selecao.js';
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
  p.configurar('a', { rodadas, tempo: 'normal', categorias: ['gerais'] });
  assert.ok(p.iniciar('a').ok);
  p.avancar(); // abertura -> 1ª pergunta
  return p;
}

// ------------------------------------------------------------ Mão na Campainha

test('Campainha: o primeiro que aperta responde; acertou, ganha 800 e fecha', () => {
  const p = partidaCom([{ tipo: 'campainha', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  p.abrirRespostas(1000);
  assert.equal(p.responder('a', 2, 1100).erro, 'nao-e-sua-vez', 'sem apertar, não responde');
  assert.equal(p.apertar('b', 1200).vez, true);
  assert.equal(p.apertar('a', 1300).vez, false, 'o segundo entra na fila');
  assert.equal(p.campainha.vez, 'b');
  assert.equal(vistaCelular(p, 'b', 1300).campainha.minhaVez, true);
  assert.equal(vistaCelular(p, 'a', 1300).campainha.naFila, true);
  assert.equal(vistaCelular(p, 'c', 1300).campainha.podeApertar, true);
  assert.equal(p.responder('b', 2, 1500).fechou, true);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.porJogador.b.pontos, 800);
  assert.equal(p.resultado.porJogador.a.pontos, 0);
  assert.equal(p.resultado.campainha.vencedor, 'b');
});

test('Campainha: errou perde 300 (sem ficar negativo) e a vez passa ao próximo da fila', () => {
  const p = partidaCom([{ tipo: 'campainha', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  p.jogador('a').pontos = 1000;
  p.abrirRespostas(1000);
  p.apertar('a', 1100);
  p.apertar('b', 1150);
  p.responder('a', 0, 1300);
  assert.equal(p.campainha.vez, 'b', 'o segundo que apertou responde');
  assert.equal(p.apertar('a', 1400).erro, 'ja-apertou', 'quem errou não aperta de novo');
  p.responder('b', 1, 1500);
  assert.equal(p.campainha.vez, null, 'sem fila, a campainha reabre');
  assert.equal(p.fase, 'respondendo');
  p.apertar('c', 1600);
  p.responder('c', 3, 1700);
  assert.equal(p.fase, 'revelando', 'todos tentaram: fecha');
  const r = p.resultado.porJogador;
  assert.equal(r.a.pontos, -300);
  assert.equal(r.b.pontos, 0, 'quem tem zero não perde');
  assert.equal(p.jogador('a').pontos, 700);
  assert.equal(p.resultado.campainha.vencedor, null);
});

test('Campainha: quem apertou e não respondeu a tempo conta como erro; ninguém aperta, fecha', () => {
  const p = partidaCom([{ tipo: 'campainha', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  p.jogador('a').pontos = 500;
  p.abrirRespostas(0);
  p.apertar('a', 100);
  p.tique(100 + 8001);
  assert.equal(p.campainha.tentativas[0].id, 'a');
  assert.equal(p.campainha.vez, null);
  p.tique(100 + 8001 + 8001); // a campainha reaberta também acaba
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.porJogador.a.pontos, -300);
  assert.equal(p.resultado.porJogador.a.respondeu, false);
});

// ------------------------------------------------------------ Antes ou Depois

test('Antes ou Depois: pares só de linha do tempo, com 5 anos ou mais de distância', () => {
  const pares = paresAntesDepois(banco());
  assert.ok(pares.length > 0);
  assert.ok(pares.every((q) => q.origem !== 'or-gerais-tamanho'), 'Ordenar que não é linha do tempo fica de fora');
  assert.ok(pares.every((q) => Math.abs(q.anos[1] - q.anos[0]) >= 5), '1900 x 1903 fica de fora');
  assert.equal(pares.length, 8 * 5);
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
  assert.deepEqual(seq, [200, 400, 600]);
});

// ------------------------------------------------------------ Último de Pé

test('Último de Pé: perguntas do fácil ao difícil; quem erra sai; o último leva 1000', () => {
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
  assert.equal(p.resultado.porJogador.a.pontos, 200);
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
  assert.equal(p.resultado.porJogador.a.pontos, 1200);
  assert.equal(p.ultimaDaRodada, true, 'a rodada acaba antes das 6 perguntas');
  p.avancar();
  assert.equal(p.fase, 'fimRodada');
  p.avancar();
  assert.equal(p.vivos, null);
  assert.equal(p.participantes().length, 3, 'na rodada seguinte todos voltam');
});

// ------------------------------------------------------------ Ladrão de Pontos

test('Ladrão: quem acertou mais rápido rouba 300 de quem escolher', () => {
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
  assert.equal(p.jogador('c').pontos, 700);
  assert.equal(p.jogador('b').pontos, antes + 300);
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
    for (const pacote of Object.keys(PACOTES).filter((x) => !PACOTES[x].rodadas)) {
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
