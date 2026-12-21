import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { normalizarConfig } from '../site/js/core/config.js';
import { agruparRespostas } from '../site/js/core/respostas.js';
import { textoValor } from '../site/js/core/leitura.js';
import { opcoesAposta, resultadoAposta, pontosPensou } from '../site/js/core/pontuacao.js';

function banco() {
  const b = [];
  for (let i = 1; i <= 40; i += 1) {
    const n = String(i).padStart(3, '0');
    b.push({ id: `mc-gerais-${n}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'media', pergunta: `P ${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: i % 4 });
    b.push({
      id: `pi-gerais-${n}`, tipo: 'pensou', categoria: 'gerais', dificuldade: 'facil', tema: `Tema ${i}`,
      grupos: [['Protetor solar', 'protetor', 'filtro solar'], ['Guarda-sol', 'sombrinha'], ['Toalha'], ['Chinelo', 'havaianas']],
    });
    b.push({ id: `es-gerais-${n}`, tipo: 'estimativa', categoria: 'gerais', dificuldade: 'media', enunciado: 'Quanto?', resposta: 1000, unidade: '' });
    b.push({ id: `bb-gerais-${n}`, tipo: 'bomba', categoria: 'gerais', dificuldade: 'media', enunciado: `Número ${i}?`, resposta: 40 + i, min: 0, max: 100, unidade: '' });
  }
  return b;
}

function partidaCom(rodadas, nomes = ['a', 'b', 'c']) {
  const p = new Partida({ banco: banco(), rng: criarRng(7), historico: new Set() });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas, tempo: 'normal', categorias: ['gerais'], miniGames: false });
  assert.ok(p.iniciar('a').ok);
  p.avancar(); // abertura -> 1ª pergunta
  return p;
}

test('regras: opções de aposta, ganho do valor apostado e perda sem passar de zero', () => {
  assert.deepEqual(opcoesAposta(), [250, 500, 750, 1000], 'valores fixos, tenha quanto tiver');
  assert.equal(resultadoAposta(500, true, 200), 500);
  assert.equal(resultadoAposta(500, false, 200), -200);
  assert.equal(pontosPensou(3, 3), 500);
  assert.equal(pontosPensou(1, 4), 250);
  assert.equal(pontosPensou(2, 4), 250);
  assert.equal(pontosPensou(1, 9), 250, 'combinou com alguém: pelo menos 250');
  assert.equal(pontosPensou(0, 4), 0);
});

test('Pensou Igual: junta sinônimos, plural e erro de digitação', () => {
  const g = agruparRespostas([
    { id: 'a', texto: 'Filtro Solar' }, { id: 'b', texto: 'protetor' }, { id: 'c', texto: 'Havaianas' },
    { id: 'd', texto: 'bola' }, { id: 'e', texto: 'Bolas' }, { id: 'f', texto: 'guardasol' }, { id: 'g', texto: 'cerveja' },
  ], [['Protetor solar', 'protetor', 'filtro solar'], ['Guarda-sol', 'sombrinha'], ['Chinelo', 'havaianas']]);
  assert.deepEqual(g.map((x) => [x.rotulo, x.ids.join('')]), [
    ['Protetor solar', 'ab'], ['Bola', 'de'], ['Guarda-sol', 'f'], ['Chinelo', 'c'], ['Cerveja', 'g'],
  ]);
});

test('Pensou Igual: pontos pelo número de pessoas que escreveram igual', () => {
  const p = partidaCom([{ tipo: 'pensou', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }], ['a', 'b', 'c', 'd']);
  assert.equal(p.fase, 'lendo');
  p.abrirRespostas(1000);
  p.responder('a', 'protetor', 1100);
  p.responder('b', 'Filtro solar', 1200);
  p.responder('c', 'protetor solar', 1300);
  assert.equal(p.responder('d', 'cerveja', 1400).fechou, true);
  const r = p.resultado.porJogador;
  assert.equal(r.a.pontos, 250, '2 dos 3 outros escreveram igual');
  assert.equal(r.d.pontos, 0);
  assert.equal(p.resultado.grupos[0].rotulo, 'Protetor solar');
  const v = vistaCelular(p, 'a', 1500);
  assert.equal(v.resultado.iguais, 2);
  assert.equal(v.resultado.certo, 'Protetor solar');
});

test('Aposta: aposta antes da pergunta; acertou ganha o que apostou, errou perde', () => {
  const p = partidaCom([{ tipo: 'multipla', perguntas: 2 }, { tipo: 'aposta', perguntas: 2 }]);
  assert.equal(p.rodadas[1].dobro, false, 'Aposta não vale dobro mesmo sendo a última');
  // 1ª rodada: a acerta tudo, os outros erram
  for (let i = 0; i < 2; i += 1) {
    p.abrirRespostas(0);
    p.responder('a', p.pergunta.correta, 100);
    p.responder('b', (p.pergunta.correta + 1) % 4, 100);
    p.responder('c', (p.pergunta.correta + 1) % 4, 100);
    p.avancar(); if (p.fase === 'ranking') p.avancar();
  }
  assert.equal(p.fase, 'fimRodada');
  p.avancar(); p.avancar(); // abertura da Aposta -> 1ª pergunta
  assert.equal(p.fase, 'apostando');
  const pa = p.jogador('a').pontos;
  assert.ok(pa > 1000);
  assert.equal(p.abrirApostas(5000), true);
  const v = vistaCelular(p, 'a', 5000);
  assert.deepEqual(v.aposta.opcoes, [250, 500, 750, 1000]);
  assert.ok(v.aposta.categoria, 'na Aposta o tema aparece antes de apostar');
  assert.equal(p.apostar('a', 12345).ok, false, 'só vale um valor oferecido');
  assert.ok(p.apostar('a', v.aposta.opcoes[3]).ok);
  assert.ok(p.apostar('b', 500).ok);
  // c não aposta: acaba o tempo e fica com a menor
  p.tique(5000 + 12000);
  assert.equal(p.fase, 'lendo');
  assert.equal(p.apostas.get('c'), 250);
  p.abrirRespostas(20000);
  p.responder('a', (p.pergunta.correta + 1) % 4, 20100);
  p.responder('b', p.pergunta.correta, 20100);
  p.responder('c', (p.pergunta.correta + 1) % 4, 20100);
  assert.equal(p.jogador('a').pontos, pa - 1000, 'apostou 1000 e errou');
  assert.equal(p.jogador('b').pontos, 500, 'apostou 500 e acertou: ganha o que apostou');
  assert.equal(p.jogador('c').pontos, 0, 'perde no máximo o que tem');
  assert.equal(p.resultado.porJogador.a.pontos, -1000);
});

test('Na Berlinda: cada um responde uma vez por volta; quem apostou certo ganha', () => {
  const p = partidaCom([{ tipo: 'berlinda', perguntas: 1 }, { tipo: 'multipla', perguntas: 2 }]);
  assert.equal(p.rodadas[0].perguntas.length, 3, '1 volta com 3 jogadores = 3 perguntas');
  const sorteados = [];
  for (let i = 0; i < 3; i += 1) {
    assert.equal(p.fase, 'apostando');
    const s = p.sorteado;
    sorteados.push(s);
    const outros = ['a', 'b', 'c'].filter((x) => x !== s);
    assert.equal(p.apostar(s, true).ok, false, 'o sorteado não aposta');
    assert.ok(p.apostar(outros[0], true).ok);
    assert.equal(p.apostar(outros[1], false).fechou, true);
    assert.equal(p.fase, 'lendo');
    assert.deepEqual(p.participantes(), [s]);
    p.abrirRespostas(0);
    assert.equal(p.responder(outros[0], 0, 10).ok, false, 'só o sorteado responde');
    const antes = Object.fromEntries(['a', 'b', 'c'].map((x) => [x, p.jogador(x).pontos]));
    assert.equal(p.responder(s, p.pergunta.correta, 10).fechou, true);
    assert.equal(p.jogador(s).pontos - antes[s], 500);
    assert.equal(p.jogador(outros[0]).pontos - antes[outros[0]], 500, 'botou fé e acertou');
    assert.equal(p.jogador(outros[1]).pontos - antes[outros[1]], 0);
    assert.equal(p.resultado.berlinda.acertou, true);
    const vb = vistaCelular(p, outros[0], 20);
    assert.equal(vb.resultado.apostador, true);
    assert.equal(vb.resultado.sorteadoAcertou, true);
    assert.equal(vb.resultado.respostaSorteado, textoValor(p.pergunta, p.pergunta.correta));
    assert.equal(vb.resultado.minha, null, 'quem apostou não tem resposta própria');
    p.avancar(); if (p.fase === 'ranking') p.avancar();
  }
  assert.deepEqual([...sorteados].sort(), ['a', 'b', 'c'], 'todos foram sorteados uma vez');
  assert.equal(p.fase, 'fimRodada');
  p.avancar(); p.avancar();
  assert.equal(p.fase, 'lendo', 'rodada normal depois volta sem apostas');
  assert.equal(p.sorteado, null);
  assert.equal(p.participantes().length, 3);
});

test('Na Berlinda: quem errou deixa quem duvidou ganhar; diretor pode pular as apostas', () => {
  const p = partidaCom([{ tipo: 'berlinda', perguntas: 1 }]);
  const s = p.sorteado;
  const outros = ['a', 'b', 'c'].filter((x) => x !== s);
  p.apostar(outros[0], false);
  assert.ok(p.pular(p.diretor, 0).ok);
  assert.equal(p.fase, 'lendo');
  p.abrirRespostas(0);
  p.responder(s, (p.pergunta.correta + 1) % 4, 10);
  assert.equal(p.resultado.porJogador[outros[0]].pontos, 1000, 'duvidou e acertou (última rodada vale dobro)');
  assert.equal(p.resultado.porJogador[outros[1]].pontos, 0, 'não apostou');
  assert.equal(p.resultado.porJogador[s].pontos, 0);
});

test('configuração: Na Berlinda conta voltas (1 a 3)', () => {
  const c = normalizarConfig({ rodadas: [{ tipo: 'berlinda', perguntas: 9 }, { tipo: 'pensou', perguntas: 4 }, { tipo: 'aposta', perguntas: 1 }] });
  assert.deepEqual(c.rodadas.map((r) => r.perguntas), [3, 4, 2]);
});

test('revelação: a resposta de cada jogador vira texto curto', () => {
  const mc = { tipo: 'multipla', alternativas: ['Bossa Nova', 'Tropicália', 'x', 'y'], correta: 0 };
  assert.equal(textoValor(mc, 1), 'B · Tropicália');
  assert.equal(textoValor({ tipo: 'vf' }, false), 'Falso');
  assert.equal(textoValor({ tipo: 'estimativa', unidade: 'km' }, 1500), '1.500 km');
  assert.equal(textoValor({ tipo: 'ordenar', itens: ['a', 'b', 'c', 'd'] }, [1, 0, 2, 3]), 'b, a, c, d');
  assert.equal(textoValor(mc, undefined), '');
  const p = partidaCom([{ tipo: 'multipla', perguntas: 2 }]);
  p.abrirRespostas(0);
  const errada = (p.pergunta.correta + 1) % 4;
  p.responder('a', errada, 10); p.responder('b', p.pergunta.correta, 10); p.responder('c', errada, 10);
  assert.equal(vistaCelular(p, 'a', 20).resultado.minha, textoValor(p.pergunta, errada));
});

test('Balão-Bomba: chuta até o valor exato com "mais"/"menos"; acertou passa o balão', () => {
  const p = partidaCom([{ tipo: 'bomba', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }]);
  assert.equal(p.rodada.perguntas.length, 2, 'um item por balão');
  assert.equal(p.fase, 'lendo');
  const primeiro = p.bomba.dono;
  assert.ok(primeiro);
  p.abrirRespostas(0);
  assert.equal(p.fase, 'respondendo');
  assert.equal(p.prazo, null, 'o pavio é secreto: nada de prazo');
  const q = p.perguntaBomba;
  const outro = ['a', 'b', 'c'].find((x) => x !== primeiro);
  assert.equal(p.responder(outro, q.resposta, 10).ok, false, 'só quem está com o balão chuta');
  assert.equal(p.responder(primeiro, q.resposta - 3, 100).dica, 'mais');
  assert.equal(p.responder(primeiro, q.resposta + 5, 200).dica, 'menos');
  const v = vistaCelular(p, primeiro, 300);
  assert.equal(v.bomba.souDono, true);
  assert.deepEqual(v.bomba.faixa, [q.resposta - 2, q.resposta + 4]);
  assert.ok(!JSON.stringify(v).includes('estouraEm'), 'o celular nunca sabe quando estoura');
  const antes = p.jogador(primeiro).pontos;
  assert.equal(p.responder(primeiro, String(q.resposta), 300).acertou, true);
  assert.equal(p.jogador(primeiro).pontos, antes + 250);
  assert.notEqual(p.bomba.dono, primeiro, 'o balão passou');
  assert.notEqual(p.perguntaBomba, q, 'pergunta nova para o próximo');
  const mostradas = p.bomba.fila.slice(0, p.bomba.qIdx + 1).map((x) => x.id).filter((x) => x.startsWith('bb-'));
  assert.deepEqual(p.usadas.filter((u) => u.startsWith('bb-')).sort(), [...new Set(mostradas)].sort(), 'só as perguntas do balão que apareceram vão para o histórico');
});

test('Balão-Bomba: estourou, quem está com ele perde (sem passar de zero); o próximo balão começa depois dele', () => {
  const p = partidaCom([{ tipo: 'bomba', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }]);
  p.abrirRespostas(0);
  const d1 = p.bomba.dono;
  p.responder(d1, p.perguntaBomba.resposta, 100); // passa
  const d2 = p.bomba.dono;
  p.jogador(d2).pontos = 450;
  p.tique(p.bomba.estouraEm - 1);
  assert.equal(p.fase, 'respondendo');
  p.tique(p.bomba.estouraEm);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.bomba.estourou, d2);
  assert.equal(p.resultado.bomba.perda, 450, 'perde até zerar, nunca negativo');
  assert.equal(p.jogador(d2).pontos, 0);
  assert.equal(p.resultado.porJogador[d1].pontos, 250);
  assert.equal(p.resultado.porJogador[d2].pontos, -450);
  const v = vistaCelular(p, d2, 0);
  assert.equal(v.resultado.bomba.estourouComigo, true);
  p.avancar(); // direto para o próximo balão (sem tela de ranking no meio)
  assert.equal(p.fase, 'lendo');
  const ordem = p.ordemBomba;
  assert.equal(p.bomba.dono, ordem[(ordem.indexOf(d2) + 1) % ordem.length]);
});

test('Balão-Bomba: pausa segura o pavio e o diretor pode pular sem castigo', () => {
  const p = partidaCom([{ tipo: 'bomba', perguntas: 1 }, { tipo: 'multipla', perguntas: 2 }]);
  p.abrirRespostas(0);
  const fim = p.bomba.estouraEm;
  p.pausar('a', 1000);
  p.retomar('a', 6000);
  assert.equal(p.bomba.estouraEm, fim + 5000);
  const dono = p.bomba.dono;
  p.jogador(dono).pontos = 800;
  p.pular('a', 7000);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.bomba.estourou, null);
  assert.equal(p.jogador(dono).pontos, 800);
});

test('sem ranking a cada pergunta: da revelação vai direto para a próxima, e o ranking fica para o fim da rodada', () => {
  const p = partidaCom([{ tipo: 'multipla', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }]);
  p.abrirRespostas(0);
  p.fecharRespostas(1000);
  assert.equal(p.fase, 'revelando');
  p.avancar();
  assert.equal(p.fase, 'lendo');
  assert.equal(p.perguntaIdx, 1);
  p.abrirRespostas(2000);
  p.fecharRespostas(3000);
  p.avancar();
  assert.equal(p.fase, 'fimRodada');
});
