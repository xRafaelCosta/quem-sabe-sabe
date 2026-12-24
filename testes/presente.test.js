// Presente de Grego (rodada): quem escolhe em cada passo, pontos, segredo do conteúdo e quem cai no meio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { PONTOS } from '../site/js/core/pontuacao.js';
import { GRACA_MS } from '../site/js/core/relampago.js';
import { normalizarConfig, sortearRodadas, ajustarAoGrupo, limitesQtd, rotuloQtd, MIN_JOGADORES } from '../site/js/core/config.js';
import { TEMPO_PRESENTE, FICAR } from '../site/js/core/presente.js';
import { retratoPartida, desempacotar } from '../site/js/comum/espelho.js';
import { QUADROS } from '../site/js/comum/quadros.js';
import { COMO_JOGAR } from '../site/js/comum/visual.js';
import { todasAsFalas } from '../site/js/tv/falas.js';

const banco = Array.from({ length: 10 }, (_, i) => ({
  id: `mc-gerais-${i}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2,
}));

/** Partida com uma rodada de Presente de Grego, já no primeiro presente. */
function partidaPresente({ nomes = ['a', 'b', 'c', 'd'], ultima = false, semente = 7 } = {}) {
  const presente = { tipo: 'presente', perguntas: 1 };
  const outra = { tipo: 'multipla', perguntas: 2 };
  const p = new Partida({ banco, rng: criarRng(semente), historico: new Set() });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas: ultima ? [outra, presente] : [presente, outra], tempo: 'normal', categorias: ['gerais'], miniGames: false });
  assert.ok(p.iniciar('a').ok);
  if (ultima) p.proximaRodada();
  p.avancar(); // abertura -> primeiro presente
  return p;
}

const alvo = (p, id) => p.grego.alvos.indexOf(id);
const naMao = (p) => p.grego.caminho.at(-1);
const passar = (p, para) => p.responderPresente(naMao(p), alvo(p, para));

/** A 1ª pessoa passa para `para` e a TV chega à escolha da 2ª. */
function entregar(p, para) {
  assert.equal(p.fase, 'presenteEntregando');
  assert.deepEqual(passar(p, para), { ok: true });
  p.avancar();
  assert.equal(p.fase, 'presenteDecidindo');
}
const outros = (p, ...fora) => p.ordem.filter((id) => !fora.includes(id));

test('presente: identidade, configuração e partidas prontas', () => {
  assert.ok(QUADROS.presente.nome && QUADROS.presente.slogan && COMO_JOGAR.presente);
  assert.ok(todasAsFalas().some((f) => f.chave.startsWith('f/presente-')));
  assert.equal(MIN_JOGADORES.presente, 3);
  assert.deepEqual(limitesQtd('presente'), { min: 1, max: 1 });
  assert.equal(rotuloQtd({ tipo: 'presente', perguntas: 1 }), 'um presente por pessoa');
  assert.deepEqual(normalizarConfig({ rodadas: [{ tipo: 'presente', perguntas: 9 }] }).rodadas, [{ tipo: 'presente', perguntas: 1 }]);
  const sorteia = (n) => Array.from({ length: 80 }, (_, i) => sortearRodadas('longa', criarRng(i + 1), n)).flat().some((r) => r.tipo === 'presente');
  assert.equal(sorteia(3), true);
  assert.equal(sorteia(2), false, 'com 2 na sala não entra na partida pronta');
  // na personalizada com 2 pessoas, a rodada sai
  const cfg = { pacote: 'personalizado', rodadas: [{ tipo: 'presente', perguntas: 1 }, { tipo: 'multipla', perguntas: 5 }] };
  assert.deepEqual(ajustarAoGrupo(cfg, 2).rodadas.map((r) => r.tipo), ['multipla']);
  assert.equal(ajustarAoGrupo(cfg, 3).rodadas.length, 2);
});

test('presente: a 1ª pessoa é obrigada a passar e não pode mandar para si', () => {
  const p = partidaPresente();
  const [primeiro] = p.grego.caminho;
  assert.equal(p.quemEscolhePresente, primeiro);
  assert.deepEqual(p.responderPresente(primeiro, FICAR), { ok: false, erro: 'obrigado-a-passar' });
  assert.ok(!p.grego.alvos.includes(primeiro));
  const [x, y] = outros(p, primeiro);
  assert.equal(p.responderPresente(x, 0).erro, 'nao-e-sua-vez');
  for (const ruim of [-1, 99, null, '0', 1.5, undefined]) assert.equal(p.responderPresente(primeiro, ruim).erro, 'invalido');
  entregar(p, x);
  assert.deepEqual(p.grego.caminho, [primeiro, x]);
  assert.equal(p.responderPresente(primeiro, alvo(p, y)).erro, 'nao-e-sua-vez', 'a 1ª já escolheu');
});

test('presente: a 2ª pessoa fica e o presente abre na mão dela, valendo 500', () => {
  const p = partidaPresente();
  const [primeiro] = p.grego.caminho;
  const [segundo] = outros(p, primeiro);
  p.grego.bomba = false;
  entregar(p, segundo);
  assert.deepEqual(p.responderPresente(segundo, FICAR), { ok: true });
  assert.equal(p.grego.decisao, 'ficou');
  p.avancar();
  assert.equal(p.fase, 'presenteAbrindo');
  assert.equal(p.jogador(segundo).pontos, 0, 'os pontos só entram quando o presente abre');
  assert.equal(p.revelarPresente(), true);
  assert.equal(p.revelarPresente(), false, 'abre uma vez só');
  assert.equal(p.jogador(segundo).pontos, 500);
  assert.equal(PONTOS.presente, 500);
  assert.equal(p.jogador(primeiro).pontos, 0);
});

test('presente: se a 2ª passar, a 3ª é obrigada a ficar (sem escolha)', () => {
  const p = partidaPresente();
  const [primeiro] = p.grego.caminho;
  const [segundo, terceiro] = outros(p, primeiro);
  p.grego.bomba = true;
  p.jogador(terceiro).pontos = 800;
  entregar(p, segundo);
  assert.ok(!p.grego.alvos.includes(segundo));
  assert.deepEqual(passar(p, terceiro), { ok: true });
  p.avancar();
  assert.equal(p.fase, 'presenteAbrindo');
  assert.equal(p.quemEscolhePresente, null, 'ninguém mais escolhe');
  assert.equal(p.responderPresente(terceiro, 0).erro, 'fora-de-hora');
  assert.equal(p.responderPresente(terceiro, FICAR).erro, 'fora-de-hora');
  p.revelarPresente();
  assert.equal(p.jogador(terceiro).pontos, 300);
  assert.equal(p.jogador(segundo).pontos, 0);
});

test('presente: a 2ª pode devolver para a 1ª, que é obrigada a ficar', () => {
  const p = partidaPresente();
  const [primeiro] = p.grego.caminho;
  const [segundo] = outros(p, primeiro);
  p.grego.bomba = true;
  p.jogador(primeiro).pontos = 1000;
  entregar(p, segundo);
  const v = vistaCelular(p, segundo, 0).presente;
  assert.equal(v.alvos.find((x) => x.devolve).nome, p.jogador(primeiro).nome);
  passar(p, primeiro);
  p.avancar();
  p.revelarPresente();
  assert.deepEqual(p.grego.caminho, [primeiro, segundo, primeiro]);
  assert.equal(p.jogador(primeiro).pontos, 500);
});

test('presente: ninguém fica abaixo de zero, o escudo segura e a última rodada vale dobro', () => {
  const abrirBomba = (op, preparar) => {
    const p = partidaPresente(op);
    const [segundo] = outros(p, p.grego.caminho[0]);
    preparar(p.jogador(segundo));
    p.grego.bomba = true;
    entregar(p, segundo);
    p.responderPresente(segundo, FICAR);
    p.avancar();
    p.revelarPresente();
    return { j: p.jogador(segundo), r: p.resultado.presente };
  };
  assert.equal(abrirBomba({}, (j) => { j.pontos = 200; }).j.pontos, 0);
  const zerado = abrirBomba({}, () => {});
  assert.equal(zerado.j.pontos, 0);
  assert.ok(Object.is(zerado.r.pontos, 0));
  const comEscudo = abrirBomba({}, (j) => { j.pontos = 900; j.escudo = true; });
  assert.deepEqual([comEscudo.j.pontos, comEscudo.j.escudo, comEscudo.r.escudo], [900, false, true]);
  assert.equal(abrirBomba({ ultima: true }, (j) => { j.pontos = 2500; }).j.pontos, 1500);
  const p = partidaPresente({ ultima: true });
  const [segundo] = outros(p, p.grego.caminho[0]);
  p.grego.bomba = false;
  entregar(p, segundo);
  p.responderPresente(segundo, FICAR);
  p.avancar();
  p.revelarPresente();
  assert.equal(p.jogador(segundo).pontos, 1000);
  assert.equal(vistaCelular(p, segundo, 0).presente.resultado.pontos, null, 'placar secreto não entrega a conta');
});

test('presente: cada um começa com um presente uma vez e a rodada acaba', () => {
  const p = partidaPresente({ nomes: ['a', 'b', 'c', 'd', 'e'] });
  const comecou = [];
  while (p.fase !== 'fimRodada') {
    comecou.push(p.grego.caminho[0]);
    assert.equal(p.grego.n, comecou.length);
    assert.equal(p.totalPresentes, 5);
    entregar(p, p.grego.alvos[0]);
    p.responderPresente(naMao(p), FICAR);
    p.avancar();
    p.avancar(); // sem a TV revelar: a revelação acontece agora
  }
  assert.deepEqual(comecou.slice().sort(), ['a', 'b', 'c', 'd', 'e']);
  p.avancar();
  assert.equal(p.fase, 'aberturaRodada');
  assert.equal(p.grego, null);
});

test('presente: metade das vezes é bomba', () => {
  let bombas = 0;
  let total = 0;
  for (let s = 1; s <= 300; s += 1) {
    const p = partidaPresente({ semente: s });
    bombas += p.grego.bomba ? 1 : 0;
    total += 1;
  }
  assert.ok(bombas / total > 0.42 && bombas / total < 0.58, `${bombas} de ${total}`);
});

test('presente: 15 segundos; a 1ª demorou, o jogo sorteia; a 2ª demorou, fica com o presente', () => {
  assert.equal(TEMPO_PRESENTE, 15);
  const p = partidaPresente();
  const [primeiro] = p.grego.caminho;
  assert.equal(p.tique(999999), false, 'sem o relógio ligado (o Zé ainda fala) ninguém perde a vez');
  assert.equal(p.abrirPresente(1000), true);
  assert.equal(p.abrirPresente(2000), false, 'o relógio liga uma vez');
  assert.equal(p.duracao, 15000);
  assert.equal(p.tique(15999), false);
  assert.equal(p.tique(16000), true);
  assert.equal(p.grego.automatico, true);
  const segundo = p.grego.caminho[1];
  assert.ok(segundo && segundo !== primeiro);
  p.avancar();
  p.abrirPresente(20000);
  assert.equal(p.grego.automatico, false);
  assert.equal(p.tique(35000), true);
  assert.deepEqual([p.grego.decisao, p.grego.automatico, p.grego.caminho.length], ['ficou', true, 2]);
  p.avancar();
  assert.equal(p.fase, 'presenteAbrindo');
});

test('presente: quem dirige pode pular cada passo; a pausa segura o relógio e as escolhas', () => {
  const p = partidaPresente();
  p.abrirPresente(1000);
  p.pausar('a', 5000);
  assert.equal(p.responderPresente(naMao(p), 0).erro, 'fora-de-hora');
  p.retomar('a', 105000);
  assert.equal(p.prazo, 116000);
  assert.ok(p.pular('a', 106000).ok);
  assert.equal(p.grego.decisao, 'passou');
  assert.ok(p.pular('a', 106000).ok);
  assert.equal(p.fase, 'presenteDecidindo');
  p.pular('a', 107000);
  assert.equal(p.grego.decisao, 'ficou');
  p.pular('a', 107000);
  assert.equal(p.fase, 'presenteAbrindo');
  p.pular('a', 107000);
  assert.equal(p.fase, 'presenteEntregando');
  assert.equal(p.grego.n, 2);
});

test('presente: só a 1ª pessoa sabe o que tem dentro, até abrir', () => {
  const p = partidaPresente();
  const [primeiro] = p.grego.caminho;
  const [segundo, terceiro] = outros(p, primeiro);
  const conferir = (aberto) => {
    const sabe = p.grego.caminho[0];
    for (const id of p.ordem) {
      const v = vistaCelular(p, id, 0).presente;
      assert.equal('bomba' in v, aberto || id === sabe, `${id} em ${p.fase}`);
    }
    const espelho = desempacotar(JSON.parse(JSON.stringify(retratoPartida(p))));
    assert.equal(typeof espelho.grego.bomba, aberto ? 'boolean' : 'object', 'o computador vê o mesmo que a TV');
  };
  p.grego.bomba = true;
  conferir(false);
  assert.equal(vistaCelular(p, primeiro, 0).presente.bomba, true);
  assert.ok(vistaCelular(p, primeiro, 0).presente.escolho);
  assert.equal(vistaCelular(p, segundo, 0).presente.alvos, null, 'só quem escolhe recebe a lista');
  entregar(p, segundo);
  conferir(false);
  assert.ok(vistaCelular(p, segundo, 0).presente.escolho);
  passar(p, terceiro);
  p.avancar();
  conferir(false);
  p.revelarPresente();
  conferir(true);
  assert.ok(vistaCelular(p, terceiro, 0).presente.souDono);
  p.avancar();
  conferir(false);
});

test('presente: a lista não muda de ordem quando alguém cai durante a escolha', () => {
  const p = partidaPresente();
  const [primeiro] = p.grego.caminho;
  const [x, y] = outros(p, primeiro);
  const antes = p.grego.alvos.slice();
  p.abrirPresente(0);
  p.desconectar(x, 100);
  assert.deepEqual(p.grego.alvos, antes);
  assert.equal(vistaCelular(p, primeiro, 0).presente.alvos[alvo(p, x)].fora, true);
  assert.equal(passar(p, x).erro, 'invalido');
  assert.equal(passar(p, y).ok, true);
  assert.equal(naMao(p), y);
});

test('presente: quem ia escolher caiu, o jogo segue como se o tempo tivesse acabado', () => {
  const p = partidaPresente({ nomes: ['a', 'b', 'c', 'd', 'e'] });
  const [primeiro] = p.grego.caminho;
  p.abrirPresente(0);
  p.desconectar(primeiro, 100);
  assert.equal(p.tique(200), false, 'a conexão pode só ter piscado');
  assert.equal(p.tique(100 + GRACA_MS), true);
  assert.equal(p.grego.decisao, 'passou');
  p.avancar();
  const segundo = naMao(p);
  p.abrirPresente(10000);
  p.desconectar(segundo, 10100);
  assert.equal(p.tique(10100 + GRACA_MS), true);
  assert.equal(p.grego.decisao, 'ficou');
});

test('presente: tiraram quem estava com o presente, vem o próximo; com menos de 3, a rodada acaba', () => {
  const p = partidaPresente({ nomes: ['a', 'b', 'c', 'd', 'e'] });
  const semA = (ids) => ids.find((id) => id !== 'a'); // quem dirige não pode se tirar
  if (p.grego.caminho[0] !== 'a') {
    const [quem] = p.grego.caminho;
    assert.ok(p.tirar('a', p.jogador(quem).nome).ok);
    assert.equal(p.fase, 'presenteEntregando');
    assert.notEqual(p.grego.caminho[0], quem);
  }
  const { n } = p.grego;
  const segundo = semA(p.grego.alvos);
  entregar(p, segundo);
  assert.ok(p.tirar('a', p.jogador(segundo).nome).ok);
  assert.equal(p.fase, 'presenteEntregando');
  assert.equal(p.grego.n, n + 1);
  assert.ok(!p.grego.alvos.includes(segundo));
  // sobram 2: o presente que está no ar termina, e não vem outro
  while (p.ativos().length > 2) p.retirar(semA(p.ativos()), 'lider');
  for (let i = 0; i < 6 && p.fase !== 'fimRodada'; i += 1) p.pular('a', 0);
  assert.equal(p.fase, 'fimRodada');
  assert.equal(p.rodadaIdx, 0);
});

test('presente: quem recebeu saiu da partida antes de abrir', () => {
  const p = partidaPresente({ nomes: ['a', 'b', 'c', 'd', 'e'] });
  const n = p.grego.n;
  const segundo = p.grego.alvos.find((id) => id !== 'a');
  passar(p, segundo);
  p.retirar(segundo, 'lider');
  p.avancar();
  assert.equal(p.fase, 'presenteEntregando', 'o presente ia para quem saiu: vem o próximo');
  assert.equal(p.grego.n, n + 1);
  const outro = p.grego.alvos.find((id) => id !== 'a');
  p.grego.bomba = false;
  entregar(p, outro);
  p.responderPresente(outro, FICAR);
  p.avancar();
  p.retirar(outro, 'lider');
  p.revelarPresente();
  assert.equal(p.jogador(outro).pontos, 0);
});

test('presente: quem caiu na vez de começar deixa para depois', () => {
  const p = partidaPresente({ nomes: ['a', 'b', 'c', 'd', 'e'] });
  const seguinte = p.grego.fila[0];
  p.desconectar(seguinte, 0);
  entregar(p, p.grego.alvos.find((id) => id !== seguinte));
  p.responderPresente(naMao(p), FICAR);
  p.avancar();
  p.avancar();
  assert.notEqual(p.grego.caminho[0], seguinte);
  assert.ok(p.grego.fila.includes(seguinte));
});

test('presente: com 2 na sala a rodada é pulada; nova partida começa limpa', () => {
  const p = partidaPresente({ nomes: ['a', 'b', 'c'] });
  p.encerrar('a');
  p.novaPartida('a');
  assert.equal(p.grego, null);
  const q = new Partida({ banco, rng: criarRng(3), historico: new Set() });
  ['a', 'b'].forEach((n) => q.entrar(n, n));
  q.configurar('a', { rodadas: [{ tipo: 'presente', perguntas: 1 }], tempo: 'normal' });
  q.iniciar('a');
  q.avancar();
  assert.equal(q.fase, 'fimRodada');
});
