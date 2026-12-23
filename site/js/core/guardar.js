// Guarda a partida inteira em texto e a traz de volta: é o que deixa o jogo continuar quando a página
// da TV é recarregada (ou a TV desliga) no meio. Puro: quem guarda o texto e onde é tv/guardada.js.
//
// Diferente do espelho (comum/espelho.js), aqui vai tudo, até os segredos, e o mesmo objeto usado em
// dois lugares volta como um só: a partida mexe em listas que aparecem em mais de um campo.
import { Partida } from './partida.js';

// o banco vem do site, o sorteio é do navegador e o histórico tem o lugar dele
const FORA = new Set(['banco', 'rng', 'historico', 'avisosSala']);

/** Objetos, listas, Map e Set viram uma lista de nós que apontam uns para os outros pelo número. */
export function achatar(raiz) {
  const nos = [];
  const numero = new Map();
  const valor = (x) => {
    if (typeof x === 'number' && !Number.isFinite(x)) return { n: String(x) };
    if (x === null || typeof x !== 'object') return x;
    if (!numero.has(x)) {
      const i = nos.length;
      numero.set(x, i);
      nos.push(null); // guarda o lugar antes de descer: um objeto pode apontar para si mesmo
      if (Array.isArray(x)) nos[i] = { l: x.map(valor) };
      else if (x instanceof Map) nos[i] = { m: [...x].map(([k, v]) => [valor(k), valor(v)]) };
      else if (x instanceof Set) nos[i] = { s: [...x].map(valor) };
      else nos[i] = { o: Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined && typeof v !== 'function').map(([k, v]) => [k, valor(v)])) };
    }
    return { r: numero.get(x) };
  };
  return { raiz: valor(raiz), nos };
}

export function desachatar({ raiz, nos }) {
  const prontos = nos.map((n) => (n.l ? [] : n.m ? new Map() : n.s ? new Set() : {}));
  const valor = (x) => {
    if (x === null || typeof x !== 'object') return x;
    return 'r' in x ? prontos[x.r] : Number(x.n);
  };
  nos.forEach((n, i) => {
    const alvo = prontos[i];
    if (n.l) for (const x of n.l) alvo.push(valor(x));
    else if (n.m) for (const [k, v] of n.m) alvo.set(valor(k), valor(v));
    else if (n.s) for (const x of n.s) alvo.add(valor(x));
    else for (const [k, v] of Object.entries(n.o)) alvo[k] = valor(v);
  });
  return valor(raiz);
}

/** A partida em objeto simples, pronto para o JSON. */
export function guardarPartida(p) {
  return achatar(Object.fromEntries(Object.entries(p).filter(([k]) => !FORA.has(k))));
}

/**
 * Refaz a partida guardada em `em` (ms). Ninguém está conectado ainda: ela volta parada, esperando os
 * celulares (`Partida.prepararVolta`). Lança erro se o que foi guardado não for uma partida.
 */
export function restaurarPartida(dados, { banco, historico, rng, em, agora }) {
  const campos = desachatar(dados);
  if (!(campos.jogadores instanceof Map) || !Array.isArray(campos.ordem) || typeof campos.fase !== 'string') throw new Error('partida guardada inválida');
  const p = Object.assign(new Partida({ banco, historico, rng }), campos);
  p.prepararVolta(em, agora);
  return p;
}
