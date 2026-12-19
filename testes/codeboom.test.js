import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { coresDoChute, possibilidades, codigoValido } from '../site/js/core/codeboom.js';
import { PONTOS } from '../site/js/core/pontuacao.js';

function partidaBoom(nomes = ['a', 'b', 'c'], turnos = 6, sozinha = true) {
  const rodadas = sozinha ? [{ tipo: 'codeboom', perguntas: turnos }] : [{ tipo: 'codeboom', perguntas: turnos }, { tipo: 'multipla', perguntas: 2 }];
  const banco = Array.from({ length: 10 }, (_, i) => ({ id: `mc-gerais-${i}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2 }));
  const p = new Partida({ banco, rng: criarRng(3), historico: new Set() });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas, tempo: 'normal', categorias: ['gerais'] });
  assert.ok(p.iniciar('a').ok);
  p.avancar(); // abertura -> esconder os códigos
  return p;
}

test('Code BOOM: cores, possibilidades e código válido', () => {
  assert.deepEqual(coresDoChute([1, 2], [1, 5]), ['v', 'r']);
  assert.deepEqual(coresDoChute([4, 4], [4, 4]), ['v', 'v'], 'pode repetir dígito');
  assert.deepEqual(codigoValido(['0', 9]), [0, 9]);
  assert.equal(codigoValido([1, 10]), null);
  assert.equal(codigoValido([1]), null);
  const pos = possibilidades([{ codigo: [1, 5], cores: ['v', 'r'] }, { codigo: [3, 2], cores: ['r', 'r'] }]);
  assert.deepEqual(pos, [{ certo: 1, fora: [3] }, { certo: null, fora: [2, 5] }]);
});

test('Code BOOM: cada um é alvo uma vez por turno, todos chutam juntos, acertou destrói', () => {
  const p = partidaBoom(['a', 'b', 'c'], 6, false);
  assert.equal(p.fase, 'escolhendoCodigo');
  assert.equal(p.definirCodigo('a', [1, 2]).ok, true);
  assert.equal(p.definirCodigo('b', [9, 9]).ok, true);
  assert.equal(p.definirCodigo('c', [1, 11]).erro, 'invalido');
  assert.equal(p.avancar(), false, 'espera todos esconderem');
  p.definirCodigo('c', [5, 0]);
  assert.equal(vistaCelular(p, 'a', 0).boom.meuCodigo.join(''), '12');
  p.avancar();
  // turno 1, alvo a: b e c chutam
  assert.equal(p.fase, 'chutandoBoom');
  assert.equal(p.boom.alvo, 'a');
  assert.deepEqual(p.participantes(), ['b', 'c']);
  assert.equal(p.chutar('b', [1, 3]).erro, 'fora-de-hora', 'só depois do Zé anunciar');
  p.abrirChutes(0);
  assert.equal(p.chutar('a', [1, 2]).erro, 'nao-participa', 'o alvo não chuta em si');
  assert.equal(p.chutar('b', [1, 3]).fechou, false);
  assert.equal(p.chutar('b', [1, 4]).erro, 'ja-chutou');
  const vc = vistaCelular(p, 'c', 100).boom;
  assert.equal(vc.historico.length, 0, 'o chute dos outros só aparece quando fecha');
  assert.equal(vc.jogadores.find((j) => j.id === 'a').codigo, null, 'o código dos outros nunca vai pro celular');
  assert.equal(p.chutar('c', [7, 2]).fechou, true);
  assert.equal(p.fase, 'revelandoBoom');
  assert.deepEqual(p.boom.chutes.a.map((c) => c.cores), [['v', 'r'], ['r', 'v']]);
  assert.equal(p.resultado.boom.destruido, false);
  // turno 1, alvo b: antes de chutar, o histórico de b (vazio) e depois o de a continua guardado
  p.avancar();
  assert.equal(p.boom.alvo, 'b');
  p.abrirChutes(1000);
  p.chutar('a', [9, 9]);
  p.chutar('c', [9, 9]);
  assert.equal(p.resultado.boom.destruido, true);
  assert.deepEqual(p.resultado.boom.acertaram, ['a', 'c'], 'os dois acertaram juntos: os dois destroem');
  assert.equal(p.jogador('a').pontos, PONTOS.boomDestruir);
  assert.equal(p.jogador('c').pontos, PONTOS.boomDestruir);
  assert.deepEqual(p.boom.vivos, ['a', 'c']);
  // alvo c; depois o turno 2 começa com a (b foi destruído e não é mais alvo)
  p.avancar();
  assert.equal(p.boom.alvo, 'c');
  assert.deepEqual(p.participantes(), ['a', 'b'], 'quem foi destruído continua chutando');
  p.abrirChutes(2000);
  assert.equal(p.tique(2000 + 20001), true, 'acabou o tempo: fecha com quem chutou');
  p.avancar();
  assert.equal(p.boom.turno, 2);
  assert.equal(p.boom.alvo, 'a');
  const va = vistaCelular(p, 'b', 3000).boom;
  assert.equal(va.historico.length, 2, 'antes de chutar, aparece tudo que já chutaram contra o alvo');
  assert.deepEqual(va.possibilidades, [{ certo: 1, fora: [7] }, { certo: 2, fora: [3] }]);
  p.abrirChutes(3000);
  p.chutar('b', [1, 2]);
  p.chutar('c', [0, 0]);
  assert.equal(p.resultado.boom.destruido, true);
  assert.deepEqual(p.boom.vivos, ['c']);
  assert.equal(p.jogador('b').pontos, PONTOS.boomDestruir, 'destruído também pontua ao destruir');
  p.avancar();
  assert.equal(p.fase, 'boomFinal', 'sobrou um: fim');
  assert.deepEqual(p.resultado.boom.sobreviventes, ['c']);
  assert.equal(p.jogador('c').pontos, PONTOS.boomDestruir + PONTOS.boomSobrevivente);
  assert.deepEqual(vistaCelular(p, 'a', 4000).boom.jogadores.find((j) => j.id === 'c').codigo, [5, 0], 'no fim os códigos aparecem');
  p.avancar();
  assert.equal(p.fase, 'fimRodada');
  p.avancar();
  assert.equal(p.boom, null, 'a próxima rodada começa limpa');
});

test('Code BOOM: com 2 jogadores, quem descobrir primeiro vence; limite de turnos dá bônus a todos de pé', () => {
  const p = partidaBoom(['a', 'b'], 3, false);
  p.definirCodigo('a', [3, 3]);
  p.abrirCodigos(0);
  assert.equal(p.tique(30001), true, 'quem não escolheu ganha um código sorteado');
  assert.ok(p.boom.codigos.b);
  p.avancar();
  for (let t = 0; t < 6; t += 1) {
    assert.equal(p.fase, 'chutandoBoom');
    p.abrirChutes(t * 1000);
    p.tique(t * 1000 + 20001); // ninguém chuta
    p.avancar();
  }
  assert.equal(p.fase, 'boomFinal', '3 turnos de 2 alvos');
  assert.deepEqual(p.resultado.boom.sobreviventes, ['a', 'b']);
  assert.equal(p.jogador('a').pontos, PONTOS.boomSobrevivente, 'a primeira rodada não dobra');
});

test('Code BOOM: na última rodada dobra', () => {
  const p = partidaBoom(['a', 'b']);
  p.definirCodigo('a', [1, 1]);
  p.definirCodigo('b', [2, 2]);
  p.avancar();
  p.abrirChutes(0);
  p.chutar('b', [1, 1]);
  assert.equal(p.jogador('b').pontos, 2 * PONTOS.boomDestruir);
  p.avancar();
  assert.equal(p.fase, 'boomFinal');
  assert.equal(p.jogador('b').pontos, 2 * (PONTOS.boomDestruir + PONTOS.boomSobrevivente));
});
