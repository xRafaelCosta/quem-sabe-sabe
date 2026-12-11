// Configuração da partida: pacotes prontos e o "Personalizar" do diretor.
import { RODADAS, CATEGORIAS } from './conteudo.js';

/** Segundos para responder, por tipo de pergunta (pistas = segundos por pista). */
export const TEMPOS = {
  multipla: 20,
  logica: 30,
  ordenar: 30,
  conta: 25,
  estimativa: 25,
  memoria: 15,
  pistas: 8,
  vf: 5,
};

export const FATORES_TEMPO = { curto: 0.75, normal: 1, longo: 1.5 };

export const LIMITES_CONFIG = {
  rodadasMin: 1,
  rodadasMax: 10,
  perguntasMin: 2,
  perguntasMax: 15,
  vfMin: 5,
  vfMax: 20,
};

export const PACOTES = {
  rapida: {
    nome: 'Rápida',
    minutos: 10,
    rodadas: [
      { tipo: 'multipla', perguntas: 5 },
      { tipo: 'vf', perguntas: 8 },
      { tipo: 'pistas', perguntas: 3 },
    ],
  },
  normal: {
    nome: 'Normal',
    minutos: 20,
    rodadas: [
      { tipo: 'multipla', perguntas: 6 },
      { tipo: 'pistas', perguntas: 4 },
      { tipo: 'raciocinio', perguntas: 5 },
      { tipo: 'vf', perguntas: 10 },
      { tipo: 'multipla', perguntas: 6 },
    ],
  },
  longa: {
    nome: 'Longa',
    minutos: 40,
    rodadas: [
      { tipo: 'multipla', perguntas: 6 },
      { tipo: 'pistas', perguntas: 4 },
      { tipo: 'raciocinio', perguntas: 5 },
      { tipo: 'vf', perguntas: 10 },
      { tipo: 'multipla', perguntas: 6 },
      { tipo: 'pistas', perguntas: 4 },
      { tipo: 'raciocinio', perguntas: 5 },
      { tipo: 'multipla', perguntas: 8 },
    ],
  },
};

export function configDoPacote(pacote = 'normal') {
  const p = PACOTES[pacote] ?? PACOTES.normal;
  return {
    pacote: PACOTES[pacote] ? pacote : 'normal',
    rodadas: p.rodadas.map((r) => ({ ...r })),
    tempo: 'normal',
    categorias: Object.keys(CATEGORIAS),
  };
}

function limitar(n, min, max, padrao) {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return padrao;
  return Math.min(Math.max(v, min), max);
}

/** Aceita o que vier do celular do diretor e devolve uma configuração válida. */
export function normalizarConfig(entrada) {
  const base = configDoPacote(entrada?.pacote);
  if (!entrada || typeof entrada !== 'object') return base;
  const L = LIMITES_CONFIG;
  let rodadas = Array.isArray(entrada.rodadas) ? entrada.rodadas : base.rodadas;
  rodadas = rodadas
    .filter((r) => r && r.tipo in RODADAS)
    .slice(0, L.rodadasMax)
    .map((r) => (r.tipo === 'vf'
      ? { tipo: 'vf', perguntas: limitar(r.perguntas, L.vfMin, L.vfMax, 10) }
      : { tipo: r.tipo, perguntas: limitar(r.perguntas, L.perguntasMin, L.perguntasMax, 6) }));
  if (rodadas.length < L.rodadasMin) rodadas = base.rodadas;
  const tempo = entrada.tempo in FATORES_TEMPO ? entrada.tempo : 'normal';
  let categorias = Array.isArray(entrada.categorias)
    ? [...new Set(entrada.categorias.filter((c) => c in CATEGORIAS))]
    : base.categorias;
  if (!categorias.length) categorias = base.categorias;
  return { pacote: entrada.pacote in PACOTES ? entrada.pacote : 'personalizado', rodadas, tempo, categorias };
}

/** Milissegundos para responder esta pergunta (pistas: total das 3). */
export function tempoRespostaMs(tipo, tempo = 'normal') {
  const fator = FATORES_TEMPO[tempo] ?? 1;
  const seg = TEMPOS[tipo] ?? 20;
  if (tipo === 'vf') return seg * 1000; // relâmpago não estica
  if (tipo === 'pistas') return Math.round(seg * fator * 1000) * 3;
  return Math.round(seg * fator * 1000);
}

/** Milissegundos de cada pista na rodada Três pistas. */
export function tempoPistaMs(tempo = 'normal') {
  return Math.round(TEMPOS.pistas * (FATORES_TEMPO[tempo] ?? 1) * 1000);
}
