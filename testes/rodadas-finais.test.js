// Lorota, Onde Fica? e Rabisco
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { trechosDaPergunta, textoRevelacao, mascaraPalavra } from '../site/js/core/leitura.js';
import { aplicarAcao } from '../site/js/comum/rabisco.js';
import { sortearRodadas } from '../site/js/core/config.js';
import { pontosRabisco } from '../site/js/core/pontuacao.js';

function banco() {
  const b = [];
  for (let i = 1; i <= 12; i += 1) {
    const n = String(i).padStart(3, '0');
    b.push({ id: `mc-gerais-${n}`, tipo: 'multipla', categoria: 'gerais', dificuldade: 'facil', pergunta: `P ${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 2 });
    b.push({
      id: `lo-gerais-${n}`, tipo: 'lorota', categoria: 'gerais', dificuldade: 'facil', palavra: `Pândego ${i}`,
      definicao: 'Pessoa brincalhona, que gosta de festa.', falsas: ['Doce de abóbora com coco.', 'Peça que trava a porta do curral.'],
    });
    b.push({ id: `of-gerais-${n}`, tipo: 'local', categoria: 'gerais', dificuldade: 'facil', lugar: `Lugar ${i}`, onde: 'Bahia', mapa: 'brasil', lat: -12.5, lon: -41.4 });
    b.push({ id: `rb-gerais-${n}`, tipo: 'rabisco', categoria: 'gerais', dificuldade: 'facil', palavra: `Guarda-chuva`, aceitas: ['sombrinha'] });
  }
  return b;
}

function partidaCom(rodadas, nomes = ['a', 'b', 'c', 'd']) {
  const p = new Partida({ banco: banco(), rng: criarRng(7), historico: new Set() });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas, tempo: 'normal', categorias: ['gerais'] });
  assert.ok(p.iniciar('a').ok);
  p.avancar(); // abertura -> 1ª pergunta
  return p;
}

// ------------------------------------------------------------ Lorota

test('Lorota: escrever, votar; acertou +500 e cada enganado +300 para o autor', () => {
  const p = partidaCom([{ tipo: 'lorota', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }]);
  assert.equal(p.pergunta.tipo, 'lorota');
  p.abrirRespostas(0);
  assert.equal(vistaCelular(p, 'a', 0).pergunta.etapa, 'escrever');
  // escrever a verdadeira não vale
  assert.equal(p.responder('a', 'pessoa brincalhona que gosta de festa', 10).erro, 'verdadeira');
  assert.equal(p.responder('a', 'x', 10).erro, 'invalido');
  assert.ok(p.responder('a', 'Um tipo de chapéu de palha.', 100).ok);
  assert.equal(p.responder('a', 'Outra coisa.', 110).erro, 'ja-respondeu');
  p.responder('b', 'Pássaro azul do cerrado.', 200);
  p.responder('c', 'Um tipo de chapéu de palha', 300); // igual à de A: vira uma opção só
  assert.equal(p.lorota.etapa, 'escrever');
  p.responder('d', 'Dança de roda do sul.', 400);
  // todos escreveram: votação aberta, com a verdadeira + 3 inventadas (sem as da casa)
  assert.equal(p.lorota.etapa, 'votar');
  assert.equal(p.fase, 'respondendo');
  const L = p.lorota;
  assert.equal(L.opcoes.length, 4);
  assert.equal(L.opcoes.filter((o) => o.casa).length, 0);
  const certa = L.opcoes.findIndex((o) => o.verdadeira);
  const chapeu = L.opcoes.findIndex((o) => o.autores.includes('a'));
  assert.deepEqual(L.opcoes[chapeu].autores, ['a', 'c']);
  const passaro = L.opcoes.findIndex((o) => o.autores.includes('b'));
  const va = vistaCelular(p, 'a', 500).pergunta;
  assert.equal(va.opcoes.length, 4);
  assert.equal(va.minha, chapeu);
  // não vota na própria
  assert.equal(p.responder('a', chapeu, 500).erro, 'propria');
  p.responder('a', certa, 500);
  p.responder('b', chapeu, 600);
  p.responder('c', passaro, 700);
  p.responder('d', chapeu, 800);
  assert.equal(p.fase, 'revelando');
  const r = p.resultado.porJogador;
  assert.equal(r.a.pontos, 500 + 2 * 250); // acertou + enganou B e D
  assert.equal(r.c.pontos, 2 * 250); // coautor do chapéu
  assert.equal(r.b.pontos, 250); // enganou C
  assert.equal(r.d.pontos, 0);
  const vr = vistaCelular(p, 'd').resultado;
  assert.equal(vr.lorota.autoresDoMeuVoto.length, 2);
  assert.equal(vr.certo, 'Pessoa brincalhona, que gosta de festa.');
  assert.equal(vistaCelular(p, 'a').resultado.lorota.enganou, 2);
});

test('Lorota: com pouca mentira entram as da casa; o tempo acabando passa para o voto', () => {
  const p = partidaCom([{ tipo: 'lorota', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }], ['a', 'b', 'c']);
  p.abrirRespostas(0);
  p.responder('a', 'Um tipo de peixe.', 100);
  // B e C não escreveram: acabou o tempo
  p.tique(p.prazo + 1);
  assert.equal(p.lorota.etapa, 'votar');
  assert.equal(p.lorota.opcoes.length, 4); // verdadeira + 1 inventada + 2 da casa
  assert.equal(p.lorota.opcoes.filter((o) => o.casa).length, 2);
  // ninguém votou: acaba o tempo e revela
  p.tique(p.prazo + 1);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.porJogador.a.pontos, 0);
});

// ------------------------------------------------------------ Onde Fica?

test('Onde Fica?: pontos pela distância; o mais perto leva bônus; ponto fora do mapa não vale', () => {
  const p = partidaCom([{ tipo: 'ondefica', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }]);
  assert.equal(p.pergunta.tipo, 'local');
  const c = vistaCelular(p, 'a', 0).pergunta;
  assert.equal(c.mapa, 'brasil');
  p.abrirRespostas(0);
  assert.equal(p.responder('a', { lat: 48.8, lon: 2.3 }, 10).erro, 'invalido');
  assert.equal(p.responder('a', 'Bahia', 10).erro, 'invalido');
  p.responder('a', { lat: -12.5, lon: -41.4 }, 100); // em cima
  p.responder('b', { lat: -12.5, lon: -43.2 }, 200); // ~195 km
  p.responder('c', { lat: -23.5, lon: -46.6 }, 300); // longe (SP)
  p.responder('d', { lat: -3.7, lon: -38.5 }, 400); // Fortaleza
  assert.equal(p.fase, 'revelando');
  const r = p.resultado.porJogador;
  assert.equal(r.a.km, 0);
  assert.ok(r.a.maisPerto);
  assert.equal(r.a.pontos, 750 + 250);
  assert.ok([250, 500].includes(r.b.pontos), `b fez ${r.b.pontos}`);
  assert.equal(r.c.pontos, 0);
  assert.equal(vistaCelular(p, 'b').resultado.minha, `${r.b.km} km`);
  assert.equal(vistaCelular(p, 'b').resultado.certo, 'Bahia');
  assert.equal(textoRevelacao(p.pergunta), `${p.pergunta.lugar}: Bahia!`);
});

test('Onde Fica?: pino marcado e não confirmado vale quando o tempo acaba', () => {
  const p = partidaCom([{ tipo: 'ondefica', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }]);
  p.abrirRespostas(0);
  p.responder('a', { lat: -12.5, lon: -41.4 }, 100); // confirmou
  assert.equal(p.marcarPino('b', { lat: -20, lon: -40 }), true);
  assert.equal(p.marcarPino('b', { lat: -12.5, lon: -43.2 }), true); // mudou de ideia: vale o último
  assert.equal(p.marcarPino('c', { lat: 48.8, lon: 2.3 }), false, 'fora do mapa não vale');
  assert.equal(p.marcarPino('a', { lat: -3.7, lon: -38.5 }), false, 'quem confirmou não muda');
  p.fecharRespostas(30000);
  const r = p.resultado.porJogador;
  assert.equal(r.a.km, 0);
  assert.ok(r.b.respondeu, 'o pino do b virou resposta');
  assert.ok(r.b.pontos >= 250, `b fez ${r.b.pontos}`);
  assert.ok(!r.c.respondeu && !r.c.pontos);
  assert.ok(!r.d.respondeu);
});

// ------------------------------------------------------------ Rabisco

test('Rabisco: um desenha por vez; chutes errados ficam; acerto pontua pela rapidez', () => {
  const p = partidaCom([{ tipo: 'rabisco', perguntas: 1 }, { tipo: 'multipla', perguntas: 2 }]);
  assert.equal(p.rodada.perguntas.length, 4); // 1 por pessoa
  const des = p.rabisco.desenhista;
  const outros = ['a', 'b', 'c', 'd'].filter((x) => x !== des);
  const vd = vistaCelular(p, des, 0).pergunta;
  assert.equal(vd.souDesenhista, true);
  assert.equal(vd.palavra, 'Guarda-chuva');
  const vo = vistaCelular(p, outros[0], 0).pergunta;
  assert.equal(vo.palavra, undefined);
  assert.equal(vo.mascara, '_ _ _ _ _ _ - _ _ _ _ _');
  p.abrirRespostas(0);
  // desenho: só o desenhista, só respondendo
  assert.equal(p.rabiscar(outros[0], { op: 'traco', n: 0, cor: 0, esp: 0, p: [10, 10, 20, 20] }).ok, false);
  assert.ok(p.rabiscar(des, { op: 'traco', n: 0, cor: 0, esp: 0, p: [10, 10, 20, 20] }).ok);
  p.rabiscar(des, { op: 'traco', n: 0, cor: 0, esp: 0, p: [30, 30] });
  assert.equal(p.rabisco.tracos[0].p.length, 6);
  // o desenhista não chuta
  assert.equal(p.responder(des, 'guarda-chuva', 100).erro, 'desenhista');
  assert.equal(p.responder(outros[0], 'Bengala', 1000).acertou, false);
  assert.equal(p.responder(outros[0], 'sombrinha', 2000).acertou, true);
  assert.equal(p.responder(outros[0], 'guarda chuva', 2100).erro, 'ja-respondeu');
  // dica: a primeira letra aparece na metade do tempo
  p.tique(p.abertura + p.duracao / 2 + 1);
  assert.equal(vistaCelular(p, outros[1]).pergunta.mascara.startsWith('G'), true);
  p.responder(outros[1], 'guarda chuva', p.abertura + p.duracao / 2 + 100);
  assert.equal(p.fase, 'respondendo');
  p.responder(outros[2], 'guarda-chuva', p.abertura + p.duracao - 1);
  assert.equal(p.fase, 'revelando');
  const r = p.resultado.porJogador;
  assert.equal(r[outros[0]].pontos, pontosRabisco(2000, p.limiteMs()));
  assert.ok(r[outros[0]].pontos > r[outros[1]].pontos);
  assert.equal(r[outros[2]].pontos, 100);
  assert.equal(r[des].pontos, 3 * 250);
  assert.equal(r[des].desenhista, true);
  assert.deepEqual(p.resultado.rabisco.ordem, outros);
  assert.equal(vistaCelular(p, des).resultado.rabisco.souDesenhista, true);
});

test('Rabisco: cada um desenha uma vez; o desenhista que cai encerra sem pontos; troca de palavra', () => {
  const p = partidaCom([{ tipo: 'rabisco', perguntas: 1 }, { tipo: 'multipla', perguntas: 2 }]);
  const vistos = new Set();
  for (let i = 0; i < 4; i += 1) {
    const R = p.rabisco;
    vistos.add(R.desenhista);
    if (i === 0) {
      const antes = p.pergunta.id;
      assert.ok(p.trocarPalavra(R.desenhista).ok);
      assert.notEqual(p.pergunta.id, antes);
      assert.equal(p.trocarPalavra(R.desenhista).ok, false); // só uma vez
    }
    p.abrirRespostas(0);
    if (i === 1) {
      p.desconectar(R.desenhista);
      p.tique(10);
      assert.equal(p.fase, 'revelando');
      assert.equal(p.resultado.rabisco.acertaram, 0);
      p.entrar(R.desenhista, 'volta');
    } else {
      p.tique(p.prazo + 1);
    }
    assert.equal(p.fase, 'revelando');
    p.avancar();
    if (p.fase === 'ranking') p.avancar();
  }
  assert.equal(vistos.size, 4);
});

test('Rabisco: o celular recebe o desenho na vista e, com cada traço novo, fica igual ao da TV', () => {
  const p = partidaCom([{ tipo: 'rabisco', perguntas: 1 }, { tipo: 'multipla', perguntas: 2 }]);
  const des = p.rabisco.desenhista;
  const outro = ['a', 'b', 'c', 'd'].find((x) => x !== des);
  p.abrirRespostas(0);
  p.rabiscar(des, { op: 'traco', n: 0, cor: 1, esp: 1, p: [10, 10, 50, 50] });
  let noCelular = vistaCelular(p, outro).pergunta.tracos;
  assert.equal(noCelular.length, 1);
  // dali em diante a TV só repassa o que mudou
  const acoes = [
    { op: 'traco', n: 0, cor: 1, esp: 1, p: [60, 60] },
    { op: 'traco', n: 1, cor: 2, esp: 0, p: [5000, -3, 20, 20] },
    { op: 'desfazer' },
    { op: 'traco', n: 1, cor: 3, esp: 2, p: [30, 30] },
  ];
  for (const acao of acoes) {
    assert.equal(p.rabiscar(des, acao).mudou, true);
    noCelular = aplicarAcao(noCelular, acao);
    assert.deepEqual(noCelular, p.rabisco.tracos);
  }
  assert.equal(p.rabiscar(des, { op: 'traco', n: 9, cor: 1, esp: 1, p: [1, 1] }).mudou, false, 'traço fora de ordem não vai para ninguém');
  assert.ok(!p.rabiscar(outro, { op: 'limpar' }).ok, 'quem chuta não mexe no desenho');
  p.marcarPc(outro, true);
  assert.equal(vistaCelular(p, outro).pergunta.tracos, undefined, 'no computador o desenho está na tela da TV ao lado');
});

test('Áudio gravado: Rabisco só a revelação; Lorota e Onde Fica? leitura e revelação', () => {
  const b = banco();
  const lo = b.find((q) => q.tipo === 'lorota');
  const of = b.find((q) => q.tipo === 'local');
  const rb = b.find((q) => q.tipo === 'rabisco');
  assert.deepEqual(trechosDaPergunta(rb).map((t) => t.chave), [`q/${rb.id}-r`]);
  assert.deepEqual(trechosDaPergunta(lo).map((t) => t.chave), [`q/${lo.id}`, `q/${lo.id}-r`]);
  assert.equal(trechosDaPergunta(of)[0].texto, `Onde fica ${of.lugar}?`);
  assert.equal(mascaraPalavra('Pé de moleque', true), 'P _   D _   M _ _ _ _ _ _');
});

test('Partida Rápida não sorteia as rodadas demoradas; com 2 jogadores a Lorota sai', () => {
  for (let s = 1; s <= 80; s += 1) {
    const rapida = sortearRodadas('rapida', criarRng(s)).map((r) => r.tipo);
    assert.ok(!rapida.includes('lorota') && !rapida.includes('rabisco'));
    const dois = sortearRodadas('longa', criarRng(s), 2).map((r) => r.tipo);
    assert.ok(!dois.includes('lorota'));
  }
});
