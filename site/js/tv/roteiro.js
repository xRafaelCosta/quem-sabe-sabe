// Roteiro da TV: o que acontece em cada fase (falas, efeitos, vinhetas, câmera, esperas)
// e quando o motor avança. Cada fase roda uma vez; se a fase muda por fora (diretor pulou,
// todos responderam), o roteiro anterior é cancelado. Pausa congela as esperas.
//
// Vinheta: faixas nas cores do quadro varrem a tela. O roteiro "cobre" a tela, troca a
// fase por baixo e a fase nova "descobre". Tipo 'quadro' abre um quadro novo (rodada,
// desempate, pódio); tipo 'corte' é a passagem rápida entre telas do mesmo quadro.
import * as som from './som.js';
import { fala as falaDoGrupo, FALAS_EM_EQUIPES, comentarioResultado, falaDicaEmoji } from './falas.js';
import { temAudio, chaveAudio, textoLeitura, textoPista, textoRevelacao, textoRevelacaoPensou, formatarNumero } from '../core/leitura.js';
import { PONTOS } from '../core/pontuacao.js';
import { passoGenius } from '../core/genius.js';
import { timeNaFrente } from '../core/times.js';
import { equipeNaFrente } from '../core/equipes.js';
import { FATORES_TEMPO, TEMPO_CEGAS, TEMPO_IMAGEM } from '../core/config.js';
import { CATEGORIAS } from '../core/conteudo.js';
import { ESCALA_LOCAL } from '../core/mapa.js';
import { QUADROS, quadroDaTela, quadroDepoisDoFimRodada } from '../comum/quadros.js';

const PASSO = 100;
const VINHETA = {
  quadro: { entra: 700, fica: 250 },
  corte: { entra: 430, fica: 60 },
};
const SAIDA_VINHETA = 700;
/** A fala que explica cada mini-game relâmpago entre as rodadas. */
const FALA_RELAMPAGO = {
  dedo: 'relampagoDedo', sinal: 'relampagoSinal', segura: 'relampagoSegura',
  bolinhas: 'relampagoBolinhas', tinta: 'relampagoTinta', genius: 'relampagoGenius',
};
/** V ou F e Antes ou Depois: perguntas relâmpago que emendam uma na outra. */
const relampago = (q) => q?.tipo === 'vf' || q?.tipo === 'antesdepois';

/** Quanto a voz pode ficar parada no mesmo ponto antes de o roteiro seguir sem ela. */
const VOZ_PARADA_MS = 4000;

class Cancelado extends Error {}

export function criarRoteiro({ partida, aoCena, aoPodio }) {
  const cena = {
    bolha: null,
    detalhe: false,
    memoria: 'antes',
    animarRanking: false,
    humor: 'feliz',
    falando: false,
    vinheta: { estado: 'fora', tipo: 'corte', quadro: 'lobby' },
    flash: 0,
    podioPasso: 0,
    // palco: quem usa a coroa, a coroa voando, a sequência de acertos de cada um e o close
    lider: null,
    coroaVoo: null,
    sequencias: new Map(),
    apagados: null,
    destaque: null,
    avisoSala: null, // quem acabou de sair da partida ou de voltar
  };
  // sequência de acertos já mostrada (para saber quando acende e quando apaga o fogo)
  const seqAntes = new Map();
  let token = 0;
  let chave = '';
  let ultimoLider = null;
  let timerVinheta = null;
  let trocando = false;

  /** A fala do grupo; no modo Equipes, a versão que fala das equipes (quando existe). */
  const fala = (grupo) => falaDoGrupo((partida.equipes && FALAS_EM_EQUIPES[grupo]) || grupo);
  /** Em equipes, a fala que diz a cor da equipe de `id` (o nome livre dela não tem voz gravada). */
  const falaDaEquipe = (grupo, id, noIndividual = grupo) => fala(partida.equipes ? grupo + (partida.ladoDe(id) === 0 ? 'Azul' : 'Laranja') : noIndividual);

  const mudarCena = (m) => { Object.assign(cena, m); aoCena(); };
  const vivo = (t) => { if (t !== token) throw new Cancelado(); };
  const dormir = (ms) => new Promise((r) => { setTimeout(r, ms); });

  /** Fala do Zé que anuncia o mini-game da pergunta (antes de ler). */
  function avisoMini(q) {
    if (q.primeiroLeva) return q.tipo === 'emoji' ? 'miniEmoji' : 'primeiroLeva';
    if (q.ouro && q.tipo === 'vf') return 'miniOuro';
    const AVISOS = {
      sumindo: 'miniSumindo', relampago: 'miniRelampago', cegas: 'miniCegas', equipes: 'miniEquipes',
      derruba: 'miniDerruba', escudo: 'miniEscudo', dueloSurpresa: 'miniDuelo',
    };
    return partida.desempate ? null : AVISOS[partida.mini?.tipo] ?? null;
  }

  /** Espera a condição, com o tique-taque nos últimos 5 segundos do prazo. */
  async function contarAte(t, pronto) {
    let tic = null;
    while (!pronto()) {
      const resta = partida.prazo ? Math.ceil((partida.prazo - Date.now()) / 1000) : null;
      if (!partida.pausa && resta != null && resta >= 1 && resta <= 5 && resta !== tic) {
        tic = resta;
        som.efeito('tic');
      }
      await esperar(t, PASSO);
    }
  }

  /** Times ou equipes sorteados na tela: tempo de se achar e, para quem dirige, de sortear de novo. */
  async function sorteioNaTela(t, numero, falas) {
    let sorteio = 0;
    let restante = 0;
    while (sorteio !== numero() || restante > 0) {
      if (sorteio !== numero()) {
        if (sorteio) { som.efeito('whoosh'); mudarCena({ humor: 'surpresa', flash: cena.flash + 1 }); }
        falarSolto(t, fala(sorteio ? falas.outra : falas.primeira), 3000);
        sorteio = numero();
        restante = 9000;
      }
      await esperar(t, PASSO);
      if (!partida.pausa) restante -= PASSO;
    }
  }

  /** Presente de Grego: dá para escolher já durante a fala; o relógio só corre depois dela. */
  async function escolhaDoPresente(t, f) {
    const P = partida.grego;
    await falar(t, f, { enquanto: () => !P.decisao });
    partida.abrirPresente(Date.now());
    await contarAte(t, () => P.decisao);
  }

  /** Vem pro X1 e Três Pistas: a turma vota, os votos aparecem e o duelo começa. */
  async function votacaoDoDuelo(t, aviso, { anunciarFim = true } = {}) {
    descobrir();
    som.musica('coracao');
    mudarCena({ detalhe: false, humor: 'piscando' });
    partida.abrirVotosDuelo(Date.now());
    const falando = falar(t, fala(aviso)).catch(() => {});
    await contarAte(t, () => partida.votosDuelo.fechado);
    await falando;
    som.musica(null);
    som.efeito('zap');
    mudarCena({ detalhe: true, humor: 'zoando', flash: cena.flash + 1 });
    await esperar(t, 700);
    if (anunciarFim) await falar(t, fala('x1VotosFechados'));
    await esperar(t, 2200);
    await cobrir(t, 'corte', quadroDaTela(partida));
    partida.avancar();
  }

  /** Espera `ms` (a pausa não conta). `enquanto` deixando de valer, a espera acaba antes. */
  async function esperar(t, ms, enquanto = () => true) {
    let restante = ms;
    let antes = performance.now();
    vivo(t);
    while (restante > 0 && enquanto()) {
      await dormir(Math.min(PASSO, restante));
      vivo(t);
      const agora = performance.now();
      if (!partida.pausa) restante -= agora - antes;
      antes = agora;
    }
  }

  const estimativa = (texto) => Math.min(8000, Math.max(1800, texto.length * 55));

  /**
   * Fala com a voz gravada ou a do sistema; sem nenhuma, espera o tempo de leitura. `enquanto`: a
   * explicação só dura enquanto isto valer (quem dirige apertou "Pular"? O Zé se cala e o jogo segue).
   */
  async function falar(t, f, { semVozMs, enquanto = () => true } = {}) {
    if (!f || !enquanto()) return;
    if (f.bolha) mudarCena({ bolha: f.texto });
    // o espelho do computador toca a mesma fala
    const k = (cena.voz?.k ?? 0) + 1;
    mudarCena({ voz: { chave: f.chave, texto: f.texto, k } });
    // TV que ainda não liberou o som (página recarregada sem ninguém tocar nela): espera o tempo de leitura
    const v = som.somTravado() ? null : som.voz(f.chave, f.texto);
    const mexe = Boolean(f.bolha || v);
    if (mexe) mudarCena({ falando: true });
    let inteira = false;
    try {
      inteira = await tocar(t, f, v, semVozMs, enquanto);
    } finally {
      if (mexe) mudarCena({ falando: false });
      // cortada no meio: os celulares e o espelho que tocavam a mesma fala também se calam
      if (!inteira && cena.voz?.k === k) mudarCena({ voz: { chave: null, texto: '', k: k + 1 } });
    }
    if (f.bolha && cena.bolha === f.texto) mudarCena({ bolha: null });
  }

  /** Fala sem segurar o roteiro (o jogo segue); se a fase trocar no meio, o balão some. */
  function falarSolto(t, f, ms = 1800) {
    falar(t, f, { semVozMs: ms }).catch(() => {
      if (f?.bolha && cena.bolha === f.texto) mudarCena({ bolha: null, falando: false });
    });
  }

  /** Devolve se a fala foi até o fim. */
  async function tocar(t, f, v, semVozMs, enquanto) {
    if (!v) {
      await esperar(t, semVozMs ?? estimativa(f.texto), enquanto);
    } else {
      let acabou = false;
      v.fim.then(() => { acabou = true; });
      let pausada = false;
      // áudio que não chega (rede lenta) nunca avisa que acabou: sem andar por VOZ_PARADA_MS, segue sem ele
      let posicao = -1;
      let andouEm = performance.now();
      try {
        while (!acabou) {
          await dormir(PASSO);
          vivo(t);
          if (!enquanto()) { v.parar(); break; }
          const agora = performance.now();
          const p = v.posicao?.();
          if (partida.pausa || p == null || p !== posicao) { posicao = p; andouEm = agora; }
          else if (agora - andouEm > VOZ_PARADA_MS) { v.parar(); break; }
          if (partida.pausa && !pausada) { v.pausar(); pausada = true; }
          if (!partida.pausa && pausada) { v.continuar(); pausada = false; }
        }
      } catch (e) {
        v.parar();
        throw e;
      }
    }
    return enquanto();
  }

  // ------------------------------------------------------------ vinheta

  const cobrindo = () => cena.vinheta.estado === 'entrando' || cena.vinheta.estado === 'cheia';

  /** Faixas entram e cobrem a tela; depois disso a fase pode trocar por baixo. */
  async function cobrir(t, tipo, quadro) {
    clearTimeout(timerVinheta);
    const tempo = VINHETA[tipo];
    som.efeito(tipo === 'quadro' ? 'vinheta' : 'corte');
    mudarCena({ vinheta: { estado: 'entrando', tipo, quadro } });
    await esperar(t, tempo.entra);
    mudarCena({ vinheta: { estado: 'cheia', tipo, quadro } });
    await esperar(t, tempo.fica);
  }

  /** Faixas saem e mostram a tela nova. Não depende do token: a fase nova já começou. */
  function descobrir() {
    if (!cobrindo()) return;
    clearTimeout(timerVinheta);
    mudarCena({ vinheta: { ...cena.vinheta, estado: 'saindo' } });
    timerVinheta = setTimeout(() => mudarCena({ vinheta: { ...cena.vinheta, estado: 'fora' } }), SAIDA_VINHETA);
  }

  /** Abre um quadro: vinheta cheia com o ícone dele (corte seco se a fase mudou por fora). */
  async function apresentarQuadro(t, quadro) {
    clearTimeout(timerVinheta);
    if (!cobrindo()) mudarCena({ vinheta: { estado: 'cheia', tipo: 'quadro', quadro }, flash: cena.flash + 1 });
    else if (cena.vinheta.quadro !== quadro || cena.vinheta.tipo !== 'quadro') {
      mudarCena({ vinheta: { estado: 'cheia', tipo: 'quadro', quadro } });
    }
    await esperar(t, 550);
    descobrir();
    som.efeito(`jingle-${quadro}`);
  }

  /**
   * Ação do diretor que troca de tela (começar, encerrar, nova partida): cobre com a
   * vinheta do quadro que vem e só então executa. Se a ação não valer, descobre de novo.
   */
  async function trocarComVinheta(quadro, executar) {
    if (trocando) return;
    trocando = true;
    try {
      await cobrir(token, 'quadro', quadro);
    } catch (e) {
      if (!(e instanceof Cancelado)) console.error(e);
    } finally {
      trocando = false;
    }
    if (!executar()) descobrir();
  }

  // ------------------------------------------------------------ apoio

  /** Cara do Zé depois de revelar a resposta. */
  /** Quem usa a coroa: o primeiro do placar; no empate fica quem chegou lá antes. */
  function liderDoPalco() {
    const rk = partida.ranking().filter((j) => j.pontos > 0);
    if (!rk.length) return null;
    const max = rk[0].pontos;
    if (cena.lider && rk.some((j) => j.id === cena.lider && j.pontos === max)) return cena.lider;
    return rk[0].id;
  }

  /** Troca a coroa de dono (voando de um para o outro). Devolve true se houve virada. */
  function atualizarLider() {
    if (partida.placarSecreto) return false; // última rodada: a coroa some e ninguém anuncia virada
    if (partida.equipes) return atualizarEquipeNaFrente();
    const novo = liderDoPalco();
    if (novo === cena.lider) return false;
    const antes = cena.lider;
    mudarCena({ lider: novo, coroaVoo: antes && novo ? { de: antes, para: novo, k: Date.now() } : null });
    if (!antes || !novo) return false;
    som.efeito('virada');
    setTimeout(() => { if (cena.coroaVoo?.para === novo) mudarCena({ coroaVoo: null }); }, 1500);
    return true;
  }

  /** Modo Equipes: a frente é de uma equipe (no empate, continua valendo quem estava na frente). */
  function atualizarEquipeNaFrente() {
    const frente = equipeNaFrente(partida.equipes.pontos);
    if (frente == null || cena.lider === `equipe-${frente}`) return false;
    const virou = Boolean(cena.lider);
    mudarCena({ lider: `equipe-${frente}` });
    if (virou) som.efeito('virada');
    return virou;
  }

  /** Sequência de acertos: acende o fogo em 3, 5 e 7 seguidas; apaga quando erra. */
  function atualizarFogo(r) {
    let acendeu = false;
    const apagados = new Set();
    for (const id of Object.keys(r?.porJogador ?? {})) {
      const antes = seqAntes.get(id) ?? 0;
      const agora = partida.jogador(id)?.sequencia ?? 0;
      if (agora > antes && [3, 5, 7].includes(agora)) acendeu = true;
      if (antes >= 3 && agora < antes) apagados.add(id);
      seqAntes.set(id, agora);
    }
    mudarCena({ sequencias: new Map(seqAntes), apagados: apagados.size ? { ids: apagados, k: Date.now() } : null });
    if (acendeu) som.efeito('fogo');
    else if (apagados.size) som.efeito('apagou');
    return { acendeu, apagou: apagados.size > 0 };
  }

  /** Close da revelação: quem acertou sozinho, ou bem mais rápido que o segundo. */
  const TIPOS_DESTAQUE = new Set(['multipla', 'logica', 'memoria', 'ditado', 'emoji', 'pistas', 'ordenar', 'conta', 'rabisco']);
  function destaqueDa(r, q) {
    if (!TIPOS_DESTAQUE.has(q.tipo) || r.berlinda || r.duelo || r.campainha || r.ultimo || r.bomba || r.roubo || partida.desempate) return null;
    const jogam = Object.entries(r.porJogador).filter(([, x]) => !x.desenhista && !x.apostador);
    if (jogam.length < 2) return null;
    const certos = jogam.filter(([, x]) => x.acertou);
    if (certos.length === 1 && jogam.length >= 3) return { id: certos[0][0], tipo: 'so' };
    if (certos.length >= 2) {
      const tempos = certos.map(([id]) => ({ id, ms: partida.respostas.get(id)?.ms ?? Infinity })).sort((a, b) => a.ms - b.ms);
      if (tempos[1].ms - tempos[0].ms >= 1500) return { id: tempos[0].id, tipo: 'rapido', ms: tempos[0].ms };
    }
    return null;
  }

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

  /** Time contra Time: o que o Zé diz quando a disputa vira ou empata (nada se segue igual). */
  function falaTimes({ antes, placar }) {
    const era = timeNaFrente(antes);
    const agora = timeNaFrente(placar);
    if (agora === era) return null;
    return fala(agora == null ? 'timesIguais' : agora === 0 ? 'timesAzulFrente' : 'timesLaranjaFrente');
  }

  const musicaDoQuadro = () => QUADROS[quadroDaTela(partida)]?.musica ?? 'pensando';

  /** Fala solta (sem áudio gravado): sai na voz do sistema, sem balão. */
  const dito = (texto) => ({ chave: '-', texto, bolha: false });

  /** Contagem regressiva com tique e som a cada resposta/aposta que chega. */
  async function contagem(t, quantas) {
    let n = quantas();
    let tic = null;
    for (;;) {
      if (quantas() !== n) {
        n = quantas();
        som.efeito('resposta');
      }
      const resta = partida.prazo ? Math.ceil((partida.prazo - Date.now()) / 1000) : null;
      if (!partida.pausa && resta != null && resta >= 1 && resta <= 5 && resta !== tic) {
        tic = resta;
        som.efeito('tic');
      }
      await esperar(t, PASSO);
    }
  }

  // ------------------------------------------------------------ Balão-Bomba

  /** Quanto o balão já encheu (0 a 1), pelo pavio MAIS LONGO possível: não entrega quando estoura. */
  function cheioDoBalao() {
    const b = partida.bomba;
    if (!b?.inicio) return 0;
    const agora = partida.pausa ? partida.pausa.inicio : Date.now();
    const max = PONTOS.bombaPavioMax * 1000 * (FATORES_TEMPO[partida.config.tempo] ?? 1);
    return Math.min(1, Math.max(0, (agora - b.inicio) / max));
  }

  const BOMBA = {
    async lendo(t) {
      descobrir();
      som.musica(null);
      som.efeito('whoosh');
      mudarCena({ bolha: null, detalhe: false, humor: 'piscando' });
      await esperar(t, 600);
      await falar(t, fala('balaoNovo'));
      partida.abrirRespostas(Date.now());
    },

    async respondendo(t) {
      descobrir();
      som.musica(musicaDoQuadro());
      mudarCena({ humor: 'suspense' });
      let qIdx = -1;
      let chutes = 0;
      let proximoRangido = 0;
      for (;;) {
        const b = partida.bomba;
        if (b.qIdx !== qIdx) {
          if (qIdx >= 0) {
            som.efeito('acerto');
            mudarCena({ humor: 'comemorando' });
            await falar(t, fala('balaoPassou')).catch(() => {});
            mudarCena({ humor: 'suspense' });
          }
          qIdx = partida.bomba.qIdx;
          chutes = partida.bomba.chutes.length;
          const q = partida.perguntaBomba;
          // do banco tem voz gravada (só o enunciado); a gerada na hora lê com a faixa
          falar(t, temAudio(q) ? trecho(q, '', q.enunciado) : dito(`${q.enunciado} Entre ${q.min} e ${q.max}.`), { semVozMs: 0 }).catch(() => {});
        }
        if (partida.bomba.chutes.length > chutes) {
          chutes = partida.bomba.chutes.length;
          const dica = partida.bomba.chutes[chutes - 1].dica;
          som.efeito(dica);
          falar(t, { ...fala(dica === 'mais' ? 'dicaMais' : 'dicaMenos'), bolha: false }, { semVozMs: 0 }).catch(() => {});
        }
        // o rangido acelera conforme enche
        const agora = performance.now();
        if (!partida.pausa && agora >= proximoRangido) {
          const c = cheioDoBalao();
          som.efeito('enche');
          mudarCena({ bombada: (cena.bombada ?? 0) + 1 }); // o balão "respira" junto com o som
          proximoRangido = agora + 1400 - c * 1150;
        }
        await esperar(t, PASSO);
      }
    },

    async revelando(t) {
      const rb = partida.resultado.bomba;
      descobrir();
      som.musica(null);
      if (rb.estourou) {
        som.efeito('estouro');
        mudarCena({ detalhe: true, flash: cena.flash + 1, humor: 'surpresa' });
        await esperar(t, 900);
        await falar(t, fala('balaoEstourou'));
      } else {
        mudarCena({ detalhe: true, humor: 'feliz' });
        await falar(t, fala('balaoRecolhido'));
      }
      if (rb.pergunta) await falar(t, trecho(rb.pergunta, 'r', textoRevelacao({ tipo: 'bomba', ...rb.pergunta })), { semVozMs: 1800 });
      await esperar(t, 2200);
      await cobrir(t, 'corte', quadroDaTela(partida));
      partida.avancar();
    },
  };

  // ------------------------------------------------------------ Cassino

  /** Espera o relógio do passo do Cassino (tique nos 5 últimos segundos, som a cada decisão) até fechar. */
  async function esperarPassoCassino(t) {
    let n = 0;
    let tic = null;
    while (partida.cassino?.etapa === 'aberta') {
      const feitos = Object.keys(partida.cassino.pendentes).length;
      if (feitos !== n) {
        n = feitos;
        som.efeito('resposta');
      }
      const resta = partida.prazo ? Math.ceil((partida.prazo - Date.now()) / 1000) : null;
      if (!partida.pausa && resta != null && resta >= 1 && resta <= 5 && resta !== tic) {
        tic = resta;
        som.efeito('tic');
      }
      await esperar(t, PASSO);
    }
  }

  const CASSINO = {
    /** Os quatro passos antes da pergunta: fala, abre o relógio, espera, comenta o que decidiram. */
    async passo(t) {
      const C = partida.cassino;
      const fase = partida.fase;
      descobrir();
      som.musica(musicaDoQuadro());
      som.efeito(fase === 'cassinoMinima' ? 'whoosh' : 'ficha');
      mudarCena({ bolha: null, detalhe: false, humor: fase === 'cassinoPaga' ? 'suspense' : 'piscando' });
      if (C.etapa === 'espera') {
        const enquanto = () => C.etapa === 'espera'; // "Pular" abre as fichas na hora
        const tema = CATEGORIAS[partida.pergunta.categoria] ?? null;
        if (fase === 'cassinoMinima') {
          await falar(t, fala('cassinoMinima'), { enquanto });
          if (tema) await falar(t, dito(`O tema é: ${tema}.`), { enquanto });
        } else if (fase === 'cassinoIr') {
          await falar(t, fala('cassinoIr'), { enquanto });
        } else if (fase === 'cassinoAposta') {
          await falar(t, fala('cassinoAposta'), { enquanto });
          const texto = textoLeitura(partida.pergunta);
          await falar(t, trecho(partida.pergunta, '', texto), { semVozMs: Math.min(7000, Math.max(2500, texto.length * 40)), enquanto });
        } else {
          await falar(t, fala('cassinoPaga'), { enquanto });
        }
        partida.abrirCassino(Date.now());
      }
      await esperarPassoCassino(t);
      // no passo do tema escolhido pelo opener o motor já passa direto para "quem vai?"
      if (partida.fase !== fase) return;
      som.musica(null);
      som.efeito('revela');
      mudarCena({ detalhe: true, humor: 'feliz' });
      await esperar(t, 700);
      if (fase === 'cassinoIr') {
        // ninguém foi (ou só uma equipe): a mão acaba, e o Zé conta logo em seguida, com a mesa desfeita
        if (C.foram.length < 2 || partida.soUmaEquipe(C.foram)) mudarCena({ humor: 'decepcionado' });
        else if (!C.recusaram.length) await falar(t, fala('cassinoTodosForam'));
      } else if (fase === 'cassinoAposta') {
        await falar(t, fala(C.decidem.length ? 'cassinoMesa' : 'cassinoMesaIgual'));
      } else if (fase === 'cassinoPaga') {
        mudarCena({ humor: C.correram.length ? 'zoando' : 'comemorando' });
        // em equipes, a rival inteira correu: a frase disso vem logo em seguida, com o pote
        if (!(partida.soUmaEquipe(C.ficaram) && C.correram.length)) await falar(t, fala(C.correram.length ? 'cassinoCorreram' : 'cassinoTodosPagaram'));
      }
      await esperar(t, 1800);
      partida.avancar();
    },

    /** Quem ficou vê as alternativas: a pergunta já foi lida, é só abrir as respostas. */
    async lendo(t) {
      descobrir();
      som.musica(null);
      som.efeito('whoosh');
      mudarCena({ bolha: null, detalhe: false, humor: 'piscando' });
      await esperar(t, 500);
      await falar(t, fala('cassinoAlternativas'));
      partida.abrirRespostas(Date.now());
    },

    async revelando(t) {
      const r = partida.resultado;
      const rc = r.cassino;
      const q = partida.pergunta;
      descobrir();
      som.musica(null);
      mudarCena({ detalhe: false, humor: 'suspense' });
      som.efeito(rc.semPergunta ? 'revela' : 'tempo');
      await esperar(t, 700);
      const acertos = rc.ganhadores.length;
      mudarCena({ detalhe: true, flash: cena.flash + 1, humor: rc.semPergunta ? (rc.motivo === 'sozinho' ? 'comemorando' : 'feliz') : humorDoResultado(acertos, rc.ficaram.length) });
      if (rc.semPergunta) {
        som.efeito(rc.motivo === 'sozinho' ? 'vitoria' : 'revela');
        await falar(t, fala(rc.motivo === 'sozinho' ? 'cassinoSozinho' : partida.cassino.foram.length > 1 ? 'cassinoSoUmaEquipe' : 'cassinoNinguemFoi'));
      } else {
        som.efeito(acertos ? 'acerto' : 'erro');
        await falar(t, trecho(q, 'r', textoRevelacao(q)), { semVozMs: 1200 });
        await falar(t, fala(!acertos ? 'cassinoPoteSumiu' : acertos === 1 ? 'cassinoUmGanhou' : 'cassinoGanhou'));
      }
      const fogo = atualizarFogo(r);
      if (atualizarLider() || fogo.acendeu) await falar(t, fala(fogo.acendeu ? 'fogo' : 'liderMudou')).catch(() => {});
      await esperar(t, 3200); // dá tempo de ver quem ganhou e quem perdeu
      await cobrir(t, 'corte', quadroDaTela(partida));
      partida.avancar();
    },
  };

  const ROTEIROS = {
    async lobby(t) {
      seqAntes.clear();
      mudarCena({ lider: null, coroaVoo: null, sequencias: new Map(), apagados: null, destaque: null });
      descobrir();
      ultimoLider = null;
      som.musica('lobby');
      mudarCena({ bolha: null, detalhe: false, humor: 'feliz', podioPasso: 0 });
      await esperar(t, 1200);
      await falar(t, fala('boasVindas'));
    },

    // Modo Equipes: as duas equipes na tela, com tempo de quem dirige sortear de novo
    async equipesSorteio(t) {
      som.musica(null);
      mudarCena({ bolha: null, animarRanking: false, humor: 'comemorando' });
      await apresentarQuadro(t, 'equipes');
      som.musica(musicaDoQuadro());
      await sorteioNaTela(t, () => partida.equipes.sorteio, { primeira: 'equipesSorteio', outra: 'equipesDeNovo' });
      await cobrir(t, 'corte', 'equipes');
      partida.avancar();
    },

    // Modo Equipes: o líder sorteado de cada lado escreve o nome da equipe
    async equipesNome(t) {
      descobrir();
      som.musica('misterio');
      som.efeito('zap');
      mudarCena({ bolha: null, humor: 'piscando', flash: cena.flash + 1 });
      partida.abrirNomes(Date.now());
      falarSolto(t, fala('equipesNome'), 3000);
      let escritos = 0;
      await contarAte(t, () => {
        const n = partida.equipes.nomes.filter(Boolean).length;
        if (n > escritos) som.efeito('sino');
        escritos = n;
        return false; // quem fecha é o motor (os dois nomes, o relógio ou quem dirige)
      });
    },

    // Modo Equipes: os dois nomes frente a frente, e o jogo começa
    async equipesProntas(t) {
      descobrir();
      som.musica(null);
      som.efeito('vitoria');
      mudarCena({ bolha: null, humor: 'comemorando', flash: cena.flash + 1 });
      await esperar(t, 900);
      await falar(t, fala('equipesProntas'));
      await esperar(t, 2200);
      await cobrir(t, 'quadro', partida.rodada.tipo);
      partida.avancar();
    },

    async aberturaRodada(t) {
      const q = partida.rodada.tipo;
      som.musica(null);
      mudarCena({ bolha: null, animarRanking: false, humor: partida.rodadaIdx === 0 ? 'comemorando' : 'feliz' });
      await apresentarQuadro(t, q);
      await esperar(t, 1300);
      if (partida.rodadaIdx === 0) await falar(t, fala('inicio'));
      mudarCena({ humor: 'feliz' });
      await falar(t, fala(q));
      if (partida.rodada.dobro && partida.rodadas.length > 1) {
        mudarCena({ humor: 'piscando' });
        await falar(t, fala('dobro'));
      }
      if (partida.placarSecreto) {
        mudarCena({ humor: 'suspense' });
        await falar(t, fala('placarSecreto'));
      }
      await esperar(t, 500);
      await cobrir(t, 'corte', q);
      partida.avancar();
    },

    // Aposta e Berlinda: o tema (e quem está na berlinda) antes da pergunta
    async apostando(t) {
      const modo = partida.modo;
      const q = partida.pergunta;
      descobrir();
      som.musica(musicaDoQuadro());
      som.efeito('whoosh');
      mudarCena({ bolha: null, detalhe: false, humor: modo === 'berlinda' ? 'suspense' : 'piscando' });
      partida.abrirApostas(Date.now());
      const tema = CATEGORIAS[q.categoria] ?? null; // o tema ajuda a decidir quanto apostar
      // a fala corre junto com o relógio das apostas
      (async () => {
        if (partida.perguntaIdx === 0 || modo === 'berlinda') {
          await falar(t, fala(modo === 'aposta' ? 'facaApostas' : 'apostemBerlinda'));
        }
        if (tema) await falar(t, dito(`O tema é: ${tema}.`));
      })().catch(() => {});
      await contagem(t, () => partida.apostas.size);
    },

    async lendo(t) {
      if (partida.bomba) return BOMBA.lendo(t);
      if (partida.cassino && partida.modo === 'cassino') return CASSINO.lendo(t);
      const q = partida.pergunta;
      mudarCena({ bolha: null, detalhe: false, memoria: 'antes', destaque: null, humor: partida.desempate ? 'suspense' : 'feliz' });
      if (partida.desempate) {
        som.musica(null);
        await apresentarQuadro(t, 'desempate');
        await esperar(t, 900);
        som.musica('coracao');
        await falar(t, fala('desempate'));
      } else {
        descobrir();
        som.musica(relampago(q) ? 'relampago' : null);
        som.efeito(relampago(q) ? 'zap' : 'whoosh');
        await esperar(t, relampago(q) ? 300 : 450);
        // mini-game: o Zé avisa antes de ler a pergunta
        const aviso = avisoMini(q);
        if (aviso) {
          som.efeito('zap');
          mudarCena({ humor: 'surpresa', flash: cena.flash + 1 });
          await falar(t, fala(aviso));
        }
        // Às Cegas: as alternativas ficam na tela alguns segundos; depois some o texto e vem a pergunta
        if (partida.mini?.tipo === 'cegas') {
          for (let s = TEMPO_CEGAS; s > 0; s -= 1) {
            if (s <= 3) som.efeito('tic');
            await esperar(t, 1000);
          }
          som.efeito('whoosh');
          partida.mostrarPerguntaCegas();
        }
      }
      // Antes ou Depois: as duas coisas estão na tela; o Zé só pergunta na primeira
      if (q.tipo === 'antesdepois') {
        if (partida.perguntaIdx === 0) await falar(t, { ...fala('antesDepoisLeitura'), bolha: false });
        else await esperar(t, 450);
        partida.abrirRespostas(Date.now());
        return;
      }
      if (q.tipo === 'memoria') {
        mudarCena({ humor: 'suspense' });
        await falar(t, fala('memorize'));
        mudarCena({ memoria: 'mostrando' });
        await esperar(t, q.exibirMs);
        som.efeito('whoosh');
        mudarCena({ memoria: 'depois', humor: 'feliz' });
      }
      // Jogo da Memória: a imagem fica uns segundos na tela, some, e só então vem a pergunta
      if (q.cena) {
        mudarCena({ humor: 'suspense' });
        await falar(t, { ...fala(q.imagemRepetida ? 'imagemDeNovo' : 'imagemDecore'), bolha: false });
        som.efeito('revela');
        for (let s = TEMPO_IMAGEM; s > 0; s -= 1) {
          partida.mostrarImagem(s);
          if (s <= 3) som.efeito('tic');
          await esperar(t, 1000);
        }
        som.efeito('whoosh');
        partida.esconderImagem();
        mudarCena({ humor: 'feliz' });
        await esperar(t, 350);
      }
      // Emojinário: os emojis não se leem; o Zé só chama a charada (no Rabisco, a palavra é segredo)
      if (q.tipo === 'emoji' || q.tipo === 'rabisco') {
        await falar(t, { ...(q.tipo === 'emoji' ? fala('emojiLeitura') : falaDaEquipe('rabisco', partida.rabisco?.desenhista, 'rabiscoLeitura')), bolha: false });
        // Emojinário: o tipo da charada (filme, ditado…) já vem na leitura
        const tipoEmoji = q.tipo === 'emoji' ? falaDicaEmoji(q.dica) : null;
        if (tipoEmoji) await falar(t, { ...tipoEmoji, bolha: false }).catch(() => {});
        partida.abrirRespostas(Date.now());
        return;
      }
      // Onde Fica Isso?: a foto não se lê; o Zé só chama
      if (q.imagem) {
        await falar(t, { ...fala('fotoLeitura'), bolha: false });
        partida.abrirRespostas(Date.now());
        return;
      }
      const texto = textoLeitura(q);
      await falar(t, trecho(q, '', texto), { semVozMs: Math.min(7000, Math.max(2500, texto.length * 40)) });
      partida.abrirRespostas(Date.now());
      if (q.tipo === 'lorota') falarSolto(t, fala('lorotaEscrevam'));
    },

    async respondendo(t) {
      if (partida.bomba) return BOMBA.respondendo(t);
      const q = partida.pergunta;
      descobrir();
      som.musica(musicaDoQuadro());
      mudarCena({ humor: 'suspense' });
      let pista = -1;
      let ultimaChance = false;
      let tic = null;
      let respostas = partida.respostas.size;
      let vez = null;
      // a TV pode ter recarregado no meio da pergunta: o que já aconteceu não é anunciado de novo
      const pistaInicial = partida.pistaIdx;
      let tentativas = partida.campainha?.tentativas.length ?? 0;
      let dica = partida.dicaEmoji;
      let etapa = partida.lorota?.etapa ?? null;
      let dicaRabisco = partida.rabisco?.dica ?? false;
      if (partida.campainha) {
        som.efeito('sino');
        if (partida.perguntaIdx === 0 && !tentativas) falarSolto(t, fala('campainhaAbriu'));
      }
      for (;;) {
        // Mão na Campainha: plim quando alguém aperta, buzina quando erra
        const c = partida.campainha;
        if (c) {
          if (c.tentativas.length > tentativas) {
            tentativas = c.tentativas.length;
            const ult = c.tentativas[tentativas - 1];
            if (!ult.acertou) {
              som.efeito(ult.valor == null ? 'tempo' : 'erro');
              mudarCena({ humor: 'surpresa' });
              falarSolto(t, fala('campainhaErrou'));
            }
          }
          if (c.vez !== vez) {
            vez = c.vez;
            tic = null;
            if (vez) { som.efeito('sino'); mudarCena({ humor: 'suspense' }); }
          }
        }
        // Emojinário: a dica aparece na tela e o Zé fala
        if (q.tipo === 'emoji' && partida.dicaEmoji && !dica) {
          dica = true;
          som.efeito('dica');
          mudarCena({ humor: 'piscando' });
          falarSolto(t, fala('emojiLetras'));
        }
        // Lorota: acabou a escrita, agora é votar na verdadeira
        if (partida.lorota && partida.lorota.etapa !== etapa) {
          etapa = partida.lorota.etapa;
          tic = null;
          som.efeito('whoosh');
          mudarCena({ humor: 'piscando' });
          falarSolto(t, fala('lorotaVotem'));
        }
        // Rabisco: a primeira letra aparece
        if (partida.rabisco && partida.rabisco.dica && !dicaRabisco) {
          dicaRabisco = true;
          som.efeito('dica');
          falarSolto(t, fala('rabiscoDica'));
        }
        // Três Pistas: quem tinha a 3ª errou; o adversário tenta mais uma vez
        if (q.tipo === 'pistas' && partida.duelo?.vez === 3 && !ultimaChance) {
          ultimaChance = true;
          const anterior = partida.duelo.tentativas[2];
          som.efeito(anterior?.valor == null ? 'tempo' : 'erro');
          mudarCena({ humor: 'surpresa' });
          await falar(t, fala('dueloUltimaChance')).catch(() => {});
          mudarCena({ humor: 'suspense' });
        }
        if (q.tipo === 'pistas' && partida.pistaIdx !== pista) {
          pista = partida.pistaIdx;
          const anterior = partida.duelo?.tentativas[pista - 1];
          if (pista > pistaInicial) {
            // duelo: o erro (ou o tempo) de um passa a vez; o Zé avisa e lê a pista do outro
            som.efeito(anterior?.valor == null ? 'tempo' : 'erro');
            mudarCena({ humor: 'surpresa' });
            await falar(t, fala(anterior?.valor == null ? 'dueloTempo' : 'dueloErrou')).catch(() => {});
            mudarCena({ humor: 'suspense' });
            som.efeito('pista');
          }
          falar(t, trecho(q, `p${pista + 1}`, textoPista(q, pista)), { semVozMs: 0 }).catch(() => {});
        }
        const nResp = partida.lorota?.etapa === 'votar' ? partida.lorota.votos.size : partida.respostas.size;
        if (nResp !== respostas) {
          respostas = nResp;
          som.efeito(partida.rabisco ? 'adivinhou' : 'resposta');
        }
        const resta = Math.ceil((partida.prazo - Date.now()) / 1000);
        if (!partida.pausa && resta >= 1 && resta <= 5 && resta !== tic && !relampago(q)) {
          // últimos segundos com gente sem responder: o Zé faz cara de suspense (sem dizer quem)
          if (tic === null || tic > 5) {
            if (partida.respostas.size < partida.participantes().length && !partida.bomba) mudarCena({ humor: 'suspense' });
          }
          tic = resta;
          som.efeito('tic');
        }
        await esperar(t, PASSO);
      }
    },

    async revelando(t) {
      if (partida.bomba && partida.resultado?.bomba) return BOMBA.revelando(t);
      if (partida.resultado?.cassino) return CASSINO.revelando(t);
      const q = partida.pergunta;
      const r = partida.resultado;
      const rapida = relampago(q);
      descobrir();
      if (!rapida) som.musica(null);
      mudarCena({ detalhe: false, humor: 'suspense' });
      if (rapida) {
        await esperar(t, 300);
      } else {
        som.efeito('tempo');
        await esperar(t, 400);
        som.efeito('revela');
        await esperar(t, 900);
      }
      // na Berlinda a cara do Zé segue o sorteado, não quem apostou
      const acertos = r.berlinda ? Number(r.berlinda.acertou) : Object.values(r.porJogador).filter((x) => x.acertou).length;
      const total = r.berlinda ? 1 : partida.desempate ? Object.keys(r.porJogador).length : partida.participantes().length;
      mudarCena({
        detalhe: true,
        flash: rapida ? cena.flash : cena.flash + 1,
        humor: partida.desempate ? 'surpresa' : humorDoResultado(acertos, total),
      });
      som.efeito(acertos ? 'acerto' : 'erro');

      if (partida.desempate) {
        await falar(t, trecho(q, 'r', textoRevelacao(q)), { semVozMs: 2000 });
        await esperar(t, 3500);
        await cobrir(t, 'quadro', 'podio');
        partida.avancar();
        return;
      }

      let comentario = null;
      let destaque = null;
      if (q.tipo === 'pensou') {
        const grupos = r.grupos ?? [];
        await falar(t, dito(textoRevelacaoPensou(grupos)), { semVozMs: 1500 });
        const n = partida.participantes().length;
        if (n > 1 && grupos[0]?.ids.length === n) comentario = fala('pensouTodos');
        else if (n > 2 && grupos.every((g) => g.ids.length < 2)) comentario = fala('pensouNinguem');
        if (atualizarLider() && !comentario) comentario = fala('liderMudou');
        if (comentario) await falar(t, comentario);
        await esperar(t, Math.min(5000, 1800 + grupos.length * 350));
        await cobrir(t, 'corte', quadroDaTela(partida));
        partida.avancar();
        return;
      }
      // Lorota: o Zé lê a definição verdadeira e comenta quem enganou
      if (r.lorota) {
        await falar(t, fala('lorotaRevela'));
        await falar(t, trecho(q, 'r', textoRevelacao(q)), { semVozMs: 2500 });
        const enganou = r.lorota.opcoes.some((o) => !o.verdadeira && !o.casa && o.eleitores.length);
        atualizarFogo(r);
        const virouL = atualizarLider();
        await falar(t, fala(enganou ? 'lorotaEnganou' : 'lorotaNinguem'));
        if (virouL) await falar(t, fala('liderMudou'));
        await esperar(t, 2600);
        await cobrir(t, 'corte', quadroDaTela(partida));
        partida.avancar();
        return;
      }
      // rodadas de votar: não tem resposta certa para ler; o Zé comenta o que a turma fez
      if (r.fuja || r.provavel) {
        if (r.provavel) await falar(t, fala('provavelRevela'));
        if (r.fuja) {
          const f = r.fuja;
          const usadas = r.distribuicao.filter((x) => x > 0).length;
          if (f.sozinho) comentario = fala('fujaSozinho');
          else if (f.vencedoras.length) comentario = fala('fujaVenceu');
          else if (usadas > 1) comentario = fala('fujaEmpate');
          else if (usadas === 1) comentario = fala('fujaTodosIguais');
        } else if (r.provavel.maisVotados.length > 1) comentario = fala('provavelEmpate');
        else if (!r.provavel.maisVotados.length) comentario = fala('provavelNinguem');
        if (atualizarLider() && !comentario) comentario = fala('liderMudou');
        if (comentario) await falar(t, comentario);
        await esperar(t, 2400);
        await cobrir(t, 'corte', quadroDaTela(partida));
        partida.avancar();
        return;
      }
      if (rapida) {
        if (q.tipo === 'vf' && !q.verdadeiro) {
          await falar(t, trecho(q, 'r', textoRevelacao(q)), { semVozMs: Math.min(4500, 1200 + (q.explicacao?.length ?? 0) * 30) });
        }
        // Antes ou Depois: um respiro para ver os dois anos
        if (q.tipo === 'antesdepois') await esperar(t, 1500);
        if (Object.values(r.porJogador).some((x) => x.sequencia === 3)) comentario = fala('sequenciaVF');
      } else {
        // Onde Fica?: primeiro os pinos caem no mapa, depois o Zé diz onde fica
        if (q.tipo === 'local') await falar(t, fala('ondeficaRevela'));
        await falar(t, trecho(q, 'r', textoRevelacao(q)), { semVozMs: 1200 });
        destaque = destaqueDa(r, q);
        if (destaque) {
          som.efeito('vitoria');
          mudarCena({ destaque: { ...destaque, k: Date.now() }, humor: 'comemorando' });
        }
        const rm = r.mini;
        if (rm?.tipo === 'derruba') comentario = fala(rm.liderAcertou ? 'miniDerrubaSegurou' : 'miniDerrubaCaiu');
        else if (rm?.tipo === 'equipes') comentario = fala(rm.equipes.some((e) => e.acertou) ? 'miniEquipesOk' : 'miniEquipesNao');
        else if (rm?.tipo === 'escudo') comentario = rm.ganhou ? fala('miniEscudoGanhou') : null;
        else if (rm?.tipo === 'dueloSurpresa') comentario = fala(rm.vencedor ? 'miniDueloVenceu' : 'miniDueloNinguem');
        else if (r.x1) comentario = fala(r.x1.fim ? (r.x1.vencedor ? 'x1Venceu' : 'x1Empate') : r.x1.ponto ? 'x1Ponto' : 'x1NinguemPonto');
        else if (r.primeiroLeva) comentario = fala(r.primeiroLeva.vencedor ? 'primeiroLevaGanhou' : 'primeiroLevaNinguem');
        else if (q.tipo === 'estimativa') comentario = fala('maisPerto');
        else if (q.tipo === 'local') comentario = Object.values(r.porJogador).some((x) => x.km != null && x.km <= ESCALA_LOCAL[q.mapa].perto) ? fala('ondeficaNaMosca') : null;
        else if (r.rabisco) {
          const chutadores = Object.values(r.porJogador).filter((x) => !x.desenhista).length;
          comentario = r.rabisco.acertaram === 0 ? fala('rabiscoNinguem') : r.rabisco.acertaram === chutadores && chutadores > 1 ? fala('rabiscoTodos') : null;
        }
        else if (r.berlinda) comentario = fala(r.berlinda.acertou ? 'berlindaAcertou' : 'berlindaErrou');
        else if (r.duelo) comentario = fala(r.duelo.vencedor ? 'dueloAcertou' : 'dueloNinguem');
        else if (r.campainha) comentario = fala(r.campainha.vencedor ? 'campainhaAcertou' : 'campainhaNinguem');
        else if (r.ultimo) {
          const u = r.ultimo;
          if (u.fim && u.campeoes.length) comentario = fala(u.campeoes.length > 1 ? 'ultimoVarios' : 'ultimoVencedor');
          else if (u.todosErraram) comentario = fala('ultimoTodosErraram');
          else if (u.eliminados.length) comentario = fala('ultimoCaiu');
        } else {
          comentario = comentarioResultado(r, partida.participantes().length);
          const marcante = acertos === 0 || acertos === partida.participantes().length || acertos === 1;
          if (!marcante && Math.random() < 0.5) comentario = null;
          // na última pergunta quem conta como ficou é a tela do resultado
          if (r.times && !partida.ultimaDaRodada) comentario = falaTimes(r.times) ?? comentario;
        }
      }
      // a coroa troca de dono e o fogo de quem está embalado acende (ou apaga)
      const fogo = atualizarFogo(r);
      const virou = atualizarLider();
      if (virou) ultimoLider = cena.lider;
      // sem a tela de ranking a cada pergunta: o Zé avisa quando o líder muda
      if (!rapida && virou) comentario = comentario && Math.random() < 0.5 ? comentario : fala('liderMudou');
      if (!comentario && !rapida && fogo.acendeu) comentario = fala('fogo');
      if (!comentario && !rapida && fogo.apagou) comentario = fala('fogoApagou');
      if (comentario) await falar(t, comentario);
      // Vem pro X1: se os dois erraram, segue rápido (sem parar para ler a curiosidade)
      const x1Erraram = Boolean(r.x1) && !r.x1.ponto;
      const extra = !rapida && !x1Erraram && (q.curiosidade || q.explicacao || q.significado);
      // um respiro para ler a curiosidade (que não é falada) e ver o placar mudar de lugar;
      // curto de propósito: o jogo não pode ficar parado entre uma pergunta e outra
      await esperar(t, extra ? Math.min(5000, Math.max(2000, extra.length * 32)) : (rapida || x1Erraram ? 700 : 1400));
      // no relâmpago as frases emendam direto; o resto passa pela vinheta (o roubo vem sem corte)
      const vemRoubo = r.roubo && !r.roubo.feito;
      if (destaque) mudarCena({ destaque: null });
      if (!vemRoubo && (!rapida || partida.ultimaDaRodada)) await cobrir(t, 'corte', quadroDaTela(partida));
      partida.avancar();
    },

    // Ladrão de Pontos: quem acertou mais rápido escolhe a vítima; depois, as moedas voam
    async roubando(t) {
      descobrir();
      som.musica('misterio');
      mudarCena({ detalhe: false, humor: 'piscando' });
      partida.abrirRoubo(Date.now());
      let aviso = null;
      if (partida.equipes && !partida.resultado.roubo.feito) {
        // em equipes ninguém escolhe: os pontos saem da equipe rival
        await falar(t, fala('rouboEscolha'));
        await esperar(t, 600);
        partida.roubarSozinho();
      }
      if (!partida.resultado.roubo.feito) {
        aviso = falar(t, fala('rouboEscolha')).catch(() => {});
        let tic = null;
        while (!partida.resultado.roubo.feito) {
          const resta = partida.prazo ? Math.ceil((partida.prazo - Date.now()) / 1000) : null;
          if (!partida.pausa && resta != null && resta >= 1 && resta <= 5 && resta !== tic) {
            tic = resta;
            som.efeito('tic');
          }
          await esperar(t, PASSO);
        }
      }
      await aviso; // não fala por cima do aviso
      som.musica(null);
      const { escudo, automatico } = partida.resultado.roubo;
      som.efeito(escudo ? 'revela' : 'roubo');
      mudarCena({ detalhe: true, humor: escudo ? 'surpresa' : 'zoando', flash: cena.flash + 1 });
      await esperar(t, 900);
      const sozinho = partida.placarSecreto ? 'rouboSorteio' : 'rouboSozinho';
      if (automatico) await falar(t, fala(sozinho));
      if (escudo) await falar(t, fala('rouboEscudo'));
      else if (!automatico) await falar(t, fala('rouboFeito'));
      await esperar(t, 1300);
      await cobrir(t, 'corte', quadroDaTela(partida));
      partida.avancar();
    },

    // Coringa do Lanterna: o último colocado escolhe o tema da próxima pergunta
    async coringa(t) {
      descobrir();
      som.musica('misterio');
      som.efeito('zap');
      mudarCena({ detalhe: false, humor: 'piscando', flash: cena.flash + 1 });
      let aviso = null;
      if (!partida.coringa.escolhido) {
        partida.abrirCoringa(Date.now());
        aviso = falar(t, fala('miniCoringa')).catch(() => {});
        await contarAte(t, () => partida.coringa.escolhido);
      }
      await aviso;
      som.musica(null);
      som.efeito('revela');
      mudarCena({ detalhe: true, humor: 'feliz' });
      await esperar(t, 1800);
      partida.avancar();
    },

    // Code BOOM: todos escondem o código no celular
    async escolhendoCodigo(t) {
      descobrir();
      som.musica('misterio');
      mudarCena({ detalhe: false, humor: 'piscando' });
      partida.abrirCodigos(Date.now());
      const aviso = falar(t, fala('boomEscolha')).catch(() => {});
      await contarAte(t, () => partida.todosEscolheramBoom() && partida.prazo == null);
      await aviso;
      som.efeito('sino');
      await esperar(t, 900);
      partida.avancar();
    },

    // Code BOOM: o alvo da vez; todos chutam o código dele ao mesmo tempo
    async chutandoBoom(t) {
      descobrir();
      som.musica(null);
      som.efeito('zap');
      mudarCena({ detalhe: false, humor: 'suspense', flash: cena.flash + 1 });
      const b = partida.boom;
      // o primeiro alvo de cada turno abre o turno; os outros, uma chamada curta
      const inicioTurno = b.novoTurno;
      if (inicioTurno && b.turno === 1) await falar(t, fala('boomAlvo'));
      else if (inicioTurno) await falar(t, fala(b.turno === b.maxTurnos ? 'boomUltimoTurno' : 'boomTurno'));
      else await falar(t, fala('boomProximo'));
      partida.abrirChutes(Date.now());
      som.musica('pensando');
      await contarAte(t, () => partida.fase !== 'chutandoBoom');
    },

    async revelandoBoom(t) {
      descobrir();
      som.musica(null);
      som.efeito('rufar');
      await esperar(t, 1300);
      const r = partida.resultado.boom;
      mudarCena({ detalhe: true, humor: r.destruido ? 'zoando' : 'feliz', flash: r.destruido ? cena.flash + 1 : cena.flash });
      som.efeito(r.destruido ? 'estouro' : 'revela');
      await esperar(t, r.destruido ? 1200 : 700);
      const verdes = r.chutes.some((c) => c.cores.includes('v'));
      await falar(t, fala(r.destruido ? 'boomDestruiu' : verdes ? 'boomQuase' : 'boomNinguem'));
      await esperar(t, r.chutes.length ? 1800 : 600);
      partida.avancar();
    },

    async boomFinal(t) {
      descobrir();
      const r = partida.resultado.boom;
      som.efeito(r.sobreviventes.length ? 'vitoria' : 'estouro');
      mudarCena({ detalhe: true, humor: 'comemorando', flash: cena.flash + 1 });
      await esperar(t, 900);
      await falar(t, fala(r.sobreviventes.length === 1 ? 'boomSobreviveu' : r.sobreviventes.length ? 'boomVarios' : 'boomNinguemSobrou'));
      await esperar(t, 2200);
      await cobrir(t, 'corte', quadroDaTela(partida));
      partida.avancar();
    },

    // Time contra Time: os times na tela; quem dirige pode sortear de novo enquanto o relógio corre
    async timesSorteio(t) {
      descobrir();
      som.musica(musicaDoQuadro());
      som.efeito('zap');
      mudarCena({ bolha: null, detalhe: false, humor: 'piscando', flash: cena.flash + 1 });
      await sorteioNaTela(t, () => partida.times.sorteio, { primeira: 'timesSorteio', outra: 'timesDeNovo' });
      som.musica(null);
      await cobrir(t, 'corte', quadroDaTela(partida));
      partida.avancar();
    },

    // Time contra Time: o placar final, o suspense e o bônus do time vencedor
    async timesResultado(t) {
      descobrir();
      som.musica(null);
      mudarCena({ bolha: null, detalhe: false, humor: 'suspense' });
      if (!partida.times.vazio) {
        som.efeito('rufar');
        await falar(t, fala('timesFinal'));
        await esperar(t, 900);
      }
      partida.revelarTimes();
      const r = partida.resultado.times;
      const ninguem = !r.vencedores.length;
      mudarCena({ detalhe: true, humor: ninguem ? 'decepcionado' : 'comemorando', flash: cena.flash + 1 });
      som.efeito(ninguem ? 'erro' : 'vitoria');
      await esperar(t, 800);
      await falar(t, fala(r.vazio ? 'timesVazio' : ninguem ? 'timesZero' : r.empate ? 'timesEmpate' : r.vencedores[0] === 0 ? 'timesAzulVenceu' : 'timesLaranjaVenceu'));
      if (atualizarLider()) await falar(t, fala('liderMudou'));
      await esperar(t, 3000);
      await cobrir(t, 'corte', quadroDaTela(partida));
      partida.avancar();
    },

    // Genius: a TV acende a sequência, todos repetem no celular ao mesmo tempo (o motor cuida do relógio)
    async geniusJogando(t) {
      descobrir();
      const g = partida.genius;
      som.musica(null);
      mudarCena({ detalhe: false, humor: 'piscando', flash: cena.flash + 1 });
      if (g.etapa === 'espera') {
        som.efeito('zap');
        const enquanto = () => g.etapa === 'espera'; // "Pular" acende a sequência na hora
        await falar(t, fala(g.volta === 1 ? 'geniusInicio' : g.volta >= g.maxVoltas ? 'geniusUltima' : 'geniusVolta'), { enquanto });
        await esperar(t, 500, enquanto);
        partida.abrirGenius(Date.now());
      }
      let passoSom = -1;
      let repetindo = false;
      let ticGenius = null;
      for (;;) {
        const x = partida.genius;
        if (x.etapa === 'mostrando' && x.mostrarDesde != null) {
          const passo = passoGenius(Date.now() - x.mostrarDesde, x.passoMs);
          if (passo !== passoSom && passo >= 0 && passo < x.sequencia.length) {
            passoSom = passo;
            som.efeito(`genius${x.sequencia[passo]}`);
          }
        }
        if (x.etapa === 'repetindo' && !repetindo) {
          repetindo = true;
          som.efeito('sino');
          som.musica('pensando');
          mudarCena({ humor: 'suspense' });
        }
        const resta = x.etapa === 'repetindo' && x.t0 != null ? Math.ceil((x.t0 + x.jogarMs - Date.now()) / 1000) : null;
        if (!partida.pausa && resta != null && resta >= 1 && resta <= 3 && resta !== ticGenius) {
          ticGenius = resta;
          som.efeito('tic');
        }
        await esperar(t, PASSO);
      }
    },

    // Genius: quem passou segue, quem errou sai; na última volta, o último de pé leva o bônus
    async geniusResultado(t) {
      descobrir();
      som.musica(null);
      som.efeito('rufar');
      await esperar(t, 1100);
      const r = partida.resultado.genius;
      const venceu = r.fim && r.vencedores.length > 0 && partida.genius.ids.length > 1;
      mudarCena({ detalhe: true, humor: r.fim ? 'comemorando' : r.erraram.length ? 'zoando' : 'feliz', flash: cena.flash + 1 });
      som.efeito(r.fim ? 'vitoria' : r.erraram.length ? 'estouro' : 'revela');
      await esperar(t, 700);
      if (r.fim) {
        await falar(t, fala(venceu && r.vencedores.length > 1 ? 'geniusEmpate' : venceu ? 'geniusVenceu' : 'geniusSozinho'));
        await esperar(t, 2200);
        await cobrir(t, 'corte', quadroDaTela(partida));
      } else {
        await falar(t, fala(r.erraram.length ? 'geniusCaiu' : 'geniusTodos'));
        await esperar(t, 1500);
      }
      partida.avancar();
    },

    // Jogo do Impostor: cada um escreve uma palavra (o motor cuida do relógio); o Zé nunca diz quem é o impostor
    async impostorEscrevendo(t) {
      descobrir();
      const I = partida.impostor;
      som.musica(null);
      mudarCena({ detalhe: false, humor: 'suspense', flash: cena.flash + 1 });
      if (I.etapa === 'espera') {
        som.efeito('zap');
        const enquanto = () => I.etapa === 'espera'; // "Pular" abre a escrita na hora
        if (I.volta === 1) {
          await falar(t, fala(I.jogo === 1 ? 'impostorInicio' : 'impostorOutro'), { enquanto });
          await esperar(t, 3500, enquanto); // tempo de ler a palavra (ou o tema) no celular
        } else {
          await falar(t, fala('impostorVolta2'), { enquanto });
          await esperar(t, 500, enquanto);
        }
        partida.abrirImpostor(Date.now());
      }
      som.musica(musicaDoQuadro());
      await contagem(t, () => Object.keys(partida.impostor.palavras[partida.impostor.volta - 1]).length);
    },

    // as palavras da volta ficam na tela para todos analisarem
    async impostorMostrando(t) {
      descobrir();
      const I = partida.impostor;
      som.musica(null);
      som.efeito('revela');
      mudarCena({ detalhe: false, humor: 'piscando' });
      await esperar(t, 800);
      await falar(t, fala(I.volta === 1 ? 'impostorPalavras1' : 'impostorPalavras2'));
      const n = I.ids.length;
      await esperar(t, I.volta === 1 ? Math.min(20000, 6000 + n * 1100) : Math.min(28000, 9000 + n * 1500));
      partida.avancar();
    },

    async impostorVotando(t) {
      descobrir();
      const I = partida.impostor;
      som.musica(null);
      mudarCena({ detalhe: false, humor: 'suspense', flash: cena.flash + 1 });
      if (I.etapa === 'espera') {
        som.efeito('zap');
        await falar(t, falaDaEquipe('impostorVotem', I.impostor), { enquanto: () => I.etapa === 'espera' });
        partida.abrirImpostor(Date.now());
      }
      som.musica(musicaDoQuadro());
      await contagem(t, () => Object.keys(partida.impostor.votos).length);
    },

    // a revelação: primeiro a contagem dos votos, depois (e só depois) o impostor, a palavra e os pontos
    async impostorResultado(t) {
      descobrir();
      som.musica(null);
      som.efeito('rufar');
      mudarCena({ detalhe: false, humor: 'suspense' });
      await esperar(t, 1200);
      await falar(t, fala('impostorApuracao'));
      await esperar(t, 1600);
      som.efeito('rufar');
      await esperar(t, 1800);
      const r = partida.resultado.impostor;
      partida.revelarImpostor();
      mudarCena({ detalhe: true, humor: r.descoberto ? 'comemorando' : 'zoando', flash: cena.flash + 1 });
      som.efeito(r.descoberto ? 'vitoria' : 'estouro');
      await esperar(t, 1000);
      const grupo = r.descoberto ? 'impostorPego' : r.topo.length > 1 ? 'impostorEmpate' : r.topo.length ? (r.acertaram.length ? 'impostorEscapou' : 'impostorEnganou') : 'impostorSemVoto';
      await falar(t, fala(grupo));
      await esperar(t, 4500);
      if (r.fim) await cobrir(t, 'corte', quadroDaTela(partida));
      partida.avancar();
    },

    // Presente de Grego: a 1ª pessoa viu o que tem dentro e escolhe para quem vai (o Zé não entrega nada)
    async presenteEntregando(t) {
      descobrir();
      const P = partida.grego;
      som.musica('misterio');
      mudarCena({ detalhe: false, humor: 'piscando' });
      if (!P.decisao) {
        som.efeito('zap');
        await escolhaDoPresente(t, fala(P.n === 1 ? 'presenteInicio' : 'presenteOutro'));
      }
      som.efeito('whoosh');
      mudarCena({ detalhe: true, humor: 'zoando' });
      await esperar(t, 900);
      if (P.automatico) await falar(t, fala('presenteSorteio'));
      partida.avancar();
    },

    // a 2ª pessoa não sabe o que tem dentro: fica ou passa
    async presenteDecidindo(t) {
      descobrir();
      const P = partida.grego;
      som.musica('coracao');
      mudarCena({ detalhe: false, humor: 'suspense' });
      if (!P.decisao) await escolhaDoPresente(t, fala('presenteDecide'));
      som.musica(null);
      const [primeiro, , terceiro] = P.caminho;
      if (terceiro) som.efeito('whoosh');
      else som.efeito('zap');
      mudarCena({ detalhe: true, humor: terceiro ? 'zoando' : 'surpresa', flash: cena.flash + 1 });
      await esperar(t, 700);
      await falar(t, fala(P.automatico ? 'presenteDemorou' : !terceiro ? 'presenteFicou' : terceiro === primeiro ? 'presenteDevolveu' : 'presentePassou'));
      partida.avancar();
    },

    // o suspense e, só depois, o que tinha dentro e os pontos
    async presenteAbrindo(t) {
      descobrir();
      const P = partida.grego;
      som.musica(null);
      if (!P.revelado) {
        som.efeito('rufar');
        mudarCena({ detalhe: false, humor: 'suspense' });
        await esperar(t, 1900);
        partida.revelarPresente();
      }
      const r = partida.resultado.presente;
      const [primeiro] = P.caminho;
      som.efeito(!r.bomba ? 'vitoria' : r.escudo ? 'revela' : 'estouro');
      mudarCena({ detalhe: true, humor: !r.bomba ? 'comemorando' : r.escudo ? 'surpresa' : 'zoando', flash: cena.flash + 1 });
      await esperar(t, 900);
      await falar(t, fala(!r.bomba ? 'presentePontos' : r.escudo ? 'presenteEscudo' : r.dono === primeiro ? 'presenteVoltou' : 'presenteBomba'));
      await esperar(t, 1900);
      if (partida.totalPresentes <= P.n) await cobrir(t, 'corte', quadroDaTela(partida));
      partida.avancar();
    },

    // Cassino: quatro passos antes da pergunta (o motor cuida do relógio de cada um)
    cassinoMinima: (t) => CASSINO.passo(t),
    cassinoIr: (t) => CASSINO.passo(t),
    cassinoAposta: (t) => CASSINO.passo(t),
    cassinoPaga: (t) => CASSINO.passo(t),

    // Quem Escreveu?: todos respondem a pergunta pessoal (o motor cuida do relógio)
    async qeEscrevendo(t) {
      descobrir();
      const Q = partida.qe;
      som.musica(null);
      mudarCena({ detalhe: false, humor: 'piscando', flash: cena.flash + 1 });
      if (Q.etapa === 'espera') {
        som.efeito('zap');
        const enquanto = () => Q.etapa === 'espera'; // "Pular" abre a escrita na hora
        await falar(t, fala(Q.jogo === 1 ? 'quemescreveuInicio' : 'quemescreveuOutra'), { enquanto });
        await esperar(t, 1500, enquanto); // tempo de ler a pergunta
        partida.abrirQE(Date.now());
      }
      som.musica(musicaDoQuadro());
      await contagem(t, () => Object.keys(partida.qe.respostas).length);
    },

    // cada resposta aparece sem autor e todos votam (o celular de cada um escolhe um jogador)
    async qeVotando(t) {
      descobrir();
      const Q = partida.qe;
      som.musica(null);
      mudarCena({ detalhe: false, humor: 'suspense', flash: cena.flash + 1 });
      if (Q.etapa === 'espera') {
        som.efeito('revela');
        const enquanto = () => Q.etapa === 'espera'; // "Pular" abre a votação na hora
        await falar(t, falaDaEquipe(Q.item === 0 ? 'quemescreveuVotem' : 'quemescreveuProxima', Q.autores[Q.item]), { enquanto });
        await esperar(t, 700, enquanto);
        partida.abrirQE(Date.now());
      }
      som.musica(musicaDoQuadro());
      await contagem(t, () => Object.keys(partida.qe.votos).length);
    },

    // primeiro o suspense; depois (e só depois) o autor, os acertos, os enganados e os pontos
    async qeRevelando(t) {
      descobrir();
      som.musica(null);
      som.efeito('rufar');
      mudarCena({ detalhe: false, humor: 'suspense' });
      await esperar(t, 1100);
      await falar(t, fala('quemescreveuApuracao'));
      await esperar(t, 1000);
      const r = partida.resultado.qe;
      partida.revelarQE();
      const nVotos = r.acertaram.length + r.enganados.length;
      mudarCena({ detalhe: true, humor: r.enganados.length ? 'zoando' : 'comemorando', flash: cena.flash + 1 });
      som.efeito(r.enganados.length ? 'estouro' : 'vitoria');
      await esperar(t, 900);
      const grupo = !nVotos ? 'quemescreveuSemVoto' : !r.enganados.length ? 'quemescreveuTodos' : !r.acertaram.length ? 'quemescreveuNinguem' : 'quemescreveuMisto';
      await falar(t, fala(grupo));
      await esperar(t, 3600);
      if (r.fim) await cobrir(t, 'corte', quadroDaTela(partida));
      partida.avancar();
    },

    async qeVazio(t) {
      descobrir();
      som.musica(null);
      som.efeito('estouro');
      mudarCena({ detalhe: false, humor: 'decepcionado' });
      await esperar(t, 600);
      await falar(t, fala('quemescreveuVazio'));
      await esperar(t, 1800);
      if (partida.qe.jogo >= partida.qe.totalJogos) await cobrir(t, 'corte', quadroDaTela(partida));
      partida.avancar();
    },

    // Vem pro X1: quem desafia escolhe o adversário (ou o Zé escolhe, na repescagem)
    async desafiando(t) {
      descobrir();
      som.musica('coracao');
      mudarCena({ detalhe: false, humor: 'piscando' });
      const x = partida.x1;
      let aviso = null;
      if (!x.escolhido) {
        partida.abrirDesafio(Date.now());
        aviso = falar(t, fala(x.repescagem ? 'x1Repescagem' : 'x1Escolha')).catch(() => {});
        let tic = null;
        while (!partida.x1.escolhido) {
          const resta = partida.prazo ? Math.ceil((partida.prazo - Date.now()) / 1000) : null;
          if (!partida.pausa && resta != null && resta >= 1 && resta <= 5 && resta !== tic) {
            tic = resta;
            som.efeito('tic');
          }
          await esperar(t, PASSO);
        }
      }
      await aviso;
      som.musica(null);
      som.efeito('zap');
      mudarCena({ detalhe: true, humor: 'zoando', flash: cena.flash + 1 });
      await esperar(t, 700);
      await falar(t, fala(partida.x1.automatico ? 'x1Sorteio' : 'x1Chamou'));
      await esperar(t, 900);
      await cobrir(t, 'corte', quadroDaTela(partida));
      partida.avancar();
    },

    // Vem pro X1: quem está de fora vota em quem vai ganhar o duelo
    async x1Votando(t) {
      await votacaoDoDuelo(t, 'x1Votar');
    },

    // Três Pistas: a mesma votação. São muitos duelos: o Zé só explica (e anuncia o fim) no primeiro
    async pistasVotando(t) {
      const primeiro = partida.perguntaIdx === 0;
      await votacaoDoDuelo(t, primeiro ? 'dueloVotar' : 'dueloVotarDeNovo', { anunciarFim: primeiro });
    },

    async ranking(t) {
      descobrir();
      som.efeito('placar');
      mudarCena({ animarRanking: false, humor: 'feliz' });
      await esperar(t, 700);
      mudarCena({ animarRanking: true });
      const topo = partida.equipes ? partida.equipes.pontos : partida.ranking().slice(0, 2).map((j) => j.pontos);
      let comentario = null;
      if (partida.placarSecreto) comentario = null; // nada de "empate no topo" nem "novo líder"
      else if (topo.length > 1 && topo[0] === topo[1] && topo[0] > 0) {
        comentario = fala('empateTopo');
        mudarCena({ humor: 'suspense' });
      } else if (atualizarLider()) {
        comentario = fala('liderMudou');
        mudarCena({ humor: 'surpresa' });
      } else if (Math.random() < 0.3) comentario = fala('placar');
      ultimoLider = cena.lider;
      await esperar(t, 1100);
      if (comentario) await falar(t, comentario);
      await esperar(t, 2400);
      await cobrir(t, 'corte', quadroDaTela(partida));
      partida.avancar();
    },

    async fimRodada(t) {
      descobrir();
      som.musica(null);
      som.efeito('rodada');
      mudarCena({ animarRanking: false, humor: 'piscando' });
      await esperar(t, 600);
      mudarCena({ animarRanking: true });
      atualizarLider();
      ultimoLider = cena.lider;
      await falar(t, fala(partida.rodadaIdx >= partida.rodadas.length - 1 ? 'fimUltimaRodada' : 'fimRodada'));
      await esperar(t, 4300);
      await cobrir(t, 'quadro', quadroDepoisDoFimRodada(partida));
      partida.avancar();
    },

    // Mini-game relâmpago entre as rodadas: explica, joga (o motor cuida do relógio) e dá o resultado
    async relampago(t) {
      descobrir();
      som.musica(null);
      som.efeito('zap');
      mudarCena({ detalhe: false, humor: 'piscando', flash: cena.flash + 1 });
      const r = partida.relampago;
      if (r.etapa === 'explicando') {
        const enquanto = () => r.etapa === 'explicando'; // "Pular" começa o jogo na hora
        await falar(t, fala('relampagoAviso'), { enquanto });
        await falar(t, fala(FALA_RELAMPAGO[r.tipo]), { enquanto });
        // o tempo sorteado do Segura o Tempo também é dito em voz alta (uma fala gravada para cada tempo)
        if (r.tipo === 'segura') await falar(t, fala(`relampagoSeguraTempo${r.dados.alvoMs / 1000}`), { enquanto });
        await esperar(t, 400, enquanto);
      }
      partida.abrirRelampago(Date.now());
      som.musica('relampago');
      mudarCena({ humor: 'suspense' });
      // sinais da TV durante o jogo: o verde acende com som, e a sequência do Genius toca nota a nota
      let verde = false;
      let ultimoPasso = -1;
      let ticRel = null;
      while (partida.relampago.etapa !== 'resultado') {
        const x = partida.relampago;
        if (x.tipo === 'sinal' && x.verde && !verde) { verde = true; som.efeito('verde'); }
        if (x.tipo === 'genius' && x.etapa === 'mostrando' && x.mostrarDesde != null) {
          const passo = passoGenius(Date.now() - x.mostrarDesde, x.dados.passoMs);
          if (passo !== ultimoPasso && passo >= 0 && passo < x.dados.sequencia.length) {
            ultimoPasso = passo;
            som.efeito(`genius${x.dados.sequencia[passo]}`);
          }
        }
        const resta = x.etapa === 'jogando' && x.tipo !== 'sinal' && x.t0 != null ? Math.ceil((x.t0 + x.dados.jogarMs - Date.now()) / 1000) : null;
        if (!partida.pausa && resta != null && resta >= 1 && resta <= 3 && x.tipo !== 'segura' && x.tipo !== 'genius') {
          if (resta !== ticRel) { ticRel = resta; som.efeito('tic'); }
        }
        await esperar(t, PASSO);
      }
      som.musica(null);
      som.efeito('revela');
      const fim = partida.relampago;
      mudarCena({ detalhe: true, humor: fim.ganhadores.length ? 'comemorando' : 'decepcionado', flash: cena.flash + 1 });
      await esperar(t, 1200);
      await falar(t, fala(fim.ganhadores.length > 1 ? 'relampagoEmpate' : fim.ganhadores.length ? 'relampagoGanhou' : 'relampagoNinguem'));
      if (atualizarLider()) await falar(t, fala('liderMudou')); // os 250 podem trocar a coroa de dono
      await esperar(t, 3200);
      await cobrir(t, 'quadro', quadroDepoisDoFimRodada(partida));
      partida.avancar();
    },

    async podio(t) {
      som.musica(null);
      mudarCena({ bolha: null, humor: 'suspense', podioPasso: 0, detalhe: false });
      aoPodio();
      await apresentarQuadro(t, 'podio');
      await esperar(t, 900);
      const n = partida.equipes ? 2 : partida.ranking().length;
      if (n >= 3) {
        som.efeito('degrau');
        mudarCena({ podioPasso: 1 });
        await esperar(t, 1500);
      }
      if (n >= 2) {
        som.efeito('degrau');
        mudarCena({ podioPasso: 2 });
        await esperar(t, 1500);
      }
      som.efeito('rufar');
      await esperar(t, 2000);
      som.efeito('vitoria');
      som.musica('podio');
      mudarCena({ podioPasso: 3, humor: 'comemorando', flash: cena.flash + 1 });
      await esperar(t, 2600);
      await falar(t, fala(partida.equipes && partida.equipesEmpatadas ? 'podioEmpate' : 'podio'));
      mudarCena({ humor: 'piscando' });
    },
  };

  /** Quem saiu da partida ou voltou: um aviso curto na TV, sem parar o jogo. */
  let timerAviso = null;
  function avisarSala(avisos) {
    if (!avisos.length) return;
    clearTimeout(timerAviso);
    const grupo = (tipo) => avisos.filter((a) => a.tipo === tipo);
    const nomes = (l) => l.map((a) => a.nome).join(', ').replace(/, ([^,]*)$/, ' e $1');
    const saiu = grupo('saiu');
    const voltou = grupo('voltou');
    const linhas = [
      saiu.length ? { tipo: 'saiu', personagem: saiu[0].personagem, nomes: nomes(saiu), texto: saiu.length > 1 ? 'saíram da partida' : 'saiu da partida' } : null,
      voltou.length ? { tipo: 'voltou', personagem: voltou[0].personagem, nomes: nomes(voltou), texto: voltou.length > 1 ? 'voltaram!' : 'voltou!' } : null,
    ].filter(Boolean);
    mudarCena({ avisoSala: { linhas, k: (cena.avisoSala?.k ?? 0) + 1 } });
    timerAviso = setTimeout(() => mudarCena({ avisoSala: { linhas: [], k: cena.avisoSala.k } }), 4500);
  }

  /** Chamar a cada ~100 ms: dispara o roteiro quando a fase muda. */
  function verificar() {
    // no Quem Escreveu? a mesma fase repete para cada resposta (votação e revelação); no X1 e no Code
    // BOOM um desafio (ou um alvo) pode vir logo depois do outro, quando a pessoa da vez sai da partida
    // (no Presente de Grego, um presente novo)
    const { qe, x1, boom, grego } = partida;
    const c = [partida.fase, partida.rodadaIdx, partida.numeroPergunta, qe?.item, x1?.vez, boom?.turno, boom?.alvo, grego?.n].join('|');
    if (c === chave) return;
    chave = c;
    token += 1;
    const t = token;
    const roteiro = ROTEIROS[partida.fase];
    if (roteiro) roteiro(t).catch((e) => { if (!(e instanceof Cancelado)) console.error(e); });
  }

  // ------------------------------------------------------------ a TV recarregou no meio do jogo

  /** O que a cena precisa lembrar se a página recarregar (o resto o roteiro da fase refaz). */
  const guardar = () => ({ sequencias: [...seqAntes], lider: cena.lider, voz: cena.voz ?? null });

  function restaurar(g) {
    for (const [id, n] of g?.sequencias ?? []) seqAntes.set(id, n);
    // a fala que estava no ar não toca de novo nos celulares de quem está longe
    mudarCena({ sequencias: new Map(seqAntes), lider: g?.lider ?? null, voz: g?.voz ?? undefined });
  }

  /** "Voltamos!": o Zé avisa que o jogo vai continuar. Não passa por `falar`: o jogo ainda está parado. */
  let vozVolta = null;
  function avisarVolta() {
    const f = fala('partidaVoltou');
    vozVolta = som.somTravado() ? null : som.voz(f.chave, f.texto);
    mudarCena({ bolha: f.texto, humor: 'comemorando', falando: true, voz: { chave: f.chave, texto: f.texto, k: (cena.voz?.k ?? 0) + 1 } });
  }
  function calarVolta() {
    vozVolta?.parar();
    vozVolta = null;
    mudarCena({ bolha: null, falando: false });
  }

  return { cena, verificar, trocarComVinheta, avisarSala, guardar, restaurar, avisarVolta, calarVolta };
}
