// Quem Escreveu? (rodada): resposta escondida, embaralhamento, votos inválidos, pontos, sigilo da
// vista e do espelho, banco de perguntas, configuração e partidas prontas.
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
  validarRespostaQE, limparRespostaQE, apurarRespostaQE, idDaPerguntaQE, QE_TAMANHO_RESPOSTA, QE_MAX_RESPOSTAS,
} from '../site/js/core/quemescreveu.js';
import { PERGUNTAS_QE } from '../site/dados/quemescreveu.js';
import { todasAsFalas } from '../site/js/tv/falas.js';
import { QUADROS } from '../site/js/comum/quadros.js';
import { COMO_JOGAR } from '../site/js/comum/visual.js';
import { retratoPartida, desempacotar } from '../site/js/comum/espelho.js';

const banco = Array.from({ length: 10 }, (_, i) => ({
  id: `mc-gerais-${i}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2,
}));
const NOMES = ['a', 'b', 'c', 'd'];

/** Partida com a rodada do Quem Escreveu? (e uma de múltipla escolha depois), já na primeira pergunta. */
function partidaQE({ nomes = NOMES, perguntas = 2, semente = 7, depois = true, historico = new Set() } = {}) {
  const rodadas = [{ tipo: 'quemescreveu', perguntas }, ...(depois ? [{ tipo: 'multipla', perguntas: 2 }] : [])];
  const p = new Partida({ banco, rng: criarRng(semente), historico });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar(nomes[0], { rodadas, tempo: 'normal', categorias: ['gerais'], miniGames: false });
  assert.ok(p.iniciar(nomes[0]).ok);
  p.avancar(); // abertura -> pergunta 1
  return p;
}

/** Todos respondem (texto "resp-<id>") e a fase passa para a votação (ou para qeVazio). */
function escreverTodos(p, t0 = 1000) {
  assert.equal(p.fase, 'qeEscrevendo');
  assert.equal(p.abrirQE(t0), true);
  p.qe.ids.forEach((id) => assert.equal(p.responderQE(id, `resp-${id}`).ok, true));
}

const autorAtual = (p) => p.qe.autores[p.qe.item];
const votantes = (p) => p.qe.ids.filter((x) => x !== autorAtual(p));
/** Termina a votação das respostas que faltam (ninguém mais vota): a revelação começa pela primeira resposta. */
function fecharResto(p) {
  for (let guarda = 0; guarda < 20 && p.fase === 'qeVotando'; guarda += 1) {
    if (p.qe.etapa === 'espera') p.abrirQE(9000 + guarda);
    p.tique(p.prazo);
  }
  assert.equal(p.fase, 'qeRevelando');
  assert.equal(p.qe.item, 0, 'a revelação começa pela primeira resposta');
}
const pontosDe = (p) => Object.fromEntries(p.qe.ids.map((n) => [n, p.jogador(n).pontos]));

// ------------------------------------------------------------ peças puras

test('quem escreveu: resposta limpa, vazia não vale, limite de caracteres', () => {
  assert.equal(limparRespostaQE('  muito    espaço  '), 'muito espaço');
  assert.equal(limparRespostaQE('x'.repeat(200)).length, QE_TAMANHO_RESPOSTA);
  assert.equal(limparRespostaQE('linha 1\n\nlinha 2'), 'linha 1 linha 2');
  assert.equal(validarRespostaQE('').erro, 'vazia');
  assert.equal(validarRespostaQE('   ').erro, 'vazia');
  assert.equal(validarRespostaQE('!!! ...').erro, 'vazia', 'só pontuação não vale');
  assert.equal(validarRespostaQE(null).erro, 'vazia');
  assert.deepEqual(validarRespostaQE('  Viajar  '), { ok: true, texto: 'Viajar' });
  assert.equal(validarRespostaQE('5').ok, true, 'um número serve');
});

test('quem escreveu: apuração (acertou, enganado, voto em si, voto do autor, quem não votou)', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const r = apurarRespostaQE(ids, 'a', { b: 'a', c: 'd', d: 'a' });
  assert.deepEqual(r.acertaram.sort(), ['b', 'd']);
  assert.deepEqual(r.enganados, ['c']);
  assert.equal(r.contagem.a, 2);
  assert.equal(r.contagem.d, 1);
  // o autor não vota; voto em si mesmo e em quem não existe não contam
  const x = apurarRespostaQE(ids, 'a', { a: 'b', b: 'b', c: 'zzz', d: 'a' });
  assert.deepEqual(x.acertaram, ['d']);
  assert.deepEqual(x.enganados, []);
  const vazio = apurarRespostaQE(ids, 'a', {});
  assert.deepEqual([vazio.acertaram, vazio.enganados], [[], []]);
});

// ------------------------------------------------------------ banco de perguntas

test('quem escreveu: banco com 120+ perguntas, sem repetição, curtas e sem nome de pessoa', () => {
  assert.ok(PERGUNTAS_QE.length >= 120, `tem ${PERGUNTAS_QE.length}`);
  const ids = new Set();
  const textos = new Set();
  for (const q of PERGUNTAS_QE) {
    assert.ok(q.trim() === q && q.length >= 12 && q.length <= 90, `tamanho: ${q}`);
    assert.ok(/[?.]$/.test(q), `termina com pontuação: ${q}`);
    assert.ok(!textos.has(q), `repetida: ${q}`);
    textos.add(q);
    const id = idDaPerguntaQE(q);
    assert.ok(!ids.has(id), `id repetido: ${id}`);
    ids.add(id);
    assert.ok(id.length < 80, 'cabe no histórico das vistas');
  }
});

// ------------------------------------------------------------ configuração e partidas prontas

test('quem escreveu: entra na configuração, só com 3+ jogadores, e fora da partida Rápida', () => {
  assert.equal(RODADAS.quemescreveu.nome, 'Quem Escreveu?');
  assert.deepEqual(RODADAS.quemescreveu.tipos, []);
  assert.equal(MIN_JOGADORES.quemescreveu, 3);
  assert.ok(DEMORADAS.has('quemescreveu'));
  assert.deepEqual(limitesQtd('quemescreveu'), { min: 1, max: 4 });
  assert.equal(qtdPadrao('quemescreveu'), 2);
  assert.equal(rotuloQtd({ tipo: 'quemescreveu', perguntas: 1 }), '1 pergunta');
  assert.equal(rotuloQtd({ tipo: 'quemescreveu', perguntas: 4 }), '4 perguntas');
  const cfg = normalizarConfig({ pacote: 'personalizado', rodadas: [{ tipo: 'quemescreveu', perguntas: 99 }, { tipo: 'quemescreveu', perguntas: 0 }], tempo: 'normal' });
  assert.deepEqual(cfg.rodadas, [{ tipo: 'quemescreveu', perguntas: 4 }, { tipo: 'quemescreveu', perguntas: 1 }]);
  let com3 = false;
  for (let s = 1; s <= 120; s += 1) {
    for (const pacote of ['rapida', 'normal', 'festa', 'longa']) {
      assert.ok(!sortearRodadas(pacote, criarRng(s), 2).some((r) => r.tipo === 'quemescreveu'), 'com 2 jogadores nunca entra');
      const rs = sortearRodadas(pacote, criarRng(s), 3);
      if (pacote === 'rapida') assert.ok(!rs.some((r) => r.tipo === 'quemescreveu'), 'a Rápida não tem rodada comprida');
      if (rs.some((r) => r.tipo === 'quemescreveu')) com3 = true;
    }
  }
  assert.ok(com3, 'com 3 jogadores entra no sorteio');
  const pronta = { pacote: 'normal', tempo: 'normal', categorias: ['gerais'], rodadas: [{ tipo: 'quemescreveu', perguntas: 2 }, { tipo: 'multipla', perguntas: 5 }] };
  assert.ok(!ajustarAoGrupo(pronta, 2, criarRng(1)).rodadas.some((r) => r.tipo === 'quemescreveu'));
  assert.ok(ajustarAoGrupo(pronta, 3, criarRng(1)).rodadas.some((r) => r.tipo === 'quemescreveu'));
  const personal = { ...pronta, pacote: 'personalizado' };
  assert.deepEqual(ajustarAoGrupo(personal, 2).rodadas.map((r) => r.tipo), ['multipla']);
  assert.equal(ajustarAoGrupo(personal, 3), personal);
  const so = { ...personal, rodadas: [{ tipo: 'quemescreveu', perguntas: 2 }] };
  assert.equal(ajustarAoGrupo(so, 2), so, 'única rodada: mantém (a TV pula)');
  assert.ok(QUADROS.quemescreveu.nome && QUADROS.quemescreveu.slogan && COMO_JOGAR.quemescreveu, 'quadro e "como jogar" existem');
  const nomes = new Set(todasAsFalas().map((f) => f.chave));
  for (const g of ['quemescreveu', 'quemescreveuInicio', 'quemescreveuOutra', 'quemescreveuVotem', 'quemescreveuProxima', 'quemescreveuApuracao',
    'quemescreveuTodos', 'quemescreveuNinguem', 'quemescreveuMisto', 'quemescreveuSemVoto', 'quemescreveuVazio']) {
    assert.ok(nomes.has(`f/${g}-1`), `fala ${g}`);
  }
});

test('quem escreveu: pontos nas constantes (250 e 150)', () => {
  assert.equal(PONTOS.quemEscreveuAcerto, 250);
  assert.equal(PONTOS.quemEscreveuEnganou, 150);
});

// ------------------------------------------------------------ montagem: sem repetir e histórico

test('quem escreveu: perguntas sem repetir na partida; histórico respeitado; última rodada dobra', () => {
  const config = { rodadas: [{ tipo: 'quemescreveu', perguntas: 4 }, { tipo: 'quemescreveu', perguntas: 4 }], tempo: 'normal', categorias: ['gerais'] };
  for (let s = 1; s <= 30; s += 1) {
    const { rodadas, usadas } = montarRodadas(config, banco, new Set(), criarRng(s), 4);
    const qs = rodadas.flatMap((r) => r.perguntas);
    assert.equal(qs.length, 8);
    assert.equal(new Set(qs.map((q) => q.texto)).size, 8, 'sem pergunta repetida');
    assert.ok(qs.every((q) => q.tipo === 'quemescreveu' && q.texto));
    assert.ok(usadas.length === 8 && usadas.every((id) => id.startsWith('qe-')), 'as ids vão para o histórico');
  }
  const vistas = new Set(PERGUNTAS_QE.slice(0, PERGUNTAS_QE.length - 3).map(idDaPerguntaQE));
  const um = { ...config, rodadas: [{ tipo: 'quemescreveu', perguntas: 3 }] };
  const { rodadas } = montarRodadas(um, banco, vistas, criarRng(3), 4);
  assert.ok(rodadas[0].perguntas.every((q) => !vistas.has(q.idQE)), 'preferiu as que ainda não saíram');
  const todas = new Set(PERGUNTAS_QE.map(idDaPerguntaQE));
  assert.equal(montarRodadas(um, banco, todas, criarRng(3), 4).rodadas[0].perguntas.length, 3, 'se tudo já saiu, repete mesmo assim');
  const { rodadas: duas } = montarRodadas({ ...config, rodadas: [{ tipo: 'multipla', perguntas: 2 }, { tipo: 'quemescreveu', perguntas: 1 }] }, banco, new Set(), criarRng(5), 4);
  assert.equal(duas[1].dobro, true);
});

test('quem escreveu: as perguntas vistas entram no histórico da partida', () => {
  const historico = new Set();
  const p = partidaQE({ historico });
  const ids = p.rodada.perguntas.map((q) => q.idQE);
  assert.ok(ids.every((id) => p.usadas.includes(id)));
});

// ------------------------------------------------------------ escrever a resposta

test('quem escreveu: só escreve depois que a TV abre; uma resposta por pessoa; vazia é recusada; some a quem não respondeu', () => {
  const p = partidaQE({ semente: 3 });
  assert.equal(p.fase, 'qeEscrevendo');
  assert.equal(p.responderQE('a', 'oi').erro, 'fora-de-hora');
  assert.equal(p.abrirQE(1000), true);
  assert.equal(p.prazo, 1000 + p.duracao);
  assert.equal(p.responderQE('a', '   ').erro, 'vazia');
  assert.equal(vistaCelular(p, 'a', 1500).qe.recusada, true);
  assert.equal(p.responderQE('a', ' Viajar ').ok, true);
  assert.equal(vistaCelular(p, 'a', 1500).qe.recusada, false);
  assert.equal(p.responderQE('a', 'outra').erro, 'ja-respondeu');
  assert.equal(p.qe.respostas.a, 'Viajar');
  assert.equal(p.responderQE('zzz', 'x').erro, 'nao-participa');
  p.responderQE('b', 'Dormir');
  p.responderQE('c', 'Comer');
  // d não respondeu: o tempo acaba e a votação segue só com as 3 respostas
  assert.equal(p.tique(p.prazo - 1), false);
  assert.equal(p.tique(p.prazo), true);
  assert.equal(p.fase, 'qeVotando');
  assert.equal(p.qe.itens.length, 3);
  assert.ok(!p.qe.autores.includes('d'), 'quem não respondeu não tem resposta na mesa');
});

test('quem escreveu: respostas embaralhadas (a ordem não segue a da sala) e no máximo 6 por pergunta', () => {
  const ordens = new Set();
  for (let s = 1; s <= 30; s += 1) {
    const p = partidaQE({ semente: s });
    escreverTodos(p);
    assert.equal(p.fase, 'qeVotando');
    ordens.add(p.qe.autores.join(''));
    assert.deepEqual([...p.qe.autores].sort(), NOMES, 'todas as respostas aparecem');
    assert.deepEqual(p.qe.itens.map((i) => i.texto), p.qe.autores.map((a) => `resp-${a}`));
  }
  assert.ok(ordens.size > 6, `várias ordens diferentes (${ordens.size})`);
  assert.ok([...ordens].some((o) => o !== 'abcd'), 'nem sempre a ordem da sala');
  const grande = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
  const p = partidaQE({ nomes: grande, semente: 9 });
  escreverTodos(p);
  assert.equal(p.qe.itens.length, QE_MAX_RESPOSTAS);
  assert.equal(new Set(p.qe.autores).size, QE_MAX_RESPOSTAS);
});

test('quem escreveu: menos de 2 respostas, não há o que adivinhar (qeVazio) e a rodada segue', () => {
  const p = partidaQE({ semente: 2 });
  p.abrirQE(1000);
  p.responderQE('a', 'só eu');
  p.tique(p.prazo);
  assert.equal(p.fase, 'qeVazio');
  assert.equal(p.qe.itens.length, 0);
  assert.equal(vistaCelular(p, 'a', 0).qe.item, null);
  p.avancar();
  assert.equal(p.fase, 'qeEscrevendo');
  assert.equal(p.qe.jogo, 2);
  assert.deepEqual(p.qe.respostas, {});
  p.abrirQE(5000);
  p.tique(p.prazo);
  assert.equal(p.fase, 'qeVazio', 'ninguém respondeu');
  p.avancar();
  assert.equal(p.fase, 'fimRodada', 'era a última pergunta');
});

// ------------------------------------------------------------ votação

test('quem escreveu: voto inválido (autor, em si, número ruim, repetido) e fechamento por todos ou pelo tempo', () => {
  const p = partidaQE({ semente: 6 });
  escreverTodos(p);
  assert.equal(p.fase, 'qeVotando');
  assert.equal(p.qe.etapa, 'espera');
  assert.equal(p.responderQE('a', 'b').erro, 'fora-de-hora', 'só depois que a TV abre');
  assert.equal(p.abrirQE(3000), true);
  const autor = autorAtual(p);
  const [x, y, z] = votantes(p);
  assert.equal(p.responderQE(autor, x).erro, 'autor', 'o autor não vota na própria resposta');
  assert.equal(p.responderQE(x, x).erro, 'em-si-mesmo');
  assert.equal(p.responderQE(x, 'zzz').erro, 'invalido');
  assert.equal(p.responderQE(x, 9).erro, 'invalido');
  assert.equal(p.responderQE(x, -1).erro, 'invalido');
  assert.equal(p.responderQE(x, 0).ok, true, 'o número 0 é o primeiro candidato (sem mim)');
  assert.equal(p.qe.votos[x], p.candidatosQE(x)[0]);
  assert.equal(p.responderQE(x, y).erro, 'ja-respondeu');
  assert.equal(p.responderQE(y, autor).ok, true);
  assert.equal(p.fase, 'qeVotando');
  assert.equal(p.tique(p.prazo - 1), false);
  assert.equal(p.tique(p.prazo), true, 'acabou o tempo: guarda os votos de quem votou');
  assert.equal(p.fase, 'qeVotando', 'nada é revelado: segue para a próxima resposta');
  assert.equal(p.qe.item, 1);
  assert.equal(p.qe.etapa, 'espera');
  assert.equal(p.resultado, null, 'sem revelação no meio da votação');
  assert.deepEqual(p.qe.todosVotos[0], { [x]: p.candidatosQE(x)[0], [y]: autor });
  assert.equal(p.responderQE(z, autor).erro, 'fora-de-hora');
  // todos votando fecha sozinho
  const q = partidaQE({ semente: 6 });
  escreverTodos(q);
  q.abrirQE(3000);
  votantes(q).forEach((id) => q.responderQE(id, autorAtual(q)));
  assert.equal(q.fase, 'qeVotando');
  assert.equal(q.qe.item, 1);
  fecharResto(q);
  assert.equal(q.resultado.qe.autor, q.qe.autores[0]);
});

test('quem escreveu: vota em todas as respostas primeiro e só depois revela, uma a uma, do começo ao fim', () => {
  const p = partidaQE({ semente: 21 });
  escreverTodos(p);
  const ordem = [...p.qe.autores];
  const pontosAntes = pontosDe(p);
  for (let k = 0; k < ordem.length; k += 1) {
    assert.equal(p.fase, 'qeVotando');
    assert.equal(p.qe.item, k);
    assert.equal(p.resultado, null, 'nenhum resultado durante a votação');
    assert.equal(p.abrirQE(3000 + k), true);
    // ninguém sabe (nem a TV) quem escreveu as já votadas: o celular nunca recebe o autor nem o resultado
    for (const id of NOMES) {
      const bruto = JSON.stringify(vistaCelular(p, id, 3500));
      assert.equal(vistaCelular(p, id, 3500).qe.resultado, undefined);
      assert.equal(bruto.includes('"autor":{'), false);
    }
    votantes(p).forEach((id) => p.responderQE(id, ordem[k]));
    assert.deepEqual(pontosDe(p), pontosAntes, 'ninguém pontua antes da revelação');
  }
  assert.equal(p.fase, 'qeRevelando');
  assert.equal(p.qe.item, 0);
  for (let k = 0; k < ordem.length; k += 1) {
    assert.equal(p.fase, 'qeRevelando');
    assert.equal(p.qe.item, k);
    assert.equal(p.resultado.qe.autor, ordem[k]);
    assert.equal(p.resultado.qe.ultimoItem, k === ordem.length - 1);
    assert.equal(p.qe.revelado, false);
    assert.equal(p.revelarQE(), true);
    p.seguirQE();
  }
  assert.equal(p.qe.jogo, 2, 'depois da última revelação vem a próxima pergunta');
  assert.equal(p.fase, 'qeEscrevendo');
  for (const id of NOMES) assert.equal(p.jogador(id).pontos, 3 * PONTOS.quemEscreveuAcerto, 'cada um acertou as 3 que não eram dele');
});

test('quem escreveu: o diretor pula a espera, a escrita e a votação', () => {
  const p = partidaQE({ semente: 12 });
  assert.equal(p.pular('a', 1000).ok, true);
  assert.equal(p.qe.etapa, 'escrevendo');
  p.responderQE('a', 'um');
  p.responderQE('b', 'dois');
  assert.equal(p.pular('a', 1500).ok, true);
  assert.equal(p.fase, 'qeVotando');
  assert.equal(p.pular('a', 2000).ok, true);
  assert.equal(p.qe.etapa, 'votando');
  assert.equal(p.pular('a', 2500).ok, true);
  assert.equal(p.fase, 'qeVotando', 'a segunda resposta (ainda sem revelar)');
  assert.equal(p.pular('a', 3000).ok, true);
  assert.equal(p.pular('a', 3500).ok, true);
  assert.equal(p.fase, 'qeRevelando');
  assert.equal(p.resultado.qe.acertaram.length + p.resultado.qe.enganados.length, 0, 'ninguém votou');
});

// ------------------------------------------------------------ pontos, empate e rodada inteira

test('quem escreveu: 250 por acerto e 150 ao autor por cada enganado; só entram na revelação', () => {
  const p = partidaQE({ semente: 8 });
  escreverTodos(p);
  p.abrirQE(3000);
  const autor = autorAtual(p);
  const [x, y, z] = votantes(p);
  const antes = pontosDe(p);
  // x e y acertam; z chuta outra pessoa (x)
  p.responderQE(x, autor);
  p.responderQE(y, autor);
  p.responderQE(z, x);
  fecharResto(p);
  const r = p.resultado.qe;
  assert.deepEqual(r.acertaram.sort(), [x, y].sort());
  assert.deepEqual(r.enganados, [z]);
  assert.deepEqual(pontosDe(p), antes, 'antes da revelação ninguém ganha nada (os pontos entregariam o autor)');
  assert.equal(p.revelarQE(), true);
  assert.equal(p.revelarQE(), false, 'só uma vez');
  const pts = pontosDe(p);
  assert.equal(pts[x], PONTOS.quemEscreveuAcerto);
  assert.equal(pts[y], PONTOS.quemEscreveuAcerto);
  assert.equal(pts[z], 0, 'quem errou não perde nada');
  assert.equal(pts[autor], PONTOS.quemEscreveuEnganou, 'um enganado');
  const vz = vistaCelular(p, z, 0).qe.resultado;
  assert.equal(vz.fuiEnganado, true);
  assert.equal(vz.acertei, false);
  assert.equal(vistaCelular(p, autor, 0).qe.resultado.enganei, 1);
  assert.equal(vistaCelular(p, autor, 0).qe.resultado.pontos, PONTOS.quemEscreveuEnganou);
});

test('quem escreveu: ninguém acerta (o autor leva por todos) e todos acertam (o autor leva zero)', () => {
  let p = partidaQE({ semente: 9 });
  escreverTodos(p);
  p.abrirQE(3000);
  let autor = autorAtual(p);
  let [x, y, z] = votantes(p);
  // cada um chuta outro que não é o autor
  const errado = (id) => votantes(p).concat([]).find((o) => o !== id);
  p.responderQE(x, errado(x));
  p.responderQE(y, errado(y));
  p.responderQE(z, errado(z));
  fecharResto(p);
  p.revelarQE();
  assert.equal(p.jogador(autor).pontos, 3 * PONTOS.quemEscreveuEnganou);
  for (const id of [x, y, z]) assert.equal(p.jogador(id).pontos, 0);
  p = partidaQE({ semente: 9 });
  escreverTodos(p);
  p.abrirQE(3000);
  autor = autorAtual(p);
  votantes(p).forEach((id) => p.responderQE(id, autor));
  fecharResto(p);
  p.revelarQE();
  assert.equal(p.jogador(autor).pontos, 0);
  assert.ok(votantes(p).every((id) => p.jogador(id).pontos === PONTOS.quemEscreveuAcerto));
});

test('quem escreveu: quem não votou não ganha nem conta como enganado; ninguém votou, ninguém pontua', () => {
  const p = partidaQE({ semente: 10 });
  escreverTodos(p);
  p.abrirQE(3000);
  const autor = autorAtual(p);
  const [x] = votantes(p);
  p.responderQE(x, autor);
  p.tique(p.prazo);
  fecharResto(p);
  const r = p.resultado.qe;
  assert.deepEqual(r.acertaram, [x]);
  assert.deepEqual(r.enganados, []);
  assert.equal(p.resultado.porJogador[votantes(p)[1]].respondeu, false);
  p.revelarQE();
  assert.equal(p.jogador(x).pontos, PONTOS.quemEscreveuAcerto);
  assert.equal(p.jogador(autor).pontos, 0);
  // ninguém votou
  const q = partidaQE({ semente: 10 });
  escreverTodos(q);
  q.abrirQE(3000);
  q.tique(q.prazo);
  fecharResto(q);
  q.revelarQE();
  assert.deepEqual(Object.values(pontosDe(q)), [0, 0, 0, 0]);
});

test('quem escreveu: jogador que não respondeu a pergunta ainda vota nas respostas dos outros', () => {
  const p = partidaQE({ semente: 13 });
  p.abrirQE(1000);
  ['a', 'b', 'c'].forEach((id) => p.responderQE(id, `r-${id}`));
  p.tique(p.prazo); // d ficou sem responder
  assert.equal(p.fase, 'qeVotando');
  p.abrirQE(3000);
  const autor = autorAtual(p);
  assert.equal(p.responderQE('d', autor).ok, true);
  assert.equal(p.qe.votos.d, autor);
  p.tique(p.prazo);
  fecharResto(p);
  p.revelarQE();
  assert.equal(p.jogador('d').pontos, PONTOS.quemEscreveuAcerto);
});

test('quem escreveu: a última rodada vale o dobro', () => {
  const p = partidaQE({ semente: 14, depois: false });
  assert.equal(p.rodada.dobro, true);
  escreverTodos(p);
  p.abrirQE(3000);
  const autor = autorAtual(p);
  const [x, y, z] = votantes(p);
  p.responderQE(x, autor);
  p.responderQE(y, z);
  p.responderQE(z, y);
  fecharResto(p);
  p.revelarQE();
  assert.equal(p.jogador(x).pontos, PONTOS.quemEscreveuAcerto * 2);
  assert.equal(p.jogador(autor).pontos, PONTOS.quemEscreveuEnganou * 2 * 2);
});

test('quem escreveu: a rodada inteira (2 perguntas × todas as respostas) termina e dá a vez à próxima rodada', () => {
  const p = partidaQE({ semente: 15 });
  let revelacoes = 0;
  for (let guarda = 0; guarda < 60 && p.fase !== 'fimRodada'; guarda += 1) {
    if (p.fase === 'qeEscrevendo') escreverTodos(p, 1000 + guarda);
    else if (p.fase === 'qeVotando') {
      assert.equal(p.abrirQE(3000), true);
      votantes(p).forEach((id) => p.responderQE(id, autorAtual(p)));
    } else if (p.fase === 'qeRevelando') {
      revelacoes += 1;
      p.avancar(); // pulou: revela e segue
    } else assert.fail(`fase inesperada ${p.fase}`);
  }
  assert.equal(p.fase, 'fimRodada');
  assert.equal(revelacoes, 8, '2 perguntas × 4 respostas');
  // cada um acertou 3 por pergunta (todos votaram no autor): 6 acertos
  for (const id of NOMES) assert.equal(p.jogador(id).pontos, 6 * PONTOS.quemEscreveuAcerto);
  p.avancar();
  assert.equal(p.fase, 'aberturaRodada');
  assert.equal(p.qe, null);
});

// ------------------------------------------------------------ sigilo: vista do celular e espelho do PC

test('quem escreveu: o celular de ninguém recebe a resposta de outro durante a escrita nem o autor antes da revelação', () => {
  const p = partidaQE({ semente: 16 });
  p.abrirQE(1000);
  p.responderQE('a', 'segredo-do-a');
  for (const id of NOMES) {
    const bruto = JSON.stringify(vistaCelular(p, id, 1500));
    assert.equal(bruto.includes('segredo-do-a'), id === 'a', `só o autor vê a própria resposta durante a escrita (${id})`);
  }
  assert.equal(vistaCelular(p, 'b', 1500).qe.minhaResposta, null);
  p.responderQE('b', 'r-b');
  p.responderQE('c', 'r-c');
  p.responderQE('d', 'r-d');
  assert.equal(p.fase, 'qeVotando');
  p.abrirQE(3000);
  const autor = autorAtual(p);
  for (const id of NOMES) {
    const v = vistaCelular(p, id, 3500);
    const m = v.qe;
    assert.equal(m.item.texto, `${p.qe.itens[0].texto}`);
    assert.equal(m.souAutor, id === autor, 'só o próprio autor sabe que a resposta é dele');
    const bruto = JSON.stringify(v);
    // nenhum campo entrega o autor para os outros: nem id, nem nome em campo de autoria
    assert.ok(!('autor' in m) && !('autores' in m) && !('respostas' in m));
    assert.equal(m.resultado, undefined);
    // as respostas das outras perguntas/itens (ainda na fila) não vão
    for (const [k, outro] of p.qe.itens.entries()) if (k > 0) assert.ok(!bruto.includes(outro.texto), 'itens futuros não vão ao celular');
    if (id === autor) assert.equal(m.candidatos, null, 'o autor não tem candidatos');
    else {
      assert.equal(m.candidatos.length, 3);
      assert.ok(!m.candidatos.some((c) => c.nome === id.toUpperCase()), 'nunca vota em si mesmo');
    }
  }
  // depois de votar ninguém vê o voto dos outros
  const [x, y] = votantes(p);
  p.responderQE(x, autor);
  assert.equal(vistaCelular(p, x, 0).qe.votei, true);
  assert.equal(vistaCelular(p, y, 0).qe.votei, false);
  assert.equal(vistaCelular(p, y, 0).qe.prontos, 1);
  // apurado, mas ainda sem revelar: o celular só sabe que a revelação vem aí
  votantes(p).forEach((id) => p.responderQE(id, autor));
  assert.equal(p.fase, 'qeVotando', 'votou: vai para a próxima resposta, sem revelar');
  for (const id of NOMES) assert.equal(vistaCelular(p, id, 0).qe.resultado, undefined, 'nada de resultado durante a votação');
  fecharResto(p);
  for (const id of NOMES) {
    const r = vistaCelular(p, id, 0).qe.resultado;
    assert.equal(r.revelado, false);
    assert.ok(!('autor' in r) && !('acertei' in r) && !('pontos' in r));
  }
  p.revelarQE();
  const r = vistaCelular(p, votantes(p)[0], 0).qe.resultado;
  assert.equal(r.revelado, true);
  assert.equal(r.autor.nome, autor.toUpperCase());
  assert.equal(r.acertei, true);
});

test('quem escreveu: quem entrou depois não participa nem recebe candidatos', () => {
  const p = partidaQE();
  p.entrar('e', 'E');
  const v = vistaCelular(p, 'e', 0).qe;
  assert.equal(v.participo, false);
  assert.equal(p.responderQE('e', 'oi').erro, 'nao-participa');
});

test('quem escreveu: o espelho do computador não leva respostas escondidas, autor nem votos até a revelação', () => {
  const p = partidaQE({ semente: 17 });
  const ler = () => desempacotar(JSON.parse(JSON.stringify(retratoPartida(p))));
  p.abrirQE(1000);
  p.responderQE('a', 'segredo-do-a');
  const textoDe = (id) => (id === 'a' ? 'segredo-do-a' : `resp-${id}`);
  let r = ler();
  assert.ok(!JSON.stringify(r).includes('segredo-do-a'), 'a resposta escrita não vai antes da votação');
  assert.deepEqual(r.qe.respostas, { a: true });
  ['b', 'c', 'd'].forEach((id) => p.responderQE(id, `resp-${id}`));
  p.abrirQE(3000);
  const autor = autorAtual(p);
  r = ler();
  assert.equal(r.qe.itens[0].texto, textoDe(autor), 'a resposta da vez vai (a TV mostra)');
  assert.ok(r.qe.itens.slice(1).every((i) => i.texto === ''), 'as respostas seguintes ficam de fora');
  assert.ok(!JSON.stringify(r).includes(textoDe(p.qe.autores[1])));
  assert.deepEqual(r.qe.autores, [], 'o autor não vai');
  votantes(p).forEach((id) => p.responderQE(id, autor));
  r = ler();
  assert.equal(r.fase, 'qeVotando', 'depois de votar, segue para a próxima resposta sem revelar');
  assert.equal(r.resultado, null);
  assert.ok(!JSON.stringify(r).includes('todosVotos'), 'os votos guardados das outras respostas não vão');
  assert.deepEqual(r.qe.autores, []);
  fecharResto(p);
  r = ler();
  assert.equal(r.fase, 'qeRevelando');
  assert.ok(r.qe.itens.every((i, k) => i.texto === p.qe.itens[k].texto), 'na revelação todas as respostas já apareceram');
  assert.deepEqual(r.resultado.porJogador, {});
  assert.ok(!('autor' in r.resultado.qe) && !('votos' in r.resultado.qe) && !('acertaram' in r.resultado.qe));
  assert.ok(Object.values(r.qe.votos).every((x) => x === true), 'os votos viram marcas');
  assert.deepEqual(r.qe.autores.filter(Boolean), []);
  p.revelarQE();
  r = ler();
  assert.equal(r.resultado.qe.autor, autor);
  assert.equal(r.qe.autores[0], autor);
  assert.ok(r.rodadas.every((x) => x.perguntas.every((q) => q === 0)), 'as perguntas das próximas rodadas ficam de fora');
});

test('quem escreveu: com menos de 3 jogadores a rodada é pulada', () => {
  const p = new Partida({ banco, rng: criarRng(1), historico: new Set() });
  p.entrar('a', 'A');
  p.entrar('b', 'B');
  p.configurar('a', { rodadas: [{ tipo: 'quemescreveu', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'], miniGames: false });
  p.iniciar('a');
  p.avancar();
  assert.equal(p.fase, 'fimRodada');
});
