// Jogo do Impostor (rodada): sorteio do impostor, vista sem vazamento, palavra proibida,
// votação (sem voto em si), empate, pontos, banco de palavras, configuração e espelho do PC.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { PONTOS } from '../site/js/core/pontuacao.js';
import { RODADAS } from '../site/js/core/conteudo.js';
import {
  normalizarConfig, sortearRodadas, ajustarAoGrupo, limitesQtd, qtdPadrao, rotuloQtd, MIN_JOGADORES, DEMORADAS,
} from '../site/js/core/config.js';
import { montarRodadas } from '../site/js/core/selecao.js';
import {
  normalizarPalavra, validarPalavraImpostor, apurarImpostor, limparPalavra, idDoPar, IMPOSTOR_TAMANHO_PALAVRA,
} from '../site/js/core/impostor.js';
import { PARES_IMPOSTOR, BANCO_IMPOSTOR } from '../site/dados/impostor.js';
import { todasAsFalas } from '../site/js/tv/falas.js';
import { QUADROS } from '../site/js/comum/quadros.js';
import { COMO_JOGAR } from '../site/js/comum/visual.js';
import { retratoPartida, desempacotar } from '../site/js/comum/espelho.js';

const banco = Array.from({ length: 10 }, (_, i) => ({
  id: `mc-gerais-${i}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2,
}));
const NOMES = ['a', 'b', 'c', 'd'];

/** Partida com a rodada do Impostor (e uma de múltipla escolha depois), já no começo do jogo 1. */
function partidaImpostor({ nomes = NOMES, jogos = 2, semente = 7, depois = true, historico = new Set() } = {}) {
  const rodadas = [{ tipo: 'impostor', perguntas: jogos }, ...(depois ? [{ tipo: 'multipla', perguntas: 2 }] : [])];
  const p = new Partida({ banco, rng: criarRng(semente), historico });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas, tempo: 'normal', categorias: ['gerais'], miniGames: false });
  assert.ok(p.iniciar('a').ok);
  p.avancar(); // abertura -> jogo 1
  return p;
}

const outros = (p) => p.impostor.ids.filter((x) => x !== p.impostor.impostor);

/** Abre o relógio e todos escrevem a volta (palavras diferentes por jogador). */
function escreverVolta(p, t0 = 1000) {
  assert.equal(p.fase, 'impostorEscrevendo');
  assert.equal(p.abrirImpostor(t0), true);
  p.impostor.ids.forEach((id, i) => assert.equal(p.responderImpostor(id, `dica${i}v${p.impostor.volta}`).ok, true));
  assert.equal(p.fase, 'impostorMostrando', 'todos escreveram: a TV mostra as palavras');
}

/** Do começo do jogo até a votação aberta (as duas voltas). */
function ateAVotacao(p) {
  escreverVolta(p);
  p.avancar();
  assert.equal(p.impostor.volta, 2);
  escreverVolta(p, 2000);
  p.avancar();
  assert.equal(p.fase, 'impostorVotando');
  assert.equal(p.abrirImpostor(3000), true);
}

/** Cada um vota no alvo indicado; `votos` é { quem: em quem }. */
function votar(p, votos) {
  for (const [quem, alvo] of Object.entries(votos)) assert.equal(p.responderImpostor(quem, alvo).ok, true, `${quem} vota em ${alvo}`);
}

const pontosDe = (p) => Object.fromEntries(NOMES.map((n) => [n, p.jogador(n).pontos]));

// ------------------------------------------------------------ peças puras

test('impostor: normalização e palavra proibida (sem acento, maiúscula, espaço; contém também)', () => {
  assert.equal(normalizarPalavra('Pão de Queijo!'), 'paodequeijo');
  assert.equal(limparPalavra('   muito   espaço  '), 'muito espaço');
  assert.equal(limparPalavra('x'.repeat(50)).length, IMPOSTOR_TAMANHO_PALAVRA);
  assert.equal(validarPalavraImpostor('banana', 'Banana').erro, 'proibida');
  assert.equal(validarPalavraImpostor('  BANANA ', 'Banana').erro, 'proibida');
  assert.equal(validarPalavraImpostor('bananada', 'Banana').erro, 'proibida', 'contém a secreta');
  assert.equal(validarPalavraImpostor('maca', 'Maçã').erro, 'proibida', 'sem acento nem cedilha');
  assert.equal(validarPalavraImpostor('MAÇÃ', 'Maçã').erro, 'proibida');
  assert.equal(validarPalavraImpostor('pao de queijo', 'Pão de queijo').erro, 'proibida');
  assert.equal(validarPalavraImpostor('paodequeijo', 'Pão de queijo').erro, 'proibida');
  assert.equal(validarPalavraImpostor('', 'Banana').erro, 'vazia');
  assert.equal(validarPalavraImpostor('a', 'Banana').erro, 'vazia');
  assert.deepEqual(validarPalavraImpostor('  macaco ', 'Banana'), { ok: true, texto: 'macaco' });
  assert.equal(validarPalavraImpostor('banana', null).ok, true, 'sem palavra secreta (o impostor) nada é proibido');
});

test('impostor: apuração dos votos (topo sozinho, empate, sem voto, votar certo)', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const pego = apurarImpostor(ids, { a: 'b', c: 'b', d: 'a', b: 'a' }, 'b');
  assert.deepEqual(pego.contagem, { a: 2, b: 2, c: 0, d: 0 });
  assert.equal(pego.descoberto, false, 'empate no topo conta como não descoberto');
  assert.deepEqual(pego.topo.sort(), ['a', 'b']);
  assert.deepEqual(pego.acertaram.sort(), ['a', 'c']);
  const claro = apurarImpostor(ids, { a: 'b', c: 'b', d: 'b', b: 'a' }, 'b');
  assert.equal(claro.descoberto, true);
  assert.deepEqual(claro.acertaram.sort(), ['a', 'c', 'd']);
  assert.equal(apurarImpostor(ids, { a: 'c', b: 'c', d: 'c' }, 'b').descoberto, false, 'o mais votado era outro');
  const vazio = apurarImpostor(ids, {}, 'b');
  assert.equal(vazio.descoberto, false);
  assert.deepEqual(vazio.topo, []);
  assert.deepEqual(vazio.acertaram, []);
  assert.equal(apurarImpostor(ids, { a: 'b' }, 'b').descoberto, true, 'um voto sozinho no topo basta');
});

// ------------------------------------------------------------ banco de palavras

test('impostor: banco com 150+ pares tema → palavra, sem repetir palavra e sem texto vazio', () => {
  assert.ok(PARES_IMPOSTOR.length >= 150, `tem ${PARES_IMPOSTOR.length}`);
  assert.equal(PARES_IMPOSTOR.length, Object.values(BANCO_IMPOSTOR).flat().length);
  const palavras = new Set();
  for (const [tema, palavra] of PARES_IMPOSTOR) {
    assert.ok(tema.trim() && palavra.trim(), 'tema e palavra preenchidos');
    assert.ok(palavra.length <= IMPOSTOR_TAMANHO_PALAVRA, `${palavra} cabe no campo`);
    const n = normalizarPalavra(palavra);
    assert.ok(!palavras.has(n), `palavra repetida: ${palavra}`);
    palavras.add(n);
    assert.notEqual(normalizarPalavra(tema), n, `o tema não pode ser a própria palavra: ${tema}`);
  }
  assert.ok(Object.keys(BANCO_IMPOSTOR).length >= 15, 'vários temas');
});

// ------------------------------------------------------------ configuração e partidas prontas

test('impostor: entra na configuração, só com 4+ jogadores, e fora da partida Rápida', () => {
  assert.equal(RODADAS.impostor.nome, 'Jogo do Impostor');
  assert.deepEqual(RODADAS.impostor.tipos, []);
  assert.equal(MIN_JOGADORES.impostor, 4);
  assert.ok(DEMORADAS.has('impostor'));
  assert.deepEqual(limitesQtd('impostor'), { min: 1, max: 3 });
  assert.equal(qtdPadrao('impostor'), 2);
  assert.equal(rotuloQtd({ tipo: 'impostor', perguntas: 1 }), '1 jogo');
  assert.equal(rotuloQtd({ tipo: 'impostor', perguntas: 3 }), '3 jogos');
  const cfg = normalizarConfig({ pacote: 'personalizado', rodadas: [{ tipo: 'impostor', perguntas: 99 }, { tipo: 'impostor', perguntas: 0 }], tempo: 'normal' });
  assert.deepEqual(cfg.rodadas, [{ tipo: 'impostor', perguntas: 3 }, { tipo: 'impostor', perguntas: 1 }]);
  let com4 = false;
  for (let s = 1; s <= 120; s += 1) {
    for (const pacote of ['rapida', 'normal', 'festa', 'longa']) {
      assert.ok(!sortearRodadas(pacote, criarRng(s), 3).some((r) => r.tipo === 'impostor'), 'com 3 jogadores nunca entra');
      const rs = sortearRodadas(pacote, criarRng(s), 4);
      if (pacote === 'rapida') assert.ok(!rs.some((r) => r.tipo === 'impostor'), 'a Rápida não tem rodada comprida');
      if (rs.some((r) => r.tipo === 'impostor')) com4 = true;
    }
  }
  assert.ok(com4, 'com 4 jogadores entra no sorteio');
  // partida pronta com pouca gente: o Impostor é trocado por outro quadro
  const pronta = { pacote: 'normal', tempo: 'normal', categorias: ['gerais'], rodadas: [{ tipo: 'impostor', perguntas: 2 }, { tipo: 'multipla', perguntas: 5 }] };
  assert.ok(!ajustarAoGrupo(pronta, 3, criarRng(1)).rodadas.some((r) => r.tipo === 'impostor'));
  assert.ok(ajustarAoGrupo(pronta, 4, criarRng(1)).rodadas.some((r) => r.tipo === 'impostor'));
  // personalizada com pouca gente: a rodada sai (sobrando outra); com gente suficiente fica
  const personal = { ...pronta, pacote: 'personalizado' };
  assert.deepEqual(ajustarAoGrupo(personal, 3).rodadas.map((r) => r.tipo), ['multipla']);
  assert.equal(ajustarAoGrupo(personal, 4), personal);
  const so = { ...personal, rodadas: [{ tipo: 'impostor', perguntas: 2 }] };
  assert.equal(ajustarAoGrupo(so, 3), so, 'única rodada: mantém (a TV pula)');
  assert.ok(QUADROS.impostor.nome && QUADROS.impostor.slogan && COMO_JOGAR.impostor, 'quadro e "como jogar" existem');
  const nomes = new Set(todasAsFalas().map((f) => f.chave));
  for (const g of ['impostor', 'impostorInicio', 'impostorOutro', 'impostorVolta2', 'impostorPalavras1', 'impostorPalavras2', 'impostorVotem',
    'impostorApuracao', 'impostorPego', 'impostorEscapou', 'impostorEnganou', 'impostorEmpate', 'impostorSemVoto']) {
    assert.ok(nomes.has(`f/${g}-1`), `fala ${g}`);
  }
});

test('impostor: pontos nas constantes (1000 e 500)', () => {
  assert.equal(PONTOS.impostorVenceu, 1000);
  assert.equal(PONTOS.impostorAcerto, 500);
});

// ------------------------------------------------------------ montagem: palavras sem repetir e histórico

test('impostor: cada jogo sorteia um par; não repete palavra na partida e respeita o histórico', () => {
  const config = { rodadas: [{ tipo: 'impostor', perguntas: 3 }, { tipo: 'impostor', perguntas: 3 }], tempo: 'normal', categorias: ['gerais'] };
  for (let s = 1; s <= 40; s += 1) {
    const { rodadas, usadas } = montarRodadas(config, banco, new Set(), criarRng(s), 4);
    const jogos = rodadas.flatMap((r) => r.perguntas);
    assert.equal(jogos.length, 6);
    assert.equal(new Set(jogos.map((j) => normalizarPalavra(j.palavra))).size, 6, 'sem palavra repetida');
    assert.ok(jogos.every((j) => j.tipo === 'impostor' && j.tema && j.palavra));
    assert.equal(rodadas[0].jogos, 3);
    assert.ok(usadas.length === 6 && usadas.every((id) => id.startsWith('im-')), 'as ids das palavras vão para o histórico');
    assert.equal(new Set(rodadas[0].perguntas.map((j) => j.tema)).size, 3, 'temas diferentes dentro da rodada');
  }
  // histórico: as palavras já vistas só voltam se acabarem as novas
  const vistas = new Set(PARES_IMPOSTOR.slice(0, PARES_IMPOSTOR.length - 4).map(([, pal]) => idDoPar(pal)));
  const um = { ...config, rodadas: [{ tipo: 'impostor', perguntas: 3 }] };
  const { rodadas } = montarRodadas(um, banco, vistas, criarRng(3), 4);
  assert.ok(rodadas[0].perguntas.every((j) => !vistas.has(idDoPar(j.palavra))), 'preferiu as que ainda não saíram');
  const todas = new Set(PARES_IMPOSTOR.map(([, pal]) => idDoPar(pal)));
  assert.equal(montarRodadas(um, banco, todas, criarRng(3), 4).rodadas[0].perguntas.length, 3, 'se tudo já saiu, repete mesmo assim');
  // a última rodada vale dobro
  const { rodadas: duas } = montarRodadas({ ...config, rodadas: [{ tipo: 'multipla', perguntas: 2 }, { tipo: 'impostor', perguntas: 1 }] }, banco, new Set(), criarRng(5), 4);
  assert.equal(duas[1].dobro, true);
});

// ------------------------------------------------------------ sorteio do impostor e vista sem vazamento

test('impostor: um impostor por jogo, diferente a cada jogo enquanto der', () => {
  for (let s = 1; s <= 30; s += 1) {
    const p = partidaImpostor({ jogos: 3, semente: s });
    const vistos = [];
    for (let jogo = 1; jogo <= 3; jogo += 1) {
      assert.equal(p.fase, 'impostorEscrevendo');
      assert.equal(p.impostor.jogo, jogo);
      assert.ok(NOMES.includes(p.impostor.impostor));
      vistos.push(p.impostor.impostor);
      if (jogo === 3) break;
      ateAVotacao(p);
      votar(p, { a: 'b', b: 'a', c: 'a', d: 'a' });
      assert.equal(p.fase, 'impostorResultado');
      p.avancar();
    }
    assert.equal(new Set(vistos).size, 3, `impostores diferentes (${vistos})`);
  }
});

test('impostor: o impostor vê só o tema; os outros só a palavra; ninguém vê o papel dos outros', () => {
  for (let s = 1; s <= 25; s += 1) {
    const p = partidaImpostor({ semente: s });
    const I = p.impostor;
    const { palavra, tema } = I;
    for (const id of NOMES) {
      const v = vistaCelular(p, id, 5000);
      const m = v.impostor;
      const bruto = JSON.stringify(v);
      if (id === I.impostor) {
        assert.equal(m.souImpostor, true);
        assert.equal(m.tema, tema);
        assert.equal(m.palavra, null);
        assert.ok(!bruto.includes(palavra), 'o impostor nunca recebe a palavra');
      } else {
        assert.equal(m.souImpostor, false);
        assert.equal(m.palavra, palavra);
        assert.equal(m.tema, null);
        assert.ok(!bruto.includes(`"${tema}"`), 'os outros não recebem o tema');
      }
      // o celular de um jogador não diz quem é o impostor (nem o id dele em campo nenhum)
      assert.ok(!('impostor' in m), 'nenhum campo "impostor" na vista antes da revelação');
      assert.equal(m.resultado, undefined);
    }
    // ao longo do jogo (volta 1, palavras, volta 2, votação) nada muda isso
    ateAVotacao(p);
    for (const id of NOMES) {
      const v = vistaCelular(p, id, 5000);
      assert.equal(v.impostor.souImpostor, id === I.impostor);
      assert.ok(!('impostor' in v.impostor));
      if (id === I.impostor) assert.ok(!JSON.stringify(v).includes(palavra));
    }
    // na votação cada um vê os outros candidatos, nunca a si mesmo
    const vc = vistaCelular(p, 'a', 5000).impostor;
    assert.equal(vc.candidatos.length, 3);
    assert.ok(!vc.candidatos.some((c) => c.nome === 'A'));
  }
});

test('impostor: quem ainda não está na rodada (entrou depois) não recebe palavra nem tema', () => {
  const p = partidaImpostor();
  p.entrar('e', 'E');
  const v = vistaCelular(p, 'e', 0).impostor;
  assert.equal(v.participo, false);
  assert.equal(v.palavra, null);
  assert.equal(v.tema, null);
  assert.equal(p.responderImpostor('e', 'palavra').erro, 'nao-participa');
});

test('impostor: o espelho do computador não leva o impostor, a palavra, o tema nem os votos até a revelação', () => {
  const p = partidaImpostor({ semente: 11 });
  const { palavra, tema, impostor } = p.impostor;
  const olhar = () => {
    const r = desempacotar(JSON.parse(JSON.stringify(retratoPartida(p))));
    const bruto = JSON.stringify(r);
    assert.ok(!bruto.includes(palavra), 'sem a palavra');
    assert.ok(!bruto.includes(`"${tema}"`), 'sem o tema');
    assert.ok(!('impostor' in r.impostor) && !('palavra' in r.impostor) && !('tema' in r.impostor));
    assert.deepEqual(r.impostor.usados, []);
    return r;
  };
  olhar();
  ateAVotacao(p);
  votar(p, { a: 'b', b: 'a', c: 'a', d: 'a' });
  const antes = olhar();
  assert.equal(antes.fase, 'impostorResultado');
  assert.deepEqual(antes.resultado.porJogador, {});
  assert.ok(!('descoberto' in antes.resultado.impostor) && !('acertaram' in antes.resultado.impostor) && !('impostor' in antes.resultado.impostor));
  assert.ok(antes.resultado.impostor.contagem, 'a contagem dos votos é pública');
  p.revelarImpostor();
  const depois = desempacotar(JSON.parse(JSON.stringify(retratoPartida(p))));
  assert.equal(depois.impostor.impostor, impostor);
  assert.equal(depois.impostor.palavra, palavra);
  // as perguntas das próximas rodadas e as palavras dos próximos jogos também ficam de fora
  assert.ok(depois.rodadas.every((r) => r.perguntas.every((x) => x === 0)));
});

// ------------------------------------------------------------ escrever a palavra

test('impostor: palavra proibida é recusada (sem acento/maiúscula), só para quem conhece a secreta', () => {
  const p = partidaImpostor({ semente: 4 });
  const I = p.impostor;
  assert.equal(p.responderImpostor(outros(p)[0], 'oi').erro, 'fora-de-hora', 'só depois que a TV abre');
  p.abrirImpostor(1000);
  const quem = outros(p)[0];
  const sem = I.palavra.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  assert.equal(p.responderImpostor(quem, sem.toUpperCase()).erro, 'proibida');
  assert.equal(p.responderImpostor(quem, `${I.palavra} grande`).erro, 'proibida', 'contendo a secreta');
  assert.equal(vistaCelular(p, quem, 2000).impostor.recusada, true, 'o celular avisa quem tentou');
  assert.ok(!(quem in I.palavras[0]), 'a recusada não entra');
  assert.equal(p.responderImpostor(quem, 'x').erro, 'vazia');
  assert.equal(p.responderImpostor(quem, 'legal').ok, true);
  assert.equal(vistaCelular(p, quem, 2000).impostor.recusada, false);
  assert.equal(p.responderImpostor(quem, 'outra').erro, 'ja-respondeu', 'uma palavra por volta');
  // o impostor não conhece a palavra: a recusa a entregaria, então a dele sempre vale
  assert.equal(p.responderImpostor(I.impostor, I.palavra).ok, true);
  assert.equal(I.palavras[0][I.impostor], I.palavra);
  assert.equal(vistaCelular(p, I.impostor, 2000).impostor.recusada, false);
});

test('impostor: volta 1 → palavras na tela → volta 2 (com as da volta 1 visíveis) → votação', () => {
  const p = partidaImpostor({ semente: 5 });
  assert.equal(p.impostor.etapa, 'espera');
  assert.equal(p.prazo, null);
  assert.equal(p.abrirImpostor(1000), true);
  assert.equal(p.impostor.etapa, 'escrevendo');
  assert.equal(p.prazo, 1000 + p.duracao);
  p.responderImpostor('a', 'uma');
  // durante a escrita ninguém vê as palavras dos outros, só a própria
  let v = vistaCelular(p, 'b', 1500).impostor;
  assert.deepEqual(v.voltas, []);
  assert.equal(vistaCelular(p, 'a', 1500).impostor.minhaPalavra, 'uma');
  assert.equal(v.prontos, 1);
  // acabou o tempo: fecha com quem escreveu; quem não escreveu fica sem palavra
  assert.equal(p.tique(p.prazo - 1), false);
  assert.equal(p.tique(p.prazo), true);
  assert.equal(p.fase, 'impostorMostrando');
  v = vistaCelular(p, 'c', 0).impostor;
  assert.equal(v.voltas.length, 1);
  assert.deepEqual(v.voltas[0].map((x) => x.texto), ['uma', null, null, null]);
  p.avancar();
  assert.equal(p.fase, 'impostorEscrevendo');
  assert.equal(p.impostor.volta, 2);
  assert.equal(p.impostor.etapa, 'espera');
  assert.equal(vistaCelular(p, 'c', 0).impostor.voltas.length, 1, 'as palavras da volta 1 continuam visíveis');
  p.abrirImpostor(5000);
  p.pular('a', 6000);
  assert.equal(p.fase, 'impostorMostrando', 'o diretor pode encerrar a escrita');
  assert.equal(vistaCelular(p, 'c', 0).impostor.voltas.length, 2);
  p.avancar();
  assert.equal(p.fase, 'impostorVotando');
  assert.equal(p.impostor.etapa, 'espera');
  assert.equal(vistaCelular(p, 'a', 0).impostor.voltas.length, 2);
});

// ------------------------------------------------------------ votação

test('impostor: não vota em si mesmo, voto único, só candidatos válidos; fecha com todos ou no tempo', () => {
  const p = partidaImpostor({ semente: 6 });
  ateAVotacao(p);
  assert.equal(vistaCelular(p, 'a', 3100).impostor.candidatos.length, 3, 'os candidatos aparecem na votação aberta');
  assert.ok(!vistaCelular(p, 'a', 3100).impostor.candidatos.some((c) => c.nome === 'A'));
  assert.equal(p.responderImpostor('a', 'a').erro, 'em-si-mesmo');
  assert.equal(p.responderImpostor('a', 'zzz').erro, 'invalido');
  assert.equal(p.responderImpostor('a', 7).erro, 'invalido');
  assert.equal(p.responderImpostor('a', 0).ok, true, 'o número 0 é o primeiro candidato (b)');
  assert.equal(p.impostor.votos.a, 'b');
  assert.equal(p.responderImpostor('a', 'c').erro, 'ja-respondeu');
  const v = vistaCelular(p, 'a', 3500).impostor;
  assert.equal(v.votei, true);
  assert.equal(v.meuVoto, 0);
  assert.equal(vistaCelular(p, 'b', 3500).impostor.votei, false, 'ninguém vê o voto dos outros');
  assert.equal(p.responderImpostor('b', 'b').erro, 'em-si-mesmo');
  p.responderImpostor('b', 'c');
  assert.equal(p.fase, 'impostorVotando');
  assert.equal(p.tique(p.prazo), true, 'acabou o tempo: apura com quem votou');
  assert.equal(p.fase, 'impostorResultado');
  assert.equal(p.resultado.impostor.contagem.b, 1);
  assert.equal(p.responderImpostor('c', 'a').erro, 'fora-de-hora');
});

// ------------------------------------------------------------ pontos

test('impostor: descoberto → pegou, perdeu (impostor 0, quem votou certo +500); os pontos só entram na revelação', () => {
  const p = partidaImpostor({ semente: 8 });
  const imp = p.impostor.impostor;
  ateAVotacao(p);
  const [x, y, z] = outros(p);
  const antes = pontosDe(p);
  // os três de fora votam no impostor; ele vota num deles
  votar(p, { [x]: imp, [y]: imp, [z]: imp, [imp]: x });
  assert.equal(p.fase, 'impostorResultado');
  const r = p.resultado.impostor;
  assert.equal(r.descoberto, true);
  assert.deepEqual(r.topo, [imp]);
  assert.deepEqual(pontosDe(p), antes, 'antes da revelação ninguém ganha nada (os pontos não entregam o papel)');
  assert.equal(vistaCelular(p, x, 0).impostor.resultado.revelado, false);
  assert.ok(!('impostor' in vistaCelular(p, x, 0).impostor.resultado));
  assert.equal(vistaCelular(p, x, 0).eu.pontos, 0);
  assert.equal(p.revelarImpostor(), true);
  assert.equal(p.revelarImpostor(), false, 'só uma vez');
  const pts = pontosDe(p);
  assert.equal(pts[imp], 0, 'pegou, perdeu');
  for (const id of [x, y, z]) assert.equal(pts[id], PONTOS.impostorAcerto);
  const vc = vistaCelular(p, x, 0).impostor.resultado;
  assert.equal(vc.revelado, true);
  assert.equal(vc.impostor.nome, imp.toUpperCase());
  assert.equal(vc.descoberto, true);
  assert.equal(vc.acertei, true);
  assert.equal(vc.pontos, PONTOS.impostorAcerto);
  assert.equal(vc.palavra, p.impostor.palavra);
  assert.equal(vistaCelular(p, imp, 0).impostor.resultado.pontos, 0);
});

test('impostor: não descoberto → impostor +1000 e quem votou nele +500 (empate no topo = não descoberto)', () => {
  const p = partidaImpostor({ semente: 9 });
  const imp = p.impostor.impostor;
  ateAVotacao(p);
  const [x, y, z] = outros(p);
  // empate no topo: 2 votos no impostor e 2 em x (o impostor e z votam em x)
  votar(p, { [x]: imp, [y]: imp, [z]: x, [imp]: x });
  const r = p.resultado.impostor;
  assert.equal(r.descoberto, false);
  assert.deepEqual(r.topo.slice().sort(), [imp, x].sort());
  assert.deepEqual(r.acertaram.slice().sort(), [x, y].sort());
  p.revelarImpostor();
  const pts = pontosDe(p);
  assert.equal(pts[imp], PONTOS.impostorVenceu);
  assert.equal(pts[x], PONTOS.impostorAcerto);
  assert.equal(pts[y], PONTOS.impostorAcerto);
  assert.equal(pts[z], 0, 'votou errado');
  // posição antes da revelação fica guardada para a animação do placar
  assert.ok(p.jogador(imp).posicaoAntes != null);
});

test('impostor: o mais votado era outro → o impostor escapa; ninguém votou → o impostor escapa', () => {
  let p = partidaImpostor({ semente: 10 });
  let imp = p.impostor.impostor;
  ateAVotacao(p);
  let [x, y, z] = outros(p);
  votar(p, { [x]: y, [z]: y, [imp]: y, [y]: x });
  assert.equal(p.resultado.impostor.descoberto, false);
  p.revelarImpostor();
  assert.equal(pontosDe(p)[imp], PONTOS.impostorVenceu);
  assert.equal(pontosDe(p)[y], 0);
  // ninguém vota: o relógio fecha, o impostor leva
  p = partidaImpostor({ semente: 12 });
  imp = p.impostor.impostor;
  ateAVotacao(p);
  assert.equal(p.tique(p.prazo), true);
  assert.deepEqual(p.resultado.impostor.topo, []);
  assert.equal(p.resultado.impostor.descoberto, false);
  p.revelarImpostor();
  assert.equal(pontosDe(p)[imp], PONTOS.impostorVenceu);
  [x, y, z] = outros(p);
  assert.equal(pontosDe(p)[x], 0);
});

test('impostor: o impostor também vota (para disfarçar) e o voto dele nunca conta como acerto', () => {
  const p = partidaImpostor({ semente: 13 });
  const imp = p.impostor.impostor;
  ateAVotacao(p);
  const [x, y, z] = outros(p);
  assert.equal(p.responderImpostor(imp, imp).erro, 'em-si-mesmo');
  votar(p, { [imp]: x, [x]: imp, [y]: z, [z]: y });
  assert.deepEqual(p.resultado.impostor.acertaram, [x]);
});

test('impostor: a última rodada vale dobro', () => {
  const p = partidaImpostor({ jogos: 1, depois: false, semente: 14 });
  assert.equal(p.rodada.dobro, true);
  const imp = p.impostor.impostor;
  ateAVotacao(p);
  const [x, y, z] = outros(p);
  votar(p, { [x]: y, [y]: z, [z]: x, [imp]: x });
  p.revelarImpostor();
  assert.equal(pontosDe(p)[imp], PONTOS.impostorVenceu * 2);
  const q = partidaImpostor({ jogos: 1, depois: false, semente: 14 });
  ateAVotacao(q);
  const i2 = q.impostor.impostor;
  const [a2, b2, c2] = outros(q);
  votar(q, { [a2]: i2, [b2]: i2, [c2]: i2, [i2]: a2 });
  q.revelarImpostor();
  assert.equal(pontosDe(q)[a2], PONTOS.impostorAcerto * 2);
  assert.equal(pontosDe(q)[i2], 0);
});

// ------------------------------------------------------------ fluxo da rodada

test('impostor: avançar na revelação sem ter revelado dá os pontos; jogo seguinte ou fim da rodada', () => {
  const p = partidaImpostor({ jogos: 2, semente: 15 });
  const imp1 = p.impostor.impostor;
  ateAVotacao(p);
  const [x, y, z] = outros(p);
  votar(p, { [x]: imp1, [y]: imp1, [z]: imp1, [imp1]: x });
  assert.equal(p.impostor.revelado, false);
  p.avancar(); // o diretor pulou a revelação
  assert.equal(pontosDe(p)[x], PONTOS.impostorAcerto, 'a revelação aconteceu ao pular');
  assert.equal(p.fase, 'impostorEscrevendo');
  assert.equal(p.impostor.jogo, 2);
  assert.equal(p.impostor.revelado, false);
  assert.equal(p.impostor.volta, 1);
  assert.equal(p.perguntaIdx, 1);
  assert.notEqual(p.impostor.impostor, imp1, 'outro impostor');
  assert.deepEqual(p.impostor.votos, {});
  ateAVotacao(p);
  votar(p, { a: 'b', b: 'a', c: 'a', d: 'a' });
  assert.equal(p.resultado.impostor.fim, true);
  p.revelarImpostor();
  p.avancar();
  assert.equal(p.fase, 'fimRodada');
  p.avancar();
  assert.equal(p.fase, 'aberturaRodada');
  assert.equal(p.impostor, null, 'o estado do Impostor some com a rodada');
  assert.equal(p.rodada.tipo, 'multipla');
});

test('impostor: pausa congela o relógio; o diretor pode pular a espera e a votação', () => {
  const p = partidaImpostor({ semente: 16 });
  assert.equal(p.pular('a', 1000).ok, true, 'pular a espera abre o relógio');
  assert.equal(p.impostor.etapa, 'escrevendo');
  const prazo = p.prazo;
  p.pausar('a', 2000);
  assert.equal(p.tique(prazo + 5000), false, 'pausado: nada fecha');
  assert.equal(p.responderImpostor('a', 'oi').erro, 'fora-de-hora');
  p.retomar('a', 12000);
  assert.equal(p.prazo, prazo + 10000);
  p.pular('a', 12100); // encerra a escrita
  assert.equal(p.fase, 'impostorMostrando');
  p.pular('a', 12200); // próxima volta
  p.pular('a', 12300); // abre
  p.pular('a', 12400); // fecha
  p.pular('a', 12500); // próxima: votação (espera)
  assert.equal(p.fase, 'impostorVotando');
  p.pular('a', 12600);
  assert.equal(p.impostor.etapa, 'votando');
  p.pular('a', 12700);
  assert.equal(p.fase, 'impostorResultado');
  assert.equal(p.participantes().length, 4);
});

test('impostor: quem desconectou não segura a rodada; com menos de 3 na sala a rodada é pulada', () => {
  const p = partidaImpostor({ semente: 17 });
  p.abrirImpostor(1000);
  p.desconectar('d');
  for (const id of ['a', 'b', 'c']) p.responderImpostor(id, `p${id}`);
  assert.equal(p.fase, 'impostorMostrando', 'fecha só com quem está na sala');
  // sala quase vazia na hora de começar a rodada
  const q = new Partida({ banco, rng: criarRng(3), historico: new Set() });
  ['a', 'b', 'c', 'd'].forEach((n) => q.entrar(n, n));
  q.configurar('a', { rodadas: [{ tipo: 'impostor', perguntas: 1 }, { tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  q.iniciar('a');
  q.desconectar('c');
  q.desconectar('d');
  q.avancar();
  assert.equal(q.fase, 'fimRodada');
  assert.equal(q.impostor, null);
});

test('impostor: início da partida com pouca gente tira o Jogo do Impostor da configuração personalizada', () => {
  const p = new Partida({ banco, rng: criarRng(3), historico: new Set() });
  ['a', 'b', 'c'].forEach((n) => p.entrar(n, n));
  p.configurar('a', { pacote: 'personalizado', rodadas: [{ tipo: 'impostor', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  assert.deepEqual(p.rodadas.map((r) => r.tipo), ['multipla']);
});
