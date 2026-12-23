// A partida guardada no navegador da TV: se a página recarregar (ou a TV desligar) no meio do jogo, ela
// volta com a mesma sala e os celulares entram de novo sozinhos.
//
// `localStorage` guarda a partida; `sessionStorage` lembra que ESTA aba era a TV. Recarregou a mesma aba:
// volta direto. Abriu o site de novo (TV desligada, navegador fechado): a tela inicial oferece continuar.
const CHAVE = 'qss-partida';
const CHAVE_ABA = 'qss-tv-aba';
const VOLTA_DIRETO_MS = 30 * 60000;
const OFERECE_MS = 12 * 3600000;
/** Muda quando o jeito de guardar mudar (core/guardar.js): o que foi guardado no jeito antigo é ignorado. */
export const FORMATO = 1;

const ler = (onde, chave) => { try { return onde().getItem(chave); } catch { return null; } };
const local = () => localStorage;
const sessao = () => sessionStorage;

/** O que está guardado: {em, sala: {codigo, chave}, resumo, partida, roteiro, registro} ou null. */
export function lerGuardada(agora = Date.now()) {
  try {
    const g = JSON.parse(ler(local, CHAVE) ?? 'null');
    if (g?.formato !== FORMATO || !g.sala?.codigo || !g.partida || !(agora - g.em < OFERECE_MS)) return null;
    return g;
  } catch { return null; }
}

/** Guarda por cima da anterior. Sem espaço ou sem armazenamento, o jogo segue igual, só que sem a volta. */
export function gravarGuardada(dados, agora = Date.now()) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ formato: FORMATO, em: agora, ...dados }));
    sessionStorage.setItem(CHAVE_ABA, dados.sala.codigo);
    return true;
  } catch { return false; }
}

/** Esta aba deixa de ser a TV: recarregar cai na tela inicial (a partida continua lá para quem quiser). */
export function soltarAba() { try { sessionStorage.removeItem(CHAVE_ABA); } catch { /* sem armazenamento */ } }

/** A mesma aba recarregou há pouco: volta direto, sem passar pela tela inicial. */
export function voltaDireto(g, agora = Date.now()) {
  return Boolean(g) && ler(sessao, CHAVE_ABA) === g.sala.codigo && agora - g.em < VOLTA_DIRETO_MS;
}

/** Vale oferecer na tela inicial: só partida em andamento (no início e no pódio não há o que continuar). */
export const valeOferecer = (g) => Boolean(g) && !['lobby', 'podio'].includes(g.resumo?.fase);

const TRAVA = 'qss-tv';
let minhaVez = false;

/** Nenhuma outra aba deste navegador está com o jogo aberto na TV? */
export async function vezLivre() {
  try { return !(await navigator.locks.query()).held.some((t) => t.name === TRAVA); } catch { return true; }
}

/**
 * Só uma aba por navegador é a TV que guarda a partida: duas abas abertas não gravam uma por cima da outra
 * nem roubam a sala. Devolve true quando esta aba ficou com a vez (sem suporte no navegador: sempre true).
 */
export async function pegarVez(esperaMs) {
  if (minhaVez || !globalThis.navigator?.locks) return true;
  const ctrl = new AbortController();
  const tempo = esperaMs ? setTimeout(() => ctrl.abort(), esperaMs) : null;
  return new Promise((pronto) => {
    navigator.locks.request(TRAVA, { signal: ctrl.signal }, () => {
      clearTimeout(tempo);
      minhaVez = true;
      pronto(true);
      return new Promise(() => {}); // segura até a aba fechar ou recarregar
    }).catch(() => pronto(false));
  });
}
