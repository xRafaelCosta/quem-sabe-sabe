// O que o celular recebe para montar o palco da revelação: a resposta certa no lugar, em que cada
// um votou, quem caiu na mentira de quem. E nada disso antes da hora.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';

const NOMES = ['a', 'b', 'c', 'd'];
const banco = [
  ...Array.from({ length: 6 }, (_, i) => ({
    id: `mc-gerais-${i}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P${i}?`, alternativas: ['w', 'x', 'y', 'z'], correta: 2,
  })),
  ...Array.from({ length: 4 }, (_, i) => ({
    id: `lo-portugues-${i}`, tipo: 'lorota', categoria: 'portugues', dificuldade: 'medio', palavra: `Palavra${i}`, definicao: `sentido verdadeiro ${i}`, falsas: ['mentira da casa um', 'mentira da casa dois', 'mentira da casa três'],
  })),
];

function partida(tipo, perguntas = 2, nomes = NOMES) {
  const p = new Partida({ banco, rng: criarRng(7), historico: new Set() });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas: [{ tipo, perguntas }, { tipo: 'multipla', perguntas: 1 }], tempo: 'normal', categorias: ['gerais', 'portugues'], miniGames: false });
  assert.ok(p.iniciar('a').ok);
  p.avancar();
  return p;
}
const nomes = (l) => l.map((x) => x.nome).sort();

test('múltipla: a minha resposta continua marcada e a certa só vem na revelação', () => {
  const p = partida('multipla');
  p.abrirRespostas(1000);
  const certa = p.pergunta.correta;
  const errada = (certa + 1) % 4;
  p.responder('a', certa, 1100);
  p.responder('b', errada, 1200);
  const antes = vistaCelular(p, 'b', 1300);
  assert.equal(antes.pergunta.minha, errada);
  assert.equal(vistaCelular(p, 'c', 1300).pergunta.minha, undefined, 'quem não respondeu não tem nada marcado');
  assert.equal(antes.resultado, undefined);
  assert.ok(!JSON.stringify(antes).includes('"certa":true'));
  p.responder('c', certa, 1300);
  p.responder('d', certa, 1400);
  assert.equal(p.fase, 'revelando');
  const r = vistaCelular(p, 'b', 1500).resultado;
  assert.equal(r.quadro.tipo, 'opcoes');
  assert.deepEqual(r.quadro.itens.map((x) => x.certa), [0, 1, 2, 3].map((i) => i === certa));
  assert.deepEqual(r.quadro.itens.map((x) => x.minha), [0, 1, 2, 3].map((i) => i === errada));
  assert.equal(r.quadro.itens[certa].quem.length, 3);
  assert.equal(r.todos.length, 4);
  assert.deepEqual(nomes(r.todos.filter((x) => x.acertou)), ['A', 'C', 'D']);
});

test('lorota: cada um vê quem caiu na sua mentira', () => {
  const p = partida('lorota');
  p.abrirRespostas(1000);
  const mentiras = { a: 'bicho de sete patas', b: 'panela de ferro antiga', c: 'dança do interior', d: 'vento frio da serra' };
  NOMES.forEach((n) => assert.ok(p.responder(n, mentiras[n], 1100).ok));
  assert.equal(p.lorota.etapa, 'votar');
  const de = (n) => p.lorota.opcoes.findIndex((o) => o.autores.includes(n));
  const verdadeira = p.lorota.opcoes.findIndex((o) => o.verdadeira);
  assert.ok(!JSON.stringify(vistaCelular(p, 'b', 1200)).includes('enganados'), 'antes da revelação ninguém sabe');
  assert.ok(p.responder('a', verdadeira, 2000).ok);
  assert.ok(p.responder('b', de('a'), 2000).ok);
  assert.ok(p.responder('c', de('a'), 2000).ok);
  assert.ok(p.responder('d', de('b'), 2000).ok);
  assert.equal(p.fase, 'revelando');
  assert.deepEqual(nomes(vistaCelular(p, 'a', 3000).resultado.lorota.enganados), ['B', 'C']);
  assert.deepEqual(nomes(vistaCelular(p, 'b', 3000).resultado.lorota.enganados), ['D']);
  assert.deepEqual(vistaCelular(p, 'c', 3000).resultado.lorota.enganados, []);
  const { quadro: { itens }, todos } = vistaCelular(p, 'c', 3000).resultado;
  assert.ok(itens[verdadeira].certa);
  assert.ok(itens[de('a')].minha, 'a que me enganou fica marcada');
  assert.deepEqual(nomes(itens[de('a')].autores), ['A']);
  assert.deepEqual(nomes(itens[de('a')].quem.map((k) => todos[k])), ['B', 'C']);
});

test('quem escreveu: na revelação, o meu voto, se acertei e quem errou', () => {
  const p = partida('quemescreveu');
  p.abrirQE(1000);
  NOMES.forEach((n) => p.responderQE(n, `texto ${n}`));
  // em cada resposta, todos votam no autor, menos o último, que erra
  const erraram = [];
  for (let k = 0; p.fase === 'qeVotando' && k < 10; k += 1) {
    if (p.qe.etapa === 'espera') p.abrirQE(2000 + k);
    const autor = p.qe.autores[p.qe.item];
    const quem = NOMES.filter((n) => n !== autor);
    const v = JSON.stringify(vistaCelular(p, quem[0], 2100 + k));
    assert.ok(!v.includes('historico') && !v.includes('meuVoto":{'), 'durante a votação não vai nada da revelação');
    erraram.push(quem[2]);
    quem.forEach((n, i) => assert.ok(p.responderQE(n, i === 2 ? quem[0] : autor).ok));
  }
  assert.equal(p.fase, 'qeRevelando');
  assert.ok(!vistaCelular(p, 'a', 9000).qe.resultado?.autor, 'no suspense ainda não');
  p.qe.revelado = true;
  const autor = p.qe.autores[0];
  const errou = erraram[0];
  const certo = NOMES.find((n) => n !== autor && n !== errou);
  const rErrou = vistaCelular(p, errou, 9000).qe.resultado;
  const rCerto = vistaCelular(p, certo, 9000).qe.resultado;
  assert.equal(rErrou.acertei, false);
  assert.notEqual(rErrou.meuVoto.nome, autor.toUpperCase());
  assert.deepEqual(rErrou.historico, ['errou']);
  assert.equal(rCerto.acertei, true);
  assert.equal(rCerto.meuVoto.nome, autor.toUpperCase());
  assert.deepEqual(rCerto.historico, ['acertou']);
  const rAutor = vistaCelular(p, autor, 9000).qe.resultado;
  assert.equal(rAutor.enganei, 1);
  assert.deepEqual(nomes(rAutor.enganados), [errou.toUpperCase()]);
  assert.equal(rAutor.enganados[0].votou, rErrou.meuVoto.nome);
  assert.deepEqual(rAutor.historico, ['minha']);
});

test('impostor: quem votou em outro foi enganado; quem não votou não entra', () => {
  const p = partida('impostor', 1);
  const I = p.impostor;
  I.volta = 2;
  p.fase = 'impostorVotando';
  I.etapa = 'votando';
  const [x, y, z] = I.ids.filter((n) => n !== I.impostor);
  I.votos = { [x]: I.impostor, [y]: x };
  assert.ok(!vistaCelular(p, x, 1).impostor.resultado, 'na votação ainda não');
  p.fecharVotacaoImpostor();
  // antes da revelação vai quem votou em quem (a TV já mostra), mas nada diz quem era o impostor
  const antes = vistaCelular(p, y, 1).impostor.resultado;
  const linha = (l, id) => l.find((s) => s.nome === id.toUpperCase());
  assert.deepEqual(nomes(linha(antes.votos, x).eleitores), [y.toUpperCase()]);
  assert.deepEqual(nomes(linha(antes.votos, z).eleitores), []);
  assert.ok(['impostor', 'palavra', 'tema', 'descoberto', 'acertaram', 'enganados'].every((k) => !(k in antes)));
  I.revelado = true;
  const r = vistaCelular(p, y, 1).impostor.resultado;
  assert.deepEqual(nomes(r.enganados), [y.toUpperCase()]);
  assert.deepEqual(nomes(r.acertaram), [x.toUpperCase()]);
  assert.equal(r.meuVoto.nome, x.toUpperCase());
  assert.equal(r.votos[r.impostor.i].nome, I.impostor.toUpperCase());
  assert.deepEqual(nomes(r.votos[r.impostor.i].eleitores), [x.toUpperCase()]);
  assert.equal(vistaCelular(p, z, 1).impostor.resultado.meuVoto, null);
});
