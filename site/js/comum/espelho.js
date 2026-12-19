// Espelho da TV para quem joga no computador: a TV manda o estado da partida e da cena
// (Map e Set viram objetos marcados para atravessar o JSON) e o computador desenha a
// mesma tela da TV.

/** Map → {__m: [...]}, Set → {__s: [...]}, recursivo; funções e undefined somem. */
export function empacotar(x) {
  if (x instanceof Map) return { __m: [...x].map(([k, v]) => [empacotar(k), empacotar(v)]) };
  if (x instanceof Set) return { __s: [...x].map(empacotar) };
  if (Array.isArray(x)) return x.map(empacotar);
  if (x && typeof x === 'object') {
    const o = {};
    for (const [k, v] of Object.entries(x)) if (typeof v !== 'function' && v !== undefined) o[k] = empacotar(v);
    return o;
  }
  return x;
}

export function desempacotar(x) {
  if (Array.isArray(x)) return x.map(desempacotar);
  if (x && typeof x === 'object') {
    if (Array.isArray(x.__m) && Object.keys(x).length === 1) return new Map(x.__m.map(([k, v]) => [desempacotar(k), desempacotar(v)]));
    if (Array.isArray(x.__s) && Object.keys(x).length === 1) return new Set(x.__s.map(desempacotar));
    const o = {};
    for (const [k, v] of Object.entries(x)) o[k] = desempacotar(v);
    return o;
  }
  return x;
}

// o que não vai: o banco inteiro, o histórico e as perguntas das próximas rodadas
const FORA = new Set(['banco', 'rng', 'historico', 'usadas', 'rodadas']);

/** O estado da partida que a tela da TV usa, sem o banco nem as perguntas que ainda vão sair. */
export function retratoPartida(p) {
  const o = {};
  for (const [k, v] of Object.entries(p)) if (!FORA.has(k)) o[k] = v;
  // das rodadas, só o que a tela mostra (nome, tipo, dobro e quantas perguntas)
  o.rodadas = p.rodadas.map((r) => ({ tipo: r.tipo, nome: r.nome, dobro: r.dobro, perguntas: r.perguntas.map(() => 0) }));
  // Code BOOM: os códigos e os chutes da vez são segredo (só vão os que já caíram, ou no fim)
  if (p.boom) {
    const b = p.boom;
    const aberto = (id) => p.fase === 'boomFinal' || b.destruidos.some((d) => d.id === id);
    o.boom = {
      ...b,
      codigos: Object.fromEntries(Object.entries(b.codigos).map(([id, c]) => [id, aberto(id) ? c : true])),
      atuais: Object.fromEntries(Object.keys(b.atuais).map((id) => [id, true])),
    };
  }
  return empacotar(o);
}
