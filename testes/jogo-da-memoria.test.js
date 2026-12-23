// Jogo da Memória: a imagem por alguns segundos, ela some e vem a pergunta (múltipla escolha)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { Partida } from '../site/js/core/partida.js';
import { criarRng } from '../site/js/core/aleatorio.js';
import { vistaCelular, creditoFoto } from '../site/js/core/vista.js';
import { trechosDaPergunta } from '../site/js/core/leitura.js';
import { configDoPacote, sortearRodadas, qtdPadrao, tempoRespostaMs, TEMPO_IMAGEM } from '../site/js/core/config.js';
import { RODADAS } from '../site/js/core/conteudo.js';
import { ordemDasImagens, imagensNaRodada, imagemDaCena } from '../site/js/core/cenas.js';
import { montarRodadas } from '../site/js/core/selecao.js';
import { FALAS } from '../site/js/tv/falas.js';

const raiz = new URL('../site/', import.meta.url);
const cenasDe = (c) => JSON.parse(readFileSync(new URL(`dados/perguntas/cena-${c}.json`, raiz), 'utf8'));
const DESENHOS = cenasDe('gerais');
const FOTOS = [...cenasDe('brasil'), ...cenasDe('mundo')];
const CENAS = [...DESENHOS, ...FOTOS];
const MULTIPLAS = Array.from({ length: 12 }, (_, i) => ({
  id: `mc-brasil-${i}`, tipo: 'multipla', categoria: 'brasil', dificuldade: 'facil', pergunta: `P ${i}?`, alternativas: ['a', 'b', 'c', 'd'], correta: 1,
}));

function partidaCom(rodadas, { pc = [] } = {}) {
  const p = new Partida({ banco: [...CENAS, ...MULTIPLAS], rng: criarRng(7), historico: new Set() });
  ['a', 'b', 'c'].forEach((n) => p.entrar(n, n.toUpperCase()));
  pc.forEach((id) => p.marcarPc(id, true));
  p.configurar('a', { rodadas, tempo: 'normal', categorias: ['gerais'] });
  assert.ok(p.iniciar('a').ok);
  p.avancar();
  return p;
}
const RODADA = [{ tipo: 'jogodamemoria', perguntas: 6 }, { tipo: 'multipla', perguntas: 2 }];

test('ordem das imagens: todas aparecem, as repetidas nunca vêm logo em seguida', () => {
  for (let n = 2; n <= 15; n += 1) {
    const k = imagensNaRodada(n);
    assert.ok(k < n || n < 3, 'sobra pergunta para repetir imagem');
    for (let s = 1; s <= 40; s += 1) {
      const o = ordemDasImagens(n, k, criarRng(s));
      assert.equal(o.length, n);
      assert.equal(new Set(o).size, k);
      if (k > 1) assert.ok(o.every((x, i) => !i || x !== o[i - 1]), `${n}: ${o}`);
    }
  }
  assert.deepEqual(ordemDasImagens(3, 1, criarRng(1)), [0, 0, 0], 'só uma imagem: ela mesma, três vezes');
});

test('rodada: a imagem repete com outra pergunta, sem repetir pergunta na partida', () => {
  for (let s = 1; s <= 30; s += 1) {
    const config = { rodadas: [{ tipo: 'jogodamemoria', perguntas: 6 }, { tipo: 'jogodamemoria', perguntas: 6 }], categorias: ['gerais'] };
    const { rodadas, usadas } = montarRodadas(config, CENAS, new Set(), criarRng(s), 4);
    const ids = rodadas.flatMap((r) => r.perguntas.map((q) => q.id));
    assert.equal(ids.length, 12);
    assert.equal(new Set(ids).size, 12);
    assert.ok(ids.every((id) => usadas.includes(id)), 'vão para o histórico');
    for (const r of rodadas) {
      const cenas = r.perguntas.map((q) => q.cena);
      assert.equal(new Set(cenas).size, 4, '4 imagens para 6 perguntas');
      assert.equal(new Set(cenas.map((c) => c.split('-')[0])).size, 4, 'sem duas versões do mesmo lugar');
      const vistas = new Set();
      for (const q of r.perguntas) {
        assert.equal(q.tipo, 'multipla');
        assert.equal(q.imagemRepetida, vistas.has(q.cena));
        if (q.imagemRepetida) assert.notEqual(q.dificuldade, 'facil');
        vistas.add(q.cena);
      }
    }
    const [r1, r2] = rodadas.map((r) => new Set(r.perguntas.map((q) => q.cena)));
    assert.ok([...r1].every((c) => !r2.has(c)), 'a outra rodada traz imagens novas');
  }
});

test('metade das imagens é desenho e metade é foto, misturadas; se só há um tipo, a rodada sai inteira', () => {
  const rodada = (n, banco, s) => montarRodadas({ rodadas: [{ tipo: 'jogodamemoria', perguntas: n }], categorias: ['esportes'] }, banco, new Set(), criarRng(s), 4).rodadas[0].perguntas;
  const comecos = new Set();
  for (let s = 1; s <= 30; s += 1) {
    for (const n of [2, 6, 15]) {
      const vistas = new Map(rodada(n, CENAS, s).map((q) => [q.cena, Boolean(q.foto)]));
      const ordem = [...vistas.values()];
      assert.equal(ordem.length, imagensNaRodada(n));
      assert.ok(ordem.every((foto, i) => !i || foto !== ordem[i - 1]), `alternadas: ${ordem}`);
      comecos.add(ordem[0]);
    }
  }
  assert.equal(comecos.size, 2, 'ora começa por foto, ora por desenho');
  for (const banco of [DESENHOS, FOTOS]) assert.equal(rodada(6, banco, 1).length, 6);
});

test('o crédito da foto aparece no celular, com a imagem e na revelação; desenho não tem', () => {
  const vistos = new Set();
  const p = partidaCom([{ tipo: 'jogodamemoria', perguntas: 6 }]);
  for (let i = 0; i < 6; i += 1) {
    const q = p.pergunta;
    const credito = q.foto ? `Foto: ${q.foto.autor} · ${q.foto.licenca} · Wikimedia Commons` : null;
    vistos.add(Boolean(q.foto));
    p.mostrarImagem();
    assert.equal(vistaCelular(p, 'b', 0).pergunta.imagem.credito, credito);
    p.esconderImagem();
    p.abrirRespostas(0);
    for (const id of ['a', 'b', 'c']) p.responder(id, 0, 1000);
    assert.equal(vistaCelular(p, 'b').resultado.cena.credito, credito);
    if (i < 5) while (p.fase !== 'lendo') p.avancar();
  }
  assert.equal(vistos.size, 2);
});

test('o histórico evita perguntas e imagens já vistas', () => {
  const vistas = new Set(CENAS.filter((q) => !/^(praia|mar|festa|avenida|canal|porto)-1$/.test(q.cena)).map((q) => q.id));
  const { rodadas } = montarRodadas({ rodadas: [{ tipo: 'jogodamemoria', perguntas: 6 }], categorias: ['gerais'] }, CENAS, vistas, criarRng(3), 4);
  assert.ok(rodadas[0].perguntas.every((q) => !vistas.has(q.id)));
});

test('a pergunta e as alternativas só chegam ao celular depois que a imagem some', () => {
  const p = partidaCom(RODADA, { pc: ['a'] });
  const q = p.pergunta;
  const computador = () => vistaCelular(p, 'a', 0);
  const celular = () => vistaCelular(p, 'b', 0);
  assert.equal(p.imagem.etapa, 'antes');
  for (const v of [computador(), celular()]) {
    assert.equal(v.pergunta.texto, null);
    assert.equal(v.pergunta.alternativas, null);
    assert.equal(v.pergunta.imagem.src, null);
    assert.ok(!JSON.stringify(v).includes(q.pergunta));
  }
  // o celular baixa antes as imagens da rodada; o computador, que já vê a tela da TV, não recebe nada
  assert.equal(celular().baixar.length, 4);
  assert.ok(celular().baixar.includes(imagemDaCena(q).cel));
  assert.equal(computador().baixar, undefined);

  p.mostrarImagem(TEMPO_IMAGEM);
  assert.equal(computador().pergunta.imagem.src, null, 'no computador a imagem aparece na tela da TV ao lado');
  assert.equal(celular().pergunta.imagem.src, imagemDaCena(q).cel);
  assert.equal(celular().pergunta.imagem.resta, 5);
  assert.equal(celular().pergunta.texto, null);

  p.esconderImagem();
  for (const v of [computador(), celular()]) {
    assert.equal(v.pergunta.imagem.src, null);
    assert.equal(v.pergunta.texto, q.pergunta);
    assert.deepEqual(v.pergunta.alternativas, q.alternativas);
    assert.equal(v.pergunta.categoria, null);
  }
});

test('pontos como na múltipla escolha, 15 segundos; na revelação a imagem volta no celular', () => {
  const p = partidaCom(RODADA, { pc: ['a'] });
  const q = p.pergunta;
  p.mostrarImagem();
  p.esconderImagem();
  assert.equal(p.limiteMs(), 15000);
  assert.equal(tempoRespostaMs('cena'), 15000);
  assert.ok(p.abrirRespostas(0));
  p.responder('a', q.correta, 1000);
  p.responder('b', q.correta, 9000);
  p.responder('c', (q.correta + 1) % 4, 500);
  assert.equal(p.fase, 'revelando');
  const r = p.resultado.porJogador;
  assert.ok(r.a.pontos > r.b.pontos && r.b.pontos >= 500);
  assert.equal(r.c.pontos, 0);
  assert.deepEqual(vistaCelular(p, 'b').resultado.cena, { src: imagemDaCena(q).cel, marcas: q.marcas, credito: q.foto ? creditoFoto(q.foto) : null });
  assert.equal(vistaCelular(p, 'a').resultado.cena, undefined);
  // próxima pergunta: tudo escondido de novo
  while (p.fase !== 'lendo') p.avancar();
  assert.equal(p.imagem.etapa, 'antes');
  assert.equal(p.mostrarImagem(), true);
  p.abrirRespostas(0);
  assert.equal(p.imagem.etapa, 'depois', 'pular a leitura também some com a imagem');
  assert.equal(p.mostrarImagem(), false);
});

test('as outras rodadas não têm imagem para decorar', () => {
  const p = partidaCom([{ tipo: 'multipla', perguntas: 2 }]);
  assert.equal(p.imagem, null);
  assert.equal(p.mostrarImagem(), false);
  assert.equal(p.esconderImagem(), false);
  assert.equal(vistaCelular(p, 'a').pergunta.imagem, undefined);
});

test('entra no sorteio das partidas prontas, com 6 perguntas', () => {
  assert.equal(RODADAS.jogodamemoria.nome, 'Jogo da Memória');
  assert.equal(qtdPadrao('jogodamemoria'), 6);
  const saiu = Array.from({ length: 80 }, (_, s) => sortearRodadas('normal', criarRng(s + 1), 2)).flat();
  assert.ok(saiu.some((r) => r.tipo === 'jogodamemoria'));
  assert.ok(configDoPacote('normal').rodadas.length);
  for (const g of ['jogodamemoria', 'imagemDecore', 'imagemDeNovo']) assert.ok(FALAS[g].length >= 2, g);
});

test('voz: grava a pergunta e a resposta com a letra', () => {
  const q = CENAS[0];
  assert.deepEqual(trechosDaPergunta(q), [
    { chave: `q/${q.id}`, texto: q.pergunta },
    { chave: `q/${q.id}-r`, texto: `A resposta certa é a ${'ABCD'[q.correta]}: ${q.alternativas[q.correta]}!` },
  ]);
});

test('banco: cada imagem existe nos dois tamanhos e tem perguntas de sobra (10 nos desenhos, 8 nas fotos)', () => {
  const porCena = Map.groupBy ? Map.groupBy(CENAS, (q) => q.cena) : CENAS.reduce((m, q) => m.set(q.cena, [...(m.get(q.cena) ?? []), q]), new Map());
  assert.ok(porCena.size >= 65);
  for (const q of CENAS) assert.equal(Boolean(q.foto), q.categoria !== 'gerais', `${q.id}: só as fotos levam crédito`);
  assert.equal(new Set(CENAS.map((q) => q.id)).size, CENAS.length);
  for (const [cena, qs] of porCena) {
    assert.ok(qs.length >= (qs[0].foto ? 8 : 10), `${cena}: ${qs.length}`);
    assert.equal(new Set(qs.map((q) => q.pergunta)).size, qs.length, cena);
    for (const src of Object.values(imagemDaCena(qs[0]))) assert.ok(existsSync(new URL(src, raiz)), src);
  }
});
