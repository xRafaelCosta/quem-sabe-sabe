// Emojinário, Fuja da Maioria, Complete o Ditado e Quem é Mais Provável?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { trechosDaPergunta, textoRevelacao, textoLeitura, dicaLetras } from '../site/js/core/leitura.js';
import { confereFrase } from '../site/js/core/respostas.js';
import { ajustarAoGrupo, configDoPacote, sortearRodadas, PACOTES, tempoRespostaMs } from '../site/js/core/config.js';
import { pontosEmoji, resultadoFuja, maisVotados } from '../site/js/core/pontuacao.js';

function banco() {
  const b = [];
  for (let i = 1; i <= 12; i += 1) {
    const n = String(i).padStart(3, '0');
    b.push({ id: `mc-gerais-${n}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P ${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2 });
    b.push({ id: `em-gerais-${n}`, tipo: 'emoji', categoria: 'gerais', dificuldade: 'facil', emojis: '🦁👑', dica: 'Filme', resposta: 'O Rei Leão', aceitas: ['lion king'] });
    // Fuja da Maioria com 3 opções
    b.push({ id: `fm-gerais-${n}`, tipo: 'maioria', categoria: 'gerais', dificuldade: 'facil', pergunta: `Opinião ${i}?`, opcoes: ['X', 'Y', 'Z'] });
    b.push({
      id: `cd-gerais-${n}`, tipo: 'ditado', categoria: 'gerais', dificuldade: 'facil', inicio: 'Quem não tem cão',
      alternativas: ['late sozinho', 'caça com gato', 'compra um peixe', 'dorme cedo'], correta: 1, completo: 'Quem não tem cão caça com gato',
    });
    b.push({ id: `qp-gerais-${n}`, tipo: 'provavel', categoria: 'gerais', dificuldade: 'facil', pergunta: `Quem é mais provável de fazer ${i}?` });
  }
  return b;
}

function partidaCom(rodadas, nomes = ['a', 'b', 'c', 'd']) {
  const p = new Partida({ banco: banco(), rng: criarRng(5), historico: new Set() });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas, tempo: 'normal', categorias: ['gerais'] });
  assert.ok(p.iniciar('a').ok);
  p.avancar(); // abertura -> 1ª pergunta
  return p;
}

// ------------------------------------------------------------ Emojinário

test('Emojinário: 500 na 1ª metade antes da dica, 250 na 2ª, 100 depois da dica', () => {
  assert.equal(pontosEmoji(0, 10000, 30000), 500);
  assert.equal(pontosEmoji(4999, 10000, 30000), 500);
  assert.equal(pontosEmoji(9999, 10000, 30000), 250);
  assert.equal(pontosEmoji(10000, 10000, 30000), 100);
  assert.equal(pontosEmoji(30000, 10000, 30000), 100);
});

test('Emojinário: 3 chances; errado não fecha; a dica abre no tique; quem acerta pontua', () => {
  const p = partidaCom([{ tipo: 'emoji', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  assert.equal(p.pergunta.tipo, 'emoji');
  p.abrirRespostas(1000);
  assert.equal(vistaCelular(p, 'a', 1000).pergunta.dica, null, 'a dica não vai antes da hora');
  assert.equal(vistaCelular(p, 'a', 1000).pergunta.tipoEmoji, 'Filme');
  // a: acerta de primeira (sem artigo e sem acento)
  assert.equal(p.responder('a', 'rei leao', 2000).acertou, true);
  assert.equal(vistaCelular(p, 'a', 2000).pergunta.acertei, true);
  // b: erra duas vezes e acerta depois da dica, pelo nome aceito
  assert.equal(p.responder('b', 'Madagascar', 2500).acertou, false);
  assert.equal(vistaCelular(p, 'b', 2500).pergunta.chances, 2);
  assert.deepEqual(vistaCelular(p, 'b', 2500).pergunta.chutes, ['Madagascar']);
  p.responder('b', 'Tarzan', 3000);
  assert.equal(p.tique(1000 + 9000), false, 'antes de 10 s nada muda');
  assert.equal(p.tique(1000 + 10000), true);
  assert.equal(p.dicaEmoji, true);
  assert.equal(vistaCelular(p, 'b', 11000).pergunta.dica, 'O  R__  L___', 'a dica são as primeiras letras');
  assert.equal(vistaCelular(p, 'b', 11000).pergunta.tipoEmoji, 'Filme', 'o tipo vai desde o começo');
  p.responder('b', 'Lion King', 16000);
  // c: gasta as 3 chances
  ['a', 'b', 'c'].forEach((x) => p.responder('c', x, 17000));
  assert.equal(p.responder('c', 'outra', 17100).erro, 'ja-respondeu');
  assert.equal(p.fase, 'respondendo', 'd ainda não respondeu');
  // d: chuta uma vez e o tempo acaba
  p.responder('d', 'Rei Arthur', 18000);
  p.tique(1000 + tempoRespostaMs('emoji', 'normal'));
  assert.equal(p.fase, 'revelando');
  const r = p.resultado.porJogador;
  assert.equal(r.a.pontos, pontosEmoji(1000, 10000, 30000));
  assert.ok(r.b.acertou && r.b.comDica);
  assert.equal(r.b.pontos, pontosEmoji(15000, 10000, 30000), 'depois da dica vale menos');
  assert.ok(r.b.pontos < r.a.pontos);
  assert.equal(r.c.acertou, false);
  assert.equal(r.d.respondeu, true, 'quem chutou aparece com o último chute');
  assert.equal(r.d.valor, 'Rei Arthur');
  assert.equal(r.d.pontos, 0);
  assert.equal(vistaCelular(p, 'a').resultado.certo, 'O Rei Leão');
});

test('Emojinário: todos acertando fecha na hora', () => {
  const p = partidaCom([{ tipo: 'emoji', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }], ['a', 'b']);
  p.mini = null; // sem o Emoji Relâmpago, que fecha no primeiro acerto
  delete p.pergunta.primeiroLeva;
  p.abrirRespostas(0);
  p.responder('a', 'O Rei Leão', 500);
  assert.equal(p.responder('b', 'rei lião', 900).fechou, true, 'tolera erro de digitação');
});

// ------------------------------------------------------------ Fuja da Maioria

test('Fuja da Maioria: a regra da minoria', () => {
  assert.deepEqual(resultadoFuja([3, 1, 0]), { vencedoras: [1], valor: 500 });
  assert.deepEqual(resultadoFuja([3, 2, 2]), { vencedoras: [1, 2], valor: 250 });
  assert.deepEqual(resultadoFuja([2, 2, 0]), { vencedoras: [], valor: 0 }, 'empate: ninguém');
  assert.deepEqual(resultadoFuja([4, 0, 0]), { vencedoras: [], valor: 0 }, 'todos iguais: ninguém');
  assert.deepEqual(resultadoFuja([0, 0, 0]), { vencedoras: [], valor: 0 });
});

test('Fuja da Maioria: quem fica sozinho leva 750; a maioria fica sem nada', () => {
  const p = partidaCom([{ tipo: 'fuja', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  assert.equal(p.pergunta.tipo, 'maioria');
  assert.deepEqual(vistaCelular(p, 'a').pergunta.alternativas, ['X', 'Y', 'Z']);
  p.abrirRespostas(0);
  assert.equal(p.responder('a', 3, 100).erro, 'invalido', 'só existem 3 opções');
  p.responder('a', 0, 100);
  p.responder('b', 0, 200);
  p.responder('c', 0, 300);
  assert.equal(p.responder('d', 2, 400).fechou, true);
  const r = p.resultado.porJogador;
  assert.equal(r.d.pontos, 500);
  assert.equal(r.a.pontos + r.b.pontos + r.c.pontos, 0);
  assert.deepEqual(p.resultado.distribuicao, [3, 0, 1]);
  assert.equal(p.resultado.fuja.sozinho, true);
  const v = vistaCelular(p, 'd').resultado;
  assert.equal(v.fuja.opcoes[2].n, 1);
  assert.equal(v.minha, 'Z');
});

test('Fuja da Maioria: na última rodada vale dobro', () => {
  const p = partidaCom([{ tipo: 'fuja', perguntas: 2 }]);
  p.abrirRespostas(0);
  p.responder('a', 0, 100);
  p.responder('b', 0, 100);
  p.responder('c', 1, 100);
  p.responder('d', 1, 100);
  assert.equal(p.resultado.porJogador.a.pontos, 0, '2 x 2: empate');
  p.avancar();
  p.abrirRespostas(1000);
  p.responder('a', 0, 1100);
  p.responder('b', 0, 1100);
  p.responder('c', 1, 1100);
  p.responder('d', 1, 1100);
  p.tique(99999);
  assert.equal(p.rodada.dobro, true);
});

// ------------------------------------------------------------ Complete o Ditado

test('Complete o Ditado: é uma múltipla escolha; a revelação lê o ditado inteiro', () => {
  const p = partidaCom([{ tipo: 'ditado', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }], ['a', 'b']);
  const q = p.pergunta;
  assert.equal(q.tipo, 'ditado');
  assert.equal(textoLeitura(q), 'Quem não tem cão...'); // as alternativas ficam só na tela
  assert.equal(textoRevelacao(q), 'Quem não tem cão caça com gato!');
  assert.equal(vistaCelular(p, 'a').pergunta.alternativas.length, 4);
  p.abrirRespostas(0);
  p.responder('a', 1, 1000);
  p.responder('b', 0, 1000);
  const r = p.resultado.porJogador;
  assert.equal(r.a.acertou, true);
  assert.equal(r.a.pontos, 600, 'acerto rápido: 500 + 100');
  assert.equal(r.b.pontos, 0);
  assert.deepEqual(p.resultado.distribuicao, [1, 1, 0, 0]);
});

// ------------------------------------------------------------ Quem é Mais Provável?

test('Mais Provável: os mais votados (com pelo menos 2 votos)', () => {
  assert.deepEqual(maisVotados({ a: 2, b: 1, c: 0 }), ['a']);
  assert.deepEqual(maisVotados({ a: 2, b: 2 }), ['a', 'b']);
  assert.deepEqual(maisVotados({ a: 1, b: 1, c: 1 }), [], 'cada um num diferente: ninguém');
});

test('Mais Provável: vota pela posição na lista; quem votou no mais votado ganha 500', () => {
  const p = partidaCom([{ tipo: 'provavel', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  assert.equal(p.pergunta.tipo, 'provavel');
  const cands = vistaCelular(p, 'a').pergunta.candidatos;
  assert.deepEqual(cands.map((c) => c.nome), ['A', 'B', 'C', 'D']);
  assert.equal(cands[0].eu, true);
  p.abrirRespostas(0);
  assert.equal(p.responder('a', 9, 100).erro, 'invalido');
  p.responder('a', 1, 100); // em B
  p.responder('b', 1, 200); // em si mesmo
  p.responder('c', 3, 300); // em D
  assert.equal(vistaCelular(p, 'c', 300).pergunta.meuVoto, 3);
  p.responder('d', 1, 400); // em B
  const r = p.resultado.porJogador;
  assert.deepEqual(p.resultado.provavel.maisVotados, ['b']);
  assert.equal(r.a.pontos, 500);
  assert.equal(r.b.pontos, 500);
  assert.equal(r.d.pontos, 500);
  assert.equal(r.c.pontos, 0);
  assert.equal(p.resultado.provavel.votos[0].n, 3);
  const v = vistaCelular(p, 'b').resultado;
  assert.equal(v.provavel.souMaisVotado, true);
  assert.equal(v.minha, 'B');
  assert.equal(vistaCelular(p, 'c').resultado.minha, 'D');
});

// ------------------------------------------------------------ áudio e partidas prontas

test('Áudio gravado: Emojinário só a resposta; rodadas de votar só a leitura', () => {
  const b = banco();
  const de = (tipo) => trechosDaPergunta(b.find((q) => q.tipo === tipo)).map((t) => t.chave.replace(/^q\/[a-z]+-gerais-001/, ''));
  assert.deepEqual(de('emoji'), ['-r']);
  assert.deepEqual(de('maioria'), ['']);
  assert.deepEqual(de('provavel'), ['']);
  assert.deepEqual(de('ditado'), ['', '-r']);
});

test('Partida pronta com 2 jogadores troca as rodadas de votar; a personalizada fica', () => {
  for (let s = 1; s <= 120; s += 1) {
    const rng = criarRng(s);
    for (const k of Object.keys(PACOTES)) {
      const cfg = ajustarAoGrupo(configDoPacote(k, rng), 2, rng);
      const tipos = cfg.rodadas.map((r) => r.tipo);
      assert.equal(tipos.length, PACOTES[k].qtdRodadas);
      assert.ok(!tipos.includes('fuja') && !tipos.includes('provavel'), tipos.join());
      assert.equal(new Set(tipos).size, tipos.length);
      assert.notEqual(tipos.at(-1), 'aposta');
    }
  }
  const pers = { pacote: 'personalizado', rodadas: [{ tipo: 'fuja', perguntas: 5 }], tempo: 'normal', categorias: [] };
  assert.equal(ajustarAoGrupo(pers, 2), pers);
  assert.ok(sortearRodadas('longa', criarRng(1), 2).every((r) => r.tipo !== 'fuja' && r.tipo !== 'provavel'));
});

test('Emojinário: frase longa vale com as palavras certas em qualquer ordem e faltando uma', () => {
  const certas = ['A cavalo dado não se olha os dentes'];
  assert.equal(confereFrase('cavalo dado nao se olha os dentes', certas), true);
  assert.equal(confereFrase('cavalo dado nao olha dente', certas), true, 'erro de digitação e palavrinha esquecida');
  assert.equal(confereFrase('dado cavalo dentes', certas), true, 'faltando uma das 4 palavras fortes');
  assert.equal(confereFrase('cavalo', certas), false);
  assert.equal(confereFrase('leao rei', ['O Rei Leão']), true, 'ordem trocada');
  assert.equal(confereFrase('rei', ['O Rei Leão']), false, 'só uma palavra de duas não vale');
  assert.equal(confereFrase('Frozen', ['Frozen']), true);
  assert.equal(dicaLetras('Cachorro-quente'), 'C_______-Q_____');
  assert.equal(dicaLetras("Dar com os burros n'água"), "D__  C__  O_  B_____  N'____");
});

test('dificuldade: 25/40/35 na média da partida, começando um pouco mais leve; Emojinário com poucas difíceis', async () => {
  const { pesosDificuldade } = await import('../site/js/core/selecao.js');
  const ini = pesosDificuldade('multipla', 0);
  const fim = pesosDificuldade('multipla', 1);
  const meio = pesosDificuldade('multipla', 0.5);
  assert.ok(fim.dificil > ini.dificil && fim.facil < ini.facil, 'sobe ao longo da partida');
  for (const [k, v] of Object.entries({ facil: 0.25, media: 0.4, dificil: 0.35 })) assert.ok(Math.abs(meio[k] - v) < 1e-9, k);
  for (const p of [ini, fim]) assert.ok(Math.abs(p.facil + p.media + p.dificil - 1) < 1e-9);
  assert.deepEqual(pesosDificuldade('aposta', 0.5), { facil: 0.25, media: 0.4, dificil: 0.35 });
  assert.ok(pesosDificuldade('emoji', 1).dificil <= 0.15);
});

test('histórico do celular: o que ele já viu entra na TV como o mais antigo', async () => {
  const { juntarVistas } = await import('../site/js/tv/banco.js');
  const h = new Set(['a', 'b']);
  assert.equal(juntarVistas(h, ['x', 'a', 'y', 5]), 2);
  assert.deepEqual([...h], ['x', 'y', 'a', 'b']);
  assert.equal(juntarVistas(h, 'lixo'), 0);
});
