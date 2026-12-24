// Mini-games relâmpago entre as rodadas (uns 20 segundos, valendo 250 para quem ganhar).
// Lógica pura: sorteio de onde entram, dados de cada jogo, validação do que o celular manda
// e quem ganhou. A fase em si ('relampago') roda na Partida; a TV só desenha e fala.
//
// Tempos de reação (Sinal Verde, Cor da Tinta) e contagens (Dedo Nervoso) são medidos no
// próprio celular e enviados prontos: a rede tem atraso. A TV só confere limites razoáveis.
import { embaralhar, sortear } from './aleatorio.js';
import {
  COR_GENIUS, NOME_COR_GENIUS, PASSO_GENIUS_MS, INICIO_GENIUS_MS, acertosGenius, toquesGeniusValidos,
} from './genius.js';

// as peças do Genius moram em genius.js (a rodada Genius usa as mesmas); daqui continuam saindo
export { COR_GENIUS, NOME_COR_GENIUS, PASSO_GENIUS_MS, INICIO_GENIUS_MS };

export const MINIS_RELAMPAGO = ['dedo', 'sinal', 'segura', 'bolinhas', 'tinta', 'genius'];

/** Chance de haver um mini-game em cada troca de rodada (no máximo um por troca). */
export const CHANCE_RELAMPAGO = 0.5;

export const INFO_RELAMPAGO = {
  dedo: { nome: 'Dedo Nervoso', icone: '👆', como: 'Toque na tela do celular o máximo de vezes que conseguir em 10 segundos!' },
  sinal: { nome: 'Sinal Verde', icone: '🚦', como: 'A tela está vermelha. Quando ficar verde, toque! Quem tocar antes queima a vez.' },
  segura: { nome: 'Segura o Tempo', icone: '⏱️', como: 'Segure o dedo na tela e solte quando achar que passou o tempo sorteado. Sem relógio!' },
  bolinhas: { nome: 'Quantas Bolinhas?', icone: '🔵', como: 'As bolinhas aparecem por 2 segundos e somem. Chute quantas eram!' },
  tinta: { nome: 'Cor da Tinta', icone: '🎨', como: 'Toque na cor da TINTA, não na que a palavra diz!' },
  genius: { nome: 'Genius Relâmpago', icone: '🧠', como: 'Memorize a sequência de cores e repita no celular. Quem for mais longe ganha!' },
};

// ------------------------------------------------------------ limites e tempos

export const MIN_REACAO_MS = 90; // menos que isso, chutou antes do sinal
/** Toque sem querer: a tela acabou de aparecer ou foi só um esbarrão. O celular ignora e deixa tentar de novo. */
export const FOLGA_SINAL_MS = 500; // Sinal Verde: o vermelho acabou de aparecer embaixo do dedo
export const MIN_SEGURA_MS = 300; // Segura o Tempo: encostou e soltou
export const MIN_TINTA_MS = 120; // Cor da Tinta: ninguém lê e escolhe tão rápido
/** Segura o Tempo: o tempo a acertar é sorteado a cada vez, em segundos inteiros. */
export const ALVOS_SEGURA_S = [3, 4, 5, 6, 7, 8, 9];
export const LIMITE_SEGURA_MS = 12000; // o celular solta sozinho aqui (dá para segurar bem mais que o maior alvo)
export const GRACA_MS = 5000; // folga para a resposta atravessar a rede depois do fim do tempo
export const TAMANHO_GENIUS = 7;

/** As cores do Cor da Tinta (nome em maiúsculas, para a palavra) e o tom que as pinta. */
export const CORES_TINTA = [
  { id: 'vermelho', nome: 'VERMELHO', css: '#e63946' },
  { id: 'azul', nome: 'AZUL', css: '#1d8cff' },
  { id: 'verde', nome: 'VERDE', css: '#22c55e' },
  { id: 'amarelo', nome: 'AMARELO', css: '#ffd60a' },
  { id: 'roxo', nome: 'ROXO', css: '#a855f7' },
  { id: 'laranja', nome: 'LARANJA', css: '#ff8c1a' },
];
export const corTinta = (id) => CORES_TINTA.find((c) => c.id === id);

// ------------------------------------------------------------ sorteio entre as rodadas

/**
 * Marca em cada rodada (menos a última) o mini-game que vem DEPOIS dela: `relampagoDepois`.
 * Nunca antes da primeira nem depois da última; só em cerca de metade das trocas; um por
 * troca; sem repetir o mesmo na partida enquanto houver outros. Desliga com `ligado === false`
 * (a mesma chave dos demais mini-games) e não existe com menos de 2 jogadores.
 */
export function sortearRelampagos(rodadas, rng, ligado = true, nJogadores = 2) {
  for (const r of rodadas) delete r.relampagoDepois;
  if (ligado === false || nJogadores < 2 || rodadas.length < 2) return [];
  const feitos = [];
  let fila = [];
  for (let i = 0; i < rodadas.length - 1; i += 1) {
    if (rng() >= CHANCE_RELAMPAGO) continue;
    if (!fila.length) {
      // acabaram os não usados: recomeça, sem repetir o último da vez
      fila = embaralhar(MINIS_RELAMPAGO.filter((m) => m !== feitos[feitos.length - 1]), rng);
    }
    const tipo = fila.shift();
    rodadas[i].relampagoDepois = tipo;
    feitos.push(tipo);
  }
  return feitos;
}

// ------------------------------------------------------------ dados de cada jogo

/** Bolinhas espalhadas sem encostar umas nas outras (coordenadas de 0 a 100). */
export function espalharBolinhas(n, rng) {
  const cores = ['#ef476f', '#ffd23f', '#06d6a0', '#1fb6ff', '#c084fc', '#ff8c1a'];
  const pontos = [];
  let folga = 11;
  while (pontos.length < n) {
    let achou = false;
    for (let tentativa = 0; tentativa < 60 && !achou; tentativa += 1) {
      const x = 6 + rng() * 88;
      const y = 8 + rng() * 84;
      if (pontos.every((p) => Math.hypot(p.x - x, p.y - y) >= folga)) {
        pontos.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, cor: cores[Math.floor(rng() * cores.length)] });
        achou = true;
      }
    }
    if (!achou) folga = Math.max(3, folga - 1); // apertado demais: aceita bolinhas mais juntas
  }
  return pontos;
}

/**
 * Sequência do Genius Relâmpago: sorteada, mas com as quatro cores pelo menos uma vez (sem isso,
 * uma cor ficava de fora em cerca de 4 de cada 10 sequências e parecia defeito).
 */
export function sequenciaGeniusRelampago(rng, tamanho = TAMANHO_GENIUS) {
  const sequencia = [];
  for (let i = 0; i < tamanho; i += 1) sequencia.push(Math.floor(rng() * 4));
  const posicoes = embaralhar(sequencia.map((_, i) => i), rng);
  for (let cor = 0; cor < 4; cor += 1) {
    if (sequencia.includes(cor)) continue;
    // põe a cor que faltou no lugar de uma que se repete (nunca tira a única de outra cor)
    const pos = posicoes.find((i) => sequencia.filter((c) => c === sequencia[i]).length > 1);
    sequencia[pos] = cor;
  }
  return sequencia;
}

/** O que é sorteado no começo do mini-game (vai para a TV e, o que couber, para os celulares). */
export function criarRelampago(tipo, rng) {
  switch (tipo) {
    case 'dedo': return { jogarMs: 10000 };
    case 'sinal': return { esperaMin: 2000, esperaMax: 5500, janelaMs: 4000 };
    case 'segura': return { alvoMs: 1000 * sortear(ALVOS_SEGURA_S, rng), jogarMs: 15000, limiteMs: LIMITE_SEGURA_MS };
    case 'bolinhas': {
      const n = 12 + Math.floor(rng() * 29); // 12 a 40
      return { n, pontos: espalharBolinhas(n, rng), mostrarMs: 2000, jogarMs: 9000 };
    }
    case 'tinta': {
      const palavra = sortear(CORES_TINTA, rng).id;
      const tinta = sortear(CORES_TINTA.filter((c) => c.id !== palavra), rng).id;
      const outras = embaralhar(CORES_TINTA.filter((c) => c.id !== palavra && c.id !== tinta), rng).slice(0, 2).map((c) => c.id);
      // a cor que a palavra diz está entre as opções (é a isca)
      return { palavra, tinta, opcoes: embaralhar([palavra, tinta, ...outras], rng), jogarMs: 7000 };
    }
    case 'genius': {
      const sequencia = sequenciaGeniusRelampago(rng);
      return { sequencia, passoMs: PASSO_GENIUS_MS, mostrarMs: INICIO_GENIUS_MS + TAMANHO_GENIUS * PASSO_GENIUS_MS + 300, jogarMs: 14000 };
    }
    default: return {};
  }
}

/** "7 segundos" (ou "1 segundo"): o tempo sorteado do Segura o Tempo, para falar e escrever. */
export const textoSegundos = (ms) => { const n = Math.round(ms / 1000); return `${n} segundo${n === 1 ? '' : 's'}`; };

/** A explicação do mini-game; no Segura o Tempo ela já diz quanto tempo saiu no sorteio. */
export function comoRelampago(tipo, dados) {
  if (tipo === 'segura' && dados?.alvoMs) return `Segure o dedo na tela e solte quando passarem ${textoSegundos(dados.alvoMs)}. Sem relógio!`;
  return INFO_RELAMPAGO[tipo]?.como ?? '';
}

/** O mini-game tem uma fase em que a TV mostra algo antes de abrir as respostas? */
export const temFaseMostrar = (tipo) => tipo === 'bolinhas' || tipo === 'genius';

// ------------------------------------------------------------ o que o celular manda

const inteiro = (x) => (typeof x === 'number' || (typeof x === 'string' && x.trim() !== '')) && Number.isInteger(Number(x));

/**
 * Confere o que o celular mandou e devolve o resultado normalizado (ou null se não vale).
 * `decorridoMs`: quanto tempo a TV já deixou a fase aberta (nenhuma medida do celular pode
 * passar disso, a menos de uma folga).
 */
export function validarResultado(tipo, dados, bruto, decorridoMs = Infinity) {
  if (!bruto || typeof bruto !== 'object') return null;
  const folga = 400;
  // o celular avisa que o tempo acabou sem jogada: a TV fecha na hora, sem esperar a folga da rede
  if (bruto.semResposta === true && ['sinal', 'segura', 'bolinhas', 'tinta'].includes(tipo)) return { semResposta: true };
  switch (tipo) {
    case 'dedo': {
      if (!inteiro(bruto.toques)) return null;
      const n = Number(bruto.toques);
      return n >= 0 ? { toques: n } : null;
    }
    case 'sinal': {
      if (bruto.queimou) return { queimou: true };
      if (!inteiro(bruto.ms)) return null;
      const ms = Number(bruto.ms);
      if (ms < 0 || ms > dados.janelaMs + 1000 || ms > decorridoMs + folga) return null;
      return ms < MIN_REACAO_MS ? { queimou: true } : { ms };
    }
    case 'segura': {
      if (!inteiro(bruto.ms)) return null;
      const ms = Number(bruto.ms);
      return ms >= MIN_SEGURA_MS && ms <= dados.jogarMs && ms <= decorridoMs + folga ? { ms } : null;
    }
    case 'bolinhas': {
      if (!inteiro(bruto.palpite)) return null;
      const n = Number(bruto.palpite);
      return n >= 0 && n <= 200 ? { palpite: n } : null;
    }
    case 'tinta': {
      if (!inteiro(bruto.opcao) || !inteiro(bruto.ms)) return null;
      const opcao = Number(bruto.opcao);
      const ms = Number(bruto.ms);
      if (opcao < 0 || opcao >= dados.opcoes.length) return null;
      if (ms < MIN_TINTA_MS || ms > dados.jogarMs + 1000 || ms > decorridoMs + folga) return null;
      return { opcao, ms, acertou: dados.opcoes[opcao] === dados.tinta };
    }
    case 'genius': {
      const toques = toquesGeniusValidos(bruto.toques, dados.sequencia.length + 2);
      return toques ? { acertos: acertosGenius(dados.sequencia, toques) } : null;
    }
    default: return null;
  }
}

// ------------------------------------------------------------ quem ganhou

const seg = (ms) => `${(ms / 1000).toFixed(2).replace('.', ',')} s`;

/**
 * Quem ganhou e a classificação. Empate: todos os empatados ganham.
 * @returns {{ ids: string[], ordem: Array<{id:string, rotulo:string, fora:boolean, lugar:number|null}> }}
 *   `lugar`: 1 para quem ganhou (empatados têm o mesmo); null para quem ficou de fora
 */
export function resolverRelampago(tipo, dados, resultados, ids = Object.keys(resultados)) {
  // cada um vira { chave: número, menor é melhor } ou "fora" (queimou, errou, não respondeu)
  const avaliar = (id) => {
    const r = resultados[id];
    if (!r) return { fora: true, rotulo: 'não jogou' };
    if (r.semResposta) return { fora: true, rotulo: 'não jogou a tempo' };
    switch (tipo) {
      case 'dedo': return { chave: -r.toques, fora: r.toques < 1, rotulo: `${r.toques} toque${r.toques === 1 ? '' : 's'}` };
      case 'sinal': return r.queimou ? { fora: true, rotulo: 'queimou a largada' } : { chave: r.ms, rotulo: seg(r.ms) };
      case 'segura': return { chave: Math.abs(r.ms - dados.alvoMs), rotulo: `${seg(r.ms)} (${r.ms >= dados.alvoMs ? '+' : '−'}${(Math.abs(r.ms - dados.alvoMs) / 1000).toFixed(2).replace('.', ',')})` };
      case 'bolinhas': return { chave: Math.abs(r.palpite - dados.n), rotulo: `${r.palpite} (${r.palpite === dados.n ? 'exato!' : `errou por ${Math.abs(r.palpite - dados.n)}`})` };
      case 'tinta': return r.acertou ? { chave: r.ms, rotulo: seg(r.ms) } : { fora: true, rotulo: 'errou a cor' };
      case 'genius': return { chave: -r.acertos, fora: r.acertos < 1, rotulo: `${r.acertos} de ${dados.sequencia.length}` };
      default: return { fora: true, rotulo: '' };
    }
  };
  const itens = ids.map((id) => ({ id, ...avaliar(id) }));
  const dentro = itens.filter((x) => !x.fora).sort((a, b) => a.chave - b.chave);
  const fora = itens.filter((x) => x.fora);
  const melhor = dentro[0]?.chave;
  return {
    ids: dentro.filter((x) => x.chave === melhor).map((x) => x.id),
    ordem: [...dentro, ...fora].map((x) => ({
      id: x.id, rotulo: x.rotulo, fora: Boolean(x.fora), lugar: x.fora ? null : dentro.findIndex((y) => y.chave === x.chave) + 1,
    })),
  };
}
