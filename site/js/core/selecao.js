// Monta as rodadas da partida a partir do banco, sem repetir pergunta já usada.
import { RODADAS, DIFICULDADES, PESO_DO_ASSUNTO, assuntoDe, temaDaPergunta, temaDe } from './conteudo.js';
import { embaralhar, sortear } from './aleatorio.js';
import { gerarMemoria, gerarConta, gerarBomba } from './gerados.js';
import { distanciaKm } from './mapa.js';
import { LIMITES_CONFIG, POR_PESSOA, SEM_DOBRO } from './config.js';
import { sortearRelampagos } from './relampago.js';
import { PARES_IMPOSTOR } from '../../dados/impostor.js';
import { idDoPar } from './impostor.js';
import { PERGUNTAS_QE } from '../../dados/quemescreveu.js';
import { idDaPerguntaQE } from './quemescreveu.js';
import { montarRodadaDeCenas } from './cenas.js';

// Raciocínio: lógica e estimativa ("quem chega mais perto") aparecem o dobro das outras
const CICLO_RACIOCINIO = ['logica', 'estimativa', 'conta', 'logica', 'ordenar', 'estimativa', 'memoria'];
// Balão-Bomba: perguntas na fila de cada balão (sobra: o balão passa por muita gente)
const FILA_BALAO = 14;
// Vem pro X1: perguntas no máximo por duelo (melhor de 3, com sobra para quando ninguém acerta)
export const MAX_PERGUNTAS_X1 = 5;
// Vem pro X1: o duelo acaba se os dois erram esta quantidade de perguntas seguidas
export const MAX_SEM_PONTO_X1 = 2;

/**
 * Instância da pergunta como ela vai para a tela. Múltipla e lógica NÃO são
 * embaralhadas: a voz gravada lê as alternativas na ordem do banco (que já
 * distribui a posição da certa por igual).
 */
export function prepararPergunta(q, rng) {
  if (q.tipo === 'ordenar') {
    // exibicao[k] = índice (na ordem certa) do item mostrado na posição k
    let exibicao = embaralhar([0, 1, 2, 3], rng);
    if (exibicao.every((v, i) => v === i)) exibicao = [1, 3, 0, 2];
    return { ...q, exibicao };
  }
  return { ...q };
}

/**
 * Onde Fica Isso?: a foto vira uma múltipla escolha "Onde fica isso?" com 4 lugares.
 * As erradas vêm de outras fotos do mesmo mapa (Brasil com Brasil, mundo com mundo):
 * uma das mais próximas (para não ficar fácil demais) e duas sorteadas. Sem repetir o
 * lugar nem a cidade; a posição da certa é sorteada.
 */
export function perguntaDeFoto(q, fotos, rng) {
  const cidade = (o) => o.split(',')[0].trim().toLowerCase();
  const candidatas = fotos.filter((o) => o.id !== q.id && o.mapa === q.mapa);
  const usadas = new Set([q.onde.toLowerCase(), cidade(q.onde)]);
  const livre = (o) => !usadas.has(o.onde.toLowerCase()) && !usadas.has(cidade(o.onde));
  const pegar = (o) => { usadas.add(o.onde.toLowerCase()); usadas.add(cidade(o.onde)); return o.onde; };
  const erradas = [];
  const perto = candidatas.filter(livre)
    .sort((a, b) => distanciaKm(q.lat, q.lon, a.lat, a.lon) - distanciaKm(q.lat, q.lon, b.lat, b.lon))
    .slice(0, 6);
  if (perto.length) erradas.push(pegar(sortear(perto, rng)));
  for (const o of embaralhar(candidatas, rng)) {
    if (erradas.length >= 3) break;
    if (livre(o)) erradas.push(pegar(o));
  }
  const alternativas = embaralhar([q.onde, ...erradas], rng);
  return {
    ...q, tipo: 'multipla', pergunta: 'Onde fica isso?', alternativas, correta: alternativas.indexOf(q.onde),
  };
}

function gerar(tipo, rng) {
  if (tipo === 'memoria') return gerarMemoria(sortear(DIFICULDADES, rng), rng);
  // conta: a maioria média ou difícil (charada de número)
  return gerarConta(sortear(['facil', 'media', 'media', 'dificil', 'dificil'], rng), rng);
}

/**
 * Quanto sai de cada dificuldade (fácil, média, difícil): 25/40/35 na média da partida, que
 * começa um pouco mais leve e fica um pouco mais difícil até o fim (progresso de 0 a 1).
 * A Aposta tem a mistura dela, e o Emojinário quase não tem charada difícil (cansa).
 */
export function pesosDificuldade(tipoRodada, progresso = 0) {
  if (tipoRodada === 'aposta' || tipoRodada === 'cassino') return { facil: 0.25, media: 0.4, dificil: 0.35 };
  if (tipoRodada === 'emoji') return { facil: 0.45, media: 0.4, dificil: 0.15 };
  // em média 25% fáceis, 40% médias e 35% difíceis (começa um pouco mais leve)
  const f = Math.min(Math.max(progresso, 0), 1);
  return { facil: 0.3 - 0.1 * f, media: 0.4, dificil: 0.3 + 0.1 * f };
}

/** Jogo da Memória: a imagem que já apareceu na rodada volta com pergunta média ou difícil. */
const PESOS_IMAGEM_REPETIDA = { facil: 0, media: 0.4, dificil: 0.6 };

/** Sorteia a dificuldade pelos pesos e fica só com as perguntas dela (se não houver, todas). */
function naDificuldade(lista, pesos, rng) {
  if (!pesos || !lista.length) return lista;
  let x = rng() * (pesos.facil + pesos.media + pesos.dificil);
  let alvo = 'dificil';
  for (const d of ['facil', 'media']) { if (x < pesos[d]) { alvo = d; break; } x -= pesos[d]; }
  const daVez = lista.filter((q) => q.dificuldade === alvo);
  return daVez.length ? daVez : lista;
}

// assunto sorteado sem pergunta naquele jogo: quem cobre é o de conhecimentos gerais
const ASSUNTO_CORINGA = 'gerais';

/** Os assuntos do banco que estão valendo com os temas escolhidos (sem temas, todos). */
export function assuntosDe(banco, categorias = null) {
  return [...new Set(banco.map(assuntoDe))].filter((a) => !categorias || categorias.has(temaDe(a)));
}

/**
 * Um dos assuntos que menos saíram na partida: um só volta depois que os outros também saíram.
 * `vezes` (assunto → quantas vezes já saiu) é atualizado aqui.
 */
function sortearAssunto(assuntos, rng, vezes) {
  const saiu = (a) => vezes.get(a) ?? 0;
  const menor = Math.min(...assuntos.map(saiu));
  const assunto = sortear(assuntos.filter((a) => saiu(a) === menor), rng);
  vezes.set(assunto, menor + 1 / (PESO_DO_ASSUNTO[assunto] ?? 1));
  return assunto;
}

/**
 * Sorteia primeiro o assunto, depois a dificuldade (pelos pesos, se houver) e então a pergunta.
 * Assim o assunto com mais perguntas (a Bíblia tem milhares) não aparece mais que os outros.
 * Com o mesmo `vezes` nas chamadas seguintes, os assuntos se revezam.
 */
export function sortearPorAssunto(lista, assuntos, rng, pesos = null, vezes = new Map()) {
  const grupos = new Map();
  for (const q of lista) {
    const a = assuntoDe(q);
    if (!grupos.has(a)) grupos.set(a, []);
    grupos.get(a).push(q);
  }
  const daVez = (assuntos.length ? grupos.get(sortearAssunto(assuntos, rng, vezes)) : null)
    ?? grupos.get(ASSUNTO_CORINGA) ?? grupos.get(sortearAssunto([...grupos.keys()], rng, vezes));
  return sortear(naDificuldade(daVez, pesos, rng), rng);
}

/**
 * Sorteia uma pergunta do tipo, preferindo: categorias escolhidas e não usadas
 * (nem no histórico, nem nesta partida). Se todas já saíram, volta uma das que saíram
 * há mais tempo (o histórico guarda a ordem: a mais antiga primeiro). Dentro disso, os
 * assuntos se revezam e a dificuldade segue os pesos.
 */
function escolher(tipo, porTipo, categorias, assuntos, vezes, historico, usadasAgora, rng, pesos = null) {
  const todas = porTipo.get(tipo) ?? [];
  const naoUsadaAgora = todas.filter((q) => !usadasAgora.has(q.id));
  const novas = [
    naoUsadaAgora.filter((q) => categorias.has(temaDaPergunta(q)) && !historico.has(q.id)),
    naoUsadaAgora.filter((q) => !historico.has(q.id)),
  ].find((t) => t.length);
  if (novas) return sortearPorAssunto(novas, assuntos, rng, pesos, vezes);
  const velhas = maisAntigas(naoUsadaAgora.filter((q) => categorias.has(temaDaPergunta(q))), historico)
    ?? maisAntigas(naoUsadaAgora, historico);
  return velhas ? sortearPorAssunto(velhas, assuntos, rng, pesos, vezes) : null;
}

/** O quarto mais antigo do histórico entre as perguntas dadas (ou null se não há nenhuma). */
export function maisAntigas(lista, historico) {
  if (!lista.length) return null;
  const ordem = new Map();
  let i = 0;
  for (const id of historico) ordem.set(id, i++);
  const porIdade = [...lista].sort((a, b) => (ordem.get(a.id) ?? -1) - (ordem.get(b.id) ?? -1));
  return porIdade.slice(0, Math.max(1, Math.ceil(porIdade.length / 4)));
}

// Antes ou Depois: só pares com pelo menos esta distância em anos (perto demais é chute)
const DISTANCIA_ANTES_DEPOIS = 5;
const ORDEM_DIFICULDADE = { facil: 0, media: 1, dificil: 2 };

/**
 * Antes ou Depois: todos os pares "o que veio primeiro?" tirados das perguntas de Ordenar
 * que são linha do tempo (4 anos em ordem crescente). Item com o ano escrito fica de fora.
 */
export function paresAntesDepois(banco) {
  const pares = [];
  for (const q of banco) {
    if (q.tipo !== 'ordenar' || !/antig/i.test(q.enunciado ?? '')) continue;
    const anos = (q.valores ?? []).map((v) => (/^\d{3,4}$/.test(String(v).trim()) ? Number(v) : NaN));
    if (anos.length !== 4 || anos.some((a) => !Number.isFinite(a))) continue;
    if (anos.some((a, i) => i && a < anos[i - 1])) continue;
    for (let i = 0; i < 4; i += 1) {
      for (let j = i + 1; j < 4; j += 1) {
        const [a, b] = [q.itens[i], q.itens[j]];
        if (anos[j] - anos[i] < DISTANCIA_ANTES_DEPOIS || /\d{4}/.test(a + b)) continue;
        pares.push({
          id: `ad-${q.id}-${i}${j}`, origem: q.id, tipo: 'antesdepois', categoria: q.categoria, assunto: assuntoDe(q),
          dificuldade: q.dificuldade, enunciado: 'O que veio primeiro?', opcoes: [a, b], anos: [anos[i], anos[j]], correta: 0,
          // o critério da pergunta de origem ("pela fundação", "das Olimpíadas") dá o contexto
          criterio: /^Do mais antigo para o mais recente\.?$/i.test(q.enunciado.trim()) ? null : q.enunciado.trim(),
        });
      }
    }
  }
  return pares;
}

/**
 * Linhas do tempo que já apareceram, na ordem em que saíram (a mais recente por último).
 * O histórico guarda os pares (`ad-<origem>-ij`), e cada linha do tempo rende até 6 deles.
 */
function origensVistas(...listasDeIds) {
  const vistas = new Set();
  for (const id of listasDeIds.flatMap((ids) => [...ids])) {
    const origem = /^ad-(.+)-\d\d$/.exec(id)?.[1];
    if (origem) { vistas.delete(origem); vistas.add(origem); }
  }
  return vistas;
}

/**
 * Sorteia n pares (um por pergunta de origem, se der) e embaralha a ordem de cada dupla.
 * Primeiro saem as linhas do tempo que nunca apareceram; depois, as que apareceram há mais
 * tempo. Assim os mesmos quatro itens não voltam logo na rodada seguinte, em outra dupla.
 * Entre as que nunca apareceram, os assuntos se revezam.
 */
function escolherAntesDepois(n, pares, categorias, assuntos, vezes, historico, usadasAgora, rng) {
  const vistas = origensVistas(historico, usadasAgora);
  const origens = new Set();
  const escolhidos = [];
  const noTema = (q) => categorias.has(temaDaPergunta(q));
  const filtros = [
    (q) => noTema(q) && !historico.has(q.id) && !origens.has(q.origem),
    (q) => !historico.has(q.id) && !origens.has(q.origem),
    (q) => !origens.has(q.origem),
    () => true,
  ];
  while (escolhidos.length < n) {
    const livres = pares.filter((q) => !usadasAgora.has(q.id));
    const pool = filtros.map((f) => livres.filter(f)).find((t) => t.length);
    if (!pool) break;
    const novas = pool.filter((q) => !vistas.has(q.origem));
    const q = novas.length ? sortearPorAssunto(novas, assuntos, rng, null, vezes) : sortear(daLinhaMaisAntiga(pool, vistas), rng);
    usadasAgora.add(q.id);
    origens.add(q.origem);
    vistas.delete(q.origem);
    vistas.add(q.origem);
    escolhidos.push(rng() < 0.5 ? q : { ...q, opcoes: [q.opcoes[1], q.opcoes[0]], anos: [q.anos[1], q.anos[0]], correta: 1 });
  }
  return escolhidos;
}

/** Os pares das linhas do tempo que apareceram há mais tempo. */
function daLinhaMaisAntiga(pares, vistas) {
  const linhas = [...new Set(pares.map((q) => q.origem))].map((id) => ({ id }));
  const antigas = new Set(maisAntigas(linhas, vistas).map((l) => l.id));
  return pares.filter((q) => antigas.has(q.origem));
}

/**
 * Jogo do Impostor: sorteia `n` pares tema → palavra sem repetir palavra na partida (nem a
 * mesma palavra com outro tema), preferindo os que ainda não saíram (histórico das vistas) e,
 * dentro disso, temas diferentes. As ids vão para `usadasAgora` com o prefixo "im-".
 */
export function escolherParesImpostor(n, historico, usadasAgora, rng) {
  const todos = PARES_IMPOSTOR.map(([tema, palavra]) => ({ tema, palavra, id: idDoPar(palavra) }));
  const temas = new Set();
  const escolhidos = [];
  while (escolhidos.length < n) {
    const livres = todos.filter((p) => !usadasAgora.has(p.id));
    if (!livres.length) break;
    const novos = livres.filter((p) => !historico.has(p.id));
    const base = novos.length ? novos : livres;
    const variados = base.filter((p) => !temas.has(p.tema));
    const par = sortear(variados.length ? variados : base, rng);
    usadasAgora.add(par.id);
    temas.add(par.tema);
    escolhidos.push(par);
  }
  return escolhidos;
}

/**
 * Quem Escreveu?: sorteia `n` perguntas pessoais sem repetir na partida, preferindo as que ainda
 * não saíram (histórico das vistas). As ids vão para `usadasAgora` com o prefixo "qe-".
 */
export function escolherPerguntasQE(n, historico, usadasAgora, rng) {
  const todas = PERGUNTAS_QE.map((texto) => ({ texto, id: idDaPerguntaQE(texto) }));
  const escolhidas = [];
  while (escolhidas.length < n) {
    const livres = todas.filter((q) => !usadasAgora.has(q.id));
    if (!livres.length) break;
    const novas = livres.filter((q) => !historico.has(q.id));
    const q = sortear(novas.length ? novas : livres, rng);
    usadasAgora.add(q.id);
    escolhidas.push(q);
  }
  return escolhidas;
}

/**
 * Na Berlinda e nas Três Pistas a configuração diz quantas vezes cada um joga: a rodada tem
 * um múltiplo do número de jogadores, para ninguém jogar (ou começar o duelo) mais que os outros.
 * Nas Três Pistas são pelo menos 4 duelos (dois jogadores com "1 por pessoa" fariam só 2).
 */
export function perguntasDaRodada(r, nJogadores = 1) {
  // Vem pro X1: até MAX_PERGUNTAS_X1 perguntas por duelo, um duelo por dupla
  // número ímpar: um duelo a mais (a repescagem de quem sobrou)
  if (r.tipo === 'x1') return Math.min(40, MAX_PERGUNTAS_X1 * Math.max(1, Math.ceil(nJogadores / 2)));
  if (!POR_PESSOA.has(r.tipo)) return r.perguntas;
  const n = Math.max(1, nJogadores);
  let voltas = r.perguntas;
  if (r.tipo === 'pistas') voltas = Math.max(voltas, Math.ceil(4 / n));
  const teto = Math.max(n, Math.floor(LIMITES_CONFIG.perguntasBerlindaMax / n) * n);
  return Math.min(teto, voltas * n);
}

/**
 * @returns {{ rodadas: Array<{tipo:string, nome:string, dobro:boolean, perguntas:object[]}>, usadas:string[] }}
 */
export function montarRodadas(config, banco, historico, rng, nJogadores = 1) {
  const porTipo = new Map();
  for (const q of banco) {
    if (!porTipo.has(q.tipo)) porTipo.set(q.tipo, []);
    porTipo.get(q.tipo).push(q);
  }
  const categorias = new Set(config.categorias);
  const assuntos = assuntosDe(banco, categorias);
  const vezes = new Map();
  const usadasAgora = new Set();
  const reservadasBomba = new Set();
  const rodadas = config.rodadas.map((r, idx) => {
    let tipos;
    const n = perguntasDaRodada(r, nJogadores);
    if (r.tipo === 'bomba') {
      // cada "pergunta" da rodada é um balão com sua fila; 1 em 3 é conta ou charada gerada
      // as do balão ficam reservadas (sem repetir na partida), mas só vão para o histórico
      // quando aparecem na tela: a Partida marca uma a uma
      const baloes = [];
      for (let b = 0; b < n; b += 1) {
        const fila = [];
        for (let k = 0; k < FILA_BALAO; k += 1) {
          let q = rng() < 0.33 ? null : escolher('bomba', porTipo, categorias, assuntos, vezes, historico, usadasAgora, rng);
          if (q) { usadasAgora.add(q.id); reservadasBomba.add(q.id); }
          else q = gerarBomba(rng);
          fila.push({ ...q });
        }
        baloes.push({ id: `balao-${idx + 1}-${b + 1}`, tipo: 'bomba', categoria: null, fila });
      }
      const dobroB = idx === config.rodadas.length - 1;
      return { tipo: r.tipo, nome: RODADAS[r.tipo].nome, dobro: dobroB, perguntas: baloes };
    }
    // Code BOOM: não usa perguntas; a quantidade configurada é o máximo de turnos
    if (r.tipo === 'codeboom') {
      return { tipo: r.tipo, nome: RODADAS[r.tipo].nome, dobro: idx === config.rodadas.length - 1, turnos: r.perguntas, perguntas: [{ id: `boom-${idx + 1}`, tipo: 'boom' }] };
    }
    // Genius: sem perguntas; a quantidade configurada é o máximo de voltas
    if (r.tipo === 'genius') {
      return { tipo: r.tipo, nome: RODADAS[r.tipo].nome, dobro: idx === config.rodadas.length - 1, voltas: r.perguntas, perguntas: [{ id: `genius-${idx + 1}`, tipo: 'genius' }] };
    }
    // Presente de Grego: sem perguntas; cada um começa com um presente uma vez
    if (r.tipo === 'presente') {
      return { tipo: r.tipo, nome: RODADAS[r.tipo].nome, dobro: idx === config.rodadas.length - 1, perguntas: [{ id: `presente-${idx + 1}`, tipo: 'presente' }] };
    }
    // Jogo do Impostor: sem perguntas; cada "jogo" é um par tema → palavra do banco de palavras
    if (r.tipo === 'impostor') {
      const jogos = escolherParesImpostor(n, historico, usadasAgora, rng)
        .map((par, k) => ({ id: `impostor-${idx + 1}-${k + 1}`, tipo: 'impostor', tema: par.tema, palavra: par.palavra, idPar: par.id }));
      return { tipo: r.tipo, nome: RODADAS[r.tipo].nome, dobro: idx === config.rodadas.length - 1, jogos: jogos.length, perguntas: jogos };
    }
    // Quem Escreveu?: sem alternativas; cada "pergunta" é um texto pessoal do banco de perguntas
    if (r.tipo === 'quemescreveu') {
      const qs = escolherPerguntasQE(n, historico, usadasAgora, rng)
        .map((q, k) => ({ id: `qe-${idx + 1}-${k + 1}`, tipo: 'quemescreveu', texto: q.texto, idQE: q.id }));
      return { tipo: r.tipo, nome: RODADAS[r.tipo].nome, dobro: idx === config.rodadas.length - 1, perguntas: qs };
    }
    if (r.tipo === 'antesdepois') {
      const pares = escolherAntesDepois(n, paresAntesDepois(banco), categorias, assuntos, vezes, historico, usadasAgora, rng);
      return { tipo: r.tipo, nome: RODADAS[r.tipo].nome, dobro: idx === config.rodadas.length - 1, perguntas: pares };
    }
    // Jogo da Memória: a imagem que volta traz uma pergunta mais difícil (todos já a viram)
    if (r.tipo === 'jogodamemoria') {
      const perguntas = montarRodadaDeCenas(n, porTipo.get('cena') ?? [], {
        historico, usadasAgora, rng,
        escolher: (lista, repetida, k) => {
          const progresso = (idx + k / n) / Math.max(1, config.rodadas.length);
          if (!repetida) return sortear(naDificuldade(lista, pesosDificuldade(r.tipo, progresso), rng), rng);
          const semFaceis = lista.filter((q) => q.dificuldade !== 'facil');
          return sortear(naDificuldade(semFaceis.length ? semFaceis : lista, PESOS_IMAGEM_REPETIDA, rng), rng);
        },
      });
      return { tipo: r.tipo, nome: RODADAS[r.tipo].nome, dobro: idx === config.rodadas.length - 1, perguntas };
    }
    if (r.tipo === 'raciocinio') {
      tipos = [];
      while (tipos.length < n) tipos.push(...embaralhar(CICLO_RACIOCINIO, rng));
      tipos = tipos.slice(0, n);
    } else {
      tipos = Array(n).fill(RODADAS[r.tipo].tipos[0]);
    }
    const perguntas = [];
    for (const [k, tipo] of tipos.entries()) {
      let q = null;
      if (tipo === 'memoria' || tipo === 'conta') q = gerar(tipo, rng);
      else {
        const progresso = (idx + k / tipos.length) / Math.max(1, config.rodadas.length);
        q = escolher(tipo, porTipo, categorias, assuntos, vezes, historico, usadasAgora, rng, pesosDificuldade(r.tipo, progresso));
        if (q) usadasAgora.add(q.id);
        else if (r.tipo === 'raciocinio') q = gerar('memoria', rng);
      }
      if (q?.tipo === 'foto') perguntas.push(perguntaDeFoto(q, porTipo.get('foto'), rng));
      else if (q) perguntas.push(prepararPergunta(q, rng));
    }
    // Último de Pé: fica mais difícil a cada pergunta
    if (r.tipo === 'ultimo') perguntas.sort((a, b) => (ORDEM_DIFICULDADE[a.dificuldade] ?? 1) - (ORDEM_DIFICULDADE[b.dificuldade] ?? 1));
    // a última vale o dobro; na Aposta e no Cassino quem decide o valor é o jogador
    const dobro = idx === config.rodadas.length - 1 && !SEM_DOBRO.has(r.tipo);
    return { tipo: r.tipo, nome: RODADAS[r.tipo].nome, dobro, perguntas };
  }).filter((r) => r.perguntas.length);
  sortearMiniGames(rodadas, rng, config.miniGames, nJogadores, config.equipes);
  // mini-games relâmpago entre as rodadas (ligam e desligam junto com os demais)
  sortearRelampagos(rodadas, rng, config.miniGames, nJogadores);
  return { rodadas, usadas: [...usadasAgora].filter((id) => !reservadasBomba.has(id)) };
}

// Mini-games: surpresas dentro das rodadas. Os de múltipla escolha só entram nas rodadas de
// Múltipla escolha (nunca na primeira pergunta da rodada), no máximo um por pergunta e em no
// máximo metade das perguntas de cada rodada. A Frase de Ouro é do Verdadeiro ou Falso e o
// Emoji Relâmpago, do Emojinário.
export const CHANCE_PRIMEIRO_LEVA = 0.5;

/** Marcas de mini-game nas perguntas de múltipla escolha. */
export const MINI_MULTIPLA = ['primeiroLeva', 'sumindo', 'relampago', 'cegas', 'equipes', 'derruba', 'coringa', 'escudo', 'dueloSurpresa'];

/** Rodadas em que alguém pode perder pontos (o Escudo só serve antes de uma delas). */
const RODADAS_COM_PERDA = new Set(['campainha', 'bomba', 'ladrao', 'aposta', 'presente']);

export const temMiniGame = (q) => MINI_MULTIPLA.some((m) => q[m]);

export function sortearMiniGames(rodadas, rng, ligado = true, nJogadores = 1, equipes = false) {
  if (ligado === false) return;
  const total = rodadas.length;
  const vagasDe = (r) => (r.tipo === 'multipla'
    ? r.perguntas.filter((q, i) => q.tipo === 'multipla' && (i > 0 || r.perguntas.length === 1)) : []);
  const usados = new Map();
  const cabe = (r) => (usados.get(r) ?? 0) < Math.ceil(r.perguntas.length / 2);
  const chance = (x) => rng() < x;
  function marcar(marca, { rodada = () => true, pergunta = () => true, preferir = null } = {}) {
    const vagas = [];
    rodadas.forEach((r, idx) => {
      if (!rodada(r, idx) || !cabe(r)) return;
      for (const q of vagasDe(r)) if (!temMiniGame(q) && pergunta(q)) vagas.push([r, q]);
    });
    if (!vagas.length) return false;
    const melhores = preferir ? vagas.filter(([, q]) => preferir(q)) : [];
    const [r, q] = sortear(melhores.length ? melhores : vagas, rng);
    q[marca] = true;
    usados.set(r, (usados.get(r) ?? 0) + 1);
    return true;
  }
  const idxMultipla = rodadas.map((r, i) => (r.tipo === 'multipla' ? i : -1)).filter((i) => i >= 0);
  // Coringa do Lanterna: a rodada de múltipla escolha mais perto do meio (nunca a última com placar)
  const meio = (total - 1) / 2;
  const idxCoringa = idxMultipla.filter((i) => total === 1 || i < total - 1)
    .sort((a, b) => Math.abs(a - meio) - Math.abs(b - meio))[0];
  const ultimaComPerda = rodadas.reduce((u, r, i) => (RODADAS_COM_PERDA.has(r.tipo) ? i : u), -1);
  const temBerlinda = rodadas.some((r) => r.tipo === 'berlinda');
  // a ordem das tentativas é sorteada: nenhum mini-game pega sempre as vagas primeiro
  const tentativas = [
    () => chance(CHANCE_PRIMEIRO_LEVA) && marcar('primeiroLeva'),
    () => chance(0.5) && marcar('sumindo'),
    () => chance(0.5) && marcar('relampago', { pergunta: (q) => q.dificuldade !== 'dificil' && String(q.pergunta ?? '').length <= 80 }),
    () => chance(1 / 3) && marcar('cegas'),
    () => nJogadores >= 4 && nJogadores % 2 === 0 && chance(1 / 3) && marcar('equipes', { preferir: (q) => q.dificuldade === 'facil' }),
    // no modo Equipes não tem líder para derrubar
    () => !equipes && total >= 3 && chance(0.5) && marcar('derruba', { rodada: (r, i) => i >= Math.floor(total / 2) && i < total - 1 }),
    () => nJogadores >= 2 && idxCoringa != null && marcar('coringa', { rodada: (r, i) => i === idxCoringa }),
    () => ultimaComPerda > 0 && chance(0.5) && marcar('escudo', { rodada: (r, i) => i < ultimaComPerda }),
    () => nJogadores >= 4 && !temBerlinda && chance(0.5) && marcar('dueloSurpresa'),
  ];
  for (const t of embaralhar(tentativas, rng)) t();
  // Frase de Ouro: em todo Verdadeiro ou Falso, uma frase depois da 3ª vale o triplo
  for (const r of rodadas) {
    if (r.tipo !== 'vf' || !r.perguntas.length) continue;
    sortear(r.perguntas.slice(Math.min(3, r.perguntas.length - 1)), rng).ouro = true;
  }
  // Emoji Relâmpago: em metade das partidas com Emojinário, o primeiro acerto leva
  const emojis = rodadas.filter((r) => r.tipo === 'emoji').flatMap((r) => r.perguntas.filter((q) => q.tipo === 'emoji'));
  if (emojis.length && chance(0.5)) sortear(emojis, rng).primeiroLeva = true;
}

/** Pergunta de desempate: uma estimativa ainda não usada (ou uma conta difícil). */
export function perguntaDesempate(banco, historico, usadasAgora, rng) {
  const est = banco.filter((q) => q.tipo === 'estimativa' && !usadasAgora.has(q.id));
  const novas = est.filter((q) => !historico.has(q.id));
  const pool = novas.length ? novas : est;
  if (pool.length) return prepararPergunta(sortearPorAssunto(pool, assuntosDe(pool), rng), rng);
  return gerarConta('dificil', rng);
}
