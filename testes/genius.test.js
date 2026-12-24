// Genius (rodada): sequência que cresce, eliminação, pontos, empate, validação e vista dos celulares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { PONTOS } from '../site/js/core/pontuacao.js';
import { RODADAS } from '../site/js/core/conteudo.js';
import { normalizarConfig, sortearRodadas, limitesQtd, qtdPadrao, rotuloQtd, MIN_JOGADORES } from '../site/js/core/config.js';
import { todasAsFalas } from '../site/js/tv/falas.js';
import { QUADROS } from '../site/js/comum/quadros.js';
import { COMO_JOGAR } from '../site/js/comum/visual.js';
import { retratoPartida, desempacotar } from '../site/js/comum/espelho.js';
import {
  acertosGenius, toquesGeniusValidos, tamanhoDaVolta, passoDaVolta, repetirMsGenius, mostrarMsGenius,
  avaliarVoltaGenius, fimDoGenius, corAcesaGenius, passoGenius, GENIUS_TAMANHO_INICIAL, GENIUS_PASSO_MIN_MS,
  INICIO_GENIUS_MS, COR_GENIUS,
} from '../site/js/core/genius.js';
import { validarResultado, COR_GENIUS as COR_RELAMPAGO, PASSO_GENIUS_MS } from '../site/js/core/relampago.js';

const banco = Array.from({ length: 10 }, (_, i) => ({
  id: `mc-gerais-${i}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2,
}));

/** Partida com uma rodada de Genius (e uma de múltipla escolha depois), já no começo da volta 1. */
function partidaGenius({ nomes = ['a', 'b', 'c'], voltas = 12, depois = true } = {}) {
  const rodadas = [{ tipo: 'genius', perguntas: voltas }, ...(depois ? [{ tipo: 'multipla', perguntas: 2 }] : [])];
  const p = new Partida({ banco, rng: criarRng(7), historico: new Set() });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas, tempo: 'normal', categorias: ['gerais'] });
  assert.ok(p.iniciar('a').ok);
  p.avancar(); // abertura -> volta 1
  return p;
}

/** Abre a volta como a TV faz: acende a sequência, espera e abre a repetição. */
function abrirVolta(p, t0 = 1000) {
  assert.equal(p.abrirGenius(t0), true);
  assert.equal(p.genius.etapa, 'mostrando');
  assert.equal(p.tique(t0 + p.duracao), true);
  assert.equal(p.genius.etapa, 'repetindo');
}

const certos = (p) => p.genius.sequencia.slice();
const errado = (p) => certos(p).map((c, i) => (i === 1 ? (c + 1) % 4 : c));

// ------------------------------------------------------------ peças comuns

test('genius: peças comuns (conferência, validação, tempos, cor acesa)', () => {
  assert.equal(acertosGenius([0, 1, 2], [0, 1, 2]), 3);
  assert.equal(acertosGenius([0, 1, 2], [0, 3, 2]), 1, 'para no primeiro erro');
  assert.equal(acertosGenius([0, 1], [0, 1, 1, 1]), 2, 'toque de sobra não conta');
  assert.deepEqual(toquesGeniusValidos([0, 3, 2], 5), [0, 3, 2]);
  assert.equal(toquesGeniusValidos([0, 4], 5), null);
  assert.equal(toquesGeniusValidos([0, 'a'], 5), null);
  assert.equal(toquesGeniusValidos([0, 1, 2, 3], 3), null, 'toques demais');
  assert.equal(toquesGeniusValidos('012', 5), null);
  assert.equal(tamanhoDaVolta(1), GENIUS_TAMANHO_INICIAL);
  assert.equal(tamanhoDaVolta(5), GENIUS_TAMANHO_INICIAL + 4, 'uma cor a mais por volta');
  assert.equal(passoDaVolta(1), PASSO_GENIUS_MS);
  assert.ok(passoDaVolta(4) < passoDaVolta(1), 'acelera');
  assert.equal(passoDaVolta(60), GENIUS_PASSO_MIN_MS, 'mas tem piso');
  assert.ok(repetirMsGenius(8) > repetirMsGenius(3), 'mais cores, mais tempo');
  assert.ok(repetirMsGenius(5, 1.5) > repetirMsGenius(5, 1));
  assert.ok(mostrarMsGenius(5, 700) > INICIO_GENIUS_MS + 5 * 700);
  // a cor acende na maior parte do passo e apaga no fim; antes do início, nada
  const seq = [2, 0, 3];
  assert.equal(corAcesaGenius(INICIO_GENIUS_MS - 1, 700, seq), -1);
  assert.equal(corAcesaGenius(INICIO_GENIUS_MS + 100, 700, seq), 2);
  assert.equal(corAcesaGenius(INICIO_GENIUS_MS + 700 * 0.9, 700, seq), -1, 'apaga entre uma cor e outra');
  assert.equal(corAcesaGenius(INICIO_GENIUS_MS + 700 + 100, 700, seq), 0);
  assert.equal(corAcesaGenius(INICIO_GENIUS_MS + 700 * 3 + 10, 700, seq), -1, 'depois da última');
  assert.equal(passoGenius(INICIO_GENIUS_MS + 1500, 700), 2);
  // o mini-game relâmpago continua usando as mesmas peças
  assert.equal(COR_RELAMPAGO, COR_GENIUS);
  assert.deepEqual(validarResultado('genius', { sequencia: [1, 2, 3] }, { toques: [1, 2, 0] }), { acertos: 2 });
  assert.equal(validarResultado('genius', { sequencia: [1, 2, 3] }, { toques: [1, 9] }), null);
});

test('genius: avaliar a volta e decidir o fim', () => {
  const seq = [0, 1, 2];
  const r = avaliarVoltaGenius(seq, ['a', 'b', 'c', 'd'], { a: [0, 1, 2], b: [0, 1, 3], c: [0, 1], d: undefined });
  assert.deepEqual(r.passaram, ['a']);
  assert.deepEqual(r.erraram, [{ id: 'b', acertos: 2 }, { id: 'c', acertos: 2 }, { id: 'd', acertos: 0 }], 'faltou toque ou não respondeu: caiu');
  assert.deepEqual(avaliarVoltaGenius(seq, ['a'], { a: [0, 1, 2, 2] }).passaram, [], 'toque a mais não passa');
  const base = { volta: 3, maxVoltas: 12, nJogadores: 3, vivosAntes: ['a', 'b', 'c'] };
  assert.deepEqual(fimDoGenius({ ...base, passaram: ['a', 'b'] }), { fim: false, vencedores: [] });
  assert.deepEqual(fimDoGenius({ ...base, passaram: ['b'] }), { fim: true, vencedores: ['b'] }, 'sobrou um');
  assert.deepEqual(fimDoGenius({ ...base, vivosAntes: ['a', 'b'], passaram: [] }), { fim: true, vencedores: ['a', 'b'] }, 'todos erraram juntos: empatam');
  assert.deepEqual(fimDoGenius({ ...base, volta: 12, passaram: ['a', 'c'] }), { fim: true, vencedores: ['a', 'c'] }, 'chegou ao teto');
  assert.equal(fimDoGenius({ ...base, nJogadores: 1, vivosAntes: ['a'], passaram: ['a'] }).fim, false, 'sozinho segue até errar');
});

// ------------------------------------------------------------ montagem e configuração

test('genius: entra na configuração, nas partidas prontas e na montagem das rodadas', () => {
  assert.equal(RODADAS.genius.nome, 'Genius');
  assert.deepEqual(RODADAS.genius.tipos, []);
  assert.deepEqual(limitesQtd('genius'), { min: 5, max: 25 });
  assert.equal(qtdPadrao('genius'), 12);
  assert.equal(rotuloQtd({ tipo: 'genius', perguntas: 8 }), 'até 8 voltas');
  assert.equal(MIN_JOGADORES.genius, 2);
  const cfg = normalizarConfig({ pacote: 'personalizado', rodadas: [{ tipo: 'genius', perguntas: 99 }, { tipo: 'genius', perguntas: 1 }], tempo: 'normal' });
  assert.deepEqual(cfg.rodadas, [{ tipo: 'genius', perguntas: 25 }, { tipo: 'genius', perguntas: 5 }]);
  let apareceu = false;
  for (let s = 1; s <= 80; s += 1) {
    for (const pacote of ['rapida', 'normal', 'festa', 'longa']) {
      const rs = sortearRodadas(pacote, criarRng(s), 4);
      if (rs.some((r) => r.tipo === 'genius')) apareceu = true;
    }
  }
  assert.ok(apareceu, 'o Genius entra no sorteio das partidas prontas');
  const p = partidaGenius({ voltas: 9 });
  assert.equal(p.rodadas[0].tipo, 'genius');
  assert.equal(p.rodadas[0].voltas, 9);
  assert.equal(p.rodadas[0].dobro, false);
  assert.ok(QUADROS.genius.nome && QUADROS.genius.slogan && COMO_JOGAR.genius, 'quadro e "como jogar" existem');
  const nomes = new Set(todasAsFalas().map((f) => f.chave));
  for (const g of ['genius', 'geniusInicio', 'geniusVolta', 'geniusUltima', 'geniusCaiu', 'geniusTodos', 'geniusVenceu', 'geniusEmpate', 'geniusSozinho']) {
    assert.ok(nomes.has(`f/${g}-1`), `fala ${g}`);
  }
});

// ------------------------------------------------------------ a rodada

test('genius: a sequência cresce uma cor por volta e a anterior se mantém', () => {
  const p = partidaGenius();
  assert.equal(p.fase, 'geniusJogando');
  assert.equal(p.genius.etapa, 'espera');
  assert.equal(p.genius.volta, 1);
  assert.equal(p.genius.sequencia.length, 3);
  const v1 = certos(p);
  assert.equal(p.responderGenius('a', v1).erro, 'fora-de-hora', 'só depois que a TV acende e abre');
  abrirVolta(p);
  for (const id of ['a', 'b', 'c']) assert.equal(p.responderGenius(id, certos(p)).ok, true);
  assert.equal(p.fase, 'geniusResultado', 'todos responderam: fecha sozinho');
  assert.equal(p.resultado.genius.fim, false);
  p.avancar();
  assert.equal(p.fase, 'geniusJogando');
  assert.equal(p.genius.volta, 2);
  assert.equal(p.genius.sequencia.length, 4);
  assert.deepEqual(p.genius.sequencia.slice(0, 3), v1, 'a sequência é a mesma, com uma cor a mais');
});

test('genius: cada volta sobrevivida rende 50; erro tira da rodada; o último de pé leva 750', () => {
  const p = partidaGenius();
  abrirVolta(p);
  p.responderGenius('a', certos(p));
  p.responderGenius('b', certos(p));
  p.responderGenius('c', errado(p));
  assert.equal(p.fase, 'geniusResultado');
  assert.deepEqual(p.resultado.genius.passaram, ['a', 'b']);
  assert.deepEqual(p.resultado.genius.erraram.map((e) => e.id), ['c']);
  assert.equal(p.jogador('a').pontos, PONTOS.geniusVolta);
  assert.equal(p.jogador('c').pontos, 0, 'errar não tira ponto');
  assert.deepEqual(p.genius.vivos, ['a', 'b']);
  p.avancar();
  assert.deepEqual(p.participantes(), ['a', 'b'], 'quem caiu não participa');
  abrirVolta(p, 5000);
  assert.equal(p.responderGenius('c', certos(p)).erro, 'nao-participa');
  p.responderGenius('a', certos(p));
  p.responderGenius('b', errado(p));
  assert.equal(p.resultado.genius.fim, true);
  assert.deepEqual(p.resultado.genius.vencedores, ['a']);
  assert.equal(p.jogador('a').pontos, PONTOS.geniusVolta * 2 + PONTOS.geniusUltimo);
  assert.equal(p.jogador('b').pontos, PONTOS.geniusVolta, 'b só ganhou a volta 1');
  assert.equal(p.resultado.porJogador.a.venceu, true);
  p.avancar();
  assert.equal(p.fase, 'fimRodada');
  p.avancar();
  assert.equal(p.fase, 'aberturaRodada', 'segue para a rodada seguinte');
  assert.equal(p.genius, null);
});

test('genius: se todos os que restam erram na mesma volta, empatam e todos levam o bônus', () => {
  const p = partidaGenius({ nomes: ['a', 'b', 'c', 'd'] });
  abrirVolta(p);
  p.responderGenius('a', certos(p));
  p.responderGenius('b', certos(p));
  p.responderGenius('c', certos(p));
  p.responderGenius('d', errado(p));
  p.avancar();
  abrirVolta(p, 5000);
  p.responderGenius('a', errado(p));
  p.responderGenius('b', [0]);
  p.responderGenius('c', errado(p));
  assert.equal(p.resultado.genius.fim, true);
  assert.deepEqual(p.resultado.genius.passaram, []);
  assert.deepEqual(p.resultado.genius.vencedores, ['a', 'b', 'c'], 'quem estava de pé empata');
  for (const id of ['a', 'b', 'c']) assert.equal(p.jogador(id).pontos, PONTOS.geniusVolta + PONTOS.geniusUltimo, id);
  assert.equal(p.jogador('d').pontos, 0);
});

test('genius: quem não responde até o fim do tempo cai; o diretor também pode pular', () => {
  const p = partidaGenius();
  abrirVolta(p, 1000);
  const prazo = p.prazo;
  p.responderGenius('a', certos(p));
  p.responderGenius('b', certos(p));
  assert.equal(p.tique(prazo - 1), false, 'ainda dentro do prazo (com a folga da rede)');
  assert.equal(p.tique(prazo), true);
  assert.deepEqual(p.resultado.genius.erraram.map((e) => e.id), ['c']);
  assert.equal(p.resultado.genius.fim, false);
  // pular: abre, passa a apresentação e fecha
  p.avancar();
  assert.equal(p.pular('a', 0).ok, true);
  assert.equal(p.genius.etapa, 'mostrando');
  assert.equal(p.pular('a', 0).ok, true);
  assert.equal(p.genius.etapa, 'repetindo');
  p.responderGenius('a', certos(p));
  assert.equal(p.pular('a', 0).ok, true, 'fecha a volta com quem faltou fora');
  assert.equal(p.resultado.genius.fim, true, 'sobrou só o a');
  assert.deepEqual(p.resultado.genius.vencedores, ['a']);
});

test('genius: validação do que o celular manda', () => {
  const p = partidaGenius();
  abrirVolta(p);
  assert.equal(p.responderGenius('a', [0, 9]).erro, 'invalido');
  assert.equal(p.responderGenius('a', 'x').erro, 'invalido');
  assert.equal(p.responderGenius('a', [0, 0, 0, 0, 0, 0, 0]).erro, 'invalido', 'toques demais');
  assert.equal(p.responderGenius('fantasma', certos(p)).erro, 'nao-participa');
  assert.equal(p.responderGenius('a', certos(p)).ok, true);
  assert.equal(p.responderGenius('a', certos(p)).erro, 'ja-respondeu');
  p.pausar('a', 0);
  assert.equal(p.responderGenius('b', certos(p)).erro, 'fora-de-hora', 'pausado');
});

test('genius: com pontos dobrados na última rodada, volta e bônus dobram', () => {
  const q = partidaGenius({ nomes: ['a', 'b'] });
  q.rodadas[0].dobro = true;
  abrirVolta(q);
  q.responderGenius('a', certos(q));
  q.responderGenius('b', errado(q));
  assert.equal(q.jogador('a').pontos, (PONTOS.geniusVolta + PONTOS.geniusUltimo) * 2);
});

test('genius: chegou ao máximo de voltas, os que restam empatam como vencedores', () => {
  const p = partidaGenius({ voltas: 5 });
  for (let volta = 1; volta <= 5; volta += 1) {
    assert.equal(p.genius.volta, volta);
    abrirVolta(p, volta * 10000);
    for (const id of ['a', 'b', 'c']) p.responderGenius(id, certos(p));
    assert.equal(p.resultado.genius.fim, volta === 5);
    if (volta < 5) p.avancar();
  }
  assert.deepEqual(p.resultado.genius.vencedores, ['a', 'b', 'c']);
  for (const id of ['a', 'b', 'c']) assert.equal(p.jogador(id).pontos, PONTOS.geniusVolta * 5 + PONTOS.geniusUltimo);
});

test('genius: jogando sozinho na sala não ganha bônus de último de pé', () => {
  const q = new Partida({ banco, rng: criarRng(3), historico: new Set() });
  q.entrar('a', 'A');
  q.entrar('b', 'B');
  q.configurar('a', { rodadas: [{ tipo: 'genius', perguntas: 5 }, { tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  q.iniciar('a');
  q.desconectar('b');
  q.avancar();
  assert.deepEqual(q.genius.ids, ['a'], 'só quem está na sala joga');
  abrirVolta(q);
  q.responderGenius('a', errado(q));
  assert.equal(q.resultado.genius.fim, true);
  assert.equal(q.jogador('a').pontos, 0, 'sem disputa, sem bônus');
});

test('genius: quem teve a conexão piscando ainda é esperado e os toques reenviados contam', () => {
  const p = partidaGenius();
  abrirVolta(p, 0);
  const t = p.genius.t0;
  p.desconectar('c', t + 1000);
  p.responderGenius('a', certos(p), t + 1500);
  p.responderGenius('b', certos(p), t + 1500);
  assert.equal(p.fase, 'geniusJogando', 'c acabou de cair: a volta espera');
  assert.equal(p.tique(t + 2000), false);
  p.entrar('c', 'C'); // o celular reconectou e reenviou
  assert.ok(p.responderGenius('c', certos(p), t + 2500).ok);
  assert.equal(p.fase, 'geniusResultado');
  assert.deepEqual(p.genius.vivos, ['a', 'b', 'c'], 'ninguém caiu da rodada');
  // quem caiu e não volta: a volta espera só a folga da rede
  const q = partidaGenius();
  abrirVolta(q, 0);
  q.desconectar('c', t + 1000);
  q.responderGenius('a', certos(q), t + 1500);
  q.responderGenius('b', certos(q), t + 1500);
  assert.equal(q.tique(t + 5900), false);
  assert.equal(q.tique(t + 6000), true);
  assert.equal(q.fase, 'geniusResultado');
});

test('genius: a pausa congela o relógio da volta', () => {
  const p = partidaGenius();
  p.abrirGenius(1000);
  const antes = p.prazo;
  p.pausar('a', 2000);
  assert.equal(p.tique(antes + 5000), false, 'pausado não avança');
  p.retomar('a', 4000);
  assert.equal(p.prazo, antes + 2000);
  assert.equal(p.genius.mostrarDesde, 3000);
});

// ------------------------------------------------------------ o que cada celular vê

test('genius: vista do celular — a sequência só vai para quem precisa e na hora certa', () => {
  const p = partidaGenius({ nomes: ['a', 'b', 'c'] });
  p.marcarPc('a', true);
  let va = vistaCelular(p, 'a', 0).genius;
  assert.equal(va.etapa, 'espera');
  assert.equal(va.sequencia, undefined);
  p.abrirGenius(1000);
  va = vistaCelular(p, 'a', 1300).genius;
  assert.equal(va.etapa, 'mostrando');
  assert.equal(va.sequencia, undefined, 'no computador ela acende na tela da TV ao lado');
  assert.equal(va.decorridoMs, 300);
  assert.deepEqual(vistaCelular(p, 'c', 1300).genius.sequencia, certos(p), 'acende também no celular');
  p.tique(p.prazo);
  va = vistaCelular(p, 'a', p.genius.t0 + 1000).genius;
  assert.equal(va.etapa, 'repetindo');
  assert.deepEqual(va.sequencia, certos(p), 'quem repete confere cada toque na hora');
  assert.equal(va.restanteMs, p.genius.jogarMs - 1000);
  p.responderGenius('a', certos(p));
  assert.equal(vistaCelular(p, 'a', 0).genius.respondi, true);
  assert.equal(vistaCelular(p, 'b', 0).genius.prontos, 1);
  p.responderGenius('b', certos(p));
  p.responderGenius('c', errado(p));
  const vc = vistaCelular(p, 'c', 0);
  assert.equal(vc.fase, 'geniusResultado');
  assert.equal(vc.genius.resultado.errei, true);
  assert.equal(vc.genius.resultado.passei, false);
  assert.equal(vistaCelular(p, 'a', 0).genius.resultado.passei, true);
  assert.equal(vistaCelular(p, 'a', 0).genius.resultado.pontos, PONTOS.geniusVolta);
  assert.ok(vc.placar, 'o placar aparece no resultado');
  // quem caiu só assiste: não recebe a sequência na hora de repetir (mas continua vendo acender)
  p.avancar();
  p.abrirGenius(9000);
  const vcAssiste = vistaCelular(p, 'c', 9100).genius;
  assert.equal(vcAssiste.assistindo, true);
  assert.deepEqual(vcAssiste.sequencia, certos(p), 'caiu: ainda vê a sequência acender');
  p.tique(p.prazo);
  assert.equal(vistaCelular(p, 'c', 0).genius.sequencia, undefined);
  assert.equal(vistaCelular(p, 'c', 0).genius.vivo, false);
});

test('genius: placar secreto na última rodada não mostra pontos no celular', () => {
  const p = new Partida({ banco, rng: criarRng(5), historico: new Set() });
  ['a', 'b'].forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 2 }, { tipo: 'genius', perguntas: 6 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  p.rodadaIdx = 1;
  p.fase = 'aberturaRodada';
  p.avancar();
  abrirVolta(p);
  p.responderGenius('a', certos(p));
  p.responderGenius('b', errado(p));
  assert.equal(p.placarSecreto, true);
  assert.equal(vistaCelular(p, 'a', 0).genius.resultado.pontos, null);
});

test('genius: o espelho do computador leva o estado da volta', () => {
  const p = partidaGenius();
  p.abrirGenius(1000);
  const r = desempacotar(JSON.parse(JSON.stringify(retratoPartida(p))));
  assert.equal(r.genius.volta, 1);
  assert.equal(r.genius.sequencia.length, 3);
  assert.equal(r.genius.etapa, 'mostrando');
});

test('genius: nova partida e rodada seguinte começam limpas', () => {
  const p = partidaGenius({ nomes: ['a', 'b'] });
  abrirVolta(p);
  p.responderGenius('a', certos(p));
  p.responderGenius('b', errado(p));
  p.avancar(); // fimRodada
  p.avancar(); // próxima rodada
  assert.equal(p.genius, null);
  p.encerrar('a');
  assert.equal(p.novaPartida('a').ok, true);
  assert.equal(p.genius, null);
});

test('mini-games desligados (miniGames: false) não sorteiam nenhum mini, dentro nem entre as rodadas', async () => {
  const { montarRodadas, temMiniGame } = await import('../site/js/core/selecao.js');
  const tipos = Array.from({ length: 6 }, () => ({ tipo: 'multipla', perguntas: 6 }));
  const banco2 = Array.from({ length: 80 }, (_, i) => ({ id: `mc-gerais-${i}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2 }));
  const cfgOn = { rodadas: tipos, tempo: 'normal', categorias: ['gerais'] };
  assert.equal(normalizarConfig({ ...cfgOn, miniGames: false }).miniGames, false);
  assert.equal(normalizarConfig(cfgOn).miniGames, undefined, 'padrão: ligados');
  let ligadoTeve = false;
  for (let s = 1; s <= 30; s += 1) {
    const off = montarRodadas(normalizarConfig({ ...cfgOn, miniGames: false }), banco2, new Set(), criarRng(s), 4).rodadas;
    assert.ok(off.every((r) => !r.relampagoDepois && r.perguntas.every((q) => !temMiniGame(q) && !q.ouro && !q.primeiroLeva)), 'nenhum mini com miniGames:false');
    const on = montarRodadas(normalizarConfig(cfgOn), banco2, new Set(), criarRng(s), 4).rodadas;
    if (on.some((r) => r.relampagoDepois || r.perguntas.some(temMiniGame))) ligadoTeve = true;
  }
  assert.ok(ligadoTeve, 'ligados sorteiam');
});
