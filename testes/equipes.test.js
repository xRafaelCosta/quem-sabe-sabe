// Modo Equipes: a partida inteira em duas equipes. Sorteio, líder e nome, pontos da equipe, ninguém contra
// a própria equipe, quem chega ou cai no meio, desempate e a vista dos celulares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Partida, SAIR_MS } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { PONTOS } from '../site/js/core/pontuacao.js';
import { normalizarConfig, configDoPacote, comModo, sortearRodadas, ajustarAoGrupo } from '../site/js/core/config.js';
import { mesmaConfig, jogosDoModo } from '../site/js/core/menu.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { guardarPartida, restaurarPartida } from '../site/js/core/guardar.js';
import {
  faltamParaEquipes, avisoEquipes, limparNomeEquipe, nomeDaEquipe, intercalar, equipeNaFrente, TAMANHO_NOME_EQUIPE, TEMPO_NOME_EQUIPE,
} from '../site/js/core/equipes.js';

const banco = Array.from({ length: 80 }, (_, i) => ({
  id: `mc-gerais-${i}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2,
})).concat(Array.from({ length: 40 }, (_, i) => ({
  id: `pi-gerais-${i}`, tipo: 'pistas', categoria: 'gerais', dificuldade: 'facil', tema: 'Coisa', pistas: ['1', '2', '3'], resposta: `resposta ${i}`, aceitas: [],
})), Array.from({ length: 10 }, (_, i) => ({
  id: `es-gerais-${i}`, tipo: 'estimativa', categoria: 'gerais', dificuldade: 'facil', enunciado: `Q${i}`, resposta: 100, unidade: 'm',
})));

/** Partida no modo Equipes, parada no sorteio. */
function nova({ n = 4, rodadas = [{ tipo: 'multipla', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }], semente = 7 } = {}) {
  const p = new Partida({ banco, rng: criarRng(semente), historico: new Set() });
  'abcdefghijklmnop'.slice(0, n).split('').forEach((x) => p.entrar(x, x.toUpperCase()));
  p.configurar('a', { rodadas, tempo: 'normal', categorias: ['gerais'], miniGames: false, equipes: true });
  assert.ok(p.iniciar('a').ok);
  return p;
}

/** Passa pelo sorteio e pelos nomes até a abertura da primeira rodada. */
function ateRodada(p, nomes = ['Os Feras', 'Só Alegria']) {
  p.avancar();
  p.abrirNomes(0);
  nomes.forEach((nome, lado) => { if (nome) p.nomearEquipe(p.equipes.lideres[lado], nome); });
  if (p.fase === 'equipesNome') p.fecharNomes();
  p.avancar();
  assert.equal(p.fase, 'aberturaRodada');
  return p;
}

let relogio = 1000;
function jogar(p, certos) {
  assert.equal(p.fase, 'lendo');
  relogio += 60000;
  p.abrirRespostas(relogio);
  const certa = p.pergunta.correta;
  for (const id of p.participantes()) if (p.fase === 'respondendo') p.responder(id, certos.includes(id) ? certa : (certa + 1) % 4, relogio + 19000);
  assert.equal(p.fase, 'revelando');
}

test('equipes: contas soltas (número par, nome, revezar os lados)', () => {
  assert.deepEqual([1, 3, 4, 5, 6, 15, 16].map(faltamParaEquipes), [3, 1, 0, 1, 0, 1, 0]);
  assert.equal(avisoEquipes(4), null);
  assert.match(avisoEquipes(2), /4 pessoas: faltam 2/);
  assert.match(avisoEquipes(5), /número par: são 5 pessoas, falta 1/);
  assert.equal(limparNomeEquipe('  Os   Feras  '), 'Os Feras');
  assert.ok(limparNomeEquipe('x'.repeat(99)).length <= TAMANHO_NOME_EQUIPE);
  assert.equal(nomeDaEquipe({ nomes: [null, 'Feras'] }, 0), 'Equipe Azul');
  assert.equal(nomeDaEquipe({ nomes: [null, 'Feras'] }, 1), 'Feras');
  assert.deepEqual(intercalar(['a1', 'a2', 'b1', 'b2'], (x) => x[0]), ['a1', 'b1', 'a2', 'b2']);
  assert.equal(equipeNaFrente([5, 5]), null);
  assert.equal(equipeNaFrente([5, 9]), 1);
});

test('equipes: a configuração leva o modo e tira a rodada Time contra Time', () => {
  assert.equal(normalizarConfig({ ...configDoPacote('normal') }).equipes, undefined);
  assert.equal(normalizarConfig({ ...configDoPacote('normal'), equipes: 'sim' }).equipes, undefined);
  const cfg = normalizarConfig({ pacote: 'personalizado', rodadas: [{ tipo: 'times', perguntas: 5 }, { tipo: 'multipla', perguntas: 5 }], equipes: true });
  assert.equal(cfg.equipes, true);
  assert.deepEqual(cfg.rodadas.map((r) => r.tipo), ['multipla']);
  assert.deepEqual(normalizarConfig({ rodadas: [{ tipo: 'times', perguntas: 5 }], equipes: true }).rodadas.map((r) => r.tipo), ['multipla']);
  for (let s = 0; s < 80; s += 1) {
    assert.ok(!sortearRodadas('longa', criarRng(s), 8, true).some((r) => r.tipo === 'times'));
    // na partida pronta entra outra no lugar, e a quantidade não muda
    const pronta = { pacote: 'normal', rodadas: [{ tipo: 'times', perguntas: 5 }, ...sortearRodadas('normal', criarRng(s), 8, true).slice(0, 4)], tempo: 'normal', categorias: ['gerais'] };
    const trocada = comModo(pronta, true, criarRng(s));
    assert.equal(trocada.rodadas.length, 5);
    assert.ok(!trocada.rodadas.some((r) => r.tipo === 'times'));
    assert.ok(!ajustarAoGrupo(trocada, 4, criarRng(s)).rodadas.some((r) => r.tipo === 'times'));
  }
  const ind = { pacote: 'normal', rodadas: [{ tipo: 'multipla', perguntas: 5 }], tempo: 'normal', categorias: ['gerais'] };
  assert.ok(!mesmaConfig(ind, comModo(ind, true)));
  assert.ok(mesmaConfig(ind, comModo(comModo(ind, true), false)));
  assert.ok(!jogosDoModo(true).includes('times') && jogosDoModo(false).includes('times'));
});

test('equipes: só começa com número par, a partir de 4', () => {
  for (const n of [2, 3, 5, 7]) {
    const p = new Partida({ banco, rng: criarRng(1), historico: new Set() });
    'abcdefgh'.slice(0, n).split('').forEach((x) => p.entrar(x, x));
    p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 3 }], equipes: true });
    assert.deepEqual(p.iniciar('a'), { ok: false, erro: 'equipes' });
    assert.equal(p.fase, 'lobby');
    p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 3 }] });
    assert.ok(p.iniciar('a').ok, 'no individual começa');
    assert.equal(p.equipes, null);
  }
  for (const n of [4, 6, 16]) {
    const p = nova({ n });
    assert.equal(p.fase, 'equipesSorteio');
    assert.deepEqual(p.equipes.ids.map((x) => x.length), [n / 2, n / 2]);
  }
});

test('equipes: sortear de novo muda a divisão, só quem dirige e só no sorteio', () => {
  const p = nova({ n: 4 });
  const antes = JSON.stringify(p.equipes.ids);
  assert.equal(p.sortearEquipes('b').ok, false);
  assert.ok(p.sortearEquipes('a').ok);
  assert.notEqual(JSON.stringify(p.equipes.ids), antes);
  assert.equal(p.equipes.sorteio, 2);
  p.avancar();
  assert.equal(p.sortearEquipes('a').ok, false);
});

test('equipes: um líder sorteado de cada lado escreve o nome', () => {
  const p = nova({ n: 6 });
  p.avancar();
  assert.equal(p.fase, 'equipesNome');
  const [l0, l1] = p.equipes.lideres;
  assert.ok(p.equipes.ids[0].includes(l0) && p.equipes.ids[1].includes(l1));
  p.abrirNomes(0);
  assert.equal(p.prazo, TEMPO_NOME_EQUIPE * 1000);
  const comum = p.equipes.ids[0].find((x) => x !== l0);
  assert.equal(p.nomearEquipe(comum, 'Eu mando').erro, 'nao-e-lider');
  assert.equal(p.nomearEquipe(l0, '   ').erro, 'invalido');
  assert.ok(p.nomearEquipe(l0, 'Os Feras').ok);
  assert.equal(p.nomearEquipe(l0, 'Outro').erro, 'ja-escreveu');
  assert.equal(p.nomearEquipe(l1, 'os feras').erro, 'repetido');
  assert.equal(p.equipes.repetido[1], true);
  assert.ok(p.nomearEquipe(l1, 'Só Alegria').fechou);
  assert.equal(p.fase, 'equipesProntas');
  assert.deepEqual([0, 1].map((k) => nomeDaEquipe(p.equipes, k)), ['Os Feras', 'Só Alegria']);
  p.avancar();
  assert.equal(p.fase, 'aberturaRodada');
});

test('equipes: quem não escreve a tempo fica com a cor; líder que cai é trocado', () => {
  const p = nova({ n: 4 });
  p.avancar();
  p.abrirNomes(0);
  const [l0, l1] = p.equipes.lideres;
  p.nomearEquipe(l0, 'Feras');
  p.desconectar(l1, 1000);
  p.tique(2000);
  assert.equal(p.equipes.lideres[1], l1, 'a conexão pode só ter piscado');
  p.tique(9000);
  assert.notEqual(p.equipes.lideres[1], l1);
  assert.equal(p.fase, 'equipesNome');
  p.tique(31000);
  assert.equal(p.fase, 'equipesProntas');
  assert.equal(nomeDaEquipe(p.equipes, 1), 'Equipe Laranja');
});

test('equipes: quem acerta soma para a equipe toda, e ninguém tem pontos só seus', () => {
  const p = ateRodada(nova({ n: 4 }));
  p.avancar();
  const [A, B] = p.equipes.ids;
  jogar(p, [A[0], A[1], B[0]]);
  assert.deepEqual(p.equipes.pontos, [PONTOS.acerto * 2, PONTOS.acerto]);
  assert.deepEqual(p.equipes.antes, [0, 0]);
  assert.equal(p.saldo(A[0]), PONTOS.acerto * 2);
  assert.equal(p.saldo(B[1]), PONTOS.acerto);
  assert.ok([...p.jogadores.values()].every((j) => j.pontos === 0));
  assert.deepEqual(p.rankingEquipes(), [0, 1]);
  assert.equal(p.resultado.porJogador[A[0]].pontos, PONTOS.acerto, 'na resposta aparece o que cada um trouxe');
});

test('equipes: na Aposta a perda sai do total da equipe e nunca passa de zero', () => {
  const p = ateRodada(nova({ n: 4, rodadas: [{ tipo: 'aposta', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }] }));
  p.avancar();
  const [A, B] = p.equipes.ids;
  p.equipes.pontos = [300, 300];
  p.abrirApostas(0);
  for (const id of p.ativos()) p.apostar(id, 500);
  jogar(p, [A[1]]);
  // A: +500 entra antes, e o colega que errou perde os 500 dele; B: os dois erram, mas só há 300
  assert.deepEqual(p.equipes.pontos, [300, 0]);
  assert.equal(p.resultado.porJogador[A[0]].pontos, -500);
  assert.deepEqual(B.map((id) => Math.abs(p.resultado.porJogador[id].pontos)).sort(), [0, 300]);
});

test('equipes: o Ladrão rouba da equipe rival, sem escolher', () => {
  const p = ateRodada(nova({ n: 4, rodadas: [{ tipo: 'ladrao', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }] }));
  p.avancar();
  const [A, B] = p.equipes.ids;
  p.equipes.pontos = [0, 1000];
  jogar(p, [A[0]]);
  const ganhou = p.equipes.pontos[0];
  p.avancar();
  assert.equal(p.fase, 'roubando');
  assert.equal(p.resultado.roubo.equipe, 1);
  assert.equal(p.abrirRoubo(0), false, 'não tem escolha para esperar');
  assert.ok(p.roubarSozinho());
  assert.deepEqual(p.equipes.pontos, [ganhou + PONTOS.roubo, 1000 - PONTOS.roubo]);
  p.avancar();
  // o escudo de qualquer um da equipe roubada protege todos
  p.jogador(B[1]).escudo = true;
  jogar(p, [A[0]]);
  p.avancar();
  p.roubarSozinho();
  assert.equal(p.equipes.pontos[1], 1000 - PONTOS.roubo);
  assert.equal(p.resultado.roubo.escudo, true);
  assert.equal(p.jogador(B[1]).escudo, false);
});

test('equipes: rival sem pontos não é roubada', () => {
  const p = ateRodada(nova({ n: 4, rodadas: [{ tipo: 'ladrao', perguntas: 2 }] }));
  p.avancar();
  jogar(p, [p.equipes.ids[0][0]]);
  assert.equal(p.resultado.roubo, null);
});

test('equipes: X1 e Três Pistas são sempre contra a rival, e todos jogam', () => {
  for (const n of [4, 6, 8, 12]) {
    for (let s = 1; s < 8; s += 1) {
      const p = ateRodada(nova({ n, semente: s, rodadas: [{ tipo: 'x1', perguntas: 1 }, { tipo: 'pistas', perguntas: 1 }] }));
      p.avancar();
      const duelos = [];
      let t = 0;
      while (p.fase !== 'fimRodada' && t < 400) {
        t += 1;
        if (p.fase === 'desafiando') {
          assert.ok(p.x1.alvos.length && p.x1.alvos.every((x) => p.ladoDe(x) !== p.ladoDe(p.x1.desafiante)));
          assert.equal(p.x1.repescagem, false);
          p.desafiarSozinho();
          duelos.push([p.x1.desafiante, p.x1.escolhido]);
        } else if (p.fase === 'x1Votando') p.fecharVotosDuelo();
        else if (p.fase === 'lendo') { relogio += 60000; p.abrirRespostas(relogio); p.responder(p.x1.desafiante, 2, relogio + 10); continue; }
        p.avancar();
      }
      assert.equal(duelos.length, n / 2);
      assert.equal(new Set(duelos.flat()).size, n);
      // quem desafia reveza entre as equipes
      const lados = duelos.map(([a]) => p.ladoDe(a));
      assert.ok(Math.abs(lados.filter((x) => x === 0).length - lados.filter((x) => x === 1).length) <= 1);
      while (p.fase !== 'aberturaRodada') p.avancar();
      p.avancar();
      const comecou = {};
      for (let i = 0; i < p.rodada.perguntas.length; i += 1) {
        const [a, b] = p.duelo.ids;
        assert.notEqual(p.ladoDe(a), p.ladoDe(b));
        comecou[a] = (comecou[a] ?? 0) + 1;
        if (p.fase === 'pistasVotando') { p.fecharVotosDuelo(); p.avancar(); }
        relogio += 60000;
        p.abrirRespostas(relogio);
        p.fecharRespostas(relogio + 10);
        p.avancar();
      }
      assert.equal(Object.keys(comecou).length, n);
      assert.ok(Object.values(comecou).every((x) => x === 1));
    }
  }
});

test('equipes: com 3 contra 1 no X1, quem sobra enfrenta de novo alguém da rival', () => {
  const p = ateRodada(nova({ n: 6, rodadas: [{ tipo: 'x1', perguntas: 1 }] }));
  const B = p.equipes.ids[1].slice();
  p.retirar(B[0], 'caiu');
  p.retirar(B[1], 'caiu');
  p.avancar();
  let duelos = 0;
  for (let t = 0; t < 400 && p.fase !== 'fimRodada'; t += 1) {
    if (p.fase === 'desafiando') {
      assert.ok(p.x1.alvos.every((x) => p.ladoDe(x) !== p.ladoDe(p.x1.desafiante)));
      p.desafiarSozinho();
      duelos += 1;
    } else if (p.fase === 'x1Votando') p.fecharVotosDuelo();
    else if (p.fase === 'lendo') { relogio += 60000; p.abrirRespostas(relogio); p.responder(p.x1.desafiante, 2, relogio + 10); continue; }
    p.avancar();
  }
  assert.equal(p.fase, 'fimRodada');
  assert.equal(duelos, 3);
});

test('equipes: na Berlinda só a rival aposta', () => {
  const bq = banco.concat(Array.from({ length: 10 }, (_, i) => ({ id: `pg-gerais-${i}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'medio', pergunta: `X${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 1 })));
  const p = new Partida({ banco: bq, rng: criarRng(3), historico: new Set() });
  'abcdef'.split('').forEach((x) => p.entrar(x, x));
  p.configurar('a', { rodadas: [{ tipo: 'berlinda', perguntas: 1 }], equipes: true, categorias: ['gerais'], miniGames: false });
  assert.ok(p.iniciar('a').ok);
  ateRodada(p);
  p.avancar();
  assert.equal(p.fase, 'apostando');
  const rivais = p.equipes.ids[1 - p.ladoDe(p.sorteado)];
  assert.deepEqual(p.apostadores().slice().sort(), rivais.slice().sort());
  p.abrirApostas(0);
  const colega = p.equipes.ids[p.ladoDe(p.sorteado)].find((x) => x !== p.sorteado);
  assert.equal(p.apostar(colega, true).erro, 'nao-participa');
  rivais.forEach((x) => p.apostar(x, true));
  assert.equal(p.fase, 'lendo');
});

test('equipes: no Code BOOM só a rival chuta, e acaba quando sobra uma equipe', () => {
  const p = ateRodada(nova({ n: 4, rodadas: [{ tipo: 'codeboom', perguntas: 6 }, { tipo: 'multipla', perguntas: 2 }] }));
  p.avancar();
  const [A, B] = p.equipes.ids;
  for (const id of p.ativos()) p.definirCodigo(id, [1, 2]);
  p.avancar();
  let t = 0;
  while (p.fase !== 'boomFinal' && t < 60) {
    t += 1;
    if (p.fase === 'chutandoBoom') {
      const alvo = p.boom.alvo;
      assert.ok(p.chutadoresBoom().every((x) => p.ladoDe(x) !== p.ladoDe(alvo)));
      p.abrirChutes(0);
      // só a equipe A descobre os códigos
      for (const id of p.chutadoresBoom()) p.chutar(id, A.includes(id) ? [1, 2] : [3, 4]);
    }
    p.avancar();
  }
  assert.equal(p.fase, 'boomFinal');
  assert.deepEqual(p.boom.sobreviventes.slice().sort(), A.slice().sort());
  assert.ok(B.every((id) => p.boom.destruidos.some((d) => d.id === id)));
  assert.equal(p.equipes.pontos[0], 4 * PONTOS.boomDestruir + 2 * PONTOS.boomSobrevivente);
  assert.equal(p.equipes.pontos[1], 0);
});

test('equipes: o Coringa vai para alguém da equipe que está atrás; empatou, não tem', () => {
  const p = ateRodada(nova({ n: 4 }));
  p.avancar();
  assert.equal(p.lanterna(), null);
  p.equipes.pontos = [100, 50];
  assert.equal(p.ladoDe(p.lanterna()), 1);
});

test('equipes: quem chega no meio completa a equipe menor; sozinho, espera mais um', () => {
  const p = ateRodada(nova({ n: 4, rodadas: Array.from({ length: 4 }, () => ({ tipo: 'multipla', perguntas: 2 })) }));
  p.entrar('x', 'X');
  p.proximaRodada();
  assert.equal(p.ladoDe('x'), null);
  assert.equal(p.jogador('x').ativo, false);
  assert.deepEqual(p.esperandoEquipe(), ['x']);
  p.entrar('y', 'Y');
  p.proximaRodada();
  assert.deepEqual(p.equipes.ids.map((l) => l.length), [3, 3]);
  assert.ok(p.jogador('x').ativo && p.jogador('y').ativo);
  assert.notEqual(p.ladoDe('x'), p.ladoDe('y'));
  // alguém sai da equipe 0: quem chega entra nela
  p.retirar(p.equipes.ids[0][0], 'caiu');
  p.entrar('z', 'Z');
  p.proximaRodada();
  assert.equal(p.ladoDe('z'), 0);
});

test('equipes: quem cai deixa os pontos na equipe e volta para ela', () => {
  const p = ateRodada(nova({ n: 4 }));
  p.avancar();
  const [A] = p.equipes.ids;
  jogar(p, [A[0]]);
  p.desconectar(A[0], 0);
  p.tirarQuemCaiu(SAIR_MS + 1);
  assert.equal(p.jogador(A[0]).saiu, 'caiu');
  assert.equal(p.equipes.pontos[0], PONTOS.acerto);
  assert.deepEqual(p.membros(0), [A[1]]);
  p.entrar(A[0], 'volta');
  p.avancar();
  assert.equal(p.jogador(A[0]).ativo, true);
  assert.equal(p.ladoDe(A[0]), 0);
});

test('equipes: empate no fim vai para o desempate das duas equipes', () => {
  const p = ateRodada(nova({ n: 4, rodadas: [{ tipo: 'multipla', perguntas: 2 }] }));
  p.avancar();
  const [A, B] = p.equipes.ids;
  jogar(p, []);
  p.equipes.pontos = [700, 700];
  while (p.fase !== 'fimRodada') { if (p.fase === 'lendo') jogar(p, []); p.avancar(); }
  assert.equal(p.empatadosNoTopo().length, 4);
  p.avancar();
  assert.ok(p.desempate);
  relogio += 60000;
  p.abrirRespostas(relogio);
  const certa = p.pergunta.resposta;
  p.responder(A[0], certa + 5, relogio + 100);
  p.responder(A[1], certa + 9, relogio + 100);
  p.responder(B[0], certa + 1, relogio + 100);
  p.responder(B[1], certa + 50, relogio + 100);
  p.avancar();
  assert.equal(p.fase, 'podio');
  assert.deepEqual(p.rankingEquipes(), [1, 0]);
  assert.equal(p.equipesEmpatadas, false);
  assert.deepEqual(p.equipes.pontos, [700, 700]);
});

test('equipes: zero a zero acaba empatado, e a partida nova esquece as equipes', () => {
  const p = ateRodada(nova({ n: 4 }));
  p.encerrar('a');
  assert.equal(p.equipesEmpatadas, true);
  assert.ok(p.novaPartida('a').ok);
  assert.equal(p.equipes, null);
  assert.equal(p.config.equipes, true, 'o modo escolhido fica para a próxima');
});

test('equipes: a partida guardada volta com as equipes, os nomes e os totais', () => {
  const p = ateRodada(nova({ n: 4 }));
  p.avancar();
  jogar(p, [p.equipes.ids[0][0]]);
  const volta = restaurarPartida(JSON.parse(JSON.stringify(guardarPartida(p))), { banco, historico: new Set(), rng: criarRng(1), em: 0, agora: 0 });
  assert.deepEqual(volta.equipes, p.equipes);
  assert.equal(nomeDaEquipe(volta.equipes, 0), 'Os Feras');
});

test('equipes: no motor, todo ponto passa por somar (jogo novo que some direto quebra o modo)', () => {
  const codigo = readFileSync(new URL('../site/js/core/partida.js', import.meta.url), 'utf8');
  const diretos = codigo.split('\n').filter((l) => /\.pontos\s*[+-]=/.test(l) && !/porJogador\[|\br\.pontos/.test(l));
  assert.deepEqual(diretos.map((l) => l.trim()), ['if (!this.equipes) { this.jogadores.get(id).pontos += pontos; return; }']);
});

test('equipes: o voto certo no duelo paga a equipe de quem votou', () => {
  const p = ateRodada(nova({ n: 6, rodadas: [{ tipo: 'pistas', perguntas: 1 }, { tipo: 'multipla', perguntas: 2 }] }));
  p.avancar();
  assert.equal(p.fase, 'pistasVotando');
  const [x, y] = p.duelo.ids;
  const doX = p.votantesDuelo().filter((id) => p.ladoDe(id) === p.ladoDe(x));
  const doY = p.votantesDuelo().filter((id) => p.ladoDe(id) === p.ladoDe(y));
  assert.equal(doX.length, 2);
  assert.equal(doY.length, 2);
  p.abrirVotosDuelo(1000);
  for (const id of [...doX, doY[0]]) p.votarDuelo(id, 0); // votam em quem começa
  p.votarDuelo(doY[1], 1);
  p.avancar();
  p.abrirRespostas(100000);
  p.responder(x, p.pergunta.resposta, 101000);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.equipes.pontos[p.ladoDe(x)], p.resultado.porJogador[x].pontos + 2 * PONTOS.votoDuelo);
  assert.equal(p.equipes.pontos[p.ladoDe(y)], PONTOS.votoDuelo);
});

test('equipes: o celular recebe as equipes, os pontos da equipe e, para o líder, a hora do nome', () => {
  const p = nova({ n: 4 });
  const [minha] = [p.ladoDe('a')];
  let v = vistaCelular(p, 'a', 0);
  assert.equal(v.fase, 'equipesSorteio');
  assert.equal(v.equipes.minha, minha);
  assert.equal(v.equipes.times.flatMap((t) => t.membros).length, 4);
  assert.equal(v.equipes.nome, undefined);
  p.avancar();
  p.abrirNomes(0);
  const [lider] = p.equipes.lideres;
  const outro = p.equipes.ids[0].find((id) => id !== lider);
  assert.equal(vistaCelular(p, lider, 10000).equipes.nome.escrevo, true);
  assert.equal(vistaCelular(p, lider, 10000).equipes.nome.restanteMs, TEMPO_NOME_EQUIPE * 1000 - 10000);
  assert.equal(vistaCelular(p, outro, 10000).equipes.nome.escrevo, false);
  p.nomearEquipe(lider, 'Os Feras');
  assert.equal(vistaCelular(p, lider, 10000).equipes.nome.escrevo, false);
  p.fecharNomes();
  p.avancar();
  p.avancar();
  jogar(p, [lider]);
  v = vistaCelular(p, outro, 0);
  assert.deepEqual(v.equipes.times.map((t) => t.nome), ['Os Feras', 'Equipe Laranja']);
  assert.equal(v.equipes.times[0].antes, 0);
  assert.ok(v.equipes.times[0].pontos >= 500);
  assert.equal(v.eu.pontos, v.equipes.times[0].pontos, 'quem não acertou também tem os pontos da equipe');
  assert.deepEqual([v.eu.posicao, v.eu.total], [1, 2]);
  assert.equal(v.placar, undefined, 'não tem placar de pessoas');
  assert.equal(vistaCelular(p, p.equipes.ids[1][0], 0).eu.posicao, 2);
});

test('equipes: na última rodada o placar das equipes também é secreto', () => {
  const p = ateRodada(nova({ n: 4 }));
  while (p.rodadaIdx < p.rodadas.length - 1) {
    if (p.fase === 'lendo') jogar(p, [p.equipes.ids[0][0]]);
    p.avancar();
  }
  const v = vistaCelular(p, 'a', 0);
  assert.equal(v.secreto, true);
  assert.deepEqual(v.equipes.times.map((t) => t.pontos), [null, null]);
  assert.equal(v.equipes.ordem, null);
  assert.equal(v.eu.posicao, null);
  assert.equal(v.eu.pontos, null);
});
