// Monta as rodadas da partida a partir do banco, sem repetir pergunta já usada.
import { RODADAS, DIFICULDADES } from './conteudo.js';
import { embaralhar, sortear } from './aleatorio.js';
import { gerarMemoria, gerarConta } from './gerados.js';

const SUBTIPOS_RACIOCINIO = RODADAS.raciocinio.tipos;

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

function gerar(tipo, rng) {
  const dif = sortear(DIFICULDADES, rng);
  return tipo === 'memoria' ? gerarMemoria(dif, rng) : gerarConta(dif, rng);
}

/**
 * Sorteia uma pergunta do tipo, preferindo: categorias escolhidas e não usadas
 * (nem no histórico, nem nesta partida). Afrouxa as restrições se faltar.
 */
function escolher(tipo, porTipo, categorias, historico, usadasAgora, rng) {
  const todas = porTipo.get(tipo) ?? [];
  const naoUsadaAgora = todas.filter((q) => !usadasAgora.has(q.id));
  const tentativas = [
    naoUsadaAgora.filter((q) => categorias.has(q.categoria) && !historico.has(q.id)),
    naoUsadaAgora.filter((q) => !historico.has(q.id)),
    naoUsadaAgora.filter((q) => categorias.has(q.categoria)),
    naoUsadaAgora,
  ];
  const pool = tentativas.find((t) => t.length);
  return pool ? sortear(pool, rng) : null;
}

/**
 * @returns {{ rodadas: Array<{tipo:string, nome:string, dobro:boolean, perguntas:object[]}>, usadas:string[] }}
 */
export function montarRodadas(config, banco, historico, rng) {
  const porTipo = new Map();
  for (const q of banco) {
    if (!porTipo.has(q.tipo)) porTipo.set(q.tipo, []);
    porTipo.get(q.tipo).push(q);
  }
  const categorias = new Set(config.categorias);
  const usadasAgora = new Set();
  const rodadas = config.rodadas.map((r, idx) => {
    let tipos;
    if (r.tipo === 'raciocinio') {
      tipos = [];
      while (tipos.length < r.perguntas) tipos.push(...embaralhar(SUBTIPOS_RACIOCINIO, rng));
      tipos = tipos.slice(0, r.perguntas);
    } else {
      tipos = Array(r.perguntas).fill(RODADAS[r.tipo].tipos[0]);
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
      if (q) perguntas.push(prepararPergunta(q, rng));
    }
    return { tipo: r.tipo, nome: RODADAS[r.tipo].nome, dobro: idx === config.rodadas.length - 1, perguntas };
  }).filter((r) => r.perguntas.length);
  return { rodadas, usadas: [...usadasAgora] };
}

/** Pergunta de desempate: uma estimativa ainda não usada (ou uma conta difícil). */
export function perguntaDesempate(banco, historico, usadasAgora, rng) {
  const est = banco.filter((q) => q.tipo === 'estimativa' && !usadasAgora.has(q.id));
  const novas = est.filter((q) => !historico.has(q.id));
  const pool = novas.length ? novas : est;
  if (pool.length) return prepararPergunta(sortear(pool, rng), rng);
  return gerarConta('dificil', rng);
}
