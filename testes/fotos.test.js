// Onde Fica Isso?: a foto e quatro lugares para escolher (múltipla escolha)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular } from '../site/js/core/vista.js';
import { trechosDaPergunta, textoRevelacao, textoLeitura, chaveAudio } from '../site/js/core/leitura.js';
import { PACOTES, sortearRodadas, normalizarConfig, tempoRespostaMs } from '../site/js/core/config.js';
import { RODADAS } from '../site/js/core/conteudo.js';
import { montarRodadas, perguntaDeFoto } from '../site/js/core/selecao.js';

const IMAGEM = {
  tv: 'img/fotos/fo-brasil-001.webp',
  cel: 'img/fotos/fo-brasil-001-cel.webp',
  origem: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/1920px-X.jpg',
  largura: 1920, altura: 853, autor: 'Fulano', licenca: 'CC BY-SA 4.0', pagina: 'https://commons.wikimedia.org/wiki/File:X.jpg',
};

const CIDADES = [
  ['Lençóis, BA', -12.56, -41.39], ['Salvador, BA', -12.97, -38.5], ['Recife, PE', -8.05, -34.9],
  ['Manaus, AM', -3.1, -60.02], ['Curitiba, PR', -25.43, -49.27], ['Ouro Preto, MG', -20.38, -43.5],
  ['Bonito, MS', -21.13, -56.48], ['Natal, RN', -5.79, -35.2], ['Belém, PA', -1.45, -48.5],
  ['Gramado, RS', -29.38, -50.87], ['Paraty, RJ', -23.22, -44.71], ['Olinda, PE', -8.01, -34.85],
  ['Recife, PE', -8.06, -34.88], ['Florianópolis, SC', -27.6, -48.55],
];

function foto(i) {
  const [onde, lat, lon] = CIDADES[i - 1];
  return {
    id: `fo-brasil-${String(i).padStart(3, '0')}`, tipo: 'foto', categoria: 'brasil', dificuldade: 'facil', estilo: 'paisagem',
    lugar: `Lugar ${i}`, onde, mapa: 'brasil', lat, lon, imagem: IMAGEM,
  };
}

function banco() {
  const b = [];
  for (let i = 1; i <= 14; i += 1) {
    b.push(foto(i));
    b.push({ id: `mc-brasil-${i}`, tipo: 'multipla', categoria: 'brasil', dificuldade: 'facil', pergunta: `P ${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 1 });
  }
  const mundo = [['Torre Eiffel', 'Paris, França', 48.86, 2.29], ['Coliseu', 'Roma, Itália', 41.89, 12.49], ['Big Ben', 'Londres, Reino Unido', 51.5, -0.12], ['Acrópole', 'Atenas, Grécia', 37.97, 23.73]];
  mundo.forEach(([lugar, onde, lat, lon], i) => b.push({ id: `fo-mundo-00${i + 1}`, tipo: 'foto', categoria: 'mundo', dificuldade: 'facil', estilo: 'monumento', lugar, onde, mapa: 'mundo', lat, lon, imagem: IMAGEM }));
  return b;
}

function partidaCom(rodadas, nomes = ['a', 'b', 'c']) {
  const p = new Partida({ banco: banco(), rng: criarRng(11), historico: new Set() });
  nomes.forEach((n) => p.entrar(n, n.toUpperCase()));
  p.configurar('a', { rodadas, tempo: 'normal', categorias: ['brasil'] });
  assert.ok(p.iniciar('a').ok);
  p.avancar();
  return p;
}

test('a foto vira múltipla escolha: 4 lugares do mesmo mapa, sem repetir cidade, a certa entre elas', () => {
  const fotos = banco().filter((q) => q.tipo === 'foto');
  for (let s = 1; s <= 60; s += 1) {
    const q = perguntaDeFoto(fotos[0], fotos, criarRng(s));
    assert.equal(q.tipo, 'multipla');
    assert.equal(q.alternativas.length, 4);
    assert.equal(q.alternativas[q.correta], 'Lençóis, BA');
    assert.equal(new Set(q.alternativas.map((a) => a.split(',')[0])).size, 4, 'sem cidade repetida');
    assert.ok(!q.alternativas.includes('Paris, França'), 'Brasil não mistura com o mundo');
  }
  // a posição da certa varia
  const posicoes = new Set(Array.from({ length: 40 }, (_, s) => perguntaDeFoto(fotos[0], fotos, criarRng(s + 1)).correta));
  assert.ok(posicoes.size >= 3);
});

test('Onde Fica Isso?: foto na TV, quatro lugares, acerto pela velocidade; o celular recebe a foto', () => {
  const p = partidaCom([{ tipo: 'fotos', perguntas: 3 }, { tipo: 'multipla', perguntas: 2 }]);
  const q = p.pergunta;
  assert.equal(q.tipo, 'multipla');
  assert.ok(q.imagem);
  assert.equal(textoLeitura(q), 'Onde fica isso?');
  const c = vistaCelular(p, 'a', 0).pergunta;
  assert.equal(c.texto, 'Onde fica isso?');
  assert.equal(c.alternativas.length, 4);
  assert.equal(c.foto.src, IMAGEM.cel);
  assert.match(c.foto.credito, /Fulano · CC BY-SA 4\.0 · Wikimedia Commons/);
  assert.equal(p.limiteMs(), tempoRespostaMs('foto'));
  p.abrirRespostas(0);
  const errada = (q.correta + 1) % 4;
  p.responder('a', q.correta, 1000);
  p.responder('b', q.correta, 9000);
  p.responder('c', errada, 500);
  assert.equal(p.fase, 'revelando');
  const r = p.resultado.porJogador;
  assert.ok(r.a.pontos > r.b.pontos && r.b.pontos > 0);
  assert.equal(r.c.pontos, 0);
  assert.equal(vistaCelular(p, 'a').resultado.certo, `${q.lugar} (${q.onde})`);
  // o Zé diz o lugar, não a letra (a ordem é sorteada a cada partida)
  assert.equal(textoRevelacao(q), `${q.lugar}: ${q.onde}!`);
  assert.equal(chaveAudio(q, 'r'), `q/${q.id}-r`);
});

test('a mesma foto não sai duas vezes na partida', () => {
  const config = { rodadas: [{ tipo: 'fotos', perguntas: 6 }, { tipo: 'fotos', perguntas: 6 }], categorias: ['brasil'] };
  const { rodadas } = montarRodadas(config, banco(), new Set(), criarRng(5), 4);
  const ids = rodadas.flatMap((r) => r.perguntas.map((q) => q.id));
  assert.equal(ids.length, 12);
  assert.equal(new Set(ids).size, 12);
  assert.ok(rodadas.every((r) => r.perguntas.every((q) => q.tipo === 'multipla' && q.imagem)));
});

test('Onde Fica Isso? é uma rodada como as outras: sem partida própria no menu, entra no sorteio e no Personalizar', () => {
  assert.ok(!('fotos' in PACOTES), 'sem botão próprio na escolha da partida');
  assert.ok('fotos' in RODADAS, 'continua na lista do Personalizar');
  for (const pacote of Object.keys(PACOTES)) {
    const sorteios = Array.from({ length: 300 }, (_, s) => sortearRodadas(pacote, criarRng(s + 1), 4));
    const comFoto = sorteios.filter((rs) => rs.some((r) => r.tipo === 'fotos'));
    assert.ok(comFoto.length > 0 && comFoto.length < sorteios.length, `${pacote}: sai às vezes, não sempre`);
    assert.ok(sorteios.every((rs) => rs.filter((r) => r.tipo === 'fotos').length <= 1), `${pacote}: no máximo uma por partida`);
  }
  // celular com a versão antiga ainda aberta: a partida só de fotos vira personalizada, sem travar
  const antiga = normalizarConfig({ pacote: 'fotos', rodadas: [{ tipo: 'fotos', perguntas: 6 }], tempo: 'normal' });
  assert.equal(antiga.pacote, 'personalizado');
  assert.deepEqual(antiga.rodadas, [{ tipo: 'fotos', perguntas: 6 }]);
});

test('voz: a foto grava só a revelação (a leitura é uma fala fixa do Zé)', () => {
  const t = trechosDaPergunta(foto(1));
  assert.deepEqual(t, [{ chave: 'q/fo-brasil-001-r', texto: 'Lugar 1: Lençóis, BA!' }]);
});

test('fotos do banco: guardadas junto com o site, com crédito de autor e licença', () => {
  const raiz = new URL('../site/', import.meta.url);
  const banco = ['foto-brasil.json', 'foto-mundo.json']
    .flatMap((f) => JSON.parse(readFileSync(new URL(`dados/perguntas/${f}`, raiz), 'utf8')));
  assert.ok(banco.length >= 452, `só ${banco.length} fotos`);
  assert.equal(new Set(banco.map((q) => q.id)).size, banco.length);
  for (const q of banco) {
    for (const c of ['tv', 'cel']) {
      assert.match(q.imagem[c], /^img\/fotos\/fo-(brasil|mundo)-\d{3}(-cel)?\.webp$/, q.id);
      assert.ok(existsSync(new URL(q.imagem[c], raiz)), `falta ${q.imagem[c]}`);
    }
    assert.ok(q.imagem.licenca && q.imagem.pagina.startsWith('https://commons.wikimedia.org/'), q.id);
  }
});
