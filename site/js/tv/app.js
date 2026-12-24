// A TV: dona da partida, abre a sala, roda o roteiro e desenha o palco.
//
// O palco é montado como um estúdio: cenário e cenografia do quadro no fundo (com uma
// "câmera" que se aproxima, afasta e dá o tranco da revelação), o conteúdo na frente,
// o Zé no canto e a vinheta por cima de tudo nas trocas de tela.
/* global qrcode */
import { html, render, useState, useEffect, useLayoutEffect, useRef } from '../../vendor/preact-htm.js';
import { Partida, MAX_JOGADORES } from '../core/partida.js';
import { vistaCelular, creditoFoto } from '../core/vista.js';
import { RODADAS, CATEGORIAS, TEMAS as TEMAS_TV } from '../core/conteudo.js';
import { PACOTES, FATORES_TEMPO, FASES_VOTO_DUELO } from '../core/config.js';
import { PONTOS } from '../core/pontuacao.js';
import { formatarNumero, numeroDaPergunta, textoValor } from '../core/leitura.js';
import { PERSONAGENS } from '../core/personagens.js';
import { mascaraPalavra, dicaLetras } from '../core/leitura.js';
import { possibilidades } from '../core/codeboom.js';
import { imagemDaCena } from '../core/cenas.js';
import { INFO_RELAMPAGO, corTinta, comoRelampago, textoSegundos } from '../core/relampago.js';
import { COR_GENIUS, corAcesaGenius } from '../core/genius.js';
import { FASES_PRESENTE } from '../core/presente.js';
import { TIMES, textosAproveitamento } from '../core/times.js';
import { faltamParaEquipes, avisoCurtoEquipes, nomeDaEquipe } from '../core/equipes.js';
import { MapaTV } from './mapa-tv.js';
import { QuadroDesenho } from './quadro-desenho.js';
import { QuemCaiu, LorotaRevelada, Suspeitos } from './enganar-tv.js';
import { TelaEquipes, PlacarEquipes, RankingEquipes, TelaRouboEquipes, PodioEquipes } from './equipes-tv.js';
import { TelaPresente } from './presente-tv.js';
import { abrirSala } from '../rede/sala.js';
import { carregarBanco, lerHistorico, gravarHistorico, marcarUsadas, juntarVistas } from './banco.js';
import { criarRoteiro } from './roteiro.js';
import { guardarPartida, restaurarPartida } from '../core/guardar.js';
import { gravarGuardada, soltarAba, pegarVez } from './guardada.js';
import * as som from './som.js';
import * as palco from './palco.js';
import {
  Avatar, Apresentador, Logo, CORES_RESPOSTA, LETRAS, CORES_9, LETRAS_9, pontos, ordinal, precarregar, srcPersonagem, movimento,
} from '../comum/visual.js';
import { Cartazes } from './cartazes.js';
import { QUADROS, quadroDaTela, coresQuadro, cenarioDoQuadro, LogoQuadro, IconeQuadro } from '../comum/quadros.js';
import { retratoPartida, empacotar, desempacotar } from '../comum/espelho.js';
import { registrar, novoIdPartida, perguntasVistasPor } from '../comum/registro.js';
import { aparelho } from '../comum/aparelho.js';

let partida;
let roteiro;
let sala;
let codigo = null;
let erroRede = null;
let escala = 1;
let redesenhar = () => {};
// espelho (jogador no computador): a tela da TV desenhada a partir do estado que a TV manda;
// clicar numa alternativa responde
let aoClicar = null;
let cascaEspelho = null;
let espelhoEnviado = '';
let historicoTV = null;
let versaoCena = 0;
const urlBase = `${location.origin}${location.pathname.replace(/index\.html$/, '')}`;
const urlCurta = urlBase.replace(/^https?:\/\//, '').replace(/\/$/, '');

function qrSvg(texto) {
  const q = qrcode(0, 'M');
  q.addData(texto);
  q.make();
  return q.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
}

/** Atraso negativo para os personagens não balançarem todos juntos. */
const defasagem = (k, ciclo = 2.6) => `--atraso:${(-((k * 0.37) % ciclo)).toFixed(2)}s`;

// ------------------------------------------------------------ estúdio

/** Gira a forma de uma engrenagem (dentes alternando raio). */
function formaEngrenagem(dentes = 10, dentro = 38, fora = 48) {
  const pts = [];
  for (let i = 0; i < dentes * 2; i += 1) {
    const r = i % 2 ? dentro : fora;
    for (const k of [i, i + 1]) {
      const a = (k / (dentes * 2)) * Math.PI * 2;
      pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
    }
  }
  return `M${pts.join(' L')} Z M66,50 A16,16 0 1,0 34,50 A16,16 0 1,0 66,50 Z`;
}
const ENGRENAGEM = html`<svg viewBox="0 0 100 100"><path d=${formaEngrenagem()} fill-rule="evenodd" /></svg>`;
const COROA = html`<svg viewBox="0 0 100 70"><path d="M5 22 L28 44 L50 6 L72 44 L95 22 L85 66 H15 Z" /></svg>`;
// chama de desenho animado: a mesma silhueta em três camadas (vermelha, laranja e amarela),
// cada uma tremendo num ritmo; fica atrás do personagem e só as línguas aparecem
const FOGO_D = 'M50 100 C24 100 10 86 10 68 C10 56 16 48 20 36 C24 44 27 49 31 51 C29 37 34 22 45 6 C47 22 55 31 59 41 C62 33 66 27 72 21 C73 35 79 43 83 52 C85 47 87 43 90 39 C93 50 92 62 90 72 C87 90 72 100 50 100 Z';
const CHAMA = html`<svg viewBox="0 0 100 100" aria-hidden="true"><g class="ch ch1"><path d=${FOGO_D} /></g><g class="ch ch2"><path d=${FOGO_D} /></g><g class="ch ch3"><path d=${FOGO_D} /></g></svg>`;

// posições fixas (sorteadas uma vez) das estrelinhas do pódio e das lâmpadas do lobby
const BRILHOS = Array.from({ length: 14 }, (_, i) => ({
  x: (i * 53 + 7) % 96, y: 6 + ((i * 29) % 52), d: ((i * 0.61) % 2.4).toFixed(2), s: 10 + ((i * 7) % 14),
}));

function Cenario({ q }) {
  return html`<div class="cenario">
    <div class=${`cen cen-${q}`} key=${q} style=${`background-image:url(img/cenarios/${cenarioDoQuadro(q)}.webp)`}></div>
    <div class="cen-tinta"></div>
  </div>`;
}

// os quadros novos reaproveitam a cenografia de um parecido
const CENOGRAFIA_DE = {
  campainha: 'multipla', antesdepois: 'raciocinio', ultimo: 'desempate', ladrao: 'aposta',
  emoji: 'pistas', fuja: 'pensou', ditado: 'multipla', provavel: 'berlinda',
  lorota: 'pistas', ondefica: 'raciocinio', rabisco: 'pensou', fotos: 'raciocinio', x1: 'desempate', codeboom: 'raciocinio', genius: 'raciocinio', jogodamemoria: 'raciocinio', impostor: 'pistas', presente: 'pistas', quemescreveu: 'pistas', cassino: 'aposta', times: 'multipla', equipes: 'multipla',
  relampago: 'vf',
};

/** Elementos de cenário de cada quadro, atrás do conteúdo e longe do centro. */
function Cenografia({ q: quadro }) {
  const q = CENOGRAFIA_DE[quadro] ?? quadro;
  switch (q) {
    case 'multipla':
      return html`<div class="cenografia cg-multipla" key=${q}>
        ${CORES_RESPOSTA.map((c, i) => html`<i class=${`painel p${i}`} style=${`--cor:${c}`}></i>`)}
        <i class="varredura"></i>
      </div>`;
    case 'pistas':
      return html`<div class="cenografia cg-pistas" key=${q}>
        <i class="cone"></i>
        <span class="lupa-fundo"><${IconeQuadro} q="pistas" /></span>
        ${[0, 1, 2, 3, 4].map((i) => html`<b class=${`interroga i${i}`}>?</b>`)}
      </div>`;
    case 'raciocinio':
      return html`<div class="cenografia cg-raciocinio" key=${q}>
        <i class="grade"></i>
        <span class="engrenagem e1">${ENGRENAGEM}</span>
        <span class="engrenagem e2">${ENGRENAGEM}</span>
        <span class="engrenagem e3">${ENGRENAGEM}</span>
        <span class="lampada-fundo"><${IconeQuadro} q="raciocinio" /></span>
      </div>`;
    case 'vf':
      return html`<div class="cenografia cg-vf" key=${q}>
        <i class="metade-v"></i><i class="metade-f"></i>
        <span class="raio-fundo"><${IconeQuadro} q="vf" /></span>
        <span class="raio-lado esq"><${IconeQuadro} q="vf" /></span>
        <span class="raio-lado dir"><${IconeQuadro} q="vf" /></span>
      </div>`;
    case 'pensou':
      return html`<div class="cenografia cg-pensou" key=${q}>
        ${[0, 1, 2, 3, 4, 5].map((i) => html`<span class=${`balao-fundo b${i}`}><${IconeQuadro} q="pensou" /></span>`)}
      </div>`;
    case 'aposta':
      return html`<div class="cenografia cg-aposta" key=${q}>
        <i class="feltro"></i>
        ${[0, 1, 2, 3, 4, 5, 6].map((i) => html`<span class=${`ficha-fundo f${i}`}><${IconeQuadro} q="aposta" /></span>`)}
      </div>`;
    case 'berlinda':
      return html`<div class="cenografia cg-berlinda" key=${q}>
        <i class="foco"></i><i class="escuro"></i>
      </div>`;
    case 'desempate':
      return html`<div class="cenografia cg-desempate" key=${q}>
        <i class="pulso"></i><i class="foco"></i><i class="escuro"></i>
      </div>`;
    case 'podio':
      return html`<div class="cenografia cg-podio" key=${q}>
        <i class="raios"></i>
        ${BRILHOS.map((b) => html`<i class="brilho" style=${`left:${b.x}%;top:${b.y}%;width:${b.s}px;height:${b.s}px;animation-delay:${b.d}s`}></i>`)}
      </div>`;
    default:
      return html`<div class="cenografia cg-lobby" key="lobby">
        ${Array.from({ length: 18 }, (_, i) => html`<i class="lampada" style=${`left:${2.5 + i * 5.6}%;animation-delay:${(i % 2) * 0.6}s`}></i>`)}
      </div>`;
  }
}

/** Faixas diagonais nas cores do quadro que cobrem a tela nas trocas. */
function Vinheta() {
  const v = roteiro.cena.vinheta;
  if (v.estado === 'fora') return null;
  return html`<div class=${`vinheta ${v.estado} tipo-${v.tipo}`} style=${coresQuadro(v.quadro)}>
    <i class="fx1"></i><i class="fx2"></i><i class="fx3"></i><i class="fx4"></i>
    <div class="vinheta-miolo">
      ${v.tipo === 'quadro'
        ? html`<${IconeQuadro} q=${v.quadro} classe="vinheta-icone" /><div class="[font-family:var(--fonte-forte)] [font-size:100px] [line-height:1] [color:#fff] tw-uppercase [text-shadow:0_8px_0_var(--q1),_0_16px_30px_rgba(0,_0,_0,_.45)]">${QUADROS[v.quadro]?.nome}</div>`
        : html`<${Logo} classe="medio" />`}
    </div>
  </div>`;
}

/** Enquadramento da câmera em cada momento. */
function plano() {
  const c = roteiro.cena;
  switch (partida.fase) {
    case 'aberturaRodada': return 'abertura';
    case 'apostando': case 'lendo': case 'cassinoMinima': case 'cassinoIr': case 'cassinoAposta': case 'cassinoPaga': return 'leitura';
    case 'respondendo': case 'roubando': case 'desafiando': case 'x1Votando': case 'pistasVotando': case 'presenteEntregando': case 'presenteDecidindo': case 'coringa': case 'escolhendoCodigo': case 'chutandoBoom': case 'relampago': case 'geniusJogando': case 'impostorEscrevendo': case 'impostorVotando': case 'qeEscrevendo': case 'qeVotando': return 'resposta';
    case 'impostorMostrando': case 'qeVazio': case 'timesSorteio': case 'equipesSorteio': case 'equipesNome': return 'leitura';
    case 'equipesProntas': return 'revela';
    case 'timesResultado': return partida.times?.revelado ? 'revela' : 'suspense';
    case 'qeRevelando': return partida.qe?.revelado ? 'revela' : 'suspense';
    case 'impostorResultado': return partida.impostor?.revelado ? 'revela' : 'suspense';
    case 'presenteAbrindo': return partida.grego?.revelado ? 'revela' : 'suspense';
    case 'revelandoBoom': case 'boomFinal': case 'geniusResultado': return 'revela';
    case 'revelando': return c.detalhe ? 'revela' : 'suspense';
    case 'ranking': case 'fimRodada': return 'placar';
    case 'podio': return c.podioPasso >= 3 ? 'campeao' : 'podio';
    default: return 'geral';
  }
}

// ------------------------------------------------------------ peças

function Topo({ q }) {
  const r = partida.rodada;
  const mostrarRodada = r && !['lobby', 'podio'].includes(partida.fase) && q !== 'equipes';
  // "Pergunta 2 de 5" fica aqui em cima: a linha de baixo é do placar ao vivo
  const naPergunta = ['apostando', 'pistasVotando', 'lendo', 'respondendo', 'revelando', 'cassinoMinima', 'cassinoIr', 'cassinoAposta', 'cassinoPaga'].includes(partida.fase) && !partida.desempate && r;
  const numeroPergunta = partida.modo === 'presente' && partida.grego && FASES_PRESENTE.includes(partida.fase) ? `Presente ${partida.grego.n} de ${partida.totalPresentes}`
    : naPergunta ? `${partida.bomba ? 'Balão' : 'Pergunta'} ${partida.perguntaIdx + 1} de ${r.perguntas.length}` : null;
  return html`<header class="topo">
    <${Logo} classe="pequeno" />
    <div class="topo-meio">
      ${mostrarRodada ? html`
        ${!partida.desempate ? html`<span class="[font-size:24px] tw-uppercase [letter-spacing:.06em] [opacity:.85]">Rodada ${partida.rodadaIdx + 1} de ${partida.rodadas.length}</span>` : ''}
        <${LogoQuadro} q=${q} mini />
        ${numeroPergunta ? html`<span class="[font-size:24px] tw-uppercase [letter-spacing:.06em] [opacity:.85]">${numeroPergunta}</span>` : ''}
        ${r.dobro && partida.rodadas.length > 1 && !partida.desempate ? html`<span class="selo-dobro tw-inline-block tw-bg-ouro tw-text-[#3a2400] tw-font-black tw-uppercase tw-rounded-[10px] tw-px-[.6em] tw-py-[.1em] tw-text-[length:.8em]">vale dobro</span>` : ''}` : ''}
    </div>
    <div class="topo-sala">${codigo ? html`Entre na sala <b>${codigo}</b>` : 'Abrindo sala…'}</div>
  </header>`;
}

function Ze() {
  const { bolha: b, humor, falando } = roteiro.cena;
  const h = partida.pausa ? 'piscando' : humor;
  const ref = useRef(null);
  const anterior = useRef(h);
  // pulinho a cada troca de expressão
  useEffect(() => {
    if (anterior.current !== h && ref.current?.animate) {
      ref.current.animate([
        { transform: 'translateY(0) scale(1)' },
        { transform: 'translateY(-16px) scale(1.05)' },
        { transform: 'translateY(0) scale(1)' },
      ], { duration: 380, easing: 'ease-out' });
    }
    anterior.current = h;
  }, [h]);
  return html`<div class="ze-canto">
    <div class="tw-absolute [inset:0]" ref=${ref}><${Apresentador} humor=${h} falando=${falando && !partida.pausa} /></div>
    ${b ? html`<div class="bolha" key=${b}>${b}</div>` : ''}
  </div>`;
}

function QR({ grande = false }) {
  if (!codigo) return html`<div class=${`qr ${grande ? 'grande' : ''} carregando`}>Abrindo sala…</div>`;
  return html`<div class=${`qr ${grande ? 'grande' : ''}`} dangerouslySetInnerHTML=${{ __html: qrSvg(`${urlBase}?s=${codigo}`) }}></div>`;
}

// ------------------------------------------------------------ lobby

function Lobby() {
  const jogadores = partida.ordem.map((id) => partida.jogador(id)).filter((j) => !j.saiu);
  const diretor = partida.diretor ? partida.jogador(partida.diretor) : null;
  const cfg = partida.config;
  const pacote = PACOTES[cfg.pacote];
  // sala cheia: os personagens encolhem para caber as quatro fileiras
  const tam = jogadores.length <= 3 ? 176 : jogadores.length <= 4 ? 154 : jogadores.length <= 8 ? 132 : jogadores.length <= 12 ? 96 : 76;
  return html`<div class="lobby">
    <div class="lobby-esq">
      <${Logo} classe="grande" />
      <${QR} grande />
      <p class="lobby-instrucao">Aponte a câmera do celular para o código<br />
        ou entre em <b>${urlCurta}</b> e digite <b class="codigo">${codigo ?? '····'}</b></p>
      <p class="lobby-longe">O jogo inteiro aparece no celular. Tem gente em outro lugar? Toque em <b>Convidar quem está longe</b>, no seu celular.</p>
      ${som.estadoSom() === 'travado'
        ? html`<p class="lobby-voz travado">🔇 A TV segurou o som: aperte OK no controle</p>` : ''}
    </div>
    <div class="lobby-dir">
      <header class="lobby-partida">
        <h2>${pacote ? html`Partida ${pacote.nome} <small>cerca de ${pacote.minutos} min</small>` : 'Partida personalizada'}</h2>
        <p>${diretor
          ? html`👑 <b>${diretor.nome}</b> escolhe os jogos<br />e aperta <b>Começar</b> no celular`
          : html`Quem entrar primeiro<br />escolhe os jogos no celular`}</p>
      </header>
      <${Cartazes} rodadas=${cfg.rodadas} />
      <div class="lobby-palco">
        <h2>Jogadores <small>${jogadores.length} de ${MAX_JOGADORES}</small>${cfg.equipes ? html`<span class="lobby-equipes"><b>👥 Modo Equipes</b> ${avisoCurtoEquipes(jogadores.filter((j) => j.conectado).length) ?? ''}</span>` : ''}</h2>
        <div class=${`lobby-jogadores ${jogadores.length > 12 ? 'lotado' : jogadores.length > 8 ? 'cheio' : ''}`}>
          ${jogadores.map((j, k) => html`<div class=${`cartao-jogador ${movimento(j.personagem)} ${j.conectado ? '' : 'fora'}`} key=${j.id} style=${defasagem(k)} data-jogador=${j.id}>
            <i class="foco-chegada"></i>
            <${Avatar} id=${j.personagem} tamanho=${`${tam}px`} figura />
            <span class="nome">${j.nome}</span>
            ${j.id === partida.diretor ? html`<i class="coroa" title="Diretor do jogo">👑</i>` : ''}
          </div>`)}
          ${jogadores.length === 0 ? html`<p class="vazio">Ninguém ainda. Quem vai ser o primeiro?</p>` : ''}
        </div>
      </div>
    </div>
  </div>`;
}

// ------------------------------------------------------------ abertura do quadro

function AberturaRodada() {
  const r = partida.rodada;
  const q = r.tipo;
  const v = roteiro.cena.vinheta.estado;
  const ativa = v !== 'entrando' && v !== 'cheia';
  return html`<div class=${`abertura ${ativa ? 'ativa' : ''}`}>
    <div class="abertura-num">Rodada ${partida.rodadaIdx + 1} <small>de ${partida.rodadas.length}</small></div>
    <div class="abertura-logo"><${LogoQuadro} q=${q} /><i class="brilho-passa"></i></div>
    <p class="abertura-slogan">${QUADROS[q].slogan}</p>
    ${r.dobro && partida.rodadas.length > 1 ? html`<div class="carimbo-dobro">Vale dobro!</div>` : ''}
  </div>`;
}

// ------------------------------------------------------------ pergunta

function Cronometro() {
  if (!['equipesNome', 'respondendo', 'apostando', 'roubando', 'desafiando', ...FASES_VOTO_DUELO, 'presenteEntregando', 'presenteDecidindo', 'coringa', 'escolhendoCodigo', 'chutandoBoom', 'cassinoMinima', 'cassinoIr', 'cassinoAposta', 'cassinoPaga'].includes(partida.fase) || partida.prazo == null) return html`<div class="cronometro parado"></div>`;
  const agora = partida.pausa ? partida.pausa.inicio : Date.now();
  const resta = Math.max(0, partida.prazo - agora);
  const seg = Math.ceil(resta / 1000);
  const total = partida.duracao || partida.limiteMs();
  return html`<div class=${`cronometro ${seg <= 5 ? 'urgente' : ''}`}>
    <${BarraTempo} key=${`${partida.prazo}-${Boolean(partida.pausa)}`} total=${total} resta=${resta} parada=${Boolean(partida.pausa)} />
    <span class="cronometro-seg" key=${seg}>${seg}</span>
  </div>`;
}

/**
 * A barra corre sozinha (animação CSS só de transform): a TV não redesenha para ela andar.
 * O ponto de partida é fixado ao montar; mudar o atraso depois faria a barra pular.
 */
function BarraTempo({ total, resta, parada }) {
  const [estilo] = useState(() => `animation-duration:${total}ms;animation-delay:-${Math.max(0, total - resta)}ms;${parada ? 'animation-play-state:paused' : ''}`);
  return html`<div class="cronometro-barra" style=${estilo}></div>`;
}

/** Quem marcou cada opção (aparece na revelação). */
function quemMarcou(valor) {
  const res = partida.resultado?.porJogador ?? {};
  return Object.entries(res).filter(([, r]) => r.respondeu && r.valor === valor).map(([id]) => partida.jogador(id));
}

function Marcaram({ valor }) {
  const quem = quemMarcou(valor);
  if (!quem.length) return html`<span class="alt-quem vazio">ninguém</span>`;
  return html`<span class="alt-quem">
    ${quem.slice(0, 6).map((j, k) => html`<span class="voto" key=${j.id} style=${`--k:${k}`}><${Avatar} id=${j.personagem} tamanho="56px" /></span>`)}
    ${quem.length > 6 ? html`<b>+${quem.length - 6}</b>` : ''}
  </span>`;
}

/** No espelho do computador, as opções da tela respondem ao clique (quando dá para responder). */
function clicavel() {
  if (!aoClicar || partida.fase !== 'respondendo' || partida.campainha || partida.bomba || partida.duelo) return false;
  const eu = aoClicar.id;
  return partida.participantes().includes(eu) && !partida.respostas.has(eu);
}
function clicar(valor, rotulo) {
  if (clicavel()) aoClicar.responder(valor, rotulo);
}

/**
 * As 4 alternativas. Enquanto o Zé lê a pergunta elas ficam invisíveis, mas guardando o
 * lugar: quando aparecem, nada na tela muda de posição.
 */
function Alternativas({ q, revelado }) {
  const m = partida.desempate ? null : partida.mini;
  // Às Cegas: primeiro só as alternativas (com texto); depois só as letras
  const cegas = m?.tipo === 'cegas' && !revelado ? m.etapa : null;
  // pausado na hora de decorar: elas somem, senão dava para decorar com calma
  const escondidas = (partida.fase === 'lendo' && cegas !== 'alternativas') || (cegas === 'alternativas' && Boolean(partida.pausa));
  const sumidas = partida.sumidas(Date.now());
  return html`<div class=${`alternativas ${escondidas ? 'escondidas' : ''} ${cegas === 'pergunta' ? 'sem-texto' : ''}`} aria-hidden=${escondidas ? 'true' : null}>
    ${q.alternativas.map((a, i) => html`<div class=${`alt ${revelado ? (i === q.correta ? 'certa' : 'errada') : ''} ${clicavel() && !sumidas.includes(i) ? 'clicavel' : ''} ${sumidas.includes(i) ? 'sumiu' : ''}`} style=${`--cor:${CORES_RESPOSTA[i]};--i:${i}`}
        onClick=${() => clicar(i, `${LETRAS[i]} · ${a}`)}>
      <b class="alt-letra">${LETRAS[i]}</b>
      <span class="alt-texto">${a}</span>
      ${revelado ? html`<${Marcaram} valor=${i} />` : ''}
      ${revelado && i === q.correta ? html`<i class="selo-certo">✔</i>` : ''}
    </div>`)}
  </div>`;
}

function Memoria({ q }) {
  const fase = partida.fase === 'lendo' ? roteiro.cena.memoria : 'depois';
  if (fase === 'antes') return html`<div class="memoria-aviso">Memorize a sequência!</div>`;
  if (fase === 'mostrando') {
    return html`<div class="memoria-seq">${q.sequencia.map((e, i) => html`<span style=${`animation-delay:${i * 0.12}s`}>${e}</span>`)}</div>`;
  }
  return html`<${Enunciado} texto=${q.enunciado} /><${Alternativas} q=${q} revelado=${partida.fase === 'revelando' && roteiro.cena.detalhe} />`;
}

function Enunciado({ texto, grande }) {
  const tam = texto.length > 110 ? 'p' : texto.length > 70 ? 'm' : 'g';
  return html`<div class=${`enunciado tam-${grande ? 'g' : tam}`}>${texto}</div>`;
}

function VerdadeiroFalso({ q, revelado }) {
  const classe = (v) => (revelado ? (q.verdadeiro === v ? 'certa' : 'errada') : '');
  return html`<${Enunciado} texto=${q.afirmacao} />
    <div class="tw-grid [grid-template-columns:1fr_1fr] [gap:30px]">
      <div class=${`vf-op verdadeiro ${classe(true)} ${clicavel() ? 'clicavel' : ''}`} onClick=${() => clicar(true, 'Verdadeiro')}><span>Verdadeiro</span>${revelado ? html`<${Marcaram} valor=${true} />` : ''}</div>
      <div class=${`vf-op falso ${classe(false)} ${clicavel() ? 'clicavel' : ''}`} onClick=${() => clicar(false, 'Falso')}><span>Falso</span>${revelado ? html`<${Marcaram} valor=${false} />` : ''}</div>
    </div>
    ${revelado && !q.verdadeiro && q.explicacao ? html`<div class="explicacao">${q.explicacao}</div>` : ''}`;
}

/** Antes ou Depois: as duas cartas; na revelação aparecem os anos. */
function AntesDepois({ q, revelado }) {
  return html`<div class="ad-titulo">O que veio primeiro?${q.criterio ? html`<small>${q.criterio}</small>` : ''}</div>
    <div class="tw-relative tw-grid [grid-template-columns:1fr_1fr] [gap:110px] [padding:0_40px]">
      ${q.opcoes.map((o, i) => html`<div class=${`ad-carta c${i} ${revelado ? (i === q.correta ? 'certa' : 'errada') : ''} ${clicavel() ? 'clicavel' : ''}`} key=${i} onClick=${() => clicar(i, o)}>
        <span class="ad-texto">${o}</span>
        ${revelado ? html`<b class="ad-ano">${q.anos[i]}</b>` : ''}
        ${revelado ? html`<${Marcaram} valor=${i} />` : ''}
        ${revelado && i === q.correta ? html`<i class="selo-certo">✔</i>` : ''}
      </div>`)}
      <span class="ad-ou">ou</span>
    </div>`;
}

/** Separa os emojis um a um (aparelho sem Intl.Segmenter: por caractere, sem o seletor de cor). */
function separarEmojis(s) {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) return [...new Intl.Segmenter('pt', { granularity: 'grapheme' }).segment(s)].map((x) => x.segment);
  return s.match(/\p{Extended_Pictographic}\uFE0F?/gu) ?? [s];
}

const FEMININOS = new Set(['Série', 'Novela', 'Música', 'Expressão', 'Comida']);
const artigoTipo = (t) => (FEMININOS.has(t) ? 'uma' : 'um');

/** Emojinário: os emojis grandes; a dica entra no meio do tempo e a resposta na revelação. */
function Emojinario({ q, revelado }) {
  const dica = partida.dicaEmoji || partida.fase === 'revelando';
  return html`<div class="emoji-titulo">Que charada é essa?</div>
    <div class="emoji-charada">${separarEmojis(q.emojis).map((s, i) => html`<span style=${`--i:${i}`} key=${i}>${s}</span>`)}</div>
    <div class="emoji-tipo">É ${artigoTipo(q.dica)} <b>${String(q.dica).toLowerCase()}</b></div>
    <div class=${`emoji-dica ${dica ? 'aberta' : ''}`}>${dica ? html`Dica: <b class="letras">${dicaLetras(q.resposta)}</b>` : 'Já já aparecem as primeiras letras…'}</div>
    ${revelado ? html`<div class="resposta-grande">${q.resposta}</div>` : ''}`;
}

/** Fuja da Maioria: as opções; na revelação, quantos foram em cada uma e quem fugiu. */
function FujaMaioria({ q, revelado }) {
  const f = partida.resultado?.fuja;
  const dist = partida.resultado?.distribuicao ?? [];
  return html`<${Enunciado} texto=${q.pergunta} />
    <div class=${`fuja-opcoes n${q.opcoes.length}`}>
      ${q.opcoes.map((o, i) => {
        const fugiu = revelado && f?.vencedoras.includes(i);
        return html`<div class=${`fuja-op ${revelado ? (fugiu ? 'fugiu' : 'maioria') : ''}`} style=${`--cor:${CORES_RESPOSTA[i]};--i:${i}`} key=${i}>
          <b class="alt-letra">${LETRAS[i]}</b>
          <span class="alt-texto">${o}</span>
          ${revelado ? html`<span class="[background:rgba(0,0,0,.35)] [border-radius:999px] [min-width:64px] [padding:2px_16px] tw-text-center [font-size:40px]">${dist[i] ?? 0}</span><${Marcaram} valor=${i} />` : ''}
          ${fugiu ? html`<i class="fuja-selo">${f.sozinho ? 'sozinho!' : 'fugiu!'}</i>` : ''}
        </div>`;
      })}
    </div>
    ${!revelado ? html`<div class="dica">Escolha o que <b>pouca gente</b> vai escolher</div>` : ''}`;
}

/** Quem é Mais Provável?: antes, quem pode receber voto; na revelação, o pódio dos votos. */
function MaisProvavel({ q, revelado }) {
  const pv = partida.resultado?.provavel;
  if (!revelado || !pv) {
    return html`<${Enunciado} texto=${q.pergunta} />
      <div class="dica">Vote no celular em alguém da sala</div>`;
  }
  const max = pv.votos[0]?.n ?? 0;
  return html`<div class="enunciado tam-p">${q.pergunta}</div>
    <div class="tw-flex tw-flex-col [gap:14px] [width:min(1300px,_100%)] [align-self:center]">
      ${pv.votos.slice(0, 5).map((x, k) => {
        const j = partida.jogador(x.id);
        const topo = pv.maisVotados.includes(x.id);
        return html`<div class=${`provavel-linha ${topo ? 'mais-votado' : ''}`} style=${`--k:${k}`} key=${x.id}>
          <span class="tw-relative tw-flex tw-justify-center">${topo ? html`<i class="provavel-coroa">${COROA}</i>` : ''}<${Avatar} id=${j?.personagem} tamanho=${topo ? '120px' : '84px'} figura /></span>
          <span class="provavel-nome">${j?.nome}</span>
          <span class="provavel-barra"><i style=${`width:${max ? (x.n / max) * 100 : 0}%`}></i><b>${x.n} ${x.n === 1 ? 'voto' : 'votos'}</b></span>
        </div>`;
      })}
      ${!pv.votos.length ? html`<div class="grupo vazio">Ninguém votou!</div>` : ''}
    </div>`;
}

/**
 * Onde Fica Isso?: a foto do Wikimedia Commons, sempre com o crédito (a licença pede).
 * Se não carregar (sem internet, arquivo apagado), avisa em vez de deixar o quadro vazio.
 */
function Foto({ img, classe = '' }) {
  const [erro, setErro] = useState(false);
  return html`<figure class=${`foto-tv ${classe}`}>
    ${erro ? html`<div class="[padding:60px_80px] [border-radius:22px] [background:rgba(0,0,0,.4)] [font-size:34px] tw-font-extrabold">📷 A foto não carregou</div>`
      : html`<img src=${img.tv} alt="" decoding="async" onError=${() => setErro(true)} />`}
    <figcaption>${creditoFoto(img)}</figcaption>
  </figure>`;
}

/** Baixa antes as fotos da pergunta atual e das duas próximas (a TV não espera a foto chegar). */
const fotosPedidas = new Set();
function preCarregarFotos() {
  const rodada = partida.rodada;
  if (!rodada) return;
  const seguintes = rodada.perguntas.slice(Math.max(0, partida.perguntaIdx), Math.max(0, partida.perguntaIdx) + 3);
  const proxima = partida.rodadas[partida.rodadaIdx + 1]?.perguntas[0];
  for (const q of [partida.pergunta, ...seguintes, proxima]) {
    const src = q?.cena ? imagemDaCena(q).tv : q?.imagem?.tv;
    if (!src || fotosPedidas.has(src)) continue;
    fotosPedidas.add(src);
    const im = new Image();
    im.decoding = 'async';
    im.src = src;
  }
}

/**
 * Jogo da Memória: a imagem enche a tela por alguns segundos, some, e só então aparecem a pergunta
 * e as alternativas. Na revelação ela volta, com a resposta destacada.
 */
function ImagemMemoria({ q, resta = null, marcada = false }) {
  const [erro, setErro] = useState(false);
  const faltavam = /NÃO/.test(q.pergunta); // aí o destaque mostra as que estavam na imagem
  return html`<div class="cena-area"><div class="cena-quadro">
    ${erro ? html`<div class="cena-erro">🖼️ A imagem não carregou</div>`
      : html`<img src=${imagemDaCena(q).tv} alt="" onError=${() => setErro(true)} />`}
    ${marcada && !erro ? (q.marcas ?? []).map(([x, y, w, h]) => html`<i class=${`cena-marca ${faltavam ? 'estava' : ''}`} style=${`left:${x}%;top:${y}%;width:${w}%;height:${h}%`}></i>`) : ''}
    ${resta ? html`<b class="cena-conta" key=${resta}>${resta}</b>` : ''}
    ${q.foto && !erro ? html`<small class="cena-credito">${creditoFoto(q.foto)}</small>` : ''}
  </div></div>`;
}

function JogoMemoria({ q, revelado }) {
  const im = partida.imagem;
  if (partida.fase === 'lendo' && im?.etapa === 'antes') {
    return html`<div class="cena-aviso"><span class="cena-olho"><${IconeQuadro} q="jogodamemoria" /></span>
      <b>${im.repetida ? 'A mesma imagem, outra pergunta!' : 'Decore a imagem!'}</b></div>`;
  }
  // pausado com a imagem na tela: ela some, senão dava para decorar com calma
  if (partida.fase === 'lendo' && im?.etapa === 'mostrando') {
    return partida.pausa ? null : html`<${ImagemMemoria} q=${q} resta=${im.resta} key=${q.id} />`;
  }
  if (!revelado) return html`<${Enunciado} texto=${q.pergunta} /><${Alternativas} q=${q} revelado=${false} />`;
  return html`<div class="foto-titulo">${q.pergunta}</div>
    <div class="cena-revela"><${ImagemMemoria} q=${q} marcada key=${q.id} /><${Alternativas} q=${q} revelado /></div>`;
}

/** Lorota: a palavra; depois as definições para votar; na revelação, quem inventou e quem caiu. */
function Lorota({ q, revelado }) {
  const L = partida.lorota;
  const lr = partida.resultado?.lorota;
  const palavra = html`<div class="lorota-palavra"><small>O que significa</small><b>${q.palavra}</b></div>`;
  if (!L || L.etapa === 'escrever' || !L.opcoes) {
    return html`${palavra}<div class="dica">Invente no celular um significado com <b>cara de verdade</b></div>`;
  }
  if (revelado && lr) return html`${palavra}<${LorotaRevelada} opcoes=${lr.opcoes} jogador=${(id) => partida.jogador(id)} cores=${CORES_9} cheia=${partida.participantes().length > 8} />`;
  return html`${palavra}<div class=${`lorota-opcoes n${L.opcoes.length}`}>
      ${L.opcoes.map((o, i) => html`<div class="lorota-op" style=${`--cor:${CORES_9[i]};--i:${i}`} key=${i}>
          <b class="alt-letra">${LETRAS_9[i]}</b><span class="alt-texto">${o.texto}</span></div>`)}
    </div>
    <div class="dica">Vote no celular na definição <b>verdadeira</b></div>`;
}

/** Onde Fica?: o mapa vazio enquanto respondem; na revelação, a estrela e o pino de cada um. */
function OndeFica({ q, revelado }) {
  const res = partida.resultado?.porJogador;
  const pinos = revelado && res ? Object.entries(res).filter(([id]) => partida.respostas.has(id)).map(([id, r]) => {
    const j = partida.jogador(id);
    const v = partida.respostas.get(id).valor;
    return { id, lat: v.lat, lon: v.lon, km: r.km, nome: j?.nome, src: srcPersonagem(j?.personagem, r.pontos > 0 ? 'acertou' : null) };
  }) : [];
  return html`<div class="local-titulo">Onde fica <b>${q.lugar}</b>?${revelado ? html` <span class="local-onde">${q.onde}</span>` : ''}</div>
    <div class=${`local-mapa mapa-${q.mapa}`}><${MapaTV} mapa=${q.mapa} certo=${revelado ? { lat: q.lat, lon: q.lon } : null} pinos=${pinos} /></div>
`;
}

/** Rabisco: o desenho ao vivo, a palavra escondida e os chutes errados passando. */
function Rabisco({ q, revelado }) {
  const R = partida.rabisco;
  if (!R) return null;
  const des = R.desenhista ? partida.jogador(R.desenhista) : null;
  const fim = partida.fase === 'revelando';
  const chutes = R.chutes.slice(-6).reverse();
  return html`<div class="[flex:1] [min-height:0] tw-grid [grid-template-columns:minmax(0,_1fr)_440px] [gap:28px]">
    <div class="[min-height:0] tw-flex"><${QuadroDesenho} key=${q.id} tracos=${R.tracos} geracao=${R.geracao} /></div>
    <div class="tw-flex tw-flex-col [gap:18px] [min-width:0]">
      ${des ? html`<div class="rabisco-tv-artista"><${Avatar} id=${des.personagem} tamanho="96px" figura humor=${revelado ? (partida.resultado?.rabisco?.acertaram ? 'acertou' : 'errou') : null} />
        <span><small>${partida.equipes ? html`Desenha para ${nomeEquipe(partida.ladoDe(R.desenhista))}` : 'Quem desenha'}</small><b>${des.nome}</b></span></div>` : ''}
      <div class=${`rabisco-tv-palavra ${fim ? 'aberta' : ''}`}>${fim ? q.palavra : mascaraPalavra(q.palavra, R.dica)}</div>
      ${!fim ? html`<div class="tw-flex tw-flex-col [gap:8px] [min-height:0] tw-overflow-hidden">
        ${chutes.length ? chutes.map((c, k) => html`<div class="rabisco-chute" key=${R.chutes.length - k}>
          <${Avatar} id=${partida.jogador(c.id)?.personagem} tamanho="40px" /><s>${c.texto}</s></div>`)
          : html`<div class="rabisco-chute vazio">${partida.equipes ? 'Só a equipe de quem desenha chuta!' : 'Chute no celular!'}</div>`}
      </div>` : ''}
    </div>
  </div>`;
}

function Pistas({ q, revelado }) {
  const fase = partida.fase;
  const d = partida.duelo;
  return html`<div class="tema-pistas">O tema é <b>${q.tema}</b></div>
    <div class="pistas">${q.pistas.map((p, i) => {
      const aberta = fase === 'revelando' || (fase === 'respondendo' && i <= partida.pistaIdx);
      // no duelo cada pista é de um: mostra de quem é e o palpite que veio nela
      const t = d?.tentativas.find((x) => x.pista === i);
      const daVez = fase === 'respondendo' && i === partida.pistaIdx;
      const dono = d && (t || daVez) ? partida.jogador(d.ids[i % d.ids.length]) : null;
      return html`<div class=${`pista ${aberta ? 'aberta' : ''} ${fase === 'respondendo' && i === partida.pistaIdx ? 'atual' : ''}`}>
        <span class="pista-n">${i + 1}</span>
        ${dono ? html`<span class="tw-shrink-0 tw-flex"><${Avatar} id=${dono.personagem} tamanho="58px" /></span>` : ''}
        <span class="[flex:1]">${aberta ? p : '?'}</span>
        ${t ? html`<span class=${`pista-palpite ${t.valor == null ? 'tempo' : t.acertou ? 'certo' : 'errado'}`}>${t.valor ?? 'tempo esgotado'}</span>` : ''}
        <span class="[font-size:30px] [opacity:.7]">${PONTOS.pistas[i]}</span>
      </div>`;
    })}${UltimaChance({ d, fase })}</div>
    ${revelado ? html`<div class="resposta-grande">${q.resposta}</div>` : ''}`;
}

/** Três Pistas: o adversário de quem tinha a 3ª pista tenta mais uma vez, com as três. */
function UltimaChance({ d, fase }) {
  if (!d || d.ids.length < 2) return '';
  const t = d.tentativas.filter((x) => x.pista === 2)[1];
  const agora = fase === 'respondendo' && d.vez === 3;
  if (!t && !agora) return '';
  const dono = partida.jogador(d.ids[1]);
  return html`<div class=${`pista aberta ultima-chance ${agora ? 'atual' : ''}`}>
    <span class="pista-n">!</span>
    <span class="tw-shrink-0 tw-flex"><${Avatar} id=${dono?.personagem} tamanho="58px" /></span>
    <span class="[flex:1]">Última chance</span>
    ${t ? html`<span class=${`pista-palpite ${t.valor == null ? 'tempo' : t.acertou ? 'certo' : 'errado'}`}>${t.valor ?? 'tempo esgotado'}</span>` : ''}
    <span class="[font-size:30px] [opacity:.7]">${PONTOS.pistas[2]}</span>
  </div>`;
}

/** Três Pistas: os dois do duelo; quem está na vez brilha. */
function PainelDuelo() {
  const d = partida.duelo;
  const revelado = partida.fase === 'revelando' && roteiro.cena.detalhe;
  const res = partida.resultado?.porJogador ?? {};
  const vez = partida.fase === 'respondendo' ? partida.daVez : null;
  return html`<div class="painel-duelo">${d.ids.map((id, k) => {
    const j = partida.jogador(id);
    const r = res[id];
    const estado = revelado ? (r?.acertou ? 'acertou' : 'errou') : vez === id ? 'na-vez' : vez ? 'espera' : '';
    return html`${k ? html`<b class="vs">VS</b>` : ''}<div class=${`pd-j ${estado} ${j.conectado ? '' : 'fora'}`} key=${id}>
      <${Avatar} id=${j.personagem} tamanho="150px" figura humor=${revelado ? (r?.acertou ? 'acertou' : 'errou') : null} />
      <span class="pd-nome">${marca(id)}${j.nome}</span>
      ${vez === id ? html`<span class="pd-vez">Sua vez!</span>` : ''}
      ${revelado ? html`<b class=${`faixa-pts ${r?.pontos ? '' : 'perda'}`}>${comSinal(r?.pontos)}</b>` : ''}
      <${Torcida} lado=${id} pagou=${revelado && r?.acertou} />
    </div>`;
  })}</div>`;
}

/** Faixa do mini-game da pergunta (o que vale e, na revelação, quem levou). */
function FaixaMini({ q, revelado }) {
  if (partida.desempate) return null;
  const nome = (id) => partida.jogador(id)?.nome ?? '';
  const res = revelado ? partida.resultado : null;
  const vale = (pts) => pontos(pts * (partida.rodada?.dobro ? 2 : 1)); // na última rodada tudo vale o dobro
  if (q.primeiroLeva) {
    const valor = vale(q.tipo === 'emoji' ? PONTOS.emojiRelampago : PONTOS.primeiroLeva);
    return html`<div class="faixa-mini">⚡ ${q.tipo === 'emoji' ? 'Emoji Relâmpago: ' : ''}Quem acertar primeiro leva ${valor}!${res?.primeiroLeva ? html` <b>${nome(res.primeiroLeva.vencedor) || 'Ninguém acertou'}</b>` : ''}</div>`;
  }
  if (q.ouro && q.tipo === 'vf') return html`<div class="faixa-mini ouro">✨ Frase de Ouro: vale ${vale(PONTOS.ouro)}!</div>`;
  const m = partida.mini;
  if (!m) return null;
  const rm = res?.mini;
  switch (m.tipo) {
    case 'sumindo': return html`<div class="faixa-mini">👻 Sumindo: ${PONTOS.sumindo.map(vale).join(' · ')}</div>`;
    case 'relampago': return html`<div class="faixa-mini">⚡ Relâmpago: 5 segundos, vale ${vale(PONTOS.relampago)}</div>`;
    case 'cegas': return html`<div class="faixa-mini">🙈 Às Cegas: ${m.etapa === 'alternativas' ? 'decore as respostas!' : 'lembra qual era qual?'}</div>`;
    case 'equipes': return html`<div class="faixa-mini equipes">🤝 Todos ou Ninguém: ${m.equipes.map((eq, k) => html`${k ? html` <i>×</i> ` : ''}<span class=${`equipe e${k} ${rm ? (rm.equipes[k].acertou ? 'ok' : 'nao') : ''}`}>${k ? '🟠' : '🔵'} ${eq.map(nome).join(', ')}${rm?.equipes[k].acertou ? ` +${vale(PONTOS.equipe)}` : ''}</span>`)}</div>`;
    case 'derruba': return html`<div class="faixa-mini">🎯 Derruba o Líder: <b>${nome(m.lider)}</b>${rm ? (rm.liderAcertou ? ` +${vale(PONTOS.derruba)}!` : ' errou!') : ''}</div>`;
    case 'escudo': return html`<div class="faixa-mini">🛡️ Vale escudo${rm ? html`: <b>${nome(rm.ganhou) || 'ninguém ganhou'}</b>` : ''}</div>`;
    case 'dueloSurpresa': return html`<div class="faixa-mini">⚔️ Duelo Surpresa: <b>${nome(m.ids[0])}</b> × <b>${nome(m.ids[1])}</b>. ${rm ? (rm.vencedor ? html`Venceu <b>${nome(rm.vencedor)}</b>!` : 'Ninguém acertou!') : partida.equipes ? 'Só os dois respondem' : `Palpites: ${Object.keys(m.palpites).length}`}</div>`;
    case 'coringa': return html`<div class="faixa-mini">🃏 Tema escolhido por <b>${nome(m.quem)}</b>${m.tema ? `: ${TEMAS_TV[m.tema] ?? m.tema}` : ''}</div>`;
    default: return null;
  }
}

/** Time contra Time: o placar dos times no alto da pergunta (só muda quando a resposta aparece). */
function PlacarTimes({ revelado }) {
  const T = partida.times;
  if (!T || partida.modo !== 'times') return null;
  const r = partida.fase === 'revelando' ? partida.resultado?.times : null;
  const placar = r && !revelado ? r.antes : T.placar;
  const textos = textosAproveitamento(placar);
  const comecou = placar.some((x) => x.possiveis);
  return html`<div class="placar-times">${TIMES.map((time, k) => html`${k ? html`<b class="pt-x">×</b>` : ''}<div class=${`pt-time t${k}`} key=${k}>
      <span class="pt-nome">${time.icone} ${time.nome}</span>
      <b class="pt-valor" key=${textos[k]}>${comecou ? textos[k] : '–'}</b>
      ${r && revelado ? html`<small>${r.pergunta[k].acertos} de ${r.pergunta[k].possiveis} ${r.pergunta[k].acertos === 1 ? 'acertou' : 'acertaram'}</small>`
        : comecou ? html`<small>${placar[k].acertos} de ${placar[k].possiveis} certas</small>` : ''}
    </div>`)}</div>`;
}

/** Time contra Time: o sorteio dos times e, no fim, quem venceu. */
function TelaTimes() {
  const T = partida.times;
  if (!T) return null;
  const fim = partida.fase === 'timesResultado';
  const r = fim && T.revelado ? partida.resultado?.times : null;
  const textos = textosAproveitamento(T.placar);
  const maior = Math.max(...T.ids.map((x) => x.length));
  const tam = maior <= 2 ? 170 : maior <= 4 ? 130 : maior <= 6 ? 104 : 84;
  const titulo = !fim ? 'Os times são…' : !r ? 'E o vencedor é…' : r.vazio ? 'Disputa encerrada'
    : !r.vencedores.length ? 'Ninguém pontuou!' : r.empate ? 'Empate!' : `${TIMES[r.vencedores[0]].nome} venceu!`;
  return html`<div class=${`tela-times ${fim ? 'fim' : 'sorteio'} ${r ? 'revelado' : ''}`}>
    ${r?.vencedores.length ? html`<div class="confete">${Array.from({ length: 40 }, (_, i) => html`<i style=${`left:${(i * 37) % 100}%;animation-delay:${(i % 10) * 0.32}s;background:${r.empate ? ['#2f80ff', '#ff8a1f'][i % 2] : [['#2f80ff', '#9cc7ff'], ['#ff8a1f', '#ffd0a0']][r.vencedores[0]][i % 2]}`}></i>`)}</div>` : ''}
    <h1 class="titulo" key=${titulo}>${titulo}</h1>
    <div class="times-quadros">${T.ids.map((ids, k) => {
      const venceu = r ? r.vencedores.includes(k) : null;
      return html`${k ? html`<b class="times-vs">×</b>` : ''}<section class=${`times-quadro t${k} ${venceu ? 'venceu' : r ? 'perdeu' : ''}`} key=${`${k}-${T.sorteio}`}>
        <h2>${TIMES[k].icone} Time ${TIMES[k].nome}</h2>
        ${fim ? html`<div class="times-pct"><b>${textos[k]}</b><small>${T.placar[k].acertos} de ${T.placar[k].possiveis} certas</small></div>` : ''}
        <div class="times-gente">${ids.map((id, i) => {
          const j = partida.jogador(id);
          return html`<div class=${`times-j ${j?.conectado ? '' : 'fora'}`} key=${id} style=${`--i:${i}`}>
            <${Avatar} id=${j?.personagem} tamanho=${`${fim ? Math.round(tam * 0.8) : tam}px`} figura humor=${r ? (venceu ? 'acertou' : 'errou') : null} />
            <span>${j?.nome}</span></div>`;
        })}</div>
        ${venceu ? html`<div class="times-bonus">+${pontos(r.bonus)} para cada um</div>` : ''}
      </section>`;
    })}</div>
    <p class="roubo-dica">${!fim ? 'Cada um responde por si. O time com a maior porcentagem de acertos leva o bônus!'
      : r?.vazio ? 'Um dos times ficou sem ninguém na sala: sem bônus.' : r?.empate ? 'Mesma porcentagem de acertos: os dois times levam o bônus.' : ''}</p>
  </div>`;
}

/** Coringa do Lanterna: o último colocado escolhe o tema da próxima pergunta. */
function TelaCoringa() {
  const c = partida.coringa;
  const j = partida.jogador(c.quem);
  return html`<div class=${`tela-roubo tela-x1 ${c.escolhido ? 'feito' : ''}`}>
    <${Cronometro} />
    <h1 class="titulo">${c.escolhido ? html`<b>${j.nome}</b> escolheu: ${TEMAS_TV[c.escolhido] ?? c.escolhido}` : html`Coringa! <b>${j.nome}</b> escolhe o tema`}</h1>
    <div class="[flex:1] [width:100%] tw-flex tw-items-center tw-justify-center [gap:220px]">
      <div class="roubo-ladrao">
        <${Avatar} id=${j.personagem} tamanho="230px" figura humor=${c.escolhido ? 'acertou' : null} />
        <span class="roubo-nome">${marca(j.id)}${j.nome}</span>
      </div>
      <div class="tw-flex tw-flex-wrap [gap:30px_40px] [max-width:980px] tw-justify-center coringa-temas">${c.temas.map((t, k) => html`<div class=${`roubo-alvo ${c.escolhido ? (c.escolhido === t ? 'vitima' : 'salvo') : ''}`} key=${t} style=${defasagem(k)}><span class="roubo-nome">${TEMAS_TV[t] ?? t}</span></div>`)}</div>
    </div>
    <p class="roubo-dica">${c.escolhido ? (c.automatico ? 'Demorou? O Zé escolheu.' : 'A próxima pergunta é desse tema!') : partida.equipes ? 'A equipe que está atrás escolhe o tema da próxima pergunta.' : 'Quem está em último ganha o poder de escolher o tema da próxima pergunta.'}</p>
  </div>`;
}

/** Os quatro pads do Genius (mini-game e rodada): `aceso` é a cor que está acesa agora (0 a 3, ou -1). */
function PadsGenius({ aceso = -1 }) {
  return html`<div class="rel-genius">${COR_GENIUS.map((c, i) => html`<i key=${i} class=${i === aceso ? 'aceso' : ''} style=${`--cor:${c}`}></i>`)}</div>`;
}

/** A sequência inteira em quadradinhos coloridos (a conferência no fim). */
function SequenciaGenius({ sequencia }) {
  return html`<div class="rel-genius-seq">${sequencia.map((c, i) => html`<i key=${i} style=${`background:${COR_GENIUS[c]}`}></i>`)}</div>`;
}

/** Mini-game relâmpago entre as rodadas: a TV mostra o desafio e, no fim, quem ganhou. */
function TelaRelampago() {
  const [, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((n) => n + 1), 100);
    return () => clearInterval(id);
  }, []);
  const r = partida.relampago;
  if (!r) return null; // o contador de 100 ms pode redesenhar um instante depois do fim
  const d = r.dados;
  const info = INFO_RELAMPAGO[r.tipo];
  const agora = partida.pausa ? partida.pausa.inicio : Date.now();
  const resta = r.etapa === 'jogando' && r.t0 != null && r.tipo !== 'sinal' ? Math.max(0, r.t0 + d.jogarMs - agora) : null;
  const segundos = resta == null ? null : Math.ceil(resta / 1000);
  const fim = r.etapa === 'resultado';
  // pausado, o que é para ver depressa some: senão dava para contar as bolinhas ou ler a cor com calma
  const espiando = partida.pausa && (r.etapa === 'mostrando' || (r.tipo === 'tinta' && r.etapa === 'jogando'));
  let palco = null;
  if (espiando) {
    palco = null;
  } else if (r.etapa === 'explicando') {
    palco = html`<div class="rel-explica"><div class="rel-icone">${info.icone}</div><p>${comoRelampago(r.tipo, d)}</p>
      ${r.tipo === 'segura' ? html`<div class="rel-numero">${d.alvoMs / 1000}</div>` : ''}</div>`;
  } else if (fim) {
    palco = html`<div class="tw-flex tw-flex-col tw-items-center [gap:8px] [width:1100px]">
      ${r.tipo === 'bolinhas' ? html`<div class="rel-certo">Eram <b>${d.n}</b> bolinhas!</div>` : ''}
      ${r.tipo === 'segura' ? html`<div class="rel-certo">O tempo era <b>${textoSegundos(d.alvoMs)}</b>!</div>` : ''}
      ${r.tipo === 'tinta' ? html`<div class="rel-certo">A tinta era <b style=${`color:${corTinta(d.tinta).css}`}>${corTinta(d.tinta).nome.toLowerCase()}</b>!</div>` : ''}
      ${r.tipo === 'genius' ? html`<${SequenciaGenius} sequencia=${d.sequencia} />` : ''}
      <div class=${`rel-ordem ${r.ordem.length > 6 ? 'duas' : ''}`}>${r.ordem.map((o, i) => {
        const j = partida.jogador(o.id);
        const ganhou = r.ganhadores.includes(o.id);
        return html`<div class=${`rel-linha ${ganhou ? 'ganhou' : ''} ${o.fora ? 'fora' : ''}`} key=${o.id} style=${`animation-delay:${i * 0.12}s`}>
          <${Avatar} id=${j.personagem} tamanho=${r.ordem.length > 6 ? '50px' : '76px'} figura humor=${ganhou ? 'acertou' : o.fora ? 'errou' : null} />
          <span class="rel-nome">${o.lugar ? `${o.lugar}º ` : ''}${j.nome}</span>
          <span class="rel-rotulo">${o.rotulo}</span>
          ${ganhou ? html`<b class="rel-mais">+${r.pontos}</b>` : ''}
        </div>`;
      })}</div>
      ${r.ganhadores.length ? '' : html`<p class="roubo-dica">Ninguém pontuou nesta.</p>`}
    </div>`;
  } else if (r.tipo === 'dedo') {
    palco = html`<div class="rel-grande"><div class="rel-numero">${segundos ?? 10}</div><p>Toque, toque, toque na tela do celular!</p></div>`;
  } else if (r.tipo === 'sinal') {
    palco = html`<div class="rel-grande"><div class=${`rel-semaforo ${r.verde ? 'verde' : 'vermelho'}`}><span>${r.verde ? 'TOQUE!' : 'Espere…'}</span></div></div>`;
  } else if (r.tipo === 'segura') {
    palco = html`<div class="rel-grande"><div class="rel-segura">⏱️</div><div class="rel-numero">${d.alvoMs / 1000}</div>
      <p>Segure o dedo e solte quando passarem <b>${textoSegundos(d.alvoMs)}</b>.<br />Sem relógio!</p></div>`;
  } else if (r.tipo === 'bolinhas') {
    palco = r.etapa === 'mostrando'
      ? html`<div class="rel-bolinhas">${d.pontos.map((p, i) => html`<i key=${i} style=${`left:${p.x}%;top:${p.y}%;background:${p.cor}`}></i>`)}</div>`
      : html`<div class="rel-grande"><div class="rel-numero">?</div><p>Quantas bolinhas eram? Chute no celular!${segundos != null ? ` (${segundos} s)` : ''}</p></div>`;
  } else if (r.tipo === 'tinta') {
    const cp = corTinta(d.palavra);
    const ct = corTinta(d.tinta);
    palco = html`<div class="rel-grande"><div class="[font-family:var(--fonte-forte)] [font-size:250px] [line-height:1] [letter-spacing:6px] [text-shadow:0_0_0_#000,_0_8px_0_rgba(0,_0,_0,_.55),_0_0_28px_rgba(0,_0,_0,_.6)] [-webkit-text-stroke:4px_rgba(0,_0,_0,_.5)]" style=${`color:${ct.css}`}>${cp.nome}</div>
      <div class="rel-opcoes">${d.opcoes.map((o) => html`<span key=${o} style=${`background:${corTinta(o).css}`}>${corTinta(o).nome}</span>`)}</div>
      <p>Toque na cor da <b>tinta</b>!</p></div>`;
  } else if (r.tipo === 'genius') {
    const aceso = r.etapa === 'mostrando' ? corAcesaGenius(agora - r.mostrarDesde, d.passoMs, d.sequencia) : -1;
    palco = html`<div class="rel-grande"><${PadsGenius} aceso=${aceso} />
      <p>${r.etapa === 'mostrando' ? 'Memorize a sequência!' : `Repitam no celular! (${segundos ?? 0} s)`}</p></div>`;
  }
  return html`<div class=${`tela-relampago t-${r.tipo} e-${r.etapa}`}>
    <h1 class="titulo"><span class="rel-ico">${info.icone}</span> ${info.nome}</h1>
    <div class="[font-size:34px] tw-font-black [color:var(--qa)] [background:rgba(0,_0,_0,_.35)] [border-radius:999px] [padding:4px_28px] [margin-bottom:8px]">Vale +${r.pontos} para quem ganhar!</div>
    <div class="[flex:1] [width:100%] tw-flex tw-items-center tw-justify-center [min-height:0]">${palco}</div>
    ${fim ? '' : html`<div class="tw-flex tw-flex-wrap tw-justify-center [gap:8px_22px] [padding-bottom:6px] [max-width:1300px] [margin-left:380px]">${r.ids.map((id, k) => {
      const j = partida.jogador(id);
      const pronto = Boolean(r.resultados[id]);
      return html`<div class=${`rel-jog ${pronto ? 'pronto' : ''}`} key=${id} style=${defasagem(k)}>
        <${Avatar} id=${j.personagem} tamanho="64px" figura humor=${pronto ? 'acertou' : null} />
        <span>${j.nome}</span>${pronto ? html`<i class="rel-ok">✓</i>` : ''}
      </div>`;
    })}</div>`}
  </div>`;
}

/**
 * Genius (rodada): a TV acende a sequência, todos repetem no celular ao mesmo tempo; no fim de
 * cada volta, quem passou segue e quem errou sai. Usa o mesmo visual do mini-game relâmpago.
 */
function TelaGenius() {
  const [, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((n) => n + 1), 100);
    return () => clearInterval(id);
  }, []);
  const g = partida.genius;
  if (!g) return null;
  const r = partida.resultado?.genius;
  const fim = partida.fase === 'geniusResultado' && r;
  const agora = partida.pausa ? partida.pausa.inicio : Date.now();
  const aceso = g.etapa === 'mostrando' && g.mostrarDesde != null ? corAcesaGenius(agora - g.mostrarDesde, g.passoMs, g.sequencia) : -1;
  const segundos = g.etapa === 'repetindo' && g.t0 != null ? Math.max(0, Math.ceil((g.t0 + g.jogarMs - agora) / 1000)) : null;
  const secreto = partida.placarSecreto;
  let palco = null;
  if (fim) {
    const dentro = [...r.passaram.map((id) => ({ id, passou: true })), ...r.erraram.map((e) => ({ id: e.id, passou: false, acertos: e.acertos }))];
    const ganhou = (id) => r.fim && r.vencedores.includes(id) && g.ids.length > 1;
    palco = html`<div class="tw-flex tw-flex-col tw-items-center [gap:8px] [width:1100px]">
      <${SequenciaGenius} sequencia=${r.sequencia} />
      <div class=${`rel-ordem ${dentro.length > 6 ? 'duas' : ''}`}>${dentro.map((o, i) => {
        const j = partida.jogador(o.id);
        const pts = partida.resultado.porJogador[o.id]?.pontos ?? 0;
        return html`<div class=${`rel-linha ${o.passou ? 'ganhou' : 'fora'}`} key=${o.id} style=${`animation-delay:${i * 0.1}s`}>
          <${Avatar} id=${j.personagem} tamanho=${dentro.length > 6 ? '50px' : '76px'} figura humor=${o.passou ? 'acertou' : 'errou'} />
          <span class="rel-nome">${j.nome}</span>
          <span class="rel-rotulo">${ganhou(o.id) ? '🏆 último de pé' : o.passou ? 'passou' : `caiu (${o.acertos} de ${r.tamanho})`}</span>
          ${pts && !secreto ? html`<b class="rel-mais">+${pontos(pts)}</b>` : ''}
        </div>`;
      })}</div>
      ${r.fim && r.vencedores.length > 1 ? html`<p class="roubo-dica">Empate! Todos os que caíram juntos levam o bônus.</p>` : ''}
    </div>`;
  } else if (g.etapa === 'espera') {
    palco = html`<div class="rel-grande"><${PadsGenius} /><p>${g.volta === 1 ? 'Preparem-se!' : 'Mais uma cor na sequência!'}</p></div>`;
  } else {
    palco = html`<div class="rel-grande"><${PadsGenius} aceso=${aceso} />
      <p>${g.etapa === 'mostrando' ? 'Memorizem a sequência!' : `Repitam no celular! (${segundos ?? 0} s)`}</p></div>`;
  }
  return html`<div class=${`tela-genius e-${fim ? 'resultado' : g.etapa}`}>
    <h1 class="titulo"><span class="rel-ico">🧠</span> Volta ${g.volta} <small>· ${g.sequencia.length} cores</small></h1>
    <div class="[font-size:34px] tw-font-black [color:var(--qa)] [background:rgba(0,_0,_0,_.35)] [border-radius:999px] [padding:4px_28px] [margin-bottom:8px]">+${PONTOS.geniusVolta} por volta · último de pé +${PONTOS.geniusUltimo}</div>
    <div class="[flex:1] [width:100%] tw-flex tw-items-center tw-justify-center [min-height:0]">${palco}</div>
    <div class="tw-flex tw-flex-wrap tw-justify-center [gap:8px_22px] [padding-bottom:6px] [max-width:1300px] [margin-left:380px]">${g.ids.filter((id) => !partida.jogador(id)?.saiu).map((id, k) => {
      const j = partida.jogador(id);
      const vivo = g.vivos.includes(id);
      const pronto = vivo && g.etapa === 'repetindo' && Boolean(g.toques[id]);
      return html`<div class=${`rel-jog ${pronto ? 'pronto' : ''} ${vivo ? '' : 'caiu'}`} key=${id} style=${defasagem(k)}>
        <${Avatar} id=${j.personagem} tamanho="64px" figura humor=${pronto ? 'acertou' : vivo ? null : 'errou'} />
        <span>${j.nome}</span>${pronto ? html`<i class="rel-ok">✓</i>` : ''}
      </div>`;
    })}</div>
  </div>`;
}

/**
 * Jogo do Impostor: as palavras de cada volta ficam na tela para todos analisarem; depois do voto
 * vem a revelação. A TV nunca mostra quem é o impostor nem a palavra antes de `revelado`.
 */
function TelaImpostor() {
  const [, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((n) => n + 1), 200);
    return () => clearInterval(id);
  }, []);
  const I = partida.impostor;
  if (!I) return null;
  const agora = partida.pausa ? partida.pausa.inicio : Date.now();
  const fase = partida.fase;
  const resta = partida.prazo != null ? Math.max(0, Math.ceil((partida.prazo - agora) / 1000)) : null;
  const sala = I.ids.filter((id) => partida.jogador(id));
  const secreto = partida.placarSecreto;
  const fechada = (k) => k < I.volta || (k === I.volta && ['impostorMostrando', 'impostorVotando', 'impostorResultado'].includes(fase));
  const subtitulo = fase === 'impostorVotando' ? 'hora de votar' : fase === 'impostorResultado' ? 'a revelação' : `volta ${I.volta} de 2`;
  // em equipes, na hora do voto se sabe de que equipe ele é, e só a rival vota
  const E = partida.equipes;
  const dele = E && ['impostorVotando', 'impostorResultado'].includes(fase) ? partida.ladoDoImpostor() : null;
  const dicas = {
    impostorEscrevendo: I.etapa === 'espera'
      ? 'Olhem o celular! Todo mundo tem a palavra secreta… menos um impostor.'
      : I.volta === 1 ? 'Escreva UMA palavra ligada à palavra secreta. Sem entregar demais!' : 'Mais uma palavra! As da volta 1 estão aí para ajudar.',
    impostorMostrando: 'Analisem as palavras: quem está disfarçando?',
    impostorVotando: dele != null ? html`<span>O impostor é de ${nomeEquipe(dele)}. Quem vota: ${nomeEquipe(1 - dele)}</span>` : I.etapa === 'espera' ? 'Hora de votar! Quem é o impostor?' : 'Quem é o impostor? Votem no celular!',
  };
  let palco;
  if (fase === 'impostorResultado') {
    const r = partida.resultado.impostor;
    const revelado = I.revelado;
    const rosto = (id) => ({ nome: partida.jogador(id).nome, personagem: partida.jogador(id).personagem });
    const ordem = sala.filter((id) => dele == null || partida.ladoDe(id) === dele).sort((a, b) => (r.contagem[b] ?? 0) - (r.contagem[a] ?? 0));
    const quem = revelado ? partida.jogador(r.impostor) : null;
    const paraEquipe = E ? ' para a equipe' : '';
    palco = html`<div class=${`imp-resultado ${revelado ? 'revelado' : ''}`}>
      ${revelado ? html`<div class=${`imp-veredito ${r.descoberto ? 'pegou' : 'escapou'}`}>
        <div class="imp-quem"><${Avatar} id=${quem.personagem} tamanho="90px" figura humor=${r.descoberto ? 'errou' : 'acertou'} />
          <div><small>O impostor era</small><b>${marca(r.impostor)}${quem.nome}</b></div></div>
        <div class="imp-palavra-final"><small>A palavra secreta era</small><b>${r.palavra}</b><em>${r.tema}</em></div>
        <p class="imp-frase">${r.descoberto ? `Pegaram o impostor! Pegou, perdeu: ele não ganha nada. Quem votou certo leva +${PONTOS.impostorAcerto * r.mult}${paraEquipe}.`
          : `O impostor escapou e leva +${PONTOS.impostorVenceu * r.mult}${paraEquipe}!${r.acertaram.length ? ` Quem votou nele leva +${PONTOS.impostorAcerto * r.mult}.` : ''}`}</p>
      </div>` : html`<div class="imp-suspense"><span>🕵️</span><b>Quem será o impostor?</b></div>`}
      <${Suspeitos} linhas=${ordem.map((id) => ({ id, ...rosto(id), palavras: I.palavras.map((m) => m[id] ?? null), eleitores: sala.filter((x) => r.votos[x] === id).map((x) => ({ id: x, ...rosto(x) })) }))}
        impostor=${revelado ? { id: r.impostor, pego: r.descoberto, ptsVoto: secreto ? 0 : PONTOS.impostorAcerto * r.mult } : null}
        sem=${sala.filter((id) => dele == null || partida.ladoDe(id) !== dele).filter((id) => !r.votos[id] && !(revelado && id === r.impostor)).map((id) => partida.jogador(id).nome)} />
    </div>`;
  } else {
    const votando = fase === 'impostorVotando';
    palco = html`<div class="[flex:1] [width:100%] tw-flex tw-justify-center [min-height:0]">
      <div class="tw-flex tw-flex-col [gap:8px] [width:min(1400px,_100%)] [max-height:720px]">
        <div class="imp-cab"><span></span><span>Volta 1</span><span>Volta 2</span></div>
        ${sala.map((id, k) => {
          const j = partida.jogador(id);
          const celula = (n) => {
            if (fechada(n)) return html`<span class=${`imp-pal ${I.palavras[n - 1][id] ? '' : 'vazia'}`}>${I.palavras[n - 1][id] ?? '—'}</span>`;
            if (n === I.volta && I.etapa === 'escrevendo') return html`<span class=${`imp-pal espera ${id in I.palavras[n - 1] ? 'pronta' : ''}`}>${id in I.palavras[n - 1] ? '✔' : '…'}</span>`;
            return html`<span class="imp-pal oculta"></span>`;
          };
          const votou = votando && id in I.votos;
          return html`<div class=${`imp-linha ${votou ? 'votou' : ''} ${E && votando && partida.ladoDe(id) !== dele ? 'so-vota' : ''}`} key=${id} style=${defasagem(k)}>
            <span class="tw-relative tw-flex tw-items-center [gap:16px] [min-width:0]"><${Avatar} id=${j.personagem} tamanho=${sala.length > 8 ? '46px' : '62px'} figura humor=${votou ? 'acertou' : null} />
              <span class="imp-nome">${marca(id)}${j.nome}</span>${votou ? html`<i class="rel-ok">✓</i>` : ''}</span>
            ${celula(1)}${celula(2)}
          </div>`;
        })}
      </div>
    </div>`;
  }
  return html`<div class=${`tela-impostor e-${I.etapa} f-${fase}`}>
    <h1 class="titulo"><span class="rel-ico">🕵️</span> Jogo ${I.jogo} de ${I.totalJogos} <small>· ${subtitulo}</small></h1>
    ${dicas[fase] ? html`<div class="tw-flex tw-items-center [gap:22px] [font-size:38px] tw-font-extrabold tw-text-center [margin:4px_0_12px] [max-width:1500px]">${dicas[fase]}${resta != null && ['escrevendo', 'votando'].includes(I.etapa) ? html`<b class=${`imp-tempo ${resta <= 5 ? 'urgente' : ''}`}>${resta}</b>` : ''}</div>` : ''}
    ${palco}
  </div>`;
}

/** Quem acertou ou caiu, para os quadros da revelação. Com `votos`, diz também em quem votou. */
function fichasDe(ids, votos = null) {
  return ids.map((id) => partida.jogador(id)).filter(Boolean).map((j) => ({
    id: j.id, nome: j.nome, personagem: j.personagem, pts: partida.resultado?.porJogador[j.id]?.pontos ?? 0,
    votouEm: votos ? partida.jogador(votos[j.id])?.nome : null,
  }));
}

/**
 * Quem Escreveu?: a pergunta, as respostas uma a uma (sem autor) e a revelação de quem escreveu e
 * de quem foi enganado. A TV nunca mostra o autor antes de `revelado`; durante a votação só conta
 * quantos já votaram (quem falta votar seria o autor).
 */
function TelaQE() {
  const [, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((n) => n + 1), 200);
    return () => clearInterval(id);
  }, []);
  const Q = partida.qe;
  if (!Q) return null;
  const agora = partida.pausa ? partida.pausa.inicio : Date.now();
  const fase = partida.fase;
  const resta = partida.prazo != null ? Math.max(0, Math.ceil((partida.prazo - agora) / 1000)) : null;
  const sala = Q.ids.filter((id) => partida.jogador(id));
  const secreto = partida.placarSecreto;
  const item = Q.itens[Q.item];
  const subtitulo = fase === 'qeEscrevendo' ? 'respondam no celular' : fase === 'qeRevelando' ? 'a revelação' : fase === 'qeVazio' ? 'poucas respostas' : `resposta ${Q.item + 1} de ${Q.itens.length}`;
  // em equipes se sabe de que equipe é a resposta, e só a rival vota
  const E = partida.equipes;
  const dele = E && item && ['qeVotando', 'qeRevelando'].includes(fase) ? partida.ladoDoAutor() : null;
  const votam = dele == null ? null : sala.filter((id) => partida.ladoDe(id) !== dele);
  const dicas = {
    qeEscrevendo: Q.etapa === 'espera' ? 'Olhem a pergunta! Vocês vão responder no celular.' : `Respondam no celular. Vale imitar o jeito de ${E ? 'um aliado' : 'outro jogador'}!`,
    qeVotando: votam ? html`<span>Resposta de ${nomeEquipe(dele)}. Quem vota: ${nomeEquipe(1 - dele)}</span>` : Q.etapa === 'espera' ? 'Quem escreveu esta resposta?' : 'Quem escreveu? Votem no celular!',
  };
  const quantos = fase === 'qeEscrevendo' ? Object.keys(Q.respostas).length : Object.keys(Q.votos).length;
  const totalVotantes = votam ? votam.length : Math.max(0, sala.length - 1);
  let palco;
  if (fase === 'qeEscrevendo') {
    palco = html`<div class="qe-palco"><div class="tw-flex tw-flex-wrap [gap:18px_26px] tw-justify-center [max-width:1500px]">${sala.map((id, k) => {
      const j = partida.jogador(id);
      const pronto = id in Q.respostas;
      return html`<div class=${`qe-pessoa ${pronto ? 'pronta' : ''}`} key=${id} style=${defasagem(k)}>
        <${Avatar} id=${j.personagem} tamanho=${sala.length > 8 ? '58px' : '84px'} figura humor=${pronto ? 'acertou' : null} />
        <span class="qe-nome">${j.nome}</span><i class="rel-ok">${pronto ? '✓' : '…'}</i></div>`;
    })}</div></div>`;
  } else if (fase === 'qeVazio') {
    palco = html`<div class="qe-palco"><div class="qe-vazio"><span>🤷</span><b>Poucas respostas para adivinhar!</b></div></div>`;
  } else {
    const r = partida.resultado?.qe;
    const revelado = fase === 'qeRevelando' && Q.revelado && r;
    const autor = revelado ? partida.jogador(r.autor) : null;
    const nomeDe = (id) => partida.jogador(id)?.nome ?? '';
    palco = html`<div class=${`qe-palco ${revelado ? 'revelado' : ''}`}>
      <div class="qe-resposta"><small>Resposta ${Q.item + 1} de ${Q.itens.length}</small><q>${item?.texto ?? ''}</q></div>
      ${fase === 'qeVotando' ? html`<div class="qe-votos-dots">${Array.from({ length: totalVotantes }, (_, k) => html`<i key=${k} class=${k < quantos ? 'cheio' : ''}></i>`)}
        <span>${quantos} de ${totalVotantes} já votaram</span></div>` : ''}
      ${fase === 'qeRevelando' && !revelado ? html`<div class="imp-suspense"><span>💬</span><b>Quem escreveu?</b></div>` : ''}
      ${revelado ? html`<div class="qe-veredito">
        <div class="qe-autor"><${Avatar} id=${autor.personagem} tamanho="96px" figura humor=${r.enganados.length ? 'acertou' : 'errou'} />
          <div><small>Quem escreveu foi</small><b>${marca(r.autor)}${autor.nome}</b></div>
          ${r.pontosAutor && !secreto ? html`<b class="rel-mais">+${pontos(r.pontosAutor)}</b>` : ''}</div>
        <p class="[margin:0] [font-size:30px] tw-font-extrabold tw-text-center">${!r.acertaram.length && !r.enganados.length ? 'Ninguém votou nessa.'
          : r.enganados.length === 0 ? (E ? 'A equipe rival acertou em cheio!' : 'Todo mundo acertou!') : r.acertaram.length === 0 ? `Enganou ${E ? 'a equipe rival inteira' : 'todo mundo'}! +${PONTOS.quemEscreveuEnganou * r.mult} por cada um.`
            : `Quem acertou leva +${PONTOS.quemEscreveuAcerto * r.mult}; o autor leva +${PONTOS.quemEscreveuEnganou * r.mult} por cada enganado.`}</p>
        <${QuemCaiu} titulos=${['Acertaram', 'Erraram']} vazios=${['Ninguém acertou!', 'Ninguém errou!']} secreto=${secreto}
          certos=${fichasDe(r.acertaram)} errados=${fichasDe(r.enganados, r.votos)} sem=${(votam ?? sala).filter((id) => id !== r.autor && !r.votos[id]).map(nomeDe)} />
      </div>` : ''}
    </div>`;
  }
  return html`<div class=${`tela-qe e-${Q.etapa} f-${fase}`}>
    <h1 class="titulo"><span class="rel-ico">💬</span> Pergunta ${Q.jogo} de ${Q.totalJogos} <small>· ${subtitulo}</small></h1>
    <div class="qe-pergunta">${Q.texto}</div>
    ${dicas[fase] ? html`<div class="tw-flex tw-items-center [gap:22px] [font-size:38px] tw-font-extrabold tw-text-center [margin:4px_0_12px] [max-width:1500px]">${dicas[fase]}${resta != null && ['escrevendo', 'votando'].includes(Q.etapa) ? html`<b class=${`imp-tempo ${resta <= 5 ? 'urgente' : ''}`}>${resta}</b>` : ''}</div>` : ''}
    ${palco}
  </div>`;
}

/** Code BOOM: um dígito chutado, verde (certo) ou vermelho (errado). */
function DigitoBoom({ d, cor, novo }) {
  return html`<span class=${`boom-dig ${cor === 'v' ? 'verde' : cor === 'r' ? 'vermelho' : ''} ${novo ? 'novo' : ''}`}>${d ?? '?'}</span>`;
}

/**
 * Code BOOM: o alvo da vez, o que já chutaram contra ele (com verde e vermelho), o quadro de
 * possibilidades de cada posição e a fila de jogadores (de pé ou destruídos).
 */
function TelaBoom() {
  const b = partida.boom;
  const fase = partida.fase;
  const res = partida.resultado?.boom;
  const revelado = fase === 'revelandoBoom' && roteiro.cena.detalhe;
  const alvo = b.alvo ? partida.jogador(b.alvo) : null;
  // os chutes desta vez só aparecem quando o Zé revela (compara por quem e turno: o espelho do PC é uma cópia)
  const desta = (c) => fase === 'revelandoBoom' && res?.chutes?.some((r) => r.por === c.por && r.turno === c.turno);
  const chutes = (b.alvo ? b.chutes[b.alvo] : []).filter((c) => revelado || !desta(c));
  const novos = { has: (c) => revelado && desta(c) };
  const pos = possibilidades(chutes);
  // com a turma embaixo em duas filas, sobra lugar para menos chutes
  const cheia = b.ids.length > 11;
  const lista = chutes.length > (cheia ? 5 : 8) ? 'duas' : chutes.length > 4 ? 'densa' : '';
  const destruido = (id) => b.destruidos.find((d) => d.id === id);
  let titulo;
  if (fase === 'escolhendoCodigo') titulo = 'Escondam seus códigos!';
  else if (fase === 'boomFinal') titulo = res.sobreviventes.length === 1 ? html`<b>${partida.jogador(res.sobreviventes[0]).nome}</b> sobreviveu!` : res.sobreviventes.length ? 'Sobreviventes!' : 'Ninguém sobrou!';
  else if (revelado && res.destruido) titulo = html`BOOM! <b>${alvo.nome}</b> foi destruído!`;
  else titulo = html`Alvo: <b>${marca(alvo.id)}${alvo.nome}</b>`;
  return html`<div class=${`tela-boom ${revelado && res.destruido ? 'explodiu' : ''}`}>
    <${Cronometro} />
    <h1 class="titulo">${titulo}</h1>
    ${fase !== 'escolhendoCodigo' && fase !== 'boomFinal' ? html`<p class="[margin:-8px_0_0] [font-size:34px] tw-font-extrabold [opacity:.9]">Turno ${b.turno} de ${b.maxTurnos}</p>` : ''}
    ${alvo && fase !== 'boomFinal' ? html`<div class="tw-grid [grid-template-columns:220px_minmax(0,1fr)_640px] [gap:30px] [width:100%] [align-items:start]">
      <div class="boom-alvo">
        <${Avatar} id=${alvo.personagem} tamanho="200px" figura humor=${revelado ? (res.destruido ? 'errou' : 'acertou') : null} />
        <span class="tw-flex [gap:12px]">${(revelado && res.destruido ? res.codigo : pos.map((p) => p.certo)).map((d) => html`<${DigitoBoom} d=${d} cor=${d != null ? 'v' : null} />`)}</span>
        ${revelado && res.destruido ? html`<span class="boom-explosao">💥</span>` : ''}
      </div>
      <div class="boom-chutes">
        <h2>Chutes contra ${alvo.nome}</h2>
        ${chutes.length ? html`<div class=${`boom-lista ${lista}`}>${chutes.slice(cheia ? -10 : -16).map((c) => {
          const j = partida.jogador(c.por);
          return html`<div class=${`boom-linha ${novos.has(c) ? 'novo' : ''}`}>
            <${Avatar} id=${j.personagem} tamanho=${lista ? '42px' : '56px'} /><span class="boom-nome">${j.nome}</span>
            ${c.codigo.map((d, i) => html`<${DigitoBoom} d=${d} cor=${c.cores[i]} novo=${novos.has(c)} />`)}
          </div>`;
        })}</div>` : html`<p class="[font-size:34px] [opacity:.8] [margin:0]">Ninguém chutou nele ainda.</p>`}
      </div>
      <div class="boom-possiveis">
        <h2>Possibilidades</h2>
        ${pos.map((p, i) => html`<div class="boom-pos"><small>${i + 1}º</small>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => html`<span class=${`boom-mini ${p.certo === d ? 'verde' : p.certo != null || p.fora.includes(d) ? 'vermelho' : ''}`}>${d}</span>`)}</div>`)}
      </div>
    </div>` : ''}
    <div class=${`boom-turma ${b.ids.length > 7 ? 'cheia' : ''}`}>${porEquipe(b.ids).filter((id) => !partida.jogador(id)?.saiu).map((id) => {
      const j = partida.jogador(id);
      const d = destruido(id);
      const pronto = fase === 'escolhendoCodigo' ? Boolean(b.codigos[id]) : fase === 'chutandoBoom' ? Boolean(b.atuais[id]) : false;
      const codigo = d?.codigo ?? (fase === 'boomFinal' ? b.codigos[id] : null);
      return html`<div class=${`boom-j ${d ? 'destruido' : ''} ${id === b.alvo ? 'alvo' : ''} ${pronto ? 'pronto' : ''}`} key=${id}>
        <${Avatar} id=${j.personagem} tamanho=${b.ids.length > 7 ? '72px' : '110px'} humor=${d ? 'errou' : fase === 'boomFinal' ? 'acertou' : null} />
        <span>${marca(id)}${j.nome}</span>
        ${codigo ? html`<b class="[font-size:36px] [letter-spacing:6px] [color:var(--qa,_#ef476f)]">${codigo.join(' ')}</b>` : pronto ? html`<b class="tw-absolute [top:-6px] [right:-10px] [background:#06d6a0] [color:#053] [border-radius:50%] [width:44px] [height:44px] tw-grid [place-items:center] [font-size:28px]">✓</b>` : ''}
      </div>`;
    })}</div>
    <p class="roubo-dica">${fase === 'escolhendoCodigo' ? 'No celular, escolha 2 números de 0 a 9 (pode repetir). Ninguém pode descobrir!'
      : fase === 'chutandoBoom' ? `${partida.equipes ? 'A equipe rival chuta' : 'Todos chutam'} o código inteiro ao mesmo tempo. Verde: número certo na posição. Vermelho: errado.`
        : fase === 'boomFinal' ? 'Os códigos foram revelados.' : ''}</p>
  </div>`;
}

/** Vem pro X1: os dois do duelo, frente a frente, com o placar da melhor de 3. */
function PainelX1() {
  const d = partida.x1.duelo;
  const revelado = partida.fase === 'revelando' && roteiro.cena.detalhe;
  const rx = revelado ? partida.resultado?.x1 : null;
  // até revelar, o placar de antes (não estraga a surpresa)
  const placar = (id) => (rx ? rx.placar[id] : d.placar[id] - (partida.resultado?.x1?.ponto === id ? 1 : 0));
  return html`<div class="painel-duelo painel-x1">${d.ids.map((id, k) => {
    const j = partida.jogador(id);
    const marcou = rx?.ponto === id;
    const venceu = rx?.vencedor === id;
    const humor = rx ? (venceu || marcou ? 'acertou' : rx.ponto ? 'errou' : null) : null;
    return html`${k ? html`<b class="vs">X1</b>` : ''}<div class=${`pd-j ${marcou ? 'acertou' : ''} ${j.conectado ? '' : 'fora'}`} key=${id}>
      <${Avatar} id=${j.personagem} tamanho="150px" figura humor=${humor} />
      <span class="pd-nome">${marca(id)}${j.nome}</span>
      <span class="x1-placar">${[0, 1].map((i) => html`<i class=${i < placar(id) ? 'cheio' : ''}></i>`)}</span>
      ${venceu ? html`<b class="faixa-pts">${comSinal(partida.resultado.porJogador[id]?.pontos)}</b>` : ''}
      <${Torcida} lado=${id} pagou=${venceu} />
    </div>`;
  })}</div>`;
}

/** Quem votou em cada lado do duelo (a TV só mostra de que lado depois que a votação fecha). */
function votantesDoLado(lado) {
  const pal = partida.votosDuelo?.palpites ?? {};
  return Object.keys(pal).filter((id) => pal[id] === lado);
}

/** Durante o duelo, os rostos de quem votou neste lado e, se ele venceu, o prêmio do voto. */
function Torcida({ lado, pagou }) {
  const quem = votantesDoLado(lado);
  if (!quem.length) return null;
  return html`<span class="tw-flex tw-flex-wrap tw-justify-center [gap:6px] [max-width:300px]">${quem.map((v) => html`<${Avatar} id=${partida.jogador(v).personagem} tamanho="40px" figura key=${v} />`)}</span>
    ${pagou ? html`<span class="[font-size:26px] tw-font-extrabold [color:#7CFF9B] tw-text-center">${comSinal(partida.premioVoto)} pra quem votou</span>` : ''}`;
}

/** Vem pro X1 e Três Pistas: antes do duelo, quem está de fora vota no celular em quem vai ganhar. */
function TelaVotoDuelo() {
  const pistas = partida.fase === 'pistasVotando';
  const dupla = partida.duplaDoDuelo().map((id) => partida.jogador(id));
  const { palpites, fechado } = partida.votosDuelo;
  const total = partida.votantesDuelo().length;
  const premio = partida.premioVoto;
  return html`<div class=${`tela-roubo ${fechado ? 'feito' : ''}`}>
    <${Cronometro} />
    <h1 class="titulo">${fechado ? html`Votos fechados! <b>${dupla[0].nome}</b> × <b>${dupla[1].nome}</b>` : html`${pistas ? 'Quem mata a charada?' : 'Quem leva o X1?'} <b>Vote no celular!</b>`}</h1>
    ${pistas ? html`<div class="tema-pistas">O tema é <b>${partida.pergunta.tema}</b></div>` : ''}
    <div class="[flex:1] [width:100%] tw-flex tw-items-center tw-justify-center [gap:160px]">
      ${dupla.map((j, k) => html`<div class="roubo-ladrao" key=${j.id}>
        <${Avatar} id=${j.personagem} tamanho="230px" figura />
        <span class="roubo-nome">${marca(j.id)}${j.nome}</span>
        ${pistas ? html`<span class="[font-size:26px] tw-font-bold [opacity:.85]">${k ? 'fica com a 2ª pista' : 'começa com a 1ª pista'}</span>` : ''}
        <div class="tw-flex tw-flex-wrap tw-justify-center [gap:8px] [max-width:380px] [min-height:64px]">${fechado
          ? votantesDoLado(j.id).map((id) => html`<${Avatar} id=${partida.jogador(id).personagem} tamanho="56px" figura key=${id} />`)
          : ''}</div>
        ${fechado ? html`<span class="[font-size:30px] tw-font-extrabold [color:var(--ouro)]">${votantesDoLado(j.id).length} ${votantesDoLado(j.id).length === 1 ? 'voto' : 'votos'}</span>` : ''}
      </div>`)}
    </div>
    <p class="roubo-dica">${fechado ? `Quem votou em quem ${pistas ? 'matar a charada' : 'vencer a melhor de 3'} leva ${premio} pontos!` : `Votaram: ${Object.keys(palpites).length} de ${total}. Acertou o vencedor do duelo? Leva ${premio} pontos!`}</p>
  </div>`;
}

/** Vem pro X1: quem desafia escolhe no celular; a TV mostra quem ainda pode ser chamado. */
function TelaDesafio() {
  const x = partida.x1;
  const des = partida.jogador(x.desafiante);
  const esc = x.escolhido ? partida.jogador(x.escolhido) : null;
  return html`<div class=${`tela-roubo tela-x1 ${esc ? 'feito' : ''}`}>
    <${Cronometro} />
    <h1 class="titulo">${x.repescagem && !esc ? html`Repescagem: <b>${des.nome}</b>, quem você enfrenta?` : esc ? html`<b>${des.nome}</b> chamou <b>${esc.nome}</b> pro X1!` : html`<b>${des.nome}</b>, quem vem pro X1?`}</h1>
    <div class="[flex:1] [width:100%] tw-flex tw-items-center tw-justify-center [gap:220px]">
      <div class="roubo-ladrao">
        <${Avatar} id=${des.personagem} tamanho="230px" figura humor=${esc ? 'acertou' : null} />
        <span class="roubo-saco"><${IconeQuadro} q="x1" /></span>
        <span class="roubo-nome">${marca(des.id)}${des.nome}</span>
      </div>
      <div class="tw-flex tw-flex-wrap [gap:30px_40px] [max-width:980px] tw-justify-center">
        ${x.alvos.map((id, k) => {
          const j = partida.jogador(id);
          const chamado = x.escolhido === id;
          return html`<div class=${`roubo-alvo ${esc ? (chamado ? 'vitima' : 'salvo') : ''}`} key=${id} style=${defasagem(k)}>
            <${Avatar} id=${j.personagem} tamanho="120px" figura />
            <span class="roubo-nome">${marca(id)}${j.nome}</span>
          </div>`;
        })}
      </div>
    </div>
    <p class="roubo-dica">${x.repescagem && !esc ? 'Ninguém fica de fora: quem sobrou escolhe um dos perdedores.' : esc ? (x.automatico ? 'Demorou? O Zé escolheu.' : 'Melhor de 3: quem acertar primeiro marca o ponto.') : 'Escolha no celular quem você chama. Quem já duelou não volta.'}</p>
  </div>`;
}

function Ordenar({ q, revelado }) {
  if (revelado) {
    return html`<${Enunciado} texto=${q.enunciado} />
      <div class="ordenar certa">${q.itens.map((it, i) => html`<div class="item">
        <b>${i + 1}º</b><span>${it}</span><small>${q.valores?.[i] ?? ''}</small></div>`)}</div>`;
  }
  return html`<${Enunciado} texto=${q.enunciado} />
    <div class=${`ordenar ${partida.fase === 'lendo' ? 'escondidas' : ''}`}>${q.exibicao.map((idx, k) => html`<div class="item" style=${`--cor:${CORES_RESPOSTA[k]};--i:${k}`}>
      <b>${LETRAS[k]}</b><span>${q.itens[idx]}</span></div>`)}</div>
    <div class="dica">Toque os itens na ordem certa no celular</div>`;
}

/** Número que corre de zero até o valor (revelação de conta e estimativa). */
function NumeroCorrendo({ valor }) {
  const [mostrado, setMostrado] = useState(0);
  useEffect(() => {
    const inicio = performance.now();
    const dur = 1200;
    let id;
    const passo = (agora) => {
      const k = Math.min(1, (agora - inicio) / dur);
      const e = 1 - (1 - k) ** 3;
      setMostrado(k >= 1 ? valor : valor * e);
      if (k < 1) id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [valor]);
  return formatarNumero(Number.isInteger(valor) ? Math.round(mostrado) : Math.round(mostrado * 100) / 100);
}

function Numero({ q, revelado }) {
  if (!revelado) {
    return html`<${Enunciado} texto=${q.enunciado} grande />
      <div class="dica">Digite o número no celular${q.unidade ? html` (em <b>${q.unidade}</b>)` : ''}</div>`;
  }
  // o palpite de cada um aparece embaixo do personagem (o mais perto em dourado)
  return html`<${Enunciado} texto=${q.enunciado} />
    <div class="resposta-grande"><${NumeroCorrendo} valor=${q.resposta} />${q.unidade ? html` <small>${q.unidade}</small>` : ''}</div>`;
}

/** Na revelação, o que cada um respondeu, embaixo do personagem. */
function RespostaJogador({ q, r, id }) {
  if (partida.resultado?.campainha) {
    if (!r?.apertou) return html`<span class="faixa-resp nada">não apertou</span>`;
    if (!r.respondeu) return html`<span class="faixa-resp nada">demorou</span>`;
  }
  if (!r?.respondeu) return html`<span class="faixa-resp nada">não respondeu</span>`;
  const certo = r.acertou || r.pontos > 0 || r.maisPerto ? 'certa' : 'errada';
  if (['multipla', 'logica', 'memoria', 'ditado', 'maioria'].includes(q.tipo)) {
    return html`<span class=${`faixa-resp letra ${certo}`} style=${`--cor:${CORES_RESPOSTA[r.valor]}`}>${LETRAS[r.valor]}</span>`;
  }
  // Quem é Mais Provável?: em quem a pessoa votou
  if (q.tipo === 'provavel') {
    const alvo = partida.jogador(r.valor);
    return html`<span class=${`faixa-resp voto-em ${certo}`}><${Avatar} id=${alvo?.personagem} tamanho="34px" />${alvo?.nome ?? ''}</span>`;
  }
  if (q.tipo === 'antesdepois') return html`<span class=${`faixa-resp ${certo}`}>${r.valor === 0 ? '◀' : '▶'}</span>`;
  if (q.tipo === 'local') return html`<span class=${`faixa-resp ${certo} ${r.maisPerto ? 'perto' : ''}`}>${formatarNumero(r.km)} km</span>`;
  if (q.tipo === 'lorota') {
    return html`<span class=${`faixa-resp letra ${r.acertou ? 'certa' : 'errada'}`} style=${`--cor:${CORES_9[r.valor]}`}>${LETRAS_9[r.valor]}</span>
      ${r.enganou ? html`<span class="faixa-resp enganou">${partida.participantes().length > 8 ? '🤥' : 'enganou'} ${r.enganou}</span>` : ''}`;
  }
  if (q.tipo === 'rabisco') {
    if (r.desenhista) return html`<span class="faixa-resp desenhou">🎨 ${r.acertaram} ${r.acertaram === 1 ? 'acerto' : 'acertos'}</span>`;
    const pos = partida.resultado?.rabisco?.ordem.indexOf(id) ?? -1;
    return html`<span class=${`faixa-resp ${certo}`}>${r.acertou ? `✔ ${ordinal(pos + 1)}` : r.valor}</span>`;
  }
  if (q.tipo === 'ordenar') {
    // a ordem que a pessoa tocou, pelo número de cada item na ordem certa
    return html`<span class=${`faixa-resp ordem ${certo}`}>${r.valor.map((i, k) => html`<b class=${i === k ? 'ok' : ''}>${i + 1}</b>`)}</span>`;
  }
  return html`<span class=${`faixa-resp ${certo} ${r.maisPerto ? 'perto' : ''}`}>${textoValor(q, r.valor)}</span>`;
}

/** "3/5" embaixo dos personagens: na Lorota conta votos; no Rabisco, só quem chuta. */
function contagemFaixa(respondem) {
  // só conta quem ainda está na partida: quem respondeu e saiu não entra em nenhum dos dois números
  const feitos = (m) => respondem.filter((id) => m.has(id)).length;
  if (partida.lorota?.etapa === 'votar') return `${feitos(partida.lorota.votos)}/${respondem.length}`;
  if (partida.rabisco) return `${feitos(partida.respostas)}/${Math.max(0, respondem.length - 1)}`;
  return `${feitos(partida.respostas)}/${respondem.length}`;
}

/** No modo Equipes, a cor da equipe na frente do nome (nos jogos de um contra o outro). */
function marca(id) {
  const lado = partida.ladoDe(id);
  return lado == null ? '' : `${TIMES[lado].icone} `;
}

/** O nome da equipe com a cor dela, para o meio de uma frase. */
function nomeEquipe(lado) {
  return html`<b class=${`na-equipe t${lado}`}>${TIMES[lado].icone} ${nomeDaEquipe(partida.equipes, lado)}</b>`;
}

/** No modo Equipes, uma equipe de cada lado: as faixas de personagens usam esta ordem e esta cor. */
function porEquipe(ids) {
  return partida.equipes ? ids.slice().sort((a, b) => partida.ladoDe(a) - partida.ladoDe(b)) : ids;
}
function classeDaEquipe(id, lista) {
  const lado = partida.ladoDe(id);
  if (lado == null) return '';
  return `time-${lado} ${lado === 1 && id === lista.find((x) => partida.ladoDe(x) === 1) ? 'abre-time' : ''}`;
}

/** Os jogadores embaixo da pergunta: balançam, pulam ao responder e reagem na revelação. */
function Faixa() {
  const respondem = partida.participantes();
  // Último de Pé: quem caiu continua na faixa, apagado
  const ids = partida.modo === 'ultimo' && partida.vivos && !partida.desempate ? partida.ativos() : respondem;
  const revelado = partida.fase === 'revelando' && roteiro.cena.detalhe;
  const res = partida.resultado?.porJogador;
  const c = partida.campainha;
  const u = partida.resultado?.ultimo;
  const apertado = partida.fase === 'respondendo' && !partida.pausa && partida.prazo
    && partida.prazo - Date.now() < 5000 && !c && !partida.bomba && !['vf', 'antesdepois'].includes(partida.pergunta?.tipo);
  // com pouca gente os personagens aparecem maiores
  // no Onde Fica? o mapa precisa de altura: a faixa fica compacta (os pinos já mostram cada um)
  const tam = partida.pergunta?.tipo === 'local'
    ? (ids.length <= 4 ? 96 : ids.length <= 8 ? 80 : 64)
    : ids.length <= 4 ? 156 : ids.length <= 8 ? 122 : ids.length <= 12 ? 90 : 72;
  // Time contra Time: a faixa mostra um time e depois o outro, cada um na sua cor
  const times = partida.modo === 'times' ? partida.times?.ids : null;
  const lista = porEquipe(ids);
  return html`<div class=${`faixa ${times || partida.equipes ? 'por-time' : ''}`} style=${`--tam:${tam}px`}>
    ${lista.map((id, k) => {
      const j = partida.jogador(id);
      const r = res?.[id];
      // no desempate não há pontos: comemora quem chegou mais perto
      const feliz = r && (r.acertou || r.pontos > 0 || (partida.desempate && r.maisPerto));
      // caiu numa pergunta anterior (não está entre os vivos nem foi eliminado agora)
      const caiu = ids !== respondem && !respondem.includes(id) && !(revelado && u?.eliminados.includes(id));
      let estado = revelado
        ? (feliz ? 'acertou' : r?.respondeu ? 'errou' : 'nao')
        : (partida.respostas.has(id) ? 'respondeu' : 'esperando');
      // Emojinário: acertou já ganha o ✔; quem gastou as 3 chances fica de cara feia
      if (!revelado && partida.pergunta?.tipo === 'emoji' && partida.respostas.has(id) && !partida.respostas.get(id).acertou) estado = 'errou';
      // Lorota votando: o ✔ é de quem já votou
      if (!revelado && partida.lorota?.etapa === 'votar') estado = partida.lorota.votos.has(id) ? 'respondeu' : 'esperando';
      const desenha = partida.rabisco?.desenhista === id;
      if (!revelado && desenha) estado = 'desenhando';
      if (c && !revelado) {
        estado = c.vez === id ? 'vez' : c.tentativas.some((x) => x.id === id) ? 'errou' : 'esperando';
      }
      if (caiu) estado = 'caiu';
      // últimos 5 segundos: quem ainda não respondeu treme e sua (no relâmpago, não)
      const aflito = estado === 'esperando' && apertado;
      const seq = roteiro.cena.sequencias.get(id) ?? 0;
      const fogo = seq >= 7 ? 7 : seq >= 5 ? 5 : seq >= 3 ? 3 : 0;
      const apagou = roteiro.cena.apagados?.ids.has(id);
      const coroa = roteiro.cena.lider === id && roteiro.cena.coroaVoo?.para !== id && !caiu && !partida.placarSecreto;
      const doTime = !times ? classeDaEquipe(id, lista) : `time-${times[1].includes(id) ? 1 : 0} ${id === times[1].find((x) => ids.includes(x)) ? 'abre-time' : ''}`;
      return html`<div class=${`faixa-j ${estado} ${doTime} ${movimento(j.personagem)} ${aflito ? 'aflito' : ''} ${fogo ? 'em-chamas' : ''} ${j.conectado ? '' : 'fora'}`} key=${id} style=${`${defasagem(k)};--tam:${tam}px`} data-jogador=${id}>
        ${fogo ? html`<i class=${`fogo n${fogo}`} key=${`f${fogo}`}>${CHAMA}${fogo >= 5 ? html`<b></b><b></b><b></b><b></b>` : ''}</i>` : ''}
        ${apagou ? html`<i class="fumaca" key=${roteiro.cena.apagados.k}><b></b><b></b><b></b></i>` : ''}
        <${Avatar} id=${j.personagem} tamanho=${`${tam}px`} figura humor=${revelado && !caiu ? (feliz ? 'acertou' : 'errou') : null} />
        ${fogo ? html`<i class="fogo-selo" key=${`s${seq}`}>🔥${seq}</i>` : ''}
        ${coroa ? html`<i class="coroa-palco">${COROA}</i>` : ''}
        ${estado === 'esperando' && partida.fase === 'respondendo' && !c ? html`<i class="pensando"><b></b><b></b><b></b></i>` : ''}
        ${aflito ? html`<i class="suor"><b></b><b></b></i>` : ''}
        ${estado === 'respondeu' ? html`<i class="faixa-ok">✔</i>` : ''}
        ${estado === 'vez' ? html`<i class="faixa-sino"><${IconeQuadro} q="campainha" /></i>` : ''}
        ${desenha ? html`<i class="faixa-lapis"><${IconeQuadro} q="rabisco" /></i>` : ''}
        ${caiu ? html`<i class="faixa-caiu">fora</i>` : ''}
        ${revelado && u?.eliminados.includes(id) ? html`<i class="faixa-caiu agora">caiu!</i>` : ''}
        ${revelado && u?.campeoes.includes(id) ? html`<i class="faixa-coroa">${COROA}</i>` : ''}
        <span class="[font-size:24px] tw-font-bold [max-width:calc(var(--tam,_104px)_+_28px)] tw-overflow-hidden tw-text-ellipsis tw-whitespace-nowrap">${j.nome}</span>
        ${partida.modo === 'aposta' && partida.apostas.has(id) ? html`<span class="[font-size:19px] tw-font-black [color:var(--qa,_var(--ouro))] tw-whitespace-nowrap">🪙 ${pontos(partida.apostas.get(id))}</span>` : ''}
        ${revelado && r && !partida.desempate ? html`<span class=${`faixa-pts ${r.pontos < 0 ? 'perda' : ''}`}>${r.escudo ? '🛡️ ' : ''}${comSinal(r.pontos)}</span>` : ''}
        ${revelado && !caiu ? html`<${RespostaJogador} q=${partida.pergunta} r=${r} id=${id} />` : ''}
      </div>`;
    })}
    ${partida.fase === 'respondendo' && !c ? html`<div class="faixa-cont">${contagemFaixa(respondem)}</div>` : ''}
    ${partida.modo === 'ultimo' && partida.vivos && !partida.desempate
      ? html`<div class="faixa-depe"><b>${respondem.length}</b> de pé</div>` : ''}
  </div>`;
}

/** Mão na Campainha: quem está com a vez (ou o convite para apertar). */
function AvisoCampainha() {
  const c = partida.campainha;
  if (!c || partida.fase !== 'respondendo') return null;
  const vez = c.vez ? partida.jogador(c.vez) : null;
  return html`<div class=${`aviso-campainha ${vez ? 'com-vez' : ''}`} key=${c.vez ?? 'livre'}>
    <span class="aviso-sino"><${IconeQuadro} q="campainha" /></span>
    ${vez ? html`<span><b>${vez.nome}</b> apertou! Valendo…</span>`
      : html`<span>${c.tentativas.length ? 'Campainha livre de novo!' : 'Quem sabe, aperta a campainha!'}</span>`}
    ${!vez && c.castigo.length ? html`<small class="castigo">⛔ De castigo: ${c.castigo.map((id) => partida.jogador(id)?.nome).join(', ')}</small>` : ''}
  </div>`;
}

/** Ladrão de Pontos: quem acertou mais rápido escolhe de quem roubar; as moedas voam. */
function TelaRoubo() {
  if (partida.equipes) return html`<${TelaRouboEquipes} partida=${partida} />`;
  const r = partida.resultado.roubo;
  const ladrao = partida.jogador(r.ladrao);
  return html`<div class=${`tela-roubo ${r.feito ? 'feito' : ''}`}>
    <${Cronometro} />
    <h1 class="titulo">${r.escudo ? '🛡️ O escudo segurou!' : r.feito ? 'Roubado!' : html`<b>${ladrao.nome}</b> vai roubar!`}</h1>
    <div class="[flex:1] [width:100%] tw-flex tw-items-center tw-justify-center [gap:220px]">
      <div class="roubo-ladrao">
        <${Avatar} id=${ladrao.personagem} tamanho="230px" figura humor=${r.feito ? 'acertou' : null} />
        <span class="roubo-saco"><${IconeQuadro} q="ladrao" /></span>
        <span class="roubo-nome">${ladrao.nome}</span>
        ${r.feito && !r.escudo ? html`<span class="roubo-valor ganho">${comSinal(r.valor)}</span>` : ''}
      </div>
      <div class="tw-flex tw-flex-wrap [gap:30px_40px] [max-width:980px] tw-justify-center">
        ${r.alvos.map((id, k) => {
          const j = partida.jogador(id);
          const vitima = r.vitima === id;
          return html`<div class=${`roubo-alvo ${r.feito ? (vitima ? 'vitima' : 'salvo') : ''}`} key=${id} style=${defasagem(k)}>
            <${Avatar} id=${j.personagem} tamanho="120px" figura humor=${vitima ? (r.escudo ? 'acertou' : 'errou') : null} />
            <span class="roubo-nome">${j.nome}</span>
            ${partida.placarSecreto ? '' : html`<span class="[font-size:26px] tw-font-black [color:var(--ouro)]">${pontos(j.pontos)}</span>`}
            ${vitima ? (r.escudo ? html`<span class="roubo-valor ganho">🛡️</span>` : html`<span class="roubo-valor perda">${comSinal(-r.valor)}</span>`) : ''}
            ${vitima && !r.escudo ? [0, 1, 2, 3, 4].map((i) => html`<i class="moeda" style=${`--m:${i}`}></i>`) : ''}
          </div>`;
        })}
      </div>
    </div>
    <p class="roubo-dica">${r.feito ? (r.automatico ? (partida.placarSecreto ? 'Demorou? O Zé sorteou de quem roubar.' : 'Demorou? O Zé escolheu: roubou de quem tinha mais.') : '') : 'Escolha no celular de quem roubar.'}</p>
  </div>`;
}

/**
 * Placar ao vivo no alto da tela, em ordem de pontos. Até a resposta aparecer ele mostra
 * os pontos de antes (sem estragar a surpresa); na revelação os cartões trocam de lugar.
 */
function PlacarAoVivo() {
  const caixa = useRef(null);
  const antes = useRef(new Map());
  const revelado = partida.fase === 'revelando' && roteiro.cena.detalhe;
  const res = partida.fase === 'revelando' && !revelado && !partida.bomba;
  const lista = partida.ranking()
    .map((j, k) => ({ j, k, pts: j.pontos - (res ? partida.ganhoNaPergunta(j.id) : 0) }))
    .sort((a, b) => b.pts - a.pts || a.k - b.k);
  const compacto = lista.length > 8;
  const mostra = lista.length > 10 ? lista.slice(0, 9) : lista;
  const resto = lista.length - mostra.length;
  // medir o layout custa caro na TV fraca: só quando a ordem ou os pontos mudam
  const assinatura = mostra.map(({ j, pts }) => `${j.id}:${pts}`).join(',');
  const medida = useRef('');
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el || medida.current === assinatura) return;
    medida.current = assinatura;
    const agora = new Map();
    for (const c of el.querySelectorAll('[data-id]')) {
      const id = c.dataset.id;
      // offsetLeft é a posição de layout: não muda no meio de uma animação nem com a escala da TV
      const x = c.offsetLeft;
      const pts = Number(c.dataset.pts);
      const velho = antes.current.get(id);
      if (velho && c.animate) {
        const dx = velho.x - x;
        if (Math.abs(dx) > 1) c.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
        if (pts > velho.pts) c.animate([{ scale: '1.18', filter: 'brightness(1.6)' }, { scale: '1', filter: 'none' }], { duration: 650, easing: 'ease-out' });
      }
      agora.set(id, { x, pts });
    }
    antes.current = agora;
  });
  if (partida.equipes) return html`<${PlacarEquipes} partida=${partida} antes=${res} />`;
  // última rodada: o placar fica trancado até o pódio
  if (partida.placarSecreto) return html`<div class="placar-vivo secreto"><span class="pv-segredo">🔒 Placar secreto até o pódio</span></div>`;
  return html`<div class=${`placar-vivo ${compacto ? 'compacto' : ''}`} ref=${caixa}>
    ${mostra.map(({ j, pts }, i) => html`<span class=${`pv-j ${i < 3 && pts > 0 ? `pos${i + 1}` : ''} ${j.conectado ? '' : 'fora'}`} key=${j.id} data-id=${j.id} data-pts=${pts}>
      <${Avatar} id=${j.personagem} tamanho=${compacto ? '38px' : '52px'} />
      <b>${pontos(pts)}</b>
    </span>`)}
    ${resto ? html`<span class="[font-size:22px] tw-font-black [padding:6px_12px] [border-radius:999px] [background:rgba(0,0,0,.45)]">+${resto}</span>` : ''}
  </div>`;
}

/** "+500", "−300" ou "0". Com o placar secreto, só ✓ ou ✗ (o número entregaria o placar). */
function comSinal(n) {
  if (partida.placarSecreto) return n > 0 ? '✓' : '✗';
  if (!n) return '0';
  return n > 0 ? `+${pontos(n)}` : `−${pontos(-n)}`;
}

/** Na Berlinda: o sorteado no meio e quem apostou em cada lado. */
function PainelBerlinda() {
  const b = partida.sorteado ? partida.jogador(partida.sorteado) : null;
  if (!b) return html`<${Faixa} />`;
  const revelado = partida.fase === 'revelando' && roteiro.cena.detalhe;
  const res = partida.resultado?.porJogador ?? {};
  const rb = res[b.id];
  const lado = (valor, titulo, classe) => {
    const ids = partida.apostadores().filter((id) => partida.apostas.get(id) === valor);
    const ganhou = revelado && partida.resultado?.berlinda && partida.resultado.berlinda.acertou === valor;
    // muita gente do mesmo lado: os personagens encolhem para caber
    const t = ids.length <= 4 ? 92 : ids.length <= 8 ? 70 : 52;
    return html`<div class=${`pb-lado ${classe} ${revelado ? (ganhou ? 'ganhou' : 'perdeu') : ''}`} style=${`--tb:${t}px`}>
      <h4>${titulo} <small>${ids.length}</small></h4>
      <div class="tw-flex tw-flex-wrap [gap:28px_12px] [min-height:120px] tw-items-end">${ids.map((id, k) => {
        const j = partida.jogador(id);
        return html`<span class="pb-j" key=${id} style=${defasagem(k)}>
          <${Avatar} id=${j.personagem} tamanho=${`${t}px`} figura humor=${revelado ? (ganhou ? 'acertou' : 'errou') : null} />
          <small>${j.nome}</small>
          ${revelado && ganhou ? html`<b class="faixa-pts">${comSinal(res[id]?.pontos)}</b>` : ''}
        </span>`;
      })}${ids.length ? '' : html`<span class="[opacity:.55] [font-size:22px] [align-self:center]">ninguém</span>`}</div>
    </div>`;
  };
  const respondeu = partida.respostas.has(b.id);
  return html`<div class="tw-grid [grid-template-columns:1fr_auto_1fr] [gap:26px] [align-items:end] [margin-left:380px] [min-height:150px]">
    ${lado(true, 'Vai acertar', 'fe')}
    <div class=${`pb-centro ${revelado ? (rb?.acertou ? 'acertou' : 'errou') : respondeu ? 'respondeu' : ''}`}>
      <i class="tw-absolute [left:50%] [top:-60%] [width:520px] [height:180%] [margin-left:-260px] tw-pointer-events-none [background:radial-gradient(ellipse_at_50%_100%,_rgba(255,240,180,.42),_transparent_62%)] [clip-path:polygon(40%_0,_60%_0,_100%_100%,_0_100%)]"></i>
      <${Avatar} id=${b.personagem} tamanho="164px" figura humor=${revelado ? (rb?.acertou ? 'acertou' : 'errou') : null} />
      <span class="pb-nome">${marca(b.id)}${b.nome}</span>
      ${respondeu && !revelado ? html`<i class="faixa-ok">✔</i>` : ''}
      ${revelado ? html`<b class=${`faixa-pts ${rb?.pontos ? '' : 'perda'}`}>${comSinal(rb?.pontos)}</b>` : ''}
      ${revelado ? html`<${RespostaJogador} q=${partida.pergunta} r=${rb} />` : ''}
    </div>
    ${lado(false, 'Vai errar', 'duvida')}
  </div>`;
}

/** Pensou Igual: o tema e, na revelação, quem escreveu o quê. */
function PensouIgual({ q, revelado }) {
  if (!revelado) {
    return html`<div class="tema-pensou"><small>O tema é</small><b>${q.tema}</b></div>
      <div class="dica">Escreva no celular o que a maioria vai escrever</div>`;
  }
  const grupos = partida.resultado?.grupos ?? [];
  const juntos = grupos.filter((g) => g.ids.length > 1);
  const sozinhos = grupos.filter((g) => g.ids.length === 1);
  return html`<div class="tema-pensou pequeno"><b>${q.tema}</b></div>
    <div class="tw-flex tw-flex-wrap tw-justify-center [gap:18px]">
      ${juntos.slice(0, 8).map((g, k) => html`<div class=${`grupo ${k === 0 ? 'maior' : ''}`} style=${`--k:${k}`} key=${g.rotulo}>
        <span class="[width:64px] [height:64px] tw-shrink-0 [border-radius:50%] [background:rgba(0,0,0,.28)] [color:#fff] tw-flex tw-items-center tw-justify-center [font-size:38px] tw-font-black">${g.ids.length}</span>
        <b class="[font-size:40px]">${g.rotulo}</b>
        <span class="grupo-quem">${g.ids.map((id) => html`<${Avatar} id=${partida.jogador(id)?.personagem} tamanho="56px" />`)}</span>
      </div>`)}
      ${!juntos.length ? html`<div class="grupo vazio">Ninguém pensou igual!</div>` : ''}
    </div>
    ${sozinhos.length ? html`<div class="sozinhos"><small>Sozinhos:</small> ${sozinhos.map((g) => html`<span>${g.rotulo} <i>${partida.jogador(g.ids[0])?.nome}</i></span>`)}</div>` : ''}`;
}

/** Aposta e Berlinda: antes da pergunta, o tema e o relógio das apostas. */
function TelaApostas() {
  const q = partida.pergunta;
  // o tema aparece antes de apostar: ajuda a decidir quanto arriscar
  const tema = CATEGORIAS[q.categoria] ?? null;
  const b = partida.modo === 'berlinda' && partida.sorteado ? partida.jogador(partida.sorteado) : null;
  const ids = porEquipe(partida.apostadores());
  const tam = ids.length <= 4 ? 150 : ids.length <= 8 ? 118 : ids.length <= 12 ? 90 : 72;
  return html`<div class=${`tela-apostas ${b ? 'modo-berlinda' : 'modo-aposta'}`}>
    <div class="pergunta-cabecalho"><${PlacarAoVivo} /></div>
    <${Cronometro} />
    <div class="apostas-corpo">
      ${b ? html`<div class="berlinda-holofote">
          <i class="tw-absolute [left:50%] [top:-60%] [width:520px] [height:180%] [margin-left:-260px] tw-pointer-events-none [background:radial-gradient(ellipse_at_50%_100%,_rgba(255,240,180,.42),_transparent_62%)] [clip-path:polygon(40%_0,_60%_0,_100%_100%,_0_100%)]"></i>
          <${Avatar} id=${b.personagem} tamanho="180px" figura />
          <span class="pb-nome">${marca(b.id)}${b.nome}</span>
          <span class="[font-size:38px] tw-font-extrabold [color:var(--qa,_var(--ouro))]">está na berlinda!</span>
        </div>`
        : html`<h1 class="apostas-titulo">Façam suas apostas!</h1>`}
      ${tema ? html`<div class="apostas-tema">Tema: <b>${tema}</b></div>` : ''}
      <p class="apostas-regra">${b
        ? html`Vai acertar ou vai errar? <b>${partida.equipes ? 'A equipe rival aposta no celular!' : 'Aposte no celular!'}</b>`
        : html`Acertou: <b>ganha</b> o que apostou · Errou: <b>perde</b> o que apostou`}</p>
    </div>
    <div class=${`faixa ${partida.equipes ? 'por-time' : ''}`} style=${`--tam:${tam}px`}>
      ${ids.map((id, k) => {
        const j = partida.jogador(id);
        const feito = partida.apostas.has(id);
        return html`<div class=${`faixa-j ${feito ? 'respondeu' : 'esperando'} ${classeDaEquipe(id, ids)} ${j.conectado ? '' : 'fora'}`} key=${id} style=${defasagem(k)}>
          <${Avatar} id=${j.personagem} tamanho=${`${tam}px`} figura />
          ${feito ? html`<i class="faixa-ok">✔</i>` : ''}
          <span class="[font-size:24px] tw-font-bold [max-width:calc(var(--tam,_104px)_+_28px)] tw-overflow-hidden tw-text-ellipsis tw-whitespace-nowrap">${j.nome}</span>
        </div>`;
      })}
      <div class="faixa-cont">${partida.apostas.size}/${ids.length}</div>
    </div>
  </div>`;
}

/** O pote do Cassino: uma pilha de fichas que cresce com o valor. */
function PoteCassino({ pote }) {
  const fichas = Math.min(10, 1 + Math.floor(pote / 150));
  return html`<div class="cas-pote" key=${pote}>
    <div class="tw-relative [width:210px] [height:190px]">${Array.from({ length: fichas }, (_, i) => html`<i class=${`cas-ficha c${i % 4}`} style=${`--i:${i}`}></i>`)}</div>
    <div class="cas-pote-txt"><small>Pote</small><b>${pontos(pote)}</b></div>
  </div>`;
}

/** Cassino: o que cada um decidiu no passo (a decisão só aparece depois que o passo fecha). */
function estadoCassino(id) {
  const C = partida.cassino;
  const fase = partida.fase;
  const aberta = C.etapa === 'aberta';
  const decide = partida.quemDecideCassino().includes(id);
  if (fase === 'revelando') return null;
  if (aberta) return decide ? (id in C.pendentes ? { t: 'pronto', r: '✔' } : { t: 'pensa', r: '…' }) : { t: 'espera', r: C.recusaram.includes(id) ? 'fora' : '' };
  if (C.correram.includes(id)) return { t: 'correu', r: 'correu' };
  if (C.recusaram.includes(id)) return { t: 'fora', r: 'fora' };
  if (fase === 'cassinoPaga') return C.ficaram.includes(id) ? { t: 'dentro', r: C.apostas[id] === C.mesa ? `mesa ${pontos(C.mesa)}` : `pagou ${pontos(C.mesa)}` } : { t: 'fora', r: '' };
  if (fase === 'cassinoAposta') return { t: id === C.ficaram[0] || C.ficaram.includes(id) ? 'mesa' : 'dentro', r: C.apostas[id] != null ? `apostou ${pontos(C.apostas[id])}` : '' };
  if (fase === 'cassinoIr') return id === C.abre ? { t: 'abre', r: `abriu ${pontos(C.minima ?? 0)}` } : C.foram.includes(id) ? { t: 'dentro', r: `foi ${pontos(C.minima ?? 0)}` } : { t: 'espera', r: '' };
  if (fase === 'cassinoMinima') return id === C.abre ? { t: 'abre', r: 'abre a mesa' } : null;
  return null;
}

/** Cassino: o tema, o pote e quem está em cada decisão; no fim, quanto cada um ganhou ou perdeu. */
function TelaCassino() {
  const C = partida.cassino;
  const q = partida.pergunta;
  const fase = partida.fase;
  const tema = CATEGORIAS[q.categoria] ?? null;
  const rc = fase === 'revelando' ? partida.resultado?.cassino : null;
  const revelado = Boolean(rc) && roteiro.cena.detalhe;
  const ids = porEquipe(C.ids);
  const tam = ids.length <= 4 ? 130 : ids.length <= 8 ? 104 : ids.length <= 12 ? 82 : 66;
  const abre = partida.jogador(C.abre);
  const titulo = rc
    ? (rc.semPergunta ? (rc.motivo === 'sozinho' ? (partida.equipes ? 'A rival correu!' : 'Todos correram!') : C.foram.length > 1 ? 'Só uma equipe foi!' : 'Ninguém foi!') : '')
    : { cassinoMinima: 'Aposta mínima', cassinoIr: 'Quem vai?', cassinoAposta: 'Quanto você aposta?', cassinoPaga: 'Paga ou corre?' }[fase];
  const regra = {
    cassinoMinima: html`<b>${abre?.nome}</b> abre a mesa e escolhe a aposta mínima`,
    cassinoIr: html`Ir põe <b>${pontos(C.minima)}</b> no pote · Não ir não custa nada`,
    cassinoAposta: html`A maior aposta vira a <b>mesa</b> · quem apostar menos paga ou corre`,
    cassinoPaga: html`A mesa é <b>${pontos(C.mesa)}</b> · pagar completa a aposta · correr perde o que já pôs`,
  }[fase];
  const nDecidem = partida.quemDecideCassino().length;
  const feitos = Object.keys(C.pendentes).length;
  return html`<div class=${`tela-cassino fase-${fase} ${revelado ? 'revelado' : ''}`}>
    <div class="pergunta-cabecalho"><span class="chip ouro">Mão ${C.n} de ${C.total}</span><${PlacarAoVivo} /></div>
    <${Cronometro} />
    <div class="[flex:1] tw-flex tw-items-center tw-justify-center [gap:70px] [min-height:0] [padding-left:380px]">
      <div class="tw-flex tw-flex-col tw-items-center [gap:16px] tw-text-center [max-width:900px]">
        ${titulo ? html`<h1 class="apostas-titulo">${titulo}</h1>` : ''}
        ${tema ? html`<div class="apostas-tema">Tema: <b>${tema}</b></div>` : ''}
        ${fase === 'cassinoAposta' || fase === 'cassinoPaga' ? html`<div class="cas-enunciado">${q.pergunta}</div>` : ''}
        ${regra ? html`<p class="apostas-regra">${regra}</p>` : ''}
        ${rc && !rc.semPergunta ? html`<p class="apostas-regra">${rc.nenhumAcertou ? html`<b>Ninguém acertou:</b> o pote some!` : html`Quem acertou <b>divide o pote</b> · quem errou perde o que pôs`}</p>` : ''}
        ${rc && rc.semPergunta ? html`<p class="apostas-regra">${rc.motivo === 'sozinho' ? (partida.equipes ? html`O pote fica com ${nomeEquipe(partida.ladoDe(rc.ganhadores[0]))} <b>sem responder</b>` : html`Quem apostou mais leva o pote <b>sem responder</b>`)
          : C.foram.length > 1 ? html`Sem rival na mesa não tem aposta: quem pôs <b>recupera</b>` : html`Quem abriu <b>recupera</b> a aposta`}</p>` : ''}
      </div>
      <${PoteCassino} pote=${rc ? rc.pote : partida.poteCassino()} />
    </div>
    <div class=${`faixa ${partida.equipes ? 'por-time' : ''}`} style=${`--tam:${tam}px`}>
      ${ids.map((id, k) => {
        const j = partida.jogador(id);
        const e = estadoCassino(id);
        const r = rc ? partida.resultado.porJogador[id] : null;
        const posto = C.posto[id] ?? 0;
        return html`<div class=${`faixa-j cas-j ${e ? `cas-${e.t}` : ''} ${rc && r.acertou ? 'cas-ganhou' : ''} ${classeDaEquipe(id, ids)} ${j.conectado ? '' : 'fora'}`} key=${id} style=${defasagem(k)}>
          <${Avatar} id=${j.personagem} tamanho=${`${tam}px`} figura humor=${revelado ? (r.pontos > 0 ? 'acertou' : r.pontos < 0 ? 'errou' : null) : null} />
          ${id === C.abre && !rc ? html`<i class="tw-absolute [top:-10px] [left:-6px] [width:34px] [height:34px] [border-radius:50%] [background:#fff] [color:#111] [font-style:normal] tw-font-black [font-size:22px] tw-grid [place-items:center] [box-shadow:0_3px_0_rgba(0,0,0,.4)] [z-index:2]" title="abre a mesa">D</i>` : ''}
          <span class="[font-size:24px] tw-font-bold [max-width:calc(var(--tam,_104px)_+_28px)] tw-overflow-hidden tw-text-ellipsis tw-whitespace-nowrap">${j.nome}</span>
          ${posto ? html`<span class="cas-posto">🪙 ${pontos(posto)}</span>` : ''}
          ${e && e.r ? html`<span class=${`cas-estado ${e.t}`}>${e.r}</span>` : ''}
          ${revelado ? html`<b class=${`faixa-pts ${r.pontos < 0 ? 'perda' : r.pontos === 0 ? 'zero' : ''}`}>${comSinal(r.pontos)}</b>` : ''}
        </div>`;
      })}
      ${partida.fase !== 'revelando' && C.etapa === 'aberta' ? html`<div class="faixa-cont">${feitos}/${nDecidem}</div>` : ''}
    </div>
  </div>`;
}

/** No desempate, os empatados frente a frente. */
function Duelo() {
  const ids = partida.desempate?.ids ?? [];
  return html`<div class="duelo">${ids.map((id, k) => {
    const j = partida.jogador(id);
    return html`${k ? html`<b class="vs">VS</b>` : ''}<span class="duelista" style=${`--k:${k}`}>
      <${Avatar} id=${j.personagem} tamanho="88px" figura /><span>${j.nome}</span></span>`;
  })}</div>`;
}

// ------------------------------------------------------------ Balão-Bomba

// pedaços de borracha do estouro: direção, distância e giro fixos (nada sorteado a cada quadro)
const PEDACOS = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + Math.sin(i * 7.3) * 0.3;
  const d = 190 + ((i * 53) % 130);
  return { dx: Math.round(Math.cos(a) * d), dy: Math.round(Math.sin(a) * d * 0.75), r: ((i * 97) % 300) - 150, s: (0.6 + ((i * 31) % 60) / 100).toFixed(2), t: (i % 3) };
});
// estrela da explosão: 18 pontas, umas mais compridas que as outras
const ESTRELA = Array.from({ length: 36 }, (_, i) => {
  const a = (i / 36) * Math.PI * 2;
  const r = i % 2 ? 52 : 86 + ((i * 37) % 14);
  return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
}).join(' ');
const CORPO_BALAO = 'M100 8 C48 8 14 50 14 104 C14 160 58 204 100 214 C142 204 186 160 186 104 C186 50 152 8 100 8 Z';

/** O balão desenhado: fica mais vermelho, esticado e apavorado conforme enche. */
function BalaoSvg({ cheio, tensao }) {
  const raiva = Math.min(1, Math.max(0, (cheio - 0.3) / 0.6));
  const estica = Math.min(1, Math.max(0, (cheio - 0.5) / 0.4));
  const tinta = '#3a0612';
  let cara;
  if (tensao === 'muito') {
    cara = html`
      <ellipse cx="78" cy="102" rx="12" ry="15" fill="#fff" /><ellipse cx="122" cy="102" rx="12" ry="15" fill="#fff" />
      <circle cx="79" cy="105" r="5" fill=${tinta} /><circle cx="121" cy="105" r="5" fill=${tinta} />
      <path d="M64 80 L90 88 M136 80 L110 88" stroke=${tinta} stroke-width="5" stroke-linecap="round" />
      <ellipse cx="100" cy="142" rx="11" ry="14" fill=${tinta} />
      <path class="bb-gota" d="M156 62 q8 14 0 18 q-8 -4 0 -18 Z" fill="#bfe9ff" />
      <path class="bb-gota g2" d="M44 74 q7 12 0 16 q-7 -4 0 -16 Z" fill="#bfe9ff" />`;
  } else if (tensao === 'tenso') {
    cara = html`
      <ellipse cx="78" cy="104" rx="7" ry="10" fill=${tinta} /><ellipse cx="122" cy="104" rx="7" ry="10" fill=${tinta} />
      <circle cx="80" cy="100" r="2.5" fill="#fff" /><circle cx="124" cy="100" r="2.5" fill="#fff" />
      <path d="M66 90 L88 84 M134 90 L112 84" stroke=${tinta} stroke-width="4.5" stroke-linecap="round" />
      <path d="M80 140 q5 -6 10 0 t10 0 t10 0 t10 0" fill="none" stroke=${tinta} stroke-width="4.5" stroke-linecap="round" />`;
  } else {
    cara = html`
      <ellipse cx="78" cy="104" rx="7" ry="10" fill=${tinta} /><ellipse cx="122" cy="104" rx="7" ry="10" fill=${tinta} />
      <circle cx="80" cy="100" r="2.5" fill="#fff" /><circle cx="124" cy="100" r="2.5" fill="#fff" />
      <ellipse cx="62" cy="124" rx="10" ry="6" fill="#ff8fa3" opacity=".7" /><ellipse cx="138" cy="124" rx="10" ry="6" fill="#ff8fa3" opacity=".7" />
      <path d="M84 132 Q100 148 116 132" fill="none" stroke=${tinta} stroke-width="4.5" stroke-linecap="round" />`;
  }
  return html`<svg class="balao-svg" viewBox="0 0 200 238" aria-hidden="true">
    <defs>
      <radialGradient id="bb-calmo" cx="35%" cy="28%" r="78%">
        <stop offset="0" stop-color="#ffc8d3" /><stop offset=".35" stop-color="#ff5c7a" /><stop offset=".8" stop-color="#d11d4e" /><stop offset="1" stop-color="#7a0c2e" />
      </radialGradient>
      <radialGradient id="bb-bravo" cx="35%" cy="28%" r="78%">
        <stop offset="0" stop-color="#ffd9b0" /><stop offset=".3" stop-color="#ff4a1c" /><stop offset=".78" stop-color="#b80f1c" /><stop offset="1" stop-color="#4d0510" />
      </radialGradient>
    </defs>
    <path d="M92 212 L85 232 Q100 238 115 232 L108 212 Z" fill="#a3123a" />
    <path d=${CORPO_BALAO} fill="url(#bb-calmo)" />
    <path d=${CORPO_BALAO} fill="url(#bb-bravo)" opacity=${raiva.toFixed(2)} />
    <ellipse cx="66" cy="58" rx="16" ry="30" fill="#fff" opacity=".5" transform="rotate(-30 66 58)" />
    <ellipse cx="50" cy="98" rx="5" ry="9" fill="#fff" opacity=".35" />
    <g opacity=${estica.toFixed(2)} stroke="#ffe3e8" stroke-width="2.5" fill="none" stroke-linecap="round">
      <path d="M118 22 q12 6 18 18" /><path d="M146 46 q8 9 10 20" /><path d="M166 84 q3 10 1 20" />
    </g>
    <g class="bb-cara">${cara}</g>
  </svg>`;
}

/** Quem está com o balão (o personagem grande, segurando o barbante) e o balão crescendo. */
function CenaBalao({ b, dono, cheio, tensao, revelado, estourou, rb }) {
  const mexe = useRef(null);
  const bombada = roteiro.cena.bombada ?? 0;
  const nChutes = b.chutes.length;
  // cada sopro de ar: o balão "respira"; cada chute: balança no barbante; passou: dá um pulo
  useEffect(() => {
    if (bombada) mexe.current?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.07, 1.04)' }, { transform: 'scale(1)' }], { duration: 280, easing: 'ease-out' });
  }, [bombada]);
  useEffect(() => {
    if (nChutes) mexe.current?.animate?.([{ transform: 'rotate(0)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(0)' }], { duration: 600, easing: 'ease-out' });
  }, [nChutes]);
  useEffect(() => {
    if (b.qIdx) mexe.current?.animate?.([{ transform: 'translateY(0)' }, { transform: 'translateY(-90px) rotate(10deg)' }, { transform: 'translateY(0)' }], { duration: 700, easing: 'cubic-bezier(.3,1.5,.5,1)' });
  }, [b.qIdx]);
  const escala = 0.32 + cheio * 0.68;
  const ultimo = b.passes[b.passes.length - 1];
  const passouAgora = ultimo && !revelado && Date.now() - (b.desde ?? 0) < 2200;
  const quemPassou = ultimo ? partida.jogador(ultimo.id) : null;
  return html`<div class=${`cena-balao ${tensao} ${partida.pausa ? 'parado' : ''} ${estourou ? 'estourou' : ''}`} style=${`--escala:${escala.toFixed(3)}`}>
    ${estourou
      ? html`<div class="estouro">
          <i class="estouro-anel"></i>
          <svg class="estouro-estrela" viewBox="-100 -100 200 200"><polygon points=${ESTRELA} /></svg>
          ${PEDACOS.map((p, i) => html`<i class=${`pedaco t${p.t}`} key=${i} style=${`--dx:${p.dx};--dy:${p.dy};--r:${p.r};--s:${p.s}`}></i>`)}
          <b>BUM!</b>
        </div>`
      : html`<div class="tw-absolute [left:62%] [top:430px] [width:0] [height:0] [z-index:2]">
          <div class="balao-voo"><div class="balao-tremor"><div class="balao-mexe" ref=${mexe}><div class="balao-tam">
            <${BalaoSvg} cheio=${cheio} tensao=${tensao} />
          </div></div></div></div>
        </div>`}
    <svg class=${`balao-cordao ${estourou ? 'caindo' : ''}`} viewBox="0 0 80 100" aria-hidden="true">
      <path d="M40 2 C28 30 54 56 46 90" />
      <ellipse cx="38" cy="92" rx="9" ry="5" transform="rotate(-25 38 92)" /><ellipse cx="54" cy="92" rx="9" ry="5" transform="rotate(25 54 92)" />
    </svg>
    ${dono ? html`<div class=${`dono-balao ${estourou ? 'perdeu' : ''}`} key=${`${b.dono}-${b.qIdx}`}>
        <${Avatar} id=${dono.personagem} tamanho="250px" figura humor=${revelado ? (estourou ? 'errou' : 'acertou') : null} />
        ${revelado && rb?.perda ? html`<b class="faixa-pts perda">${comSinal(-rb.perda)}</b>` : ''}
        ${revelado && partida.resultado.porJogador[b.dono]?.escudo ? html`<b class="faixa-pts">🛡️ escudo!</b>` : ''}
        <span class="pd-nome">${dono.nome}</span>
        <small>${estourou ? 'estourou na mão!' : revelado ? 'escapou!' : 'está com o balão!'}</small>
      </div>` : ''}
    ${passouAgora && quemPassou ? html`<div class="passou-voa" key=${b.passes.length}>
        <${Avatar} id=${quemPassou.personagem} tamanho="56px" /> ✔${partida.placarSecreto ? '' : ` +${pontos(ultimo.pontos)}`}
      </div>` : ''}
  </div>`;
}

/** Balão-Bomba: o balão enchendo, quem está com ele, a pergunta e os chutes. */
function TelaBomba() {
  const [, setTique] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTique((n) => n + 1), 250);
    return () => clearInterval(id);
  }, []);
  const b = partida.bomba;
  const q = partida.perguntaBomba;
  const rb = partida.fase === 'revelando' ? partida.resultado?.bomba : null;
  const revelado = Boolean(rb) && roteiro.cena.detalhe;
  const dono = b.dono ? partida.jogador(b.dono) : null;
  const prox = partida.fase === 'respondendo' && partida.proximoDaBomba !== b.dono ? partida.jogador(partida.proximoDaBomba) : null;
  // enche pelo pavio mais longo possível: o tamanho não entrega a hora do estouro
  const agora = partida.pausa ? partida.pausa.inicio : Date.now();
  const max = PONTOS.bombaPavioMax * 1000 * (FATORES_TEMPO[partida.config.tempo] ?? 1);
  let cheio = b.inicio ? Math.min(1, (agora - b.inicio) / max) : 0;
  // na revelação o balão para de crescer no tamanho em que estava
  const congelado = useRef(0);
  if (partida.fase === 'revelando') cheio = congelado.current;
  else congelado.current = cheio;
  const estourou = revelado && rb.estourou;
  const tensao = cheio > 0.75 ? 'muito' : cheio > 0.45 ? 'tenso' : '';
  let [lo, hi] = [q.min, q.max];
  for (const c of b.chutes) {
    if (c.dica === 'mais') lo = Math.max(lo, c.valor + 1);
    else hi = Math.min(hi, c.valor - 1);
  }
  const pct = (v) => `${Math.max(0, Math.min(100, ((v - q.min) / (q.max - q.min)) * 100)).toFixed(1)}%`;
  const resposta = rb?.pergunta ?? null;
  const ganho = (id) => partida.resultado?.porJogador?.[id]?.pontos;
  return html`<div class=${`tela-bomba ${revelado ? 'revelado' : ''} ${estourou ? 'estourou' : ''}`}>
    <div class="pergunta-cabecalho">
      <${PlacarAoVivo} />
    </div>
    <div class="bomba-corpo">
      <${CenaBalao} b=${b} dono=${dono} cheio=${cheio} tensao=${tensao} revelado=${revelado} estourou=${estourou} rb=${rb} />
      <div class="cartao-bomba">
        <${Enunciado} texto=${(resposta ?? q).enunciado} />
        <div class="tw-flex tw-items-center [gap:18px] [font-size:34px] tw-font-black">
          <span>${numeroDaPergunta(q, q.min)}</span>
          <div class="tw-relative [flex:1] [height:34px] [border-radius:999px] [background:rgba(255,255,255,.15)]">
            <div class="janela" style=${`left:${pct(lo)};width:calc(${pct(hi)} - ${pct(lo)})`}></div>
            ${b.chutes.map((c, k) => html`<i class=${`marca ${c.dica}`} key=${k} style=${`left:${pct(c.valor)}`}></i>`)}
          </div>
          <span>${numeroDaPergunta(q, q.max)}</span>
        </div>
        ${revelado && resposta
          ? html`<div class="resposta-grande">${numeroDaPergunta(resposta, resposta.resposta)}${resposta.unidade ? html` <small>${resposta.unidade}</small>` : ''}</div>`
          : html`<div class="chutes-bomba">${b.chutes.length
            ? b.chutes.slice(-8).map((c, k, l) => html`<span class=${`chute ${c.dica} ${k === l.length - 1 ? 'ultimo' : ''}`} key=${b.chutes.length - l.length + k}>
                ${numeroDaPergunta(q, c.valor)} <b>${c.dica === 'mais' ? '▲ mais' : '▼ menos'}</b></span>`)
            : html`<span class="dica">${dono ? `${dono.nome}, chute um número entre ${numeroDaPergunta(q, q.min)} e ${numeroDaPergunta(q, q.max)}!` : ''}</span>`}</div>`}
        <div class="rastro-bomba">
          ${b.passes.map((p) => html`<span class="passou"><${Avatar} id=${partida.jogador(p.id)?.personagem} tamanho="44px" /> ${comSinal(p.pontos)}</span>`)}
          ${prox ? html`<span class="proximo">Próximo: <${Avatar} id=${prox.personagem} tamanho="44px" /> ${prox.nome}</span>` : ''}
        </div>
      </div>
    </div>
  </div>`;
}

/** Cassino, com a pergunta aberta: quem ficou na mesa e, na revelação, quanto cada um ganhou ou perdeu. */
function PainelCassino() {
  const C = partida.cassino;
  const rc = partida.fase === 'revelando' ? partida.resultado?.cassino : null;
  const revelado = Boolean(rc) && roteiro.cena.detalhe;
  const ids = porEquipe(C.ids);
  const tam = ids.length <= 4 ? 110 : ids.length <= 8 ? 90 : ids.length <= 12 ? 72 : 58;
  const respondem = partida.participantes();
  return html`<div class=${`faixa ${partida.equipes ? 'por-time' : ''}`} style=${`--tam:${tam}px`}>
    ${ids.map((id, k) => {
      const j = partida.jogador(id);
      const ficou = C.ficaram.includes(id);
      const r = rc ? partida.resultado.porJogador[id] : null;
      const respondeu = partida.respostas.has(id);
      return html`<div class=${`faixa-j cas-j ${ficou ? (respondeu ? 'respondeu' : 'esperando') : 'cas-fora'} ${classeDaEquipe(id, ids)} ${j.conectado ? '' : 'fora'}`} key=${id} style=${defasagem(k)}>
        <${Avatar} id=${j.personagem} tamanho=${`${tam}px`} figura humor=${revelado ? (r.pontos > 0 ? 'acertou' : r.pontos < 0 ? 'errou' : null) : null} />
        ${ficou && respondeu && !revelado ? html`<i class="faixa-ok">✔</i>` : ''}
        <span class="[font-size:24px] tw-font-bold [max-width:calc(var(--tam,_104px)_+_28px)] tw-overflow-hidden tw-text-ellipsis tw-whitespace-nowrap">${j.nome}</span>
        ${!ficou ? html`<span class=${`cas-estado ${C.correram.includes(id) ? 'correu' : 'fora'}`}>${C.correram.includes(id) ? 'correu' : 'fora'}</span>` : ''}
        ${revelado && ficou ? html`<${RespostaJogador} q=${partida.pergunta} r=${r} id=${id} />` : ''}
        ${revelado ? html`<b class=${`faixa-pts ${r.pontos < 0 ? 'perda' : r.pontos === 0 ? 'zero' : ''}`}>${comSinal(r.pontos)}</b>` : ''}
      </div>`;
    })}
    ${partida.fase === 'respondendo' ? html`<div class="faixa-cont">${partida.respostas.size}/${respondem.length}</div>` : ''}
  </div>`;
}

function TelaPergunta() {
  const q = partida.pergunta;
  preCarregarFotos();
  const revelado = partida.fase === 'revelando' && roteiro.cena.detalhe;
  let corpo;
  if (q.tipo === 'memoria') corpo = html`<${Memoria} q=${q} />`;
  else if (q.cena) corpo = html`<${JogoMemoria} q=${q} revelado=${revelado} />`;
  else if (q.imagem) {
    // Onde Fica Isso?: a foto grande à esquerda e os 4 lugares à direita; na revelação, o nome do lugar
    corpo = html`<div class="foto-titulo">${revelado ? html`<b>${q.lugar}</b>` : 'Onde fica isso?'}</div>
      <div class="[flex:1] [min-height:0] tw-grid [grid-template-columns:minmax(0,_62fr)_minmax(0,_38fr)] [gap:26px] tw-items-stretch">
        <div class="foto-quadro"><${Foto} img=${q.imagem} key=${q.id} /></div>
        <${Alternativas} q=${q} revelado=${revelado} />
      </div>`;
  } else if (q.tipo === 'multipla' || q.tipo === 'logica') {
    const soAlternativas = partida.mini?.tipo === 'cegas' && partida.mini.etapa === 'alternativas' && !partida.desempate;
    corpo = html`${soAlternativas ? html`<div class="enunciado tam-m cegas-aviso">Decore as respostas!</div>` : html`<${Enunciado} texto=${q.pergunta ?? q.enunciado} />`}<${Alternativas} q=${q} revelado=${revelado} />`;
  } else if (q.tipo === 'vf') corpo = html`<${VerdadeiroFalso} q=${q} revelado=${revelado} />`;
  else if (q.tipo === 'antesdepois') corpo = html`<${AntesDepois} q=${q} revelado=${revelado} />`;
  else if (q.tipo === 'pistas') corpo = html`<${Pistas} q=${q} revelado=${revelado} />`;
  else if (q.tipo === 'pensou') corpo = html`<${PensouIgual} q=${q} revelado=${revelado} />`;
  else if (q.tipo === 'emoji') corpo = html`<${Emojinario} q=${q} revelado=${revelado} />`;
  else if (q.tipo === 'maioria') corpo = html`<${FujaMaioria} q=${q} revelado=${revelado} />`;
  else if (q.tipo === 'provavel') corpo = html`<${MaisProvavel} q=${q} revelado=${revelado} />`;
  else if (q.tipo === 'lorota') corpo = html`<${Lorota} q=${q} revelado=${revelado} />`;
  else if (q.tipo === 'local') corpo = html`<${OndeFica} q=${q} revelado=${revelado} />`;
  else if (q.tipo === 'rabisco') corpo = html`<${Rabisco} q=${q} revelado=${revelado} />`;
  else if (q.tipo === 'ditado') {
    corpo = html`<div class="ditado-titulo">Complete o ditado</div><${Enunciado} texto=${`${q.inicio}…`} grande /><${Alternativas} q=${q} revelado=${revelado} />`;
  }
  else if (q.tipo === 'ordenar') corpo = html`<${Ordenar} q=${q} revelado=${revelado} />`;
  else corpo = html`<${Numero} q=${q} revelado=${revelado} />`;
  const extra = revelado && q.tipo !== 'vf' && q.tipo !== 'antesdepois' ? (q.curiosidade || q.explicacao || q.significado) : null;
  // nas rodadas de opinião e de votar a categoria não diz nada
  const semCategoria = ['pensou', 'maioria', 'provavel', 'lorota'].includes(q.tipo) || Boolean(q.cena);
  // Jogo da Memória: enquanto a imagem está na tela, só ela aparece (bem grande)
  const soImagem = Boolean(q.cena) && partida.fase === 'lendo' && partida.imagem?.etapa !== 'depois';
  return html`<div class=${`tela-pergunta tipo-${q.tipo} ${q.imagem ? 'com-foto' : ''} ${q.cena ? 'com-cena' : ''} ${soImagem ? 'so-imagem' : ''} ${revelado ? 'revelado' : ''}`}>
    <div class="pergunta-cabecalho">
      ${partida.desempate ? html`<span class="chip ouro">Desempate</span>${partida.equipes ? html`<${PlacarAoVivo} />` : html`<${Duelo} />`}` : ''}
      ${CATEGORIAS[q.categoria] && !semCategoria ? html`<span class="chip">${CATEGORIAS[q.categoria]}</span>` : ''}
      ${partida.cassino && partida.modo === 'cassino' ? html`<span class="chip ouro">🪙 Pote ${pontos(partida.poteCassino())}</span>` : ''}
      ${partida.desempate ? '' : partida.modo === 'times' ? html`<${PlacarTimes} revelado=${revelado} />` : html`<${PlacarAoVivo} />`}
    </div>
    <${FaixaMini} q=${q} revelado=${revelado} />
    <${Cronometro} />
    <div class="pergunta-corpo">${corpo}${extra ? html`<div class="curiosidade">💡 ${extra}</div>` : ''}<${AvisoCampainha} /></div>
    ${partida.cassino && partida.modo === 'cassino' ? html`<${PainelCassino} />`
      : partida.modo === 'berlinda' && partida.sorteado ? html`<${PainelBerlinda} />`
      : partida.duelo ? html`<${PainelDuelo} />` : partida.x1?.duelo ? html`<${PainelX1} />` : html`<${Faixa} />`}
  </div>`;
}

// ------------------------------------------------------------ placar

/** `ganhos`: placar logo depois de uma pergunta (mostra os pontos e as reações). */
function Ranking({ ganhos }) {
  if (partida.equipes) return html`<${RankingEquipes} partida=${partida} animar=${roteiro.cena.animarRanking} danca=${palco.dancaDe} />`;
  // placar secreto: todos na ordem de chegada, sem posição, pontos nem coroa
  const secreto = partida.placarSecreto;
  const rk = secreto
    ? partida.ranking().sort((a, b) => partida.ordem.indexOf(a.id) - partida.ordem.indexOf(b.id))
    : partida.ranking();
  const animar = roteiro.cena.animarRanking;
  const duasColunas = rk.length > 8;
  const porColuna = duasColunas ? Math.ceil(rk.length / 2) : rk.length;
  const altura = duasColunas ? 86 : 92;
  const res = ganhos;
  return html`<div class=${`ranking ${duasColunas ? 'duas' : ''}`} style=${`height:${porColuna * altura}px`}>
    ${rk.map((j, idx) => {
      const antes = secreto ? idx : j.posicaoAntes ?? idx;
      const pos = animar ? idx : antes;
      const col = Math.floor(pos / porColuna);
      const lin = pos % porColuna;
      const mov = partida.numeroPergunta <= 1 ? '' : antes > idx ? 'subiu' : antes < idx ? 'caiu' : '';
      const ganho = res ? partida.ganhoNaPergunta(j.id) : undefined;
      const danca = palco.dancaDe(j.id);
      let humor = null;
      if (ganhos) humor = ganho > 0 ? 'acertou' : 'errou';
      else if (idx === 0 && !secreto) humor = 'acertou';
      return html`<div class=${`linha-ranking ${idx === 0 && !secreto ? 'lider' : ''} ${danca ? 'dancando' : ''}`} key=${j.id}
          style=${`top:${lin * altura}px;left:${col * 50}%;--i:${antes}`}>
        <span class="pos">${secreto ? '?' : ordinal(idx + 1)}</span>
        <span class="ranking-avatar" data-jogador=${j.id}>
          <span class=${`danca ${danca ? (danca.giro ? 'vira' : 'rebola') : ''}`} key=${danca?.k ?? 0}><${Avatar} id=${j.personagem} tamanho="64px" figura humor=${humor} />${danca ? html`<i class="notas"><b>♪</b><b>♫</b><b>♪</b></i>` : ''}</span>
          ${idx === 0 && animar && !secreto ? html`<i class="coroa-lider">${COROA}</i>` : ''}
        </span>
        <span class="nome">${j.nome}</span>
        ${animar && mov ? html`<i class=${`mov ${mov}`}>${mov === 'subiu' ? '▲' : '▼'}</i>` : ''}
        ${ganho ? html`<span class=${`ganho ${ganho < 0 ? 'perda' : ''}`}>${comSinal(ganho)}</span>` : ''}
        <b class="pts">${secreto ? '🔒' : pontos(j.pontos)}</b>
      </div>`;
    })}
  </div>`;
}

function TelaRanking() {
  return html`<div class="tela-ranking">
    <h1 class="titulo">Placar</h1>
    ${partida.placarSecreto ? html`<p class="placar-secreto-aviso">🔒 Pontos trancados: o resultado sai no pódio!</p>` : ''}
    <${Ranking} ganhos />
  </div>`;
}

function TelaFimRodada() {
  const ultima = partida.rodadaIdx >= partida.rodadas.length - 1;
  return html`<div class="tela-fim-rodada">
    <div class="fim-esq">
      <h1 class="titulo">Fim da rodada ${partida.rodadaIdx + 1}!</h1>
      ${partida.placarSecreto ? html`<p class="placar-secreto-aviso">🔒 Pontos trancados: o resultado sai no pódio!</p>` : ''}
      <${Ranking} />
    </div>
    ${!ultima ? html`<div class="fim-dir">
      <${QR} />
      <p>Chegou agora?<br />Entre na sala <b>${codigo}</b><br />e jogue a próxima rodada.</p>
    </div>` : ''}
  </div>`;
}

function Podio() {
  if (partida.equipes) return html`<${PodioEquipes} partida=${partida} passo=${roteiro.cena.podioPasso} />`;
  const rk = partida.ranking();
  const passo = roteiro.cena.podioPasso;
  const top = [rk[1], rk[0], rk[2]];
  const lugares = [2, 1, 3];
  const visivel = { 1: passo >= 3, 2: passo >= 2, 3: passo >= 1 };
  const ultimo = rk.length > 3 ? rk[rk.length - 1] : null;
  return html`<div class=${`tela-podio passo-${passo}`}>
    ${passo >= 3 ? html`<div class="confete">${Array.from({ length: 40 }, (_, i) => html`<i style=${`left:${(i * 37) % 100}%;animation-delay:${(i % 10) * 0.32}s;background:${CORES_RESPOSTA[i % 4]}`}></i>`)}</div>` : ''}
    <h1 class="titulo" key=${passo >= 3 ? 'campeao' : 'suspense'}>${passo >= 3 ? 'Temos um campeão!' : 'Hora do pódio!'}</h1>
    <div class="podio">
      ${top.map((j, k) => {
        const lugar = lugares[k];
        if (!j) return html`<div class="degrau vazio" key=${`vazio-${lugar}`}></div>`;
        return html`<div class=${`degrau lugar-${lugar} ${visivel[lugar] ? 'mostrar' : ''}`} key=${j.id}>
          <i class="foco-degrau"></i>
          <${Avatar} id=${j.personagem} tamanho=${lugar === 1 ? '200px' : '150px'} figura humor=${visivel[lugar] ? 'acertou' : null} />
          <span class="nome">${j.nome}</span>
          <b class="pts">${pontos(j.pontos)}</b>
          <div class="bloco">${lugar}º</div>
        </div>`;
      })}
    </div>
    ${rk.length > 3 ? html`<div class=${`resto ${rk.length > 9 ? 'muitos' : ''} ${passo >= 3 ? 'mostrar' : ''}`}>${rk.slice(3).map((j, i) => html`<span key=${j.id}>
      <${Avatar} id=${j.personagem} tamanho=${rk.length > 9 ? '34px' : '46px'} figura humor=${j === ultimo ? 'errou' : null} /> ${i + 4}º ${j.nome} · ${pontos(j.pontos)}</span>`)}</div>` : ''}
    <p class="dica">Quem dirige pode começar uma nova partida pelo celular.</p>
  </div>`;
}

// ------------------------------------------------------------ app

function Tela() {
  switch (partida.fase) {
    case 'lobby': return html`<${Lobby} />`;
    case 'equipesSorteio': case 'equipesNome': case 'equipesProntas':
      return html`<${TelaEquipes} key=${partida.fase} partida=${partida} cronometro=${html`<${Cronometro} />`} />`;
    case 'aberturaRodada': return html`<${AberturaRodada} key=${`abertura-${partida.rodadaIdx}`} />`;
    case 'apostando': return html`<${TelaApostas} key=${`a-${partida.numeroPergunta}`} />`;
    case 'cassinoMinima': case 'cassinoIr': case 'cassinoAposta': case 'cassinoPaga':
      return html`<${TelaCassino} key=${`cas-${partida.numeroPergunta}`} />`;
    case 'lendo': case 'respondendo': case 'revelando':
      if (partida.bomba) return html`<${TelaBomba} key=${`b-${partida.numeroPergunta}`} />`;
      if (partida.cassino && partida.resultado?.cassino?.semPergunta && partida.fase === 'revelando') return html`<${TelaCassino} key=${`cas-${partida.numeroPergunta}`} />`;
      return html`<${TelaPergunta} key=${`p-${partida.numeroPergunta}`} />`;
    case 'roubando': return html`<${TelaRoubo} key=${`roubo-${partida.numeroPergunta}`} />`;
    case 'coringa': return html`<${TelaCoringa} key=${`coringa-${partida.numeroPergunta}`} />`;
    case 'relampago': return partida.relampago ? html`<${TelaRelampago} key=${`rel-${partida.rodadaIdx}`} />` : null;
    case 'geniusJogando': case 'geniusResultado': return html`<${TelaGenius} key=${`genius-${partida.rodadaIdx}`} />`;
    case 'impostorEscrevendo': case 'impostorMostrando': case 'impostorVotando': case 'impostorResultado':
      return html`<${TelaImpostor} key=${`impostor-${partida.rodadaIdx}`} />`;
    case 'qeEscrevendo': case 'qeVotando': case 'qeRevelando': case 'qeVazio':
      return html`<${TelaQE} key=${`qe-${partida.rodadaIdx}`} />`;
    case 'presenteEntregando': case 'presenteDecidindo': case 'presenteAbrindo':
      return html`<${TelaPresente} key=${`presente-${partida.rodadaIdx}-${partida.grego?.n}`} partida=${partida} relogio=${html`<${Cronometro} />`} />`;
    case 'timesSorteio': case 'timesResultado': return html`<${TelaTimes} key=${`times-${partida.rodadaIdx}-${partida.fase}`} />`;
    case 'desafiando': return html`<${TelaDesafio} key=${`x1-${partida.x1?.usados.length}`} />`;
    case 'x1Votando': return html`<${TelaVotoDuelo} key=${`x1v-${partida.x1?.usados.length}`} />`;
    case 'pistasVotando': return html`<${TelaVotoDuelo} key=${`pv-${partida.numeroPergunta}`} />`;
    case 'escolhendoCodigo': case 'chutandoBoom': case 'revelandoBoom': case 'boomFinal':
      return html`<${TelaBoom} key=${`boom-${partida.fase === 'escolhendoCodigo' ? 'cod' : partida.fase === 'boomFinal' ? 'fim' : `${partida.boom?.turno}-${partida.boom?.alvo}`}`} />`;
    case 'ranking': return html`<${TelaRanking} key=${`r-${partida.numeroPergunta}`} />`;
    case 'fimRodada': return html`<${TelaFimRodada} key=${`f-${partida.rodadaIdx}`} />`;
    case 'podio': return html`<${Podio} />`;
    default: return null;
  }
}

function App() {
  const [, setN] = useState(0);
  useEffect(() => { redesenhar = () => setN((n) => n + 1); }, []);
  const q = quadroDaTela(partida);
  const tenso = partida.fase === 'respondendo' && !partida.pausa && partida.prazo
    && partida.prazo - Date.now() < 5000 && !['vf', 'antesdepois'].includes(partida.pergunta?.tipo);
  const classes = ['palco', `fase-${partida.fase}`, `plano-${plano()}`, tenso ? 'tenso' : '', partida.pausa ? 'pausado' : ''];
  // a escala vai junto no estilo: o Preact reescreve o atributo inteiro a cada troca de quadro
  const estilo = `${coresQuadro(q)};transform:translate(-50%,-50%) scale(${escala})`;
  return html`<div class=${classes.join(' ')} data-quadro=${q} style=${estilo}>
    <div class="camera-fundo">
      <${Cenario} q=${q} />
      <${Cenografia} q=${q} />
    </div>
    <div class="holofotes"></div>
    <div class="camera-frente">
      <main class="conteudo"><${Tela} /></main>
    </div>
    ${partida.fase !== 'lobby' ? html`<${Topo} q=${q} />` : ''}
    <div class="tensao"></div>
    <${Destaque} />
    ${partida.volta ? '' : html`<${Ze} />`}
    <${CoroaVoo} />
    <${palco.CamadaReacoes} />
    ${roteiro.cena.flash ? html`<div class="flash" key=${roteiro.cena.flash}></div>` : ''}
    <${Vinheta} />
    <${AvisoSala} />
    <${AvisoSom} />
    <${BotaoVoz} />
    ${partida.volta ? html`<${EsperaVolta} />` : partida.pausa ? html`<div class="pausa"><div>Pausado</div><small>Quem dirige continua pelo celular.</small></div>` : ''}
    ${erroRede ? html`<div class="tw-absolute [right:30px] [bottom:30px] [z-index:21] [background:var(--vermelho)] [border-radius:16px] [padding:14px_22px] [font-size:26px] tw-font-bold">Sem conexão com o servidor de salas. Tentando de novo…</div>` : ''}
  </div>`;
}

function medirEscala() {
  const w = cascaEspelho ? cascaEspelho.clientWidth : window.innerWidth;
  const h = cascaEspelho ? cascaEspelho.clientHeight : window.innerHeight;
  // no computador o telão ganha uma margem, para a moldura e a luz em volta aparecerem
  const m = cascaEspelho ? Math.round(Math.min(36, Math.max(10, Math.min(w, h) * 0.035))) : 0;
  escala = Math.min((w - 2 * m) / 1920, (h - 2 * m) / 1080);
}

const CHAVE_VOZ_PC = 'qss-pc-voz';
const comVoz = () => { try { return localStorage.getItem(CHAVE_VOZ_PC) !== '0'; } catch { return true; } };

/** Botão do espelho: liga e desliga a voz do Zé (quem está na sala da TV já ouve por ela). */
function BotaoVoz() {
  const [, setN] = useState(0);
  if (!aoClicar) return null;
  const ligada = comVoz();
  const trocar = () => {
    try { localStorage.setItem(CHAVE_VOZ_PC, ligada ? '0' : '1'); } catch { /* sem armazenamento */ }
    setN((n) => n + 1);
  };
  return html`<button class="espelho-voz" onClick=${trocar} title=${ligada ? 'Silenciar o apresentador' : 'Ouvir o apresentador'}>${ligada ? '🔊' : '🔇'}</button>`;
}

/**
 * Computador: desenha a tela da TV numa caixa, a partir do estado que a TV manda.
 * @returns {(estado: object) => void} função que recebe cada estado novo
 */
export function iniciarEspelho(caixa, { id, responder }) {
  cascaEspelho = caixa;
  aoClicar = { id, responder };
  caixa.classList.add('casca-tv', 'espelho');
  roteiro = { cena: { vinheta: { estado: 'fora', tipo: 'corte', quadro: 'lobby' }, sequencias: new Map() } };
  let montado = false;
  let vozTocada = null;
  let vozNoAr = null;
  som.carregarManifesto();
  new ResizeObserver(() => { medirEscala(); redesenhar(); }).observe(caixa);
  return (estado) => {
    partida = Object.assign(Object.create(Partida.prototype), desempacotar(estado.partida));
    roteiro = { cena: desempacotar(estado.cena) };
    // a voz do Zé: só a fala nova (a que já estava no ar quando o espelho abriu não toca)
    const v = roteiro.cena.voz;
    if (v && vozTocada !== null && v.k !== vozTocada) {
      if (!v.chave && !v.texto) vozNoAr?.parar(); // a TV cortou a fala no meio
      else if (comVoz()) vozNoAr = som.voz(v.chave, v.texto);
    }
    if (v) vozTocada = v.k;
    else if (vozTocada === null) vozTocada = 0;
    codigo = estado.codigo ?? null;
    if (!montado) {
      montado = true;
      medirEscala();
      render(html`<${App} />`, caixa);
    } else redesenhar();
  };
}

function infoPalco(id) {
  return { nome: partida.jogador(id)?.nome ?? '', ids: [...partida.jogadores.keys()] };
}

/** A coroa do líder voando do antigo para o novo (os dois personagens estão na faixa). */
function CoroaVoo() {
  const v = partida.placarSecreto ? null : roteiro.cena.coroaVoo;
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!v || !el) return;
    const para = palco.posicaoDe(v.para);
    if (!para) { el.style.display = 'none'; return; }
    const de = palco.posicaoDe(v.de) ?? { x: 960, y: -120 };
    el.style.left = `${para.x}px`;
    el.style.top = `${para.y}px`;
    const dx = de.x - para.x;
    const dy = de.y - para.y;
    el.animate?.([
      { transform: `translate(${dx}px, ${dy}px) scale(1) rotate(0deg)` },
      { transform: `translate(${dx / 2}px, ${dy / 2 - 300}px) scale(2) rotate(200deg)`, offset: 0.5 },
      { transform: 'translate(0, 0) scale(1) rotate(360deg)' },
    ], { duration: 1300, easing: 'ease-in-out', fill: 'both' });
  }, [v?.k]);
  if (!v) return null;
  return html`<div class="coroa-voo" key=${v.k} ref=${ref}>${COROA}</div>`;
}

/** Close da revelação: o personagem de quem brilhou, com holofote, confete e carimbo. */
function Destaque() {
  const d = roteiro.cena.destaque;
  const j = d ? partida.jogador(d.id) : null;
  if (!d || !j || partida.fase !== 'revelando') return null;
  const seg = d.ms != null ? (d.ms / 1000).toFixed(1).replace('.', ',') : null;
  return html`<div class="destaque-close" key=${d.k}>
    <div class="destaque-luz"></div>
    <div class="destaque-confete">${Array.from({ length: 26 }, (_, i) => html`<i style=${`--x:${((i * 53) % 200) - 100}px;--y:${-120 - ((i * 37) % 260)}px;--r:${(i * 67) % 360}deg;background:${CORES_RESPOSTA[i % 4]};animation-delay:${(i % 6) * 0.04}s`}></i>`)}</div>
    <div class="destaque-figura"><${Avatar} id=${j.personagem} tamanho="300px" figura humor="acertou" /></div>
    <div class="destaque-carimbo">${d.tipo === 'so' ? `Só ${j.nome}!` : 'Mais rápido!'}</div>
    <div class="tw-relative [margin-top:18px] [padding:4px_22px] [border-radius:999px] [background:rgba(0,0,0,.55)] [font-size:28px] tw-font-extrabold">${d.tipo === 'so' ? 'única resposta certa' : `${j.nome} · ${seg} s`}</div>
  </div>`;
}

/** A página recarregou sozinha e o navegador segurou o som: qualquer tecla do controle libera. */
function AvisoSom() {
  if (aoClicar || partida.fase === 'lobby' || partida.volta || !som.somTravado()) return null;
  return html`<div class="aviso-som">🔇 Aperte OK no controle para ligar o som</div>`;
}

/** A TV recarregou no meio do jogo: mostra quem já voltou e continua de onde parou. */
function EsperaVolta() {
  const v = partida.volta;
  const gente = v.esperando.map((id) => partida.jogador(id)).filter((j) => j && !j.saiu);
  const dentro = gente.filter((j) => j.conectado).length;
  const alguem = Boolean(partida.diretor);
  const seg = v.continuaEm ? Math.max(1, Math.ceil((v.continuaEm - Date.now()) / 1000)) : null;
  const botao = useRef(null);
  useEffect(() => { if (alguem) botao.current?.focus(); }, [alguem]);
  return html`<div class="pausa espera-volta">
    <div class="ev-titulo">A partida voltou!</div>
    <p>${seg ? html`Continuando em <b>${seg}</b>…` : gente.length ? `Esperando os celulares: ${dentro} de ${gente.length}` : 'Esperando os celulares'}</p>
    <div class=${`ev-gente ${gente.length > 8 ? 'muitos' : ''}`}>${gente.map((j) => html`<div class=${j.conectado ? 'dentro' : ''} key=${j.id}>
      <${Avatar} id=${j.personagem} tamanho=${gente.length > 8 ? '84px' : '120px'} figura /><span>${j.nome}</span></div>`)}</div>
    ${aoClicar ? '' : html`<div class="ev-botoes">
      <button class="botao grande" ref=${botao} disabled=${!alguem} onClick=${continuarAgora}>▶ Continuar agora</button>
      <button class="botao fino" onClick=${sairDaPartida}>Sair desta partida</button>
    </div>`}
    <small>${codigo ? html`Celular que não voltou sozinho: entre na sala <b>${codigo}</b> em ${urlCurta}` : 'Abrindo a sala…'}</small>
  </div>`;
}

/** "Ana saiu da partida" / "Ana voltou!": some sozinho. */
function AvisoSala() {
  const a = roteiro.cena.avisoSala;
  if (!a?.linhas.length) return null;
  return html`<div class="aviso-sala" key=${a.k}>${a.linhas.map((l) => html`<div class=${l.tipo} key=${l.tipo}>
    ${l.personagem ? html`<${Avatar} id=${l.personagem} tamanho="54px" />` : ''}<span><b>${l.nomes}</b> ${l.texto}</span>
  </div>`)}</div>`;
}

/** Quem está conectado e acompanha pelo celular (no computador a tela da TV já está ao lado). */
const nosCelulares = () => sala.conectados().filter((id) => { const j = partida.jogador(id); return j && !j.pc; });
/** Os celulares com o som ligado: tocam o Zé, os efeitos e a música do jogo. */
const comSom = () => sala.conectados().filter((id) => partida.jogador(id)?.som);

/** Emote ou frase de alguém: aparece também nos celulares (a TV mostra no palco). */
function avisarCelulares(quem, reacao) {
  const j = partida.jogador(quem);
  if (!j) return;
  const msg = { t: 'reacao', nome: j.nome, personagem: j.personagem, de: quem, ...reacao };
  for (const id of nosCelulares()) sala.enviar(id, msg);
}

function tratarAcao(id, m) {
  const agora = Date.now();
  const diretor = id === partida.diretor;
  switch (m.acao) {
    case 'personagem':
      if (partida.escolherPersonagem(id, m.personagem).ok) precarregar([null, 'acertou', 'errou'].map((h) => srcPersonagem(partida.jogador(id).personagem, h)));
      break;
    case 'config': partida.configurar(id, m.config); break;
    // trocas de tela pedidas pelo diretor passam pela vinheta do quadro que vem
    case 'iniciar':
      if (diretor && partida.fase === 'lobby') {
        const { equipes, rodadas } = partida.config;
        // sem número par o modo Equipes não começa (o celular de quem dirige e a TV dizem o que falta)
        if (equipes && faltamParaEquipes(partida.ordem.filter((x) => partida.jogador(x).conectado).length)) break;
        roteiro.trocarComVinheta(equipes ? 'equipes' : rodadas[0]?.tipo ?? 'multipla', () => partida.iniciar(id).ok);
      }
      break;
    case 'encerrar':
      if (diretor && partida.pausa) partida.retomar(id, agora); // parado, a vinheta não anda
      if (diretor && !['lobby', 'podio'].includes(partida.fase)) roteiro.trocarComVinheta('podio', () => partida.encerrar(id).ok);
      break;
    case 'novaPartida':
      if (diretor && partida.fase === 'podio') roteiro.trocarComVinheta('lobby', () => partida.novaPartida(id).ok);
      break;
    case 'responder': partida.responder(id, m.valor, agora); break;
    case 'apertar': partida.apertar(id, agora); break;
    case 'pino': partida.marcarPino(id, m.valor); break;
    case 'rabisco':
      // só o pedaço novo vai para os celulares: o desenho inteiro, várias vezes por segundo e para
      // a sala toda, pesaria demais na TV (ele vai completo na vista)
      if (partida.rabiscar(id, m.dados).mudou) {
        const msg = { t: 'desenho', acao: m.dados, geracao: partida.rabisco.geracao };
        for (const x of nosCelulares()) if (x !== id) sala.enviar(x, msg);
      }
      break;
    case 'trocarPalavra': partida.trocarPalavra(id); break;
    case 'som': {
      const j = partida.jogador(id);
      if (!j) break;
      j.som = Boolean(m.ligado);
      // quem ligou o som ouve já a música que está tocando
      if (j.som) sala.enviar(id, { t: 'musica', nome: som.musicaAtual() });
      break;
    }
    // reações do palco: não mudam a partida, só a TV
    case 'reagir': {
      const r = palco.emote(id, m.emoji, infoPalco(id));
      if (r) { som.efeito(r === 'combo' ? 'plateia' : 'pop'); avisarCelulares(id, { emoji: m.emoji }); redesenhar(); }
      break;
    }
    case 'frase':
      if (palco.frase(id, m.i, infoPalco(id))) { som.efeito('pop'); avisarCelulares(id, { frase: m.i }); redesenhar(); }
      break;
    case 'dancar':
      if (['ranking', 'fimRodada'].includes(partida.fase) && palco.dancar(id)) redesenhar();
      break;
    case 'roubar': partida.roubar(id, m.alvo); break;
    case 'desafiar': partida.desafiar(id, m.alvo); break;
    case 'votarDuelo': partida.votarDuelo(id, m.alvo); break;
    case 'codigoBoom': partida.definirCodigo(id, m.codigo); break;
    case 'genius': partida.responderGenius(id, m.toques, agora); break;
    case 'impostor': partida.responderImpostor(id, m.valor); break;
    case 'presente': partida.responderPresente(id, m.valor); break;
    case 'quemescreveu': partida.responderQE(id, m.valor); break;
    case 'cassino': partida.decidirCassino(id, m.valor); break;
    case 'sortearTimes': partida.sortearTimes(id); break;
    case 'sortearEquipes': partida.sortearEquipes(id); break;
    case 'nomeEquipe': partida.nomearEquipe(id, m.valor); break;
    case 'chutarBoom': partida.chutar(id, m.codigo); break;
    case 'palpitar': partida.palpitar(id, m.alvo); break;
    case 'escolherTema': partida.escolherTema(id, m.alvo); break;
    case 'relampago': partida.responderRelampago(id, m.dados, agora); break;
    // jogador no computador: passa a receber o espelho da tela da TV
    // o celular manda as perguntas que já viu em outras partidas (outra TV, outro navegador)
    case 'vistas': if (historicoTV) juntarVistas(historicoTV, (m.ids ?? []).slice(-2000)); break;
    case 'pc': partida.marcarPc(id, m.pc); espelhoEnviado = ''; break;
    case 'apostar': partida.apostar(id, m.valor); break;
    // quem dirige tira alguém da partida: o celular da pessoa mostra o aviso e o botão de voltar
    case 'tirar': { const r = partida.tirar(id, m.nome); if (r.ok) sala.tirar(r.id); break; }
    case 'pausar': partida.pausar(id, agora); break;
    case 'continuar': partida.retomar(id, agora); break;
    case 'pular': partida.pular(id, agora); break;
    default: break;
  }
}

// ------------------------------------------------------------ a TV recarregou no meio do jogo

const CONTAGEM_VOLTA_MS = 3600; // cabe o "Voltamos!" do Zé
let segVolta = null; // segundo da contagem que está na tela

function continuarAgora() {
  if (partida.volta && partida.diretor) terminarVolta(Date.now());
}

/** Vai para a tela inicial. A partida continua guardada: lá ainda dá para continuar. */
function sairDaPartida() {
  semGuardar = true;
  soltarAba();
  location.reload();
}

function terminarVolta(agora) {
  roteiro.calarVolta();
  partida.continuarVolta(agora);
  if (reg && !reg.fechada) registrar(retratoRegistro('em andamento', agora));
}

/** Chamar a cada passo enquanto a TV espera os celulares. */
function cuidarDaVolta(agora) {
  const v = partida.volta;
  if (v.continuaEm) {
    const seg = Math.ceil((v.continuaEm - agora) / 1000);
    if (seg <= 0) terminarVolta(agora);
    else if (seg !== segVolta) { segVolta = seg; partida.mudou(); }
    return;
  }
  if (!partida.podeContinuar(agora)) return;
  if (v.pausada) { terminarVolta(agora); return; } // quem dirige tinha pausado: continua pausado
  v.continuaEm = agora + CONTAGEM_VOLTA_MS;
  roteiro.avisarVolta();
}

const GUARDAR_MS = 1000;
let semGuardar = true; // só a aba que ficou com a vez guarda (ver pegarVez)
let guardadoEm = 0;
let versaoGuardada = '';

/** Guarda a partida quando ela muda (no máximo uma vez por segundo) e, sem falta, quando a página fecha. */
function guardar(agora, { ja = false } = {}) {
  if (semGuardar || !partida || !sala?.codigo || !codigo) return;
  if (!partida.jogadores.size) return; // sala vazia: não apaga a partida que ainda dá para continuar
  const versao = `${partida.versao}|${partida.versaoDesenho}|${partida.fase}`;
  if (!ja && (versao === versaoGuardada || agora - guardadoEm < GUARDAR_MS)) return;
  versaoGuardada = versao;
  guardadoEm = agora;
  const ficaram = partida.ordem.map((id) => partida.jogador(id)).filter((j) => !j.saiu);
  gravarGuardada({
    sala: { codigo: sala.codigo, chave: sala.chave },
    resumo: { fase: partida.fase, rodada: partida.rodadaIdx + 1, rodadas: partida.rodadas.length, nomes: ficaram.map((j) => j.nome) },
    partida: guardarPartida(partida),
    roteiro: roteiro.guardar(),
    registro: reg,
  }, agora);
}
window.addEventListener('pagehide', () => guardar(Date.now(), { ja: true }));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') guardar(Date.now(), { ja: true }); });

/** Refaz a partida guardada; se não der (guardada pela metade, versão antiga), null: abre uma sala nova. */
function refazer(guardada, banco, historico) {
  if (!guardada) return null;
  try {
    return restaurarPartida(guardada.partida, { banco, historico, em: guardada.em, agora: Date.now() });
  } catch (e) {
    console.error('Não deu para continuar a partida guardada', e);
    return null;
  }
}

// ------------------------------------------------------------ registro de partidas

const aparelhos = new Map(); // id do jogador -> "Celular Android · Chrome"
let reg = null; // partida em registro: {id, inicio, rodada, fechada}

const quando = (ms) => {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

function retratoRegistro(situacao, agora) {
  const rank = partida.ranking();
  return {
    id: reg.id,
    situacao,
    inicio: quando(reg.inicio),
    fim: quando(agora),
    minutos: Math.max(0, Math.round((agora - reg.inicio) / 60000)),
    pacote: `${PACOTES[partida.config.pacote]?.nome ?? 'Personalizada'}${partida.equipes ? ' (Equipes)' : ''}`,
    rodadas: partida.config.rodadas.map((r) => RODADAS[r.tipo]?.nome ?? r.tipo).join(', '),
    rodadasJogadas: Math.min(partida.rodadas.length, Math.max(0, partida.rodadaIdx + (situacao === 'concluída' ? 1 : 0))),
    rodadasTotal: partida.rodadas.length,
    perguntas: partida.numeroPergunta,
    tela: aparelho(),
    perguntasIds: partida.usadas.slice(0, 400),
    jogadores: [...partida.jogadores.values()].map((j) => ({
      id: j.id,
      nome: j.nome,
      aparelho: aparelhos.get(j.id) ?? '',
      // na sala quem toca é a TV; o som ligado no celular é de quem joga de outro lugar
      jeito: j.pc ? 'computador' : j.som ? 'longe da TV' : 'na sala',
      // no modo Equipes, os pontos e o lugar são os da equipe
      pontos: partida.saldo(j.id),
      posicao: partida.equipes ? partida.rankingEquipes().indexOf(partida.ladoDe(j.id)) + 1 || '' : rank.indexOf(j) + 1 || '',
    })),
  };
}

/** Início, fim de cada rodada e fim da partida viram linhas na planilha (mesmo id = mesma linha). */
function acompanharRegistro(agora) {
  const f = partida.fase;
  if (f === 'lobby') { reg = null; return; }
  if (!reg) {
    reg = { id: novoIdPartida(new Date(agora)), inicio: agora, rodada: -1, fechada: false };
    registrar(retratoRegistro('em andamento', agora));
    return;
  }
  if (reg.fechada) return;
  if (f === 'podio') {
    reg.fechada = true;
    const todas = partida.rodadaIdx >= partida.rodadas.length - 1;
    registrar(retratoRegistro(todas ? 'concluída' : 'encerrada antes do fim', agora));
  } else if (f === 'fimRodada' && reg.rodada !== partida.rodadaIdx) {
    reg.rodada = partida.rodadaIdx;
    registrar(retratoRegistro('em andamento', agora));
  }
}

/**
 * Quem entra na sala: a TV pergunta à planilha o que esses nomes já jogaram (em outra TV ou outro
 * celular) e evita repetir. Espera 2 s para juntar várias entradas numa consulta só.
 */
let esperaVistas = null;
const nomesConsultados = new Set();
function buscarVistasDosNomes() {
  clearTimeout(esperaVistas);
  esperaVistas = setTimeout(async () => {
    if (partida.fase !== 'lobby' || !historicoTV) return;
    const nomes = [...partida.jogadores.values()].map((j) => j.nome.toLowerCase()).filter((n) => !nomesConsultados.has(n));
    if (!nomes.length) return;
    nomes.forEach((n) => nomesConsultados.add(n));
    const ids = await perguntasVistasPor(nomes);
    if (ids.length && historicoTV) juntarVistas(historicoTV, ids);
  }, 2000);
}

// TV desligada ou aba fechada no meio do jogo: ainda conta o tempo jogado
window.addEventListener('pagehide', () => {
  if (reg && !reg.fechada && partida) registrar(retratoRegistro('interrompida', Date.now()), { saindo: true });
});

/**
 * Liga a TV. Chamar depois do clique que liberou o som (ou direto, quando a página recarregou no meio do
 * jogo: `guardada` é a partida que estava aqui).
 */
export async function iniciarTV(raiz, guardada = null) {
  raiz.innerHTML = '<div class="tw-min-h-screen tw-flex tw-items-center tw-justify-center tw-text-[28px] tw-opacity-[.85] tw-text-center tw-p-5">Carregando perguntas…</div>';
  const [banco] = await Promise.all([carregarBanco(), som.carregarManifesto()]);
  window.speechSynthesis?.addEventListener?.('voiceschanged', () => redesenhar());
  window.addEventListener('som-mudou', () => redesenhar());
  const historico = lerHistorico();
  historicoTV = historico;
  const refeita = refazer(guardada, banco, historico);
  partida = refeita ?? new Partida({ banco, historico });
  roteiro = criarRoteiro({
    partida,
    aoCena: () => { versaoCena += 1; redesenhar(); },
    aoPodio: () => {
      marcarUsadas(historico, partida.usadas);
      gravarHistorico(historico, banco.length);
    },
  });
  if (refeita) {
    roteiro.restaurar(guardada.roteiro);
    reg = guardada.registro ?? null;
  }
  pegarVez().then((sim) => { semGuardar = !sim; });
  // cenários e reações já na memória: nenhuma troca de tela pisca
  precarregar([
    ...[...new Set(Object.keys(QUADROS).map(cenarioDoQuadro))].map((c) => `img/cenarios/${c}.webp`),
    ...PERSONAGENS.flatMap((p) => [srcPersonagem(p.id), srcPersonagem(p.id, 'acertou'), srcPersonagem(p.id, 'errou')]),
  ]);

  sala = abrirSala({
    aoAbrir: (c) => { codigo = c; erroRede = null; redesenhar(); },
    aoOla: (id, nome, aparelhoDele, voltar) => {
      if (partida.jogador(id)?.saiu === 'lider' && !voltar) return 'tirado';
      const r = partida.entrar(id, nome);
      if (r.ok && aparelhoDele) aparelhos.set(id, aparelhoDele);
      if (r.ok) buscarVistasDosNomes();
      if (r.ok && !r.reconectou) som.efeito('entrou');
      return r.ok ? true : 'A sala está cheia (máximo de 16 jogadores).';
    },
    aoAcao: tratarAcao,
    aoSair: (id) => partida.desconectar(id),
    // no início do jogo a pessoa pode sair para mandar o convite: só conta depois que a partida começa
    contaOculto: () => partida.fase !== 'lobby',
    aoVoltar: (id) => Boolean(partida.jogador(id)) && partida.entrar(id).ok,
    aoErro: (e) => { erroRede = e; redesenhar(); },
  }, refeita ? guardada.sala : null);

  // o celular com o som ligado toca os mesmos efeitos e a mesma música que a TV
  som.ouvirEfeitos((nome) => {
    for (const id of comSom()) sala.enviar(id, { t: 'som', nome });
  });

  som.ouvirMusica((nome) => {
    for (const id of comSom()) sala.enviar(id, { t: 'musica', nome });
  });

  raiz.innerHTML = '';
  const casca = document.createElement('div');
  casca.className = 'casca-tv';
  raiz.appendChild(casca);
  medirEscala();
  render(html`<${App} />`, casca);
  window.addEventListener('resize', () => { medirEscala(); redesenhar(); });

  let versaoEnviada = -1;
  let segDesenhado = null;
  let ultimoDesenhoBalao = 0;
  let desenhoEnviado = 0;
  let palcoEnviado = '';
  let pausado = false;
  // o histórico grava assim que as perguntas são sorteadas: partida largada no meio
  // (TV recarregada, encerrada antes do pódio) também conta, e não repete na próxima
  let usadasGravadas = partida.usadas.length;
  let roteiroAndou = false;
  let voltando = Boolean(partida.volta);
  setInterval(() => {
    const agora = Date.now();
    if (partida.volta) cuidarDaVolta(agora);
    else if (voltando) roteiro.calarVolta(); // quem dirige pode ter continuado pelo celular, no meio do "Voltamos!"
    voltando = Boolean(partida.volta);
    if (partida.usadas.length < usadasGravadas) usadasGravadas = 0;
    if (partida.usadas.length > usadasGravadas) {
      const novas = partida.usadas.slice(usadasGravadas);
      marcarUsadas(historico, novas);
      usadasGravadas = partida.usadas.length;
      gravarHistorico(historico, banco.length);
      // cada celular guarda o que saiu, para a próxima partida em qualquer TV não repetir
      for (const id of sala.conectados()) sala.enviar(id, { t: 'vistas', ids: novas });
    }
    if (partida.fase === 'aberturaRodada' || partida.volta) preCarregarFotos();
    partida.tique(agora);
    // a TV voltou e o jogo ainda está parado: a fase só recomeça (fala, música, relógio) quando ele continuar
    if (!partida.volta && (roteiroAndou || !partida.pausa)) { roteiroAndou = true; roteiro.verificar(); }
    if (partida.avisosSala.length) roteiro.avisarSala(partida.avisosSala.splice(0));
    acompanharRegistro(agora);
    guardar(agora);
    if (Boolean(partida.pausa) !== pausado) {
      pausado = Boolean(partida.pausa);
      som.pausarSom(pausado);
    }
    // o celular só mostra acerto e colocação quando a TV revela (não estraga o suspense)
    // a fala do Zé vai junto, para ler no celular o que ele diz na TV,
    // e a chave do mp3 que está tocando, para o celular com o som ligado tocar a mesma voz
    const vz = roteiro.cena.voz;
    // o humor e a boca do Zé vão junto: no celular ele reage como na TV
    const humor = partida.pausa ? 'piscando' : roteiro.cena.humor;
    const tv = { revelado: Boolean(roteiro.cena.detalhe), podioRevelado: roteiro.cena.podioPasso >= 3, podioPasso: roteiro.cena.podioPasso ?? 0, memoria: roteiro.cena.memoria, bolha: roteiro.cena.bolha ?? null,
      voz: vz ? { chave: vz.chave, texto: vz.texto, k: vz.k } : null, humor, falando: Boolean(roteiro.cena.falando && !partida.pausa) };
    const estado = `${tv.revelado}|${tv.podioPasso}|${tv.memoria}|${tv.bolha}|${vz?.k ?? ''}|${humor}|${tv.falando}`;
    if (partida.versao !== versaoEnviada || estado !== palcoEnviado) {
      versaoEnviada = partida.versao;
      palcoEnviado = estado;
      for (const id of sala.conectados()) sala.enviar(id, { t: 'vista', vista: { ...vistaCelular(partida, id, agora), tv } });
      redesenhar();
    } else if (partida.fase === 'respondendo') {
      const desenhou = partida.versaoDesenho !== desenhoEnviado;
      // redesenha só quando muda o segundo do relógio, o desenho ou (no balão, que cresce) a cada 200 ms;
      // redesenhar tudo 10 vezes por segundo travava a TV fraca
      const seg = partida.prazo == null ? null : Math.ceil((partida.prazo - agora) / 1000);
      const balao = partida.bomba && agora - ultimoDesenhoBalao >= 200;
      if (seg !== segDesenhado || desenhou || balao || palco.haReacoes(agora)) {
        segDesenhado = seg;
        if (balao) ultimoDesenhoBalao = agora;
        redesenhar();
      }
    } else if (palco.haReacoes(agora)) redesenhar(); // emotes e frases somem sozinhos
    desenhoEnviado = partida.versaoDesenho;
    // quem joga no computador recebe o retrato da partida e da cena para desenhar a mesma tela
    const chaveEspelho = `${partida.versao}|${versaoCena}|${partida.versaoDesenho}`;
    if (chaveEspelho !== espelhoEnviado) {
      const pcs = sala.conectados().filter((id) => partida.jogador(id)?.pc);
      if (pcs.length) {
        const estado = { agora, codigo, partida: retratoPartida(partida), cena: empacotar(roteiro.cena) };
        for (const id of pcs) sala.enviar(id, { t: 'espelho', estado });
      }
      espelhoEnviado = chaveEspelho;
    }
  }, 100);

  // para testes no navegador
  window.qss = { partida, sala, roteiro, palco };
}
