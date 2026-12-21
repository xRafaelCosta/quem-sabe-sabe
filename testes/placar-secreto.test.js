// Placar secreto: na última rodada ninguém vê pontos nem posições; tudo aparece no pódio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';

function banco() {
  const b = [];
  for (let i = 1; i <= 20; i += 1) {
    const n = String(i).padStart(3, '0');
    b.push({ id: `mc-gerais-${n}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P ${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2 });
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

/** Responde tudo (a acerta primeiro, b acerta depois, c erra) até o fim da rodada atual. */
function jogarRodada(p) {
  let t = 1000;
  while (p.fase !== 'fimRodada') {
    if (p.fase === 'lendo') p.abrirRespostas(t);
    if (p.fase === 'respondendo') {
      for (const id of p.participantes()) p.responder(id, id === 'c' ? 0 : 2, t + (id === 'a' ? 100 : 15000));
      if (p.fase === 'respondendo') p.fecharRespostas(t + 200);
    }
    assert.ok(p.avancar(), `avançou de ${p.fase}`);
    t += 1000;
  }
}

test('placar secreto: só na última rodada, até o pódio', () => {
  const p = partidaCom([{ tipo: 'multipla', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }]);
  assert.equal(p.placarSecreto, false, '1ª rodada mostra tudo');
  jogarRodada(p);
  assert.equal(p.placarSecreto, false, 'fim da 1ª rodada ainda mostra');
  p.avancar(); // abertura da última
  assert.equal(p.fase, 'aberturaRodada');
  assert.equal(p.placarSecreto, true);
  p.avancar();
  jogarRodada(p);
  assert.equal(p.placarSecreto, true, 'fim da última rodada continua secreto');
  p.avancar();
  assert.equal(p.fase, 'podio');
  assert.equal(p.placarSecreto, false, 'o pódio revela');
});

test('placar secreto: partida de uma rodada só não esconde nada', () => {
  const p = partidaCom([{ tipo: 'multipla', perguntas: 2 }]);
  assert.equal(p.placarSecreto, false);
});

test('placar secreto: o celular não recebe pontos, posição nem placar', () => {
  const p = partidaCom([{ tipo: 'multipla', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }]);
  jogarRodada(p);
  const antes = vistaCelular(p, 'a', 0);
  assert.equal(antes.secreto, false);
  assert.ok(antes.eu.pontos > 0);
  assert.equal(antes.eu.posicao, 1);
  assert.ok(antes.placar.length, 'quem está longe vê o placar no fim da 1ª rodada');
  p.avancar();
  p.avancar();
  jogarRodada(p);
  const v = vistaCelular(p, 'a', 0);
  assert.equal(v.secreto, true);
  assert.equal(v.eu.pontos, null);
  assert.equal(v.eu.posicao, null);
  assert.equal(v.placar, undefined);
  p.avancar();
  const fim = vistaCelular(p, 'a', 0);
  assert.equal(fim.fase, 'podio');
  assert.ok(fim.eu.pontos > 0, 'no pódio tudo volta');
  assert.equal(fim.eu.posicao, 1);
});

test('placar secreto: no Ladrão, o roubo automático sorteia em vez de pegar o mais rico', () => {
  const p = partidaCom([{ tipo: 'multipla', perguntas: 2 }, { tipo: 'ladrao', perguntas: 3 }]);
  jogarRodada(p);
  p.avancar();
  p.avancar();
  assert.equal(p.placarSecreto, true);
  p.jogador('a').pontos = 9000; // o mais rico
  p.jogador('c').pontos = 100;
  p.rng = () => 0.99; // o sorteio cai no último alvo
  p.abrirRespostas(0);
  p.responder('b', 2, 100);
  p.fecharRespostas(200);
  p.avancar();
  assert.equal(p.fase, 'roubando');
  assert.deepEqual(p.resultado.roubo.alvos, ['a', 'c']);
  const vb = vistaCelular(p, 'b', 300);
  assert.ok(vb.roubo.alvos.every((x) => x.pontos === null), 'o ladrão não vê os pontos dos alvos');
  p.abrirRoubo(1000);
  p.tique(1000 + 12001);
  assert.equal(p.resultado.roubo.automatico, true);
  assert.equal(p.resultado.roubo.vitima, 'c', 'sorteado, não o mais rico');
});
