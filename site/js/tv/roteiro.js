// Roteiro da TV: o que acontece em cada fase (falas, efeitos, esperas) e quando
// o motor avança. Cada fase roda uma vez; se a fase muda por fora (diretor pulou,
// todos responderam), o roteiro anterior é cancelado. Pausa congela as esperas.
import * as som from './som.js';
import { fala, comentarioResultado } from './falas.js';
import { temAudio, chaveAudio, textoLeitura, textoPista, textoRevelacao } from '../core/leitura.js';

const PASSO = 100;

class Cancelado extends Error {}

export function criarRoteiro({ partida, aoCena, aoPodio }) {
  const cena = { bolha: null, detalhe: false, memoria: 'antes', animarRanking: false, humor: 'feliz', falando: false };
  let token = 0;
  let chave = '';
  let ultimoLider = null;

  const mudarCena = (m) => { Object.assign(cena, m); aoCena(); };
  const vivo = (t) => { if (t !== token) throw new Cancelado(); };
  const dormir = (ms) => new Promise((r) => { setTimeout(r, ms); });

  async function esperar(t, ms) {
    let restante = ms;
    let antes = performance.now();
    vivo(t);
    while (restante > 0) {
      await dormir(Math.min(PASSO, restante));
      vivo(t);
      const agora = performance.now();
      if (!partida.pausa) restante -= agora - antes;
      antes = agora;
    }
  }

  const estimativa = (texto) => Math.min(8000, Math.max(1800, texto.length * 55));

  /** Fala com a voz gravada; sem gravação, espera o tempo de leitura. */
  async function falar(t, f, { semVozMs } = {}) {
    if (!f) return;
    if (f.bolha) mudarCena({ bolha: f.texto });
    const v = som.voz(f.chave);
    const mexe = Boolean(f.bolha || v);
    if (mexe) mudarCena({ falando: true });
    try {
      await tocar(t, f, v, semVozMs);
    } finally {
      if (mexe) mudarCena({ falando: false });
    }
    if (f.bolha && cena.bolha === f.texto) mudarCena({ bolha: null });
  }

  async function tocar(t, f, v, semVozMs) {
    if (!v) {
      await esperar(t, semVozMs ?? estimativa(f.texto));
    } else {
      let acabou = false;
      v.fim.then(() => { acabou = true; });
      let pausada = false;
      try {
        while (!acabou) {
          await dormir(PASSO);
          vivo(t);
          if (partida.pausa && !pausada) { v.pausar(); pausada = true; }
          if (!partida.pausa && pausada) { v.continuar(); pausada = false; }
        }
      } catch (e) {
        v.parar();
        throw e;
      }
    }
  }

  /** Cara do Zé depois de revelar a resposta. */
  function humorDoResultado(acertos, total) {
    if (total === 0 || acertos === 0) return 'decepcionado';
    if (acertos === total) return 'comemorando';
    if (acertos === 1 && total > 2) return 'surpresa';
    if (acertos <= total / 3) return 'zoando';
    return 'feliz';
  }

  function trecho(q, parte, texto) {
    return { chave: temAudio(q) ? chaveAudio(q, parte) : '-', texto, bolha: false };
  }

  const ROTEIROS = {
    async lobby(t) {
      ultimoLider = null;
      som.musica('lobby');
      mudarCena({ bolha: null, detalhe: false, humor: 'feliz' });
      await esperar(t, 1200);
      await falar(t, fala('boasVindas'));
    },

    async aberturaRodada(t) {
      som.musica(null);
      som.efeito('rodada');
      mudarCena({ bolha: null, animarRanking: false, humor: partida.rodadaIdx === 0 ? 'comemorando' : 'feliz' });
      await esperar(t, 900);
      if (partida.rodadaIdx === 0) await falar(t, fala('inicio'));
      mudarCena({ humor: 'feliz' });
      await falar(t, fala(partida.rodada.tipo));
      if (partida.rodada.dobro && partida.rodadas.length > 1) {
        mudarCena({ humor: 'piscando' });
        await falar(t, fala('dobro'));
      }
      await esperar(t, 600);
      partida.avancar();
    },

    async lendo(t) {
      const q = partida.pergunta;
      som.musica(null);
      mudarCena({ bolha: null, detalhe: false, memoria: 'antes', humor: partida.desempate ? 'suspense' : 'feliz' });
      if (partida.desempate) {
        som.efeito('rodada');
        await falar(t, fala('desempate'));
      } else {
        som.efeito('whoosh');
        await esperar(t, 500);
      }
      if (q.tipo === 'memoria') {
        mudarCena({ humor: 'suspense' });
        await falar(t, fala('memorize'));
        mudarCena({ memoria: 'mostrando' });
        await esperar(t, q.exibirMs);
        som.efeito('whoosh');
        mudarCena({ memoria: 'depois', humor: 'feliz' });
      }
      const texto = textoLeitura(q);
      await falar(t, trecho(q, '', texto), { semVozMs: Math.min(7000, Math.max(2500, texto.length * 40)) });
      partida.abrirRespostas(Date.now());
    },

    async respondendo(t) {
      const q = partida.pergunta;
      som.musica(q.tipo === 'vf' ? null : 'pensando');
      mudarCena({ humor: 'suspense' });
      let pista = -1;
      let tic = null;
      let respostas = partida.respostas.size;
      for (;;) {
        if (q.tipo === 'pistas' && partida.pistaIdx !== pista) {
          pista = partida.pistaIdx;
          if (pista > 0) som.efeito('pista');
          falar(t, trecho(q, `p${pista + 1}`, textoPista(q, pista)), { semVozMs: 0 }).catch(() => {});
        }
        if (partida.respostas.size !== respostas) {
          respostas = partida.respostas.size;
          som.efeito('resposta');
        }
        const resta = Math.ceil((partida.prazo - Date.now()) / 1000);
        if (!partida.pausa && resta >= 1 && resta <= 5 && resta !== tic && q.tipo !== 'vf') {
          tic = resta;
          som.efeito('tic');
        }
        await esperar(t, PASSO);
      }
    },

    async revelando(t) {
      const q = partida.pergunta;
      const r = partida.resultado;
      const relampago = q.tipo === 'vf';
      som.musica(null);
      mudarCena({ detalhe: false, humor: 'suspense' });
      if (relampago) {
        await esperar(t, 300);
      } else {
        som.efeito('tempo');
        await esperar(t, 600);
        som.efeito('revela');
        await esperar(t, 1300);
      }
      const acertos = Object.values(r.porJogador).filter((x) => x.acertou).length;
      const total = partida.desempate ? Object.keys(r.porJogador).length : partida.participantes().length;
      mudarCena({ detalhe: true, humor: partida.desempate ? 'surpresa' : humorDoResultado(acertos, total) });
      som.efeito(acertos ? 'acerto' : 'erro');

      if (partida.desempate) {
        await falar(t, trecho(q, 'r', textoRevelacao(q)), { semVozMs: 2000 });
        await esperar(t, 3500);
        partida.avancar();
        return;
      }

      let comentario = null;
      if (relampago) {
        if (!q.verdadeiro) {
          await falar(t, trecho(q, 'r', textoRevelacao(q)), { semVozMs: Math.min(4500, 1200 + (q.explicacao?.length ?? 0) * 30) });
        }
        if (Object.values(r.porJogador).some((x) => x.sequencia === 3)) comentario = fala('sequenciaVF');
      } else {
        await falar(t, trecho(q, 'r', textoRevelacao(q)), { semVozMs: 1200 });
        if (q.tipo === 'estimativa') comentario = fala('maisPerto');
        else {
          comentario = comentarioResultado(r, partida.participantes().length);
          const marcante = acertos === 0 || acertos === partida.participantes().length || acertos === 1;
          if (!marcante && Math.random() < 0.5) comentario = null;
        }
      }
      if (comentario) await falar(t, comentario);
      const extra = !relampago && (q.curiosidade || q.explicacao);
      await esperar(t, extra ? Math.min(7000, Math.max(2500, extra.length * 45)) : (relampago ? 900 : 1500));
      partida.avancar();
    },

    async ranking(t) {
      som.efeito('placar');
      mudarCena({ animarRanking: false, humor: 'feliz' });
      await esperar(t, 400);
      mudarCena({ animarRanking: true });
      const rk = partida.ranking();
      let comentario = null;
      if (rk.length > 1 && rk[0].pontos === rk[1].pontos && rk[0].pontos > 0) {
        comentario = fala('empateTopo');
        mudarCena({ humor: 'suspense' });
      } else if (ultimoLider && rk[0] && rk[0].id !== ultimoLider) {
        comentario = fala('liderMudou');
        mudarCena({ humor: 'surpresa' });
      } else if (Math.random() < 0.3) comentario = fala('placar');
      ultimoLider = rk[0]?.id ?? null;
      await esperar(t, 1100);
      if (comentario) await falar(t, comentario);
      await esperar(t, 2600);
      partida.avancar();
    },

    async fimRodada(t) {
      som.efeito('rodada');
      mudarCena({ animarRanking: false, humor: 'piscando' });
      await esperar(t, 400);
      mudarCena({ animarRanking: true });
      ultimoLider = partida.ranking()[0]?.id ?? null;
      await falar(t, fala('fimRodada'));
      await esperar(t, 4500);
      partida.avancar();
    },

    async podio(t) {
      som.musica('podio');
      som.efeito('vitoria');
      mudarCena({ bolha: null, humor: 'comemorando' });
      aoPodio();
      await esperar(t, 2500);
      await falar(t, fala('podio'));
      mudarCena({ humor: 'piscando' });
    },
  };

  /** Chamar a cada ~100 ms: dispara o roteiro quando a fase muda. */
  function verificar() {
    const c = `${partida.fase}|${partida.rodadaIdx}|${partida.numeroPergunta}`;
    if (c === chave) return;
    chave = c;
    token += 1;
    const t = token;
    const roteiro = ROTEIROS[partida.fase];
    if (roteiro) roteiro(t).catch((e) => { if (!(e instanceof Cancelado)) console.error(e); });
  }

  return { cena, verificar };
}
