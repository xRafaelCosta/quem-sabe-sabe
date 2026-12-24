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
const FORA = new Set(['banco', 'rng', 'historico', 'usadas', 'rodadas', 'avisosSala']);

/** O estado da partida que a tela da TV usa, sem o banco nem as perguntas que ainda vão sair. */
export function retratoPartida(p) {
  const o = {};
  for (const [k, v] of Object.entries(p)) if (!FORA.has(k)) o[k] = v;
  // das rodadas, só o que a tela mostra (nome, tipo, dobro e quantas perguntas)
  o.rodadas = p.rodadas.map((r) => ({ tipo: r.tipo, nome: r.nome, dobro: r.dobro, perguntas: r.perguntas.map(() => 0) }));
  // mini-game relâmpago: o momento do verde e a contagem das bolinhas só saem no fim
  if (p.relampago) {
    const rl = p.relampago;
    const dados = { ...rl.dados };
    if (rl.etapa !== 'resultado') delete dados.n;
    if (rl.etapa !== 'mostrando' && rl.etapa !== 'resultado') delete dados.pontos;
    o.relampago = { ...rl, dados, segredo: {} };
  }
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
  // Jogo do Impostor: quem é o impostor, a palavra, o tema e o voto de cada um são segredo até a
  // revelação (o computador não pode saber mais do que a TV deixa ver)
  if (p.impostor) {
    const { impostor, tema, palavra, usados, recusadas, votos, ladoAnterior, ...publico } = p.impostor; // eslint-disable-line no-unused-vars
    const aberto = p.impostor.revelado;
    o.impostor = {
      ...publico,
      usados: [],
      recusadas: [],
      votos: Object.fromEntries(Object.keys(votos).map((id) => [id, true])),
      ...(aberto ? { impostor, tema, palavra } : {}),
      // em equipes, na hora do voto todos já sabem de que equipe ele é (e só isso)
      ...(p.equipes && ['impostorVotando', 'impostorResultado'].includes(p.fase) ? { lado: p.ladoDoImpostor() } : {}),
    };
    if (p.resultado?.impostor && !aberto) {
      const r = p.resultado.impostor;
      o.resultado = {
        porJogador: {},
        impostor: { jogo: r.jogo, totalJogos: r.totalJogos, fim: r.fim, mult: r.mult, contagem: r.contagem, votos: { ...r.votos } },
      };
    }
  }
  // Presente de Grego: o que tem dentro só vai para o computador depois que o presente abre
  if (p.grego && !p.grego.revelado) o.grego = { ...p.grego, bomba: null };
  // Quem Escreveu?: as respostas de cada um e o autor da resposta da vez são segredo até a revelação
  // (o texto de cada resposta só vai para o computador quando a votação chega nela)
  if (p.qe) {
    const { respostas, autores, votos, todosVotos, recusadas, itens, ...publico } = p.qe; // eslint-disable-line no-unused-vars
    const aberto = p.qe.revelado;
    const mostrar = ['qeVotando', 'qeRevelando'].includes(p.fase);
    o.qe = {
      ...publico,
      recusadas: [],
      respostas: Object.fromEntries(Object.keys(respostas).map((id) => [id, true])),
      votos: Object.fromEntries(Object.keys(votos).map((id) => [id, true])),
      // na votação só vão as respostas até a da vez; na revelação a votação já acabou e todas já apareceram
      itens: mostrar ? itens.map((it, k) => (p.fase === 'qeRevelando' || k <= p.qe.item ? { texto: it.texto } : { texto: '' })) : [],
      // só os autores já revelados vão; a votação inteira (e a vez da revelação) fica sem autor
      autores: p.fase !== 'qeRevelando' ? [] : autores.slice(0, p.qe.item + 1).map((a, k) => (k < p.qe.item || aberto ? a : null)),
      // em equipes todos sabem de que equipe é a resposta da vez
      ...(p.equipes && mostrar ? { lado: p.ladoDoAutor() } : {}),
    };
    if (p.resultado?.qe && !aberto) {
      const r = p.resultado.qe;
      o.resultado = {
        porJogador: {},
        qe: { jogo: r.jogo, totalJogos: r.totalJogos, item: r.item, totalItens: r.totalItens, ultimoItem: r.ultimoItem, fim: r.fim, mult: r.mult, texto: r.texto },
      };
    }
  }
  // Cassino: a decisão de cada um no passo aberto é segredo (só vai quem já decidiu) e, antes de a
  // pergunta ser aberta, as alternativas e a resposta certa também (a TV só mostra tema e enunciado)
  if (p.cassino) {
    const { pendentes, ...publico } = p.cassino;
    o.cassino = { ...publico, pendentes: Object.fromEntries(Object.keys(pendentes).map((id) => [id, true])) };
    if (['cassinoMinima', 'cassinoIr', 'cassinoAposta', 'cassinoPaga'].includes(p.fase) && p.pergunta) {
      const { alternativas, correta, explicacao, curiosidade, ...resto } = p.pergunta; // eslint-disable-line no-unused-vars
      o.pergunta = { ...resto, alternativas: [] };
    }
  }
  return empacotar(o);
}
