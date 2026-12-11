// O que cada celular precisa mostrar. A TV manda isto a cada mudança; o celular
// só desenha. Nunca inclui a resposta certa antes da revelação.
import { textoResposta } from './leitura.js';

function controles(p, id, agora) {
  const q = p.pergunta;
  const c = {
    n: p.numeroPergunta,
    tipo: q.tipo,
    participa: p.participantes().includes(id),
    respondi: p.respostas.has(id),
    restanteMs: p.prazo != null ? Math.max(0, p.prazo - agora) : null,
  };
  if (q.tipo === 'ordenar') c.itens = q.exibicao.map((i) => q.itens[i]);
  if (q.tipo === 'pistas') c.pistaIdx = p.pistaIdx;
  if (q.tipo === 'conta' || q.tipo === 'estimativa') c.unidade = q.unidade ?? '';
  return c;
}

export function vistaCelular(p, id, agora = 0) {
  const j = p.jogador(id);
  if (!j) return { fase: 'fora', v: p.versao };
  const rank = p.ranking();
  const v = {
    v: p.versao,
    fase: p.fase,
    pausado: Boolean(p.pausa),
    souDiretor: p.diretor === id,
    eu: {
      nome: j.nome,
      personagem: j.personagem,
      pontos: j.pontos,
      posicao: rank.findIndex((x) => x.id === id) + 1,
      total: rank.length,
      ativo: j.ativo,
    },
  };
  if (p.fase === 'lobby') {
    v.lobby = {
      jogadores: p.ordem.map((x) => ({ nome: p.jogador(x).nome, personagem: p.jogador(x).personagem })),
      config: p.config,
    };
  }
  if (p.fase === 'lobby' || !j.personagem) v.livres = p.personagensLivres(id);
  if (p.rodada && p.fase !== 'lobby') {
    v.rodada = {
      nome: p.rodada.nome,
      tipo: p.rodada.tipo,
      idx: p.rodadaIdx,
      pergunta: p.perguntaIdx + 1,
      perguntas: p.rodada.perguntas.length,
      total: p.rodadas.length,
      dobro: p.rodada.dobro,
    };
  }
  if (p.desempate) v.desempate = { participo: p.desempate.ids.includes(id) };
  if (p.pergunta && ['lendo', 'respondendo', 'revelando'].includes(p.fase)) v.pergunta = controles(p, id, agora);
  if (p.fase === 'revelando' && p.resultado) {
    v.resultado = { ...(p.resultado.porJogador[id] ?? { respondeu: false, acertou: false, pontos: 0 }), certo: textoResposta(p.pergunta) };
  }
  if (p.fase === 'podio') v.podio = rank.slice(0, 3).map((x) => ({ nome: x.nome, personagem: x.personagem, pontos: x.pontos }));
  return v;
}

