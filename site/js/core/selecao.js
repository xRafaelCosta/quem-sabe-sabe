// Monta as rodadas da partida a partir do banco, sem repetir pergunta já usada.
import { RODADAS, DIFICULDADES } from './conteudo.js';
import { embaralhar, sortear } from './aleatorio.js';
import { gerarMemoria, gerarConta, gerarBomba } from './gerados.js';
import { distanciaKm } from './mapa.js';
import { LIMITES_CONFIG, POR_PESSOA } from './config.js';

// Raciocínio: lógica e estimativa ("quem chega mais perto") aparecem o dobro das outras
const CICLO_RACIOCINIO = ['logica', 'estimativa', 'conta', 'logica', 'ordenar', 'estimativa', 'memoria'];
// Balão-Bomba: perguntas na fila de cada balão (sobra: o balão passa por muita gente)
const FILA_BALAO = 14;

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
 * Sorteia uma pergunta do tipo, preferindo: categorias escolhidas e não usadas
 * (nem no histórico, nem nesta partida). Se todas já saíram, volta uma das que saíram
 * há mais tempo (o histórico guarda a ordem: a mais antiga primeiro).
 */
function escolher(tipo, porTipo, categorias, historico, usadasAgora, rng) {
  const todas = porTipo.get(tipo) ?? [];
  const naoUsadaAgora = todas.filter((q) => !usadasAgora.has(q.id));
  const novas = [
    naoUsadaAgora.filter((q) => categorias.has(q.categoria) && !historico.has(q.id)),
    naoUsadaAgora.filter((q) => !historico.has(q.id)),
  ].find((t) => t.length);
  if (novas) return sortear(novas, rng);
  const velhas = maisAntigas(naoUsadaAgora.filter((q) => categorias.has(q.categoria)), historico)
    ?? maisAntigas(naoUsadaAgora, historico);
  return velhas ? sortear(velhas, rng) : null;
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
          id: `ad-${q.id}-${i}${j}`, origem: q.id, tipo: 'antesdepois', categoria: q.categoria,
          dificuldade: q.dificuldade, enunciado: 'O que veio primeiro?', opcoes: [a, b], anos: [anos[i], anos[j]], correta: 0,
          // o critério da pergunta de origem ("pela fundação", "das Olimpíadas") dá o contexto
          criterio: /^Do mais antigo para o mais recente\.?$/i.test(q.enunciado.trim()) ? null : q.enunciado.trim(),
        });
      }
    }
  }
  return pares;
}

/** Sorteia n pares (um por pergunta de origem, se der) e embaralha a ordem de cada dupla. */
function escolherAntesDepois(n, pares, categorias, historico, usadasAgora, rng) {
  const origens = new Set();
  const escolhidos = [];
  const livres = () => pares.filter((q) => !usadasAgora.has(q.id));
  const filtros = [
    (q) => categorias.has(q.categoria) && !historico.has(q.id) && !origens.has(q.origem),
    (q) => !historico.has(q.id) && !origens.has(q.origem),
    (q) => !origens.has(q.origem),
    () => true,
  ];
  while (escolhidos.length < n) {
    const pool = filtros.map((f) => livres().filter(f)).find((t) => t.length);
    if (!pool) break;
    const q = sortear(pool, rng);
    usadasAgora.add(q.id);
    origens.add(q.origem);
    escolhidos.push(rng() < 0.5 ? q : { ...q, opcoes: [q.opcoes[1], q.opcoes[0]], anos: [q.anos[1], q.anos[0]], correta: 1 });
  }
  return escolhidos;
}

/**
 * Na Berlinda e nas Três Pistas a configuração diz quantas vezes cada um joga: a rodada tem
 * um múltiplo do número de jogadores, para ninguém jogar (ou começar o duelo) mais que os outros.
 * Nas Três Pistas são pelo menos 4 duelos (dois jogadores com "1 por pessoa" fariam só 2).
 */
export function perguntasDaRodada(r, nJogadores = 1) {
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
          let q = rng() < 0.33 ? null : escolher('bomba', porTipo, categorias, historico, usadasAgora, rng);
          if (q) { usadasAgora.add(q.id); reservadasBomba.add(q.id); }
          else q = gerarBomba(rng);
          fila.push({ ...q });
        }
        baloes.push({ id: `balao-${idx + 1}-${b + 1}`, tipo: 'bomba', categoria: null, fila });
      }
      const dobroB = idx === config.rodadas.length - 1;
      return { tipo: r.tipo, nome: RODADAS[r.tipo].nome, dobro: dobroB, perguntas: baloes };
    }
    if (r.tipo === 'antesdepois') {
      const pares = escolherAntesDepois(n, paresAntesDepois(banco), categorias, historico, usadasAgora, rng);
      return { tipo: r.tipo, nome: RODADAS[r.tipo].nome, dobro: idx === config.rodadas.length - 1, perguntas: pares };
    }
    if (r.tipo === 'raciocinio') {
      tipos = [];
      while (tipos.length < n) tipos.push(...embaralhar(CICLO_RACIOCINIO, rng));
      tipos = tipos.slice(0, n);
    } else {
      tipos = Array(n).fill(RODADAS[r.tipo].tipos[0]);
    }
    const perguntas = [];
    for (const tipo of tipos) {
      let q = null;
      if (tipo === 'memoria' || tipo === 'conta') q = gerar(tipo, rng);
      else {
        q = escolher(tipo, porTipo, categorias, historico, usadasAgora, rng);
        if (q) usadasAgora.add(q.id);
        else if (r.tipo === 'raciocinio') q = gerar('memoria', rng);
      }
      if (q?.tipo === 'foto') perguntas.push(perguntaDeFoto(q, porTipo.get('foto'), rng));
      else if (q) perguntas.push(prepararPergunta(q, rng));
    }
    // Último de Pé: fica mais difícil a cada pergunta
    if (r.tipo === 'ultimo') perguntas.sort((a, b) => (ORDEM_DIFICULDADE[a.dificuldade] ?? 1) - (ORDEM_DIFICULDADE[b.dificuldade] ?? 1));
    // a última vale o dobro; na Aposta quem decide o valor é o jogador
    const dobro = idx === config.rodadas.length - 1 && r.tipo !== 'aposta';
    return { tipo: r.tipo, nome: RODADAS[r.tipo].nome, dobro, perguntas };
  }).filter((r) => r.perguntas.length);
  return { rodadas, usadas: [...usadasAgora].filter((id) => !reservadasBomba.has(id)) };
}

/** Pergunta de desempate: uma estimativa ainda não usada (ou uma conta difícil). */
export function perguntaDesempate(banco, historico, usadasAgora, rng) {
  const est = banco.filter((q) => q.tipo === 'estimativa' && !usadasAgora.has(q.id));
  const novas = est.filter((q) => !historico.has(q.id));
  const pool = novas.length ? novas : est;
  if (pool.length) return prepararPergunta(sortear(pool, rng), rng);
  return gerarConta('dificil', rng);
}
