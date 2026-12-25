import { MINI_MULTIPLA } from '../site/js/core/selecao.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Partida, MAX_JOGADORES } from '../site/js/core/partida.js';
import { montarRodadas } from '../site/js/core/selecao.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { IDS_PERSONAGENS, PECAS, FANTASIAS, vestirFantasia, personagem, lerCriado, idDoCriado } from '../site/js/core/personagens.js';
import { srcDesenho } from '../site/js/comum/desenho-personagem.js';

function bancoTeste() {
  const banco = [];
  const cats = ['gerais', 'brasil'];
  for (const cat of cats) {
    for (let i = 1; i <= 30; i += 1) {
      const n = String(i).padStart(3, '0');
      banco.push({ id: `mc-${cat}-${n}`, tipo: 'multipla', categoria: cat, dificuldade: 'media', pergunta: `P ${cat} ${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: i % 4 });
      banco.push({ id: `vf-${cat}-${n}`, tipo: 'vf', categoria: cat, dificuldade: 'facil', afirmacao: `A ${cat} ${i}`, verdadeiro: i % 2 === 0, explicacao: 'x' });
      banco.push({ id: `tp-${cat}-${n}`, tipo: 'pistas', categoria: cat, dificuldade: 'media', tema: 'Coisa', pistas: ['um', 'dois', 'tres'], resposta: `Resposta ${i}`, aceitas: [] });
      banco.push({ id: `or-${cat}-${n}`, tipo: 'ordenar', categoria: cat, dificuldade: 'media', enunciado: 'Ordene', itens: ['w', 'x', 'y', 'z'], valores: ['1', '2', '3', '4'] });
      banco.push({ id: `es-${cat}-${n}`, tipo: 'estimativa', categoria: cat, dificuldade: 'media', enunciado: 'Quanto?', resposta: 1000, unidade: 'km' });
      banco.push({ id: `lg-${cat}-${n}`, tipo: 'logica', categoria: cat, dificuldade: 'media', enunciado: 'L?', alternativas: ['1', '2', '3', '4'], correta: 0, explicacao: 'x' });
    }
  }
  return banco;
}

function novaPartida(semente = 1) {
  return new Partida({ banco: bancoTeste(), rng: criarRng(semente), historico: new Set() });
}

/** Resposta certa no formato que o celular mandaria. */
function respostaCerta(q) {
  switch (q.tipo) {
    case 'multipla': case 'logica': case 'memoria': return q.correta;
    case 'vf': return q.verdadeiro;
    case 'pistas': return q.resposta;
    case 'ordenar': return [0, 1, 2, 3].map((i) => q.exibicao.indexOf(i));
    default: return q.resposta;
  }
}

function respostaErrada(q) {
  switch (q.tipo) {
    case 'multipla': case 'logica': case 'memoria': return (q.correta + 1) % 4;
    case 'vf': return !q.verdadeiro;
    case 'pistas': return 'zzzz';
    case 'ordenar': return [0, 1, 2, 3];
    default: return q.resposta * 10 + 7;
  }
}

/** Tira o mini-game sorteado (estes testes são da regra normal). */
function semMiniGame(p) {
  const marcas = [...MINI_MULTIPLA, 'ouro'];
  for (const r of p.rodadas) for (const q of r.perguntas) for (const m of marcas) delete q[m];
  if (p.pergunta) for (const m of marcas) delete p.pergunta[m];
  p.mini = null;
}

test('lobby: diretor é o 1º conectado e passa adiante se ele sair', () => {
  const p = novaPartida();
  p.entrar('a', 'Leo');
  p.entrar('b', 'Bia');
  assert.equal(p.diretor, 'a');
  assert.equal(p.configurar('b', { pacote: 'rapida' }).ok, false);
  p.desconectar('a');
  assert.equal(p.diretor, 'b');
  assert.equal(p.jogador('a').conectado, false, 'no lobby, quem cai fica esmaecido');
  assert.ok(p.entrar('a', 'Leo').reconectou);
  assert.equal(p.diretor, 'a', 'volta a dirigir ao reconectar');
  p.desconectar('a');
  p.iniciar('b');
  assert.ok(!p.jogador('a'), 'quem não está conectado no início sai da partida');
});

test('sala cheia com gente desconectada no lobby libera vaga', () => {
  const p = novaPartida();
  for (let i = 0; i < MAX_JOGADORES; i += 1) p.entrar(`j${i}`, `J${i}`);
  p.desconectar('j3');
  assert.ok(p.entrar('novo', 'Novo').ok);
  assert.ok(!p.jogador('j3'));
});

test('nomes repetidos ganham número; personagem não pode repetir', () => {
  const p = novaPartida();
  p.entrar('a', 'Ana');
  p.entrar('b', 'ana');
  assert.equal(p.jogador('b').nome, 'ana 2');
  assert.ok(p.escolherPersonagem('a', 'capivara').ok);
  assert.equal(p.escolherPersonagem('b', 'capivara').ok, false);
  assert.ok(!p.personagensLivres('b').includes('capivara'));
});

test('personagem criado: a TV aceita o que foi montado e recusa peça que não existe', () => {
  const p = novaPartida();
  p.entrar('a', 'Ana');
  p.entrar('b', 'Bia');
  const id = idDoCriado({ pele: 2, cabelo: 3, chapeu: 1, fundo: 4 }, '  Zé <b>da: Esquina ');
  assert.ok(p.escolherPersonagem('a', id).ok);
  assert.equal(p.jogador('a').personagem, id);
  assert.equal(personagem(id).nome, 'Zé b da: Esquina');
  assert.equal(personagem(id).aparencia.cabelo, 3);
  // dois jogadores podem montar igual, e os prontos continuam todos livres
  assert.ok(p.escolherPersonagem('b', id).ok);
  assert.equal(p.personagensLivres('b').length, IDS_PERSONAGENS.length);
  for (const ruim of ['meu:', 'meu:1.2:X', id.replace('meu:2.', 'meu:99.'), `${id}${'x'.repeat(200)}`, null, 7, {}]) {
    assert.equal(p.escolherPersonagem('b', ruim).ok, false, String(ruim));
  }
  assert.equal(vistaCelular(p, 'a', 0).eu.personagem, id);
  // guardado antes de existirem as peças novas: continua igual, com elas no padrão
  const antigo = lerCriado('meu:3.4.0.0.0.3.8.0.1.3.8.2:Zé');
  assert.equal(antigo.aparencia.roupa, 3);
  assert.equal(antigo.aparencia.mao, 0);
  assert.equal(antigo.cor, '#f77f00');
});

test('personagem criado: toda peça tem desenho nas três reações', () => {
  for (const peca of PECAS) {
    peca.opcoes.forEach((_, i) => {
      const { aparencia, cor } = lerCriado(idDoCriado({ [peca.id]: i }, 'X'));
      assert.ok(cor);
      for (const humor of [null, 'acertou', 'errou']) {
        const svg = decodeURIComponent(srcDesenho(aparencia, humor));
        assert.match(svg, /^data:image\/svg\+xml,<svg .*<\/svg>$/);
        assert.doesNotMatch(svg, /undefined|NaN|null/, `${peca.id} ${i} ${humor}`);
      }
    });
  }
});

test('personagem criado: o desenho é um SVG válido (o navegador não mostra nada se um atributo repetir)', () => {
  const conferir = (aparencia, humor, qual) => {
    const svg = decodeURIComponent(srcDesenho(aparencia, humor)).split(',').slice(1).join(',');
    const abertas = [];
    for (const [tag, fecha, nome, resto] of svg.matchAll(/<(\/?)([a-zA-Z]+)([^>]*)>/g)) {
      if (fecha) { assert.equal(abertas.pop(), nome, `${qual}: ${tag}`); continue; }
      const nomes = [...resto.matchAll(/([\w:-]+)='[^']*'/g)].map((m) => m[1]);
      assert.equal(new Set(nomes).size, nomes.length, `${qual}: ${tag}`);
      assert.equal(resto.replace(/[\w:-]+='[^']*'/g, '').trim().replace('/', ''), '', `${qual}: ${tag}`);
      if (!resto.endsWith('/')) abertas.push(nome);
    }
    assert.deepEqual(abertas, [], qual);
    const nomesDosRecortes = [...svg.matchAll(/ id='([^']+)'/g)].map((m) => m[1]);
    assert.equal(new Set(nomesDosRecortes).size, nomesDosRecortes.length, `${qual}: recorte repetido`);
    for (const [, r] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(nomesDosRecortes.includes(r), `${qual}: recorte ${r}`);
  };
  for (const humor of [null, 'acertou', 'errou']) {
    for (const peca of PECAS) peca.opcoes.forEach((_, i) => conferir(lerCriado(idDoCriado({ [peca.id]: i }, 'X')).aparencia, humor, `${peca.id} ${i} ${humor}`));
    for (const f of FANTASIAS) conferir(f.pecas, humor, `${f.nome} ${humor}`);
  }
});

test('fantasias prontas: pele verde vira natural, tom de pele natural fica', () => {
  const noel = FANTASIAS.find((f) => f.nome === 'Papai Noel');
  assert.equal(vestirFantasia({ pele: 6 }, noel).pele, noel.pecas.pele);
  assert.equal(vestirFantasia({ pele: 5 }, noel).pele, 5);
  assert.ok(FANTASIAS.every((f) => ![6, 7, 8, 12, 13, 14].includes(f.pecas.pele)));
});

test('fantasias prontas: só usam peças que existem', () => {
  for (const f of FANTASIAS) {
    for (const [id, i] of Object.entries(f.pecas)) {
      assert.ok(i in PECAS.find((p) => p.id === id).opcoes, `${f.nome}: ${id}`);
    }
  }
});

test('sala cheia recusa o 17º', () => {
  const p = novaPartida();
  for (let i = 0; i < MAX_JOGADORES; i += 1) assert.ok(p.entrar(`j${i}`, `J${i}`).ok);
  assert.equal(p.entrar('extra', 'X').erro, 'sala-cheia');
});

test('seleção: sem repetir na partida, respeita categoria e histórico', () => {
  const banco = bancoTeste();
  const historico = new Set(banco.filter((q) => q.id.endsWith('-001')).map((q) => q.id));
  const cfg = { rodadas: [{ tipo: 'multipla', perguntas: 15 }, { tipo: 'multipla', perguntas: 10 }], tempo: 'normal', categorias: ['mundo'] };
  const { rodadas, usadas } = montarRodadas(cfg, banco, historico, criarRng(3));
  const ids = rodadas.flatMap((r) => r.perguntas.map((q) => q.id));
  assert.equal(ids.length, 25);
  assert.equal(new Set(ids).size, 25);
  assert.ok(ids.every((id) => id.startsWith('mc-brasil')), 'só brasil enquanto houver');
  assert.ok(!ids.includes('mc-brasil-001'), 'histórico evitado');
  assert.deepEqual(new Set(usadas), new Set(ids));
  assert.equal(rodadas[1].dobro, true);
  assert.equal(rodadas[0].dobro, false);
});

test('seleção: alternativas ficam na ordem do banco (a voz lê nessa ordem)', () => {
  const banco = bancoTeste();
  const cfg = { rodadas: [{ tipo: 'multipla', perguntas: 15 }], tempo: 'normal', categorias: ['gerais'] };
  const { rodadas } = montarRodadas(cfg, banco, new Set(), criarRng(9));
  for (const q of rodadas[0].perguntas) {
    const original = banco.find((b) => b.id === q.id);
    assert.equal(q.alternativas[q.correta], original.alternativas[original.correta]);
  }
});

test('seleção: raciocínio mistura subtipos e completa com gerada se faltar banco', () => {
  const cfg = { rodadas: [{ tipo: 'raciocinio', perguntas: 10 }], tempo: 'normal', categorias: ['gerais'] };
  const { rodadas } = montarRodadas(cfg, [], new Set(), criarRng(5));
  assert.equal(rodadas[0].perguntas.length, 10);
  assert.ok(rodadas[0].perguntas.every((q) => q.tipo === 'memoria' || q.tipo === 'conta'));
  const cheio = montarRodadas(cfg, bancoTeste(), new Set(), criarRng(5));
  const tipos = new Set(cheio.rodadas[0].perguntas.map((q) => q.tipo));
  assert.deepEqual(tipos, new Set(['ordenar', 'memoria', 'conta', 'estimativa', 'logica']));
});

test('partida inteira: acerto rápido, sequência, dobro na última e pódio', () => {
  const p = novaPartida(11);
  p.entrar('a', 'Leo');
  p.entrar('b', 'Bia');
  p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  assert.ok(p.iniciar('a').ok);
  assert.ok(p.jogador('b').personagem, 'personagem sorteado para quem não escolheu');
  semMiniGame(p);
  let t = 1000;
  const ganhosA = [];
  while (p.fase !== 'podio') {
    if (p.fase === 'lendo') {
      p.abrirRespostas(t);
      const q = p.pergunta;
      p.responder('a', respostaCerta(q), t);          // na hora: 500 + 250
      p.responder('b', respostaErrada(q), t + 500);   // erra
      assert.equal(p.fase, 'revelando', 'todos responderam -> fecha sozinho');
      ganhosA.push(p.resultado.porJogador.a.pontos);
      assert.equal(p.resultado.porJogador.b.pontos, 0);
    } else {
      p.avancar();
    }
    t += 10000;
  }
  // rodada 1: 750, depois +100 pegando fogo ; rodada 2 (dobro): 850*2
  assert.deepEqual(ganhosA, [600, 700, 700, 1400, 1400]);
  assert.equal(p.jogador('a').pontos, 4800);
  assert.equal(p.ranking()[0].id, 'a');
  assert.equal(vistaCelular(p, 'a').podio[0].nome, 'Leo');
});

test('tempo esgotado fecha a pergunta; quem não respondeu leva 0 e perde a sequência', () => {
  const p = novaPartida(2);
  p.entrar('a', 'A');
  p.entrar('b', 'B');
  p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 3 }, { tipo: 'vf', perguntas: 5 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  p.avancar();
  p.abrirRespostas(0);
  p.responder('a', respostaCerta(p.pergunta), 10000);
  assert.equal(p.fase, 'respondendo');
  assert.equal(p.tique(19999), false);
  assert.equal(p.tique(20000), true);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.porJogador.a.pontos, 550, 'respondeu no 2º terço do tempo');
  assert.equal(p.resultado.porJogador.b.respondeu, false);
  assert.equal(p.responder('b', 0, 20001).erro, 'fora-de-hora');
});

test('V ou F: acertos seguidos multiplicam e não há ranking entre afirmações', () => {
  const p = novaPartida(4);
  p.entrar('a', 'A');
  p.configurar('a', { rodadas: [{ tipo: 'vf', perguntas: 6 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  p.avancar();
  const ganhos = [];
  let t = 0;
  for (let i = 0; i < 6; i += 1) {
    assert.equal(p.fase, 'lendo');
    p.abrirRespostas(t);
    p.responder('a', i === 3 ? respostaErrada(p.pergunta) : respostaCerta(p.pergunta), t + 1000);
    ganhos.push(p.resultado.porJogador.a.pontos);
    p.avancar();
    t += 7000;
  }
  // única rodada = última = dobro
  assert.deepEqual(ganhos, [100, 200, 500, 0, 100, 200]);
  assert.equal(p.fase, 'fimRodada');
});

test('três pistas: duelo, uma pista por vez; errou passa para o outro; erro de digitação conta', () => {
  const p = novaPartida(6);
  p.entrar('a', 'A');
  p.entrar('b', 'B');
  p.configurar('a', { rodadas: [{ tipo: 'pistas', perguntas: 1 }, { tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  assert.equal(p.rodada.perguntas.length, 4, 'dois jogadores: pelo menos 4 duelos');
  p.avancar();
  const [x, y] = p.duelo.ids;
  assert.deepEqual([...p.duelo.ids].sort(), ['a', 'b']);
  p.abrirRespostas(0);
  assert.equal(p.daVez, x);
  assert.equal(p.responder(y, p.pergunta.resposta, 100).erro, 'nao-e-sua-vez');
  p.responder(x, 'zzzz', 1000);
  assert.equal(p.pistaIdx, 1);
  assert.equal(p.daVez, y);
  p.tique(21000 + 1); // y deixou o tempo acabar
  assert.equal(p.pistaIdx, 2);
  assert.equal(p.daVez, x);
  p.responder(x, p.pergunta.resposta.toUpperCase().replace('RESPOSTA', 'RESPSOTA'), 22000);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.porJogador[x].pontos, 250);
  assert.equal(p.resultado.porJogador[y].pontos, 0);
  assert.equal(p.resultado.duelo.vencedor, x);
  assert.deepEqual(p.resultado.duelo.tentativas.map((t) => t.id), [x, y, x]);
  assert.deepEqual(p.resultado.porJogador[x].tentativas, ['zzzz', p.pergunta.resposta.toUpperCase().replace('RESPOSTA', 'RESPSOTA')]);
});

/** Quem está de fora não vota: quem dirige pula a votação e o duelo começa. */
function semVotar(p) {
  assert.equal(p.fase, 'pistasVotando');
  assert.ok(p.pular(p.diretor, 0).ok);
  assert.ok(p.avancar());
  assert.equal(p.fase, 'lendo');
}

/** Rodada das pistas com a votação aberta. `ultima`: a rodada vale o dobro. */
function comVotacao(ids, { ultima = false } = {}) {
  const p = novaPartida(11);
  for (const id of ids) p.entrar(id, id.toUpperCase());
  const rodadas = [{ tipo: 'pistas', perguntas: 1 }, { tipo: 'multipla', perguntas: 2 }];
  p.configurar(ids[0], { rodadas: ultima ? rodadas.reverse() : rodadas, tempo: 'normal', categorias: ['gerais'] });
  p.iniciar(ids[0]);
  if (ultima) p.proximaRodada();
  p.avancar();
  const [x, y] = p.duelo.ids;
  return { p, x, y, fora: ids.filter((id) => id !== x && id !== y) };
}

test('três pistas: quem está fora do duelo vota antes; só quem votou em quem matou a charada leva 250', () => {
  const { p, x, y, fora: [f, g, h] } = comVotacao(['a', 'b', 'c', 'd', 'e']);
  assert.equal(p.fase, 'pistasVotando');
  assert.equal(p.abrirRespostas(0), false, 'a 1ª pista espera a votação');
  assert.equal(p.avancar(), false, 'não começa antes de fechar os votos');
  p.abrirVotosDuelo(1000);
  assert.equal(p.votarDuelo(x, 0).erro, 'nao-participa');
  assert.equal(p.votarDuelo(f, 2).erro, 'invalido');
  // no celular: quem vota vê a dupla, o tema e o prêmio; as pistas ainda não
  const v = vistaCelular(p, f, 2000).duelo;
  assert.deepEqual(v.votacao.dupla.map((j) => j.nome), [x.toUpperCase(), y.toUpperCase()]);
  assert.equal(v.votacao.souVotante, true);
  assert.equal(v.votacao.premio, 250);
  assert.equal(v.restanteMs, 9000);
  assert.equal(v.tema, 'Coisa');
  assert.deepEqual(v.pistas, []);
  assert.equal(vistaCelular(p, f, 2000).pergunta, undefined);
  assert.equal(vistaCelular(p, x, 2000).duelo.votacao.souVotante, false);
  assert.ok(p.votarDuelo(f, 1).ok);
  assert.equal(p.votarDuelo(f, 0).erro, 'ja-respondeu', 'um voto por pessoa');
  assert.ok(p.votarDuelo(g, 0).ok);
  // o h não vota: acaba o tempo
  assert.equal(p.tique(10999), false);
  assert.equal(p.tique(11001), true);
  assert.equal(p.votarDuelo(h, 0).erro, 'fora-de-hora');
  assert.ok(p.avancar());
  assert.equal(p.fase, 'lendo');
  assert.deepEqual(vistaCelular(p, f, 0).duelo.meuVoto, { nome: y.toUpperCase(), premio: 250 });
  assert.equal(vistaCelular(p, h, 0).duelo.meuVoto, null);
  p.abrirRespostas(20000);
  p.responder(x, 'zzzz', 20100);
  p.responder(y, p.pergunta.resposta, 20200);
  assert.equal(p.jogador(y).pontos, 500, 'quem matou a charada na 2ª pista leva o de sempre');
  assert.equal(p.jogador(f).pontos, 250, 'votou em quem ganhou');
  assert.equal(p.jogador(g).pontos, 0, 'votou no outro');
  assert.equal(p.jogador(h).pontos, 0, 'não votou');
  assert.equal(p.ganhoNaPergunta(f), 250);
  assert.deepEqual(vistaCelular(p, f, 20300).resultado.voto, { nome: y.toUpperCase(), acertou: true, pontos: 250 });
  assert.equal(vistaCelular(p, g, 20300).resultado.voto.acertou, false);
  assert.equal(vistaCelular(p, h, 20300).resultado.voto, null);
  assert.equal(vistaCelular(p, h, 20300).resultado.duelo.vencedor, y.toUpperCase());
  // no duelo seguinte a votação recomeça vazia
  p.avancar();
  assert.equal(p.fase, 'pistasVotando');
  assert.deepEqual(p.votosDuelo, { palpites: {}, fechado: false });
});

test('três pistas: ninguém matou a charada, o voto não paga; na rodada dobrada ele vale 500', () => {
  const { p, fora } = comVotacao(['a', 'b', 'c']);
  p.votarDuelo(fora[0], 0);
  assert.equal(p.votosDuelo.fechado, true, 'todo mundo votou: fecha na hora');
  p.avancar();
  p.abrirRespostas(0);
  for (let i = 0; i < 4; i += 1) p.responder(p.daVez, `errado ${i}`, 100 + i);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.duelo.vencedor, null);
  assert.equal(p.jogador(fora[0]).pontos, 0);
  assert.equal(p.resultado.duelo.palpites[fora[0]].acertou, false);

  const d = comVotacao(['a', 'b', 'c'], { ultima: true });
  assert.equal(vistaCelular(d.p, d.fora[0], 0).duelo.votacao.premio, 500);
  d.p.votarDuelo(d.fora[0], 0);
  d.p.avancar();
  d.p.abrirRespostas(0);
  d.p.responder(d.x, d.p.pergunta.resposta, 100);
  assert.equal(d.p.jogador(d.fora[0]).pontos, 500);
});

test('três pistas: só dois na sala não tem votação, e quem cai não segura os votos', () => {
  assert.equal(comVotacao(['a', 'b']).p.fase, 'lendo');
  const { p, fora: [f, g] } = comVotacao(['a', 'b', 'c', 'd']);
  p.abrirVotosDuelo(0);
  p.votarDuelo(f, 0);
  p.desconectar(g, 100);
  assert.equal(p.tique(1000), false, 'a conexão pode só ter piscado');
  assert.equal(p.tique(5200), true);
  assert.equal(p.votosDuelo.fechado, true);
});

test('três pistas: cada um começa o mesmo número de vezes e o adversário gira', () => {
  const p = novaPartida(9);
  for (const id of ['a', 'b', 'c']) p.entrar(id, id.toUpperCase());
  p.configurar('a', { rodadas: [{ tipo: 'pistas', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  assert.equal(p.rodada.perguntas.length, 6);
  p.avancar();
  const duelos = [];
  let t = 0;
  for (let i = 0; i < 6; i += 1) {
    duelos.push(p.duelo.ids.join(''));
    semVotar(p);
    p.abrirRespostas(t);
    p.responder(p.daVez, p.pergunta.resposta, t + 10);
    assert.equal(p.resultado.porJogador[p.duelo.ids[0]].pontos, 750, 'acertou na 1ª pista');
    p.avancar();
    if (p.fase === 'ranking') p.avancar();
    t += 1000;
  }
  const comecou = { a: 0, b: 0, c: 0 };
  for (const d of duelos) comecou[d[0]] += 1;
  assert.deepEqual(comecou, { a: 2, b: 2, c: 2 });
  const pares = new Set(duelos.map((d) => [...d].sort().join('')));
  assert.equal(pares.size, 3, 'todo mundo enfrenta todo mundo');
  assert.equal(p.fase, 'fimRodada');
});

test('três pistas: quatro erros (a última chance inclusa) e ninguém pontua; quem assiste não responde', () => {
  const p = novaPartida(11);
  for (const id of ['a', 'b', 'c']) p.entrar(id, id.toUpperCase());
  p.configurar('a', { rodadas: [{ tipo: 'pistas', perguntas: 1 }, { tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  p.avancar();
  semVotar(p);
  p.abrirRespostas(0);
  const fora = ['a', 'b', 'c'].find((id) => !p.duelo.ids.includes(id));
  assert.equal(p.responder(fora, p.pergunta.resposta, 10).erro, 'nao-participa');
  const v = vistaCelular(p, fora, 10);
  assert.equal(v.pergunta.participa, false);
  p.responder(p.daVez, 'errado 1', 100);
  p.responder(p.daVez, 'errado 2', 200);
  const [primeiro, segundo] = p.duelo.ids;
  p.responder(p.daVez, 'errado 3', 300);
  assert.equal(p.fase, 'respondendo', 'quem tinha a 3ª errou: o outro tem a última chance');
  assert.equal(p.daVez, segundo);
  assert.equal(p.pistaIdx, 2, 'continua na 3ª pista');
  assert.equal(vistaCelular(p, segundo, 310).duelo.ultimaChance, true);
  assert.notEqual(primeiro, segundo);
  p.responder(p.daVez, 'errado 4', 400);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.duelo.vencedor, null);
  for (const id of p.duelo.ids) assert.equal(p.resultado.porJogador[id].pontos, 0);
  assert.equal(p.resultado.porJogador[fora], undefined);
});

test('ordenar: o celular manda posições de tela e o motor converte', () => {
  const p = novaPartida(8);
  p.entrar('a', 'A');
  p.configurar('a', { rodadas: [{ tipo: 'raciocinio', perguntas: 10 }, { tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  const idx = p.rodada.perguntas.findIndex((q) => q.tipo === 'ordenar');
  p.avancar();
  let t = 0;
  for (let i = 0; i < idx; i += 1) { p.abrirRespostas(t); p.responder('a', respostaErrada(p.pergunta), t); p.avancar(); p.avancar(); t += 1000; }
  assert.equal(p.pergunta.tipo, 'ordenar');
  const v = vistaCelular(p, 'a', t);
  assert.deepEqual(v.pergunta.itens, p.pergunta.exibicao.map((i) => p.pergunta.itens[i]));
  p.abrirRespostas(t);
  p.responder('a', respostaCerta(p.pergunta), t);
  assert.equal(p.resultado.porJogador.a.acertou, true);
});

test('estimativa: mais perto ganha bônus', () => {
  const p = novaPartida(10);
  p.entrar('a', 'A');
  p.entrar('b', 'B');
  p.configurar('a', { rodadas: [{ tipo: 'raciocinio', perguntas: 10 }, { tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  const idx = p.rodada.perguntas.findIndex((q) => q.tipo === 'estimativa');
  p.avancar();
  let t = 0;
  for (let i = 0; i < idx; i += 1) { p.abrirRespostas(t); p.avancar(); p.fecharRespostas(t); p.avancar(); p.avancar(); t += 1000; }
  if (p.fase !== 'lendo') p.avancar();
  assert.equal(p.pergunta.tipo, 'estimativa');
  p.abrirRespostas(t);
  p.responder('a', '900', t);
  p.responder('b', 600, t);
  assert.equal(p.resultado.porJogador.a.pontos, 500 + 250, 'errou 10%: 500, mais o bônus de mais perto');
  assert.equal(p.resultado.porJogador.b.pontos, 100, 'errou 40%: 100');
  assert.deepEqual(p.resultado.maisPerto, ['a']);
});

test('empate no 1º lugar vai para o desempate por estimativa', () => {
  const p = novaPartida(12);
  p.entrar('a', 'A');
  p.entrar('b', 'B');
  p.entrar('c', 'C');
  p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  semMiniGame(p);
  p.avancar();
  let t = 0;
  while (p.fase !== 'lendo' || !p.desempate) {
    if (p.fase === 'lendo') {
      p.abrirRespostas(t);
      p.responder('a', respostaCerta(p.pergunta), t);
      p.responder('b', respostaCerta(p.pergunta), t);
      p.responder('c', respostaErrada(p.pergunta), t);
    } else p.avancar();
    t += 1000;
    if (p.fase === 'podio') assert.fail('deveria ter desempate');
  }
  assert.deepEqual(p.desempate.ids.sort(), ['a', 'b']);
  assert.deepEqual(p.empatadosNoTopo().sort(), ['a', 'b']);
  p.abrirRespostas(t);
  assert.equal(p.responder('c', 5, t).erro, 'nao-participa');
  const certa = p.pergunta.resposta;
  p.responder('a', certa * 1.5, t);
  p.responder('b', certa * 1.1, t);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.jogador('a').pontos, p.jogador('b').pontos, 'desempate não mexe nos pontos');
  p.avancar();
  assert.equal(p.fase, 'podio');
  assert.equal(p.ranking()[0].id, 'b');
});

test('quem entra no meio só joga a partir da próxima rodada', () => {
  const p = novaPartida(13);
  p.entrar('a', 'A');
  p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 2 }, { tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  p.avancar();
  p.entrar('n', 'Novo');
  assert.equal(p.jogador('n').ativo, false);
  p.abrirRespostas(0);
  assert.equal(p.responder('n', 0, 1).erro, 'nao-participa');
  p.responder('a', 0, 1);
  p.avancar(); p.avancar();
  p.abrirRespostas(10); p.responder('a', 0, 11);
  p.avancar();
  assert.equal(p.fase, 'fimRodada');
  p.avancar();
  assert.equal(p.jogador('n').ativo, true);
  assert.equal(p.jogador('n').pontos, 0);
});

test('reconexão mantém pontos; desconectado não trava o fechamento', () => {
  const p = novaPartida(14);
  p.entrar('a', 'A');
  p.entrar('b', 'B');
  p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 3 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  p.avancar();
  p.abrirRespostas(0);
  p.responder('a', respostaCerta(p.pergunta), 0);
  p.responder('b', respostaCerta(p.pergunta), 0);
  const pontosB = p.jogador('b').pontos;
  p.desconectar('b');
  p.avancar(); p.avancar();
  p.abrirRespostas(1000);
  p.responder('a', 0, 1000);
  assert.equal(p.fase, 'revelando', 'só faltava o desconectado');
  assert.ok(p.entrar('b', 'B').reconectou);
  assert.equal(p.jogador('b').pontos, pontosB);
});

test('pausa congela o cronômetro; pular fecha a pergunta', () => {
  const p = novaPartida(15);
  p.entrar('a', 'A');
  p.entrar('b', 'B');
  p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 3 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  p.avancar();
  p.abrirRespostas(0);
  p.pausar('a', 5000);
  assert.equal(p.tique(60000), false);
  assert.equal(p.responder('a', 0, 60000).erro, 'fora-de-hora');
  p.retomar('a', 65000);
  assert.equal(p.prazo, 80000);
  p.responder('a', respostaCerta(p.pergunta), 70000);
  assert.equal(p.respostas.get('a').ms, 10000, 'tempo pausado não conta');
  assert.equal(p.pular('b', 70000).ok, false, 'só o diretor pula');
  p.pular('a', 70000);
  assert.equal(p.fase, 'revelando');
});

test('vista do celular não entrega a resposta antes da revelação', () => {
  const p = novaPartida(16);
  p.entrar('a', 'A');
  p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  p.avancar();
  p.abrirRespostas(0);
  const v = vistaCelular(p, 'a', 5000);
  assert.equal(v.pergunta.restanteMs, 15000);
  assert.ok(!JSON.stringify(v).includes('"correta"'));
  assert.equal(v.resultado, undefined);
  p.responder('a', respostaCerta(p.pergunta), 6000);
  assert.equal(vistaCelular(p, 'a', 6000).resultado.acertou, true);
});

test('celular: quem já respondeu e o que cada um respondeu na revelação', () => {
  const p = novaPartida(18);
  p.entrar('a', 'Leo');
  p.entrar('b', 'Bia');
  p.entrar('c', 'Rui');
  p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  p.avancar();
  p.abrirRespostas(0);
  const q = p.pergunta;
  p.responder('b', respostaCerta(q), 1000);
  const quem = vistaCelular(p, 'a', 1000).quemRespondeu;
  assert.deepEqual(quem.map((j) => [j.nome, j.feito, j.eu]), [['Leo', false, true], ['Bia', true, false], ['Rui', false, false]]);
  assert.ok(!JSON.stringify(quem).includes('valor'), 'antes da revelação não vai a resposta de ninguém');
  p.responder('a', respostaErrada(q), 2000);
  p.tique(30000);
  assert.equal(p.fase, 'revelando');
  const todos = vistaCelular(p, 'a', 30000).resultado.todos;
  const bia = todos.find((j) => j.nome === 'Bia');
  assert.equal(bia.acertou, true);
  assert.ok(bia.pontos > 0);
  assert.equal(bia.valor, `${'ABCD'[q.correta]} · ${q.alternativas[q.correta]}`);
  assert.equal(todos.find((j) => j.eu).acertou, false);
  assert.equal(todos.find((j) => j.nome === 'Rui').valor, null, 'quem não respondeu vai sem resposta');
  assert.equal(vistaCelular(p, 'a', 30000).quemRespondeu, undefined, 'fora da hora de responder não vai a lista');
});

test('nova partida volta ao lobby, zera pontos e guarda o histórico', () => {
  const p = novaPartida(17);
  p.entrar('a', 'A');
  p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  const usadas = [...p.usadas];
  p.encerrar('a');
  assert.equal(p.fase, 'podio');
  p.novaPartida('a');
  assert.equal(p.fase, 'lobby');
  assert.equal(p.jogador('a').pontos, 0);
  assert.ok(usadas.every((u) => p.historico.has(u)));
});

test('empatadosNoTopo: vazio sem empate ou sem pontos', () => {
  const p = novaPartida(3);
  p.entrar('a', 'A');
  p.entrar('b', 'B');
  assert.deepEqual(p.empatadosNoTopo(), [], 'todos com zero não é empate');
  p.jogador('a').pontos = 500;
  assert.deepEqual(p.empatadosNoTopo(), []);
  p.jogador('b').pontos = 500;
  assert.deepEqual(p.empatadosNoTopo().sort(), ['a', 'b']);
});

test('o celular recebe pergunta, alternativas e placar, nunca a resposta antes', () => {
  const p = novaPartida(4);
  p.entrar('a', 'Ana');
  p.entrar('b', 'Bia');
  p.configurar('a', { rodadas: [{ tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  p.avancar(); // abertura → lendo
  const q = p.pergunta;
  let v = vistaCelular(p, 'b', 0);
  assert.equal(v.pergunta.texto, q.pergunta);
  assert.deepEqual(v.pergunta.alternativas, q.alternativas);
  assert.ok(!JSON.stringify(v).includes('"correta"'), 'a alternativa certa não vai antes da revelação');
  assert.equal(v.placar, undefined, 'placar só na revelação');
  p.abrirRespostas(0);
  p.responder('a', q.correta, 1000);
  p.responder('b', (q.correta + 1) % 4, 1000);
  v = vistaCelular(p, 'b', 1000);
  assert.equal(p.fase, 'revelando');
  assert.equal(v.resultado.certo, q.alternativas[q.correta]);
  assert.deepEqual(v.placar.map((x) => x.nome), ['Ana', 'Bia']);
  assert.equal(v.placar[1].eu, true);
});

test('três pistas: na última chance o adversário acerta e leva o valor da 3ª pista', () => {
  const p = novaPartida(11);
  for (const id of ['a', 'b']) p.entrar(id, id.toUpperCase());
  p.configurar('a', { rodadas: [{ tipo: 'pistas', perguntas: 1 }, { tipo: 'multipla', perguntas: 2 }], tempo: 'normal', categorias: ['gerais'] });
  p.iniciar('a');
  p.avancar();
  p.abrirRespostas(0);
  const segundo = p.duelo.ids[1];
  p.responder(p.daVez, 'errado 1', 100);
  p.responder(p.daVez, 'errado 2', 200);
  p.responder(p.daVez, 'errado 3', 300);
  assert.equal(p.daVez, segundo);
  const antes = p.jogador(segundo).pontos;
  p.responder(segundo, p.pergunta.resposta, 400);
  assert.equal(p.fase, 'revelando');
  assert.equal(p.resultado.duelo.vencedor, segundo);
  assert.equal(p.resultado.duelo.pista, 2);
  assert.ok(p.jogador(segundo).pontos > antes);
});
