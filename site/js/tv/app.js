// A TV: dona da partida, abre a sala, roda o roteiro e desenha o palco.
//
// O palco é montado como um estúdio: cenário e cenografia do quadro no fundo (com uma
// "câmera" que se aproxima, afasta e dá o tranco da revelação), o conteúdo na frente,
// o Zé no canto e a vinheta por cima de tudo nas trocas de tela.
/* global qrcode */
import { html, render, useState, useEffect, useRef } from '../../vendor/preact-htm.js';
import { Partida, MAX_JOGADORES } from '../core/partida.js';
import { vistaCelular } from '../core/vista.js';
import { RODADAS, CATEGORIAS } from '../core/conteudo.js';
import { PACOTES } from '../core/config.js';
import { PONTOS } from '../core/pontuacao.js';
import { formatarNumero } from '../core/leitura.js';
import { PERSONAGENS } from '../core/personagens.js';
import { abrirSala } from '../rede/sala.js';
import { carregarBanco, lerHistorico, gravarHistorico } from './banco.js';
import { criarRoteiro } from './roteiro.js';
import * as som from './som.js';
import {
  Avatar, Apresentador, Logo, CORES_RESPOSTA, LETRAS, pontos, ordinal, precarregar, srcPersonagem,
} from '../comum/visual.js';
import { QUADROS, quadroDaTela, coresQuadro, LogoQuadro, IconeQuadro } from '../comum/quadros.js';

let partida;
let roteiro;
let sala;
let codigo = null;
let erroRede = null;
let escala = 1;
let redesenhar = () => {};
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

// posições fixas (sorteadas uma vez) das estrelinhas do pódio e das lâmpadas do lobby
const BRILHOS = Array.from({ length: 14 }, (_, i) => ({
  x: (i * 53 + 7) % 96, y: 6 + ((i * 29) % 52), d: ((i * 0.61) % 2.4).toFixed(2), s: 10 + ((i * 7) % 14),
}));

function Cenario({ q }) {
  return html`<div class="cenario">
    <div class=${`cen cen-${q}`} key=${q} style=${`background-image:url(img/cenarios/${q}.webp)`}></div>
    <div class="cen-tinta"></div>
  </div>`;
}

/** Elementos de cenário de cada quadro, atrás do conteúdo e longe do centro. */
function Cenografia({ q }) {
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
        ? html`<${IconeQuadro} q=${v.quadro} classe="vinheta-icone" /><div class="vinheta-nome">${QUADROS[v.quadro]?.nome}</div>`
        : html`<${Logo} classe="medio" />`}
    </div>
  </div>`;
}

/** Enquadramento da câmera em cada momento. */
function plano() {
  const c = roteiro.cena;
  switch (partida.fase) {
    case 'aberturaRodada': return 'abertura';
    case 'lendo': return 'leitura';
    case 'respondendo': return 'resposta';
    case 'revelando': return c.detalhe ? 'revela' : 'suspense';
    case 'ranking': case 'fimRodada': return 'placar';
    case 'podio': return c.podioPasso >= 3 ? 'campeao' : 'podio';
    default: return 'geral';
  }
}

// ------------------------------------------------------------ peças

function Topo({ q }) {
  const r = partida.rodada;
  const mostrarRodada = r && !['lobby', 'podio'].includes(partida.fase);
  return html`<header class="topo">
    <${Logo} classe="pequeno" />
    <div class="topo-meio">
      ${mostrarRodada ? html`
        ${!partida.desempate ? html`<span class="topo-rodada">Rodada ${partida.rodadaIdx + 1} de ${partida.rodadas.length}</span>` : ''}
        <${LogoQuadro} q=${q} mini />
        ${r.dobro && partida.rodadas.length > 1 && !partida.desempate ? html`<span class="selo-dobro">vale dobro</span>` : ''}` : ''}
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
    <div class="ze-pulo" ref=${ref}><${Apresentador} humor=${h} falando=${falando && !partida.pausa} /></div>
    ${b ? html`<div class="bolha" key=${b}>${b}</div>` : ''}
  </div>`;
}

function QR({ grande = false }) {
  if (!codigo) return html`<div class=${`qr ${grande ? 'grande' : ''} carregando`}>Abrindo sala…</div>`;
  return html`<div class=${`qr ${grande ? 'grande' : ''}`} dangerouslySetInnerHTML=${{ __html: qrSvg(`${urlBase}?s=${codigo}`) }}></div>`;
}

// ------------------------------------------------------------ lobby

function Lobby() {
  const jogadores = partida.ordem.map((id) => partida.jogador(id));
  const diretor = partida.diretor ? partida.jogador(partida.diretor) : null;
  const cfg = partida.config;
  const pacote = PACOTES[cfg.pacote];
  return html`<div class="lobby">
    <div class="lobby-esq">
      <${Logo} classe="grande" />
      <${QR} grande />
      <p class="lobby-instrucao">Aponte a câmera do celular para o código<br />
        ou entre em <b>${urlCurta}</b> e digite <b class="codigo">${codigo ?? '····'}</b></p>
      <p class="lobby-voz">${som.nomeDaVozSistema() ? `Voz do apresentador: ${som.nomeDaVozSistema()}` : 'Sem voz em português neste aparelho: o Zé fala pelo balão'}</p>
    </div>
    <div class="lobby-dir">
      <h2>Jogadores <small>${jogadores.length} de ${MAX_JOGADORES}</small></h2>
      <div class="grade-jogadores">
        ${jogadores.map((j, k) => html`<div class=${`cartao-jogador ${j.conectado ? '' : 'fora'}`} key=${j.id} style=${defasagem(k)}>
          <i class="foco-chegada"></i>
          <${Avatar} id=${j.personagem} tamanho="104px" figura />
          <span class="nome">${j.nome}</span>
          ${j.id === partida.diretor ? html`<i class="coroa" title="Diretor do jogo">👑</i>` : ''}
        </div>`)}
        ${jogadores.length === 0 ? html`<p class="vazio">Ninguém ainda. Quem vai ser o primeiro?</p>` : ''}
      </div>
      <div class="painel-config">
        <h3>${pacote ? `Partida ${pacote.nome} · cerca de ${pacote.minutos} min` : 'Partida personalizada'}</h3>
        <div class="chips">${cfg.rodadas.map((r, i) => html`<span class="chip chip-quadro" style=${coresQuadro(r.tipo)}>${i + 1}. ${RODADAS[r.tipo].nome} · ${r.perguntas}</span>`)}</div>
        <p>${diretor
          ? html`👑 <b>${diretor.nome}</b> é quem dirige: escolhe o jogo e aperta <b>Começar</b> no celular.`
          : 'Quem entrar primeiro dirige o jogo pelo celular.'}</p>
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
  if (partida.fase !== 'respondendo') return html`<div class="cronometro parado"></div>`;
  const agora = partida.pausa ? partida.pausa.inicio : Date.now();
  const resta = Math.max(0, partida.prazo - agora);
  const seg = Math.ceil(resta / 1000);
  const fracao = resta / partida.limiteMs();
  return html`<div class=${`cronometro ${seg <= 5 ? 'urgente' : ''}`}>
    <div class="cronometro-barra" style=${`width:${(fracao * 100).toFixed(1)}%`}></div>
    <span class="cronometro-seg" key=${seg}>${seg}</span>
  </div>`;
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
    ${quem.slice(0, 6).map((j, k) => html`<span class="voto" key=${j.id} style=${`--k:${k}`}><${Avatar} id=${j.personagem} tamanho="46px" /></span>`)}
    ${quem.length > 6 ? html`<b>+${quem.length - 6}</b>` : ''}
  </span>`;
}

function Alternativas({ q, revelado }) {
  return html`<div class="alternativas">
    ${q.alternativas.map((a, i) => html`<div class=${`alt ${revelado ? (i === q.correta ? 'certa' : 'errada') : ''}`} style=${`--cor:${CORES_RESPOSTA[i]};--i:${i}`}>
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
    <div class="vf-opcoes">
      <div class=${`vf-op verdadeiro ${classe(true)}`}><span>Verdadeiro</span>${revelado ? html`<${Marcaram} valor=${true} />` : ''}</div>
      <div class=${`vf-op falso ${classe(false)}`}><span>Falso</span>${revelado ? html`<${Marcaram} valor=${false} />` : ''}</div>
    </div>
    ${revelado && !q.verdadeiro && q.explicacao ? html`<div class="explicacao">${q.explicacao}</div>` : ''}`;
}

function Pistas({ q, revelado }) {
  const fase = partida.fase;
  return html`<div class="tema-pistas">O tema é <b>${q.tema}</b></div>
    <div class="pistas">${q.pistas.map((p, i) => {
      const aberta = fase === 'revelando' || (fase === 'respondendo' && i <= partida.pistaIdx);
      return html`<div class=${`pista ${aberta ? 'aberta' : ''} ${fase === 'respondendo' && i === partida.pistaIdx ? 'atual' : ''}`}>
        <span class="pista-n">${i + 1}</span>
        <span class="pista-texto">${aberta ? p : '?'}</span>
        <span class="pista-valor">${PONTOS.pistas[i]}</span>
      </div>`;
    })}</div>
    ${revelado ? html`<div class="resposta-grande">${q.resposta}</div>` : ''}`;
}

function Ordenar({ q, revelado }) {
  if (revelado) {
    return html`<${Enunciado} texto=${q.enunciado} />
      <div class="ordenar certa">${q.itens.map((it, i) => html`<div class="item">
        <b>${i + 1}º</b><span>${it}</span><small>${q.valores?.[i] ?? ''}</small></div>`)}</div>`;
  }
  return html`<${Enunciado} texto=${q.enunciado} />
    <div class="ordenar">${q.exibicao.map((idx, k) => html`<div class="item" style=${`--cor:${CORES_RESPOSTA[k]};--i:${k}`}>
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
  const res = partida.resultado.porJogador;
  const palpites = Object.entries(res).filter(([, r]) => r.respondeu)
    .map(([id, r]) => ({ j: partida.jogador(id), r, erro: Math.abs(r.valor - q.resposta) }))
    .sort((a, b) => a.erro - b.erro).slice(0, 6);
  return html`<${Enunciado} texto=${q.enunciado} />
    <div class="resposta-grande"><${NumeroCorrendo} valor=${q.resposta} />${q.unidade ? html` <small>${q.unidade}</small>` : ''}</div>
    <div class="palpites">${palpites.map(({ j, r }, k) => html`<div class=${`palpite ${r.maisPerto ? 'perto' : ''}`} style=${`--k:${k}`}>
      <${Avatar} id=${j.personagem} tamanho="56px" /><span>${j.nome}</span><b>${formatarNumero(r.valor)}</b></div>`)}</div>`;
}

/** Os jogadores embaixo da pergunta: balançam, pulam ao responder e reagem na revelação. */
function Faixa() {
  const ids = partida.participantes();
  const revelado = partida.fase === 'revelando' && roteiro.cena.detalhe;
  const res = partida.resultado?.porJogador;
  // com pouca gente os personagens aparecem maiores
  const tam = ids.length <= 4 ? 118 : ids.length <= 8 ? 96 : 76;
  return html`<div class="faixa" style=${`--tam:${tam}px`}>
    ${ids.map((id, k) => {
      const j = partida.jogador(id);
      const r = res?.[id];
      // no desempate não há pontos: comemora quem chegou mais perto
      const feliz = r && (r.acertou || r.pontos > 0 || (partida.desempate && r.maisPerto));
      const estado = revelado
        ? (feliz ? 'acertou' : r?.respondeu ? 'errou' : 'nao')
        : (partida.respostas.has(id) ? 'respondeu' : 'esperando');
      return html`<div class=${`faixa-j ${estado} ${j.conectado ? '' : 'fora'}`} key=${id} style=${defasagem(k)}>
        <${Avatar} id=${j.personagem} tamanho=${`${tam}px`} figura humor=${revelado ? (feliz ? 'acertou' : 'errou') : null} />
        ${estado === 'respondeu' ? html`<i class="faixa-ok">✔</i>` : ''}
        <span class="faixa-nome">${j.nome}</span>
        ${revelado && r && !partida.desempate ? html`<span class="faixa-pts">${r.pontos ? `+${pontos(r.pontos)}` : '0'}</span>` : ''}
      </div>`;
    })}
    ${partida.fase === 'respondendo' ? html`<div class="faixa-cont">${partida.respostas.size}/${ids.length}</div>` : ''}
  </div>`;
}

/** No desempate, os empatados frente a frente. */
function Duelo() {
  const ids = partida.desempate?.ids ?? [];
  return html`<div class="duelo">${ids.map((id, k) => {
    const j = partida.jogador(id);
    return html`${k ? html`<b class="vs">VS</b>` : ''}<span class="duelista" style=${`--k:${k}`}>
      <${Avatar} id=${j.personagem} tamanho="70px" figura /><span>${j.nome}</span></span>`;
  })}</div>`;
}

function TelaPergunta() {
  const q = partida.pergunta;
  const revelado = partida.fase === 'revelando' && roteiro.cena.detalhe;
  let corpo;
  if (q.tipo === 'memoria') corpo = html`<${Memoria} q=${q} />`;
  else if (q.tipo === 'multipla' || q.tipo === 'logica') {
    corpo = html`<${Enunciado} texto=${q.pergunta ?? q.enunciado} /><${Alternativas} q=${q} revelado=${revelado} />`;
  } else if (q.tipo === 'vf') corpo = html`<${VerdadeiroFalso} q=${q} revelado=${revelado} />`;
  else if (q.tipo === 'pistas') corpo = html`<${Pistas} q=${q} revelado=${revelado} />`;
  else if (q.tipo === 'ordenar') corpo = html`<${Ordenar} q=${q} revelado=${revelado} />`;
  else corpo = html`<${Numero} q=${q} revelado=${revelado} />`;
  const extra = revelado && q.tipo !== 'vf' ? (q.curiosidade || q.explicacao) : null;
  return html`<div class=${`tela-pergunta tipo-${q.tipo} ${revelado ? 'revelado' : ''}`}>
    <div class="pergunta-cabecalho">
      ${partida.desempate
        ? html`<span class="chip ouro">Desempate</span><${Duelo} />`
        : html`<span class="chip">Pergunta ${partida.perguntaIdx + 1} de ${partida.rodada.perguntas.length}</span>`}
      ${CATEGORIAS[q.categoria] ? html`<span class="chip">${CATEGORIAS[q.categoria]}</span>` : ''}
    </div>
    <${Cronometro} />
    <div class="pergunta-corpo">${corpo}</div>
    ${extra ? html`<div class="curiosidade">💡 ${extra}</div>` : ''}
    <${Faixa} />
  </div>`;
}

// ------------------------------------------------------------ placar

/** `ganhos`: placar logo depois de uma pergunta (mostra os pontos e as reações). */
function Ranking({ ganhos }) {
  const rk = partida.ranking();
  const animar = roteiro.cena.animarRanking;
  const duasColunas = rk.length > 8;
  const porColuna = duasColunas ? Math.ceil(rk.length / 2) : rk.length;
  const altura = duasColunas ? 86 : 92;
  const res = ganhos ? partida.resultado?.porJogador : null;
  return html`<div class=${`ranking ${duasColunas ? 'duas' : ''}`} style=${`height:${porColuna * altura}px`}>
    ${rk.map((j, idx) => {
      const antes = j.posicaoAntes ?? idx;
      const pos = animar ? idx : antes;
      const col = Math.floor(pos / porColuna);
      const lin = pos % porColuna;
      const mov = partida.numeroPergunta <= 1 ? '' : antes > idx ? 'subiu' : antes < idx ? 'caiu' : '';
      const ganho = res?.[j.id]?.pontos;
      let humor = null;
      if (ganhos) humor = ganho ? 'acertou' : 'errou';
      else if (idx === 0) humor = 'acertou';
      return html`<div class=${`linha-ranking ${idx === 0 ? 'lider' : ''}`} key=${j.id}
          style=${`top:${lin * altura}px;left:${col * 50}%;--i:${antes}`}>
        <span class="pos">${ordinal(idx + 1)}</span>
        <span class="ranking-avatar">
          <${Avatar} id=${j.personagem} tamanho="64px" figura humor=${humor} />
          ${idx === 0 && animar ? html`<i class="coroa-lider">${COROA}</i>` : ''}
        </span>
        <span class="nome">${j.nome}</span>
        ${animar && mov ? html`<i class=${`mov ${mov}`}>${mov === 'subiu' ? '▲' : '▼'}</i>` : ''}
        ${ganho ? html`<span class="ganho">+${pontos(ganho)}</span>` : ''}
        <b class="pts">${pontos(j.pontos)}</b>
      </div>`;
    })}
  </div>`;
}

function TelaRanking() {
  return html`<div class="tela-ranking">
    <h1 class="titulo">Placar</h1>
    <${Ranking} ganhos />
  </div>`;
}

function TelaFimRodada() {
  const ultima = partida.rodadaIdx >= partida.rodadas.length - 1;
  return html`<div class="tela-fim-rodada">
    <div class="fim-esq">
      <h1 class="titulo">Fim da rodada ${partida.rodadaIdx + 1}!</h1>
      <${Ranking} />
    </div>
    ${!ultima ? html`<div class="fim-dir">
      <${QR} />
      <p>Chegou agora?<br />Entre na sala <b>${codigo}</b><br />e jogue a próxima rodada.</p>
    </div>` : ''}
  </div>`;
}

function Podio() {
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
    ${rk.length > 3 ? html`<div class=${`resto ${passo >= 3 ? 'mostrar' : ''}`}>${rk.slice(3).map((j, i) => html`<span key=${j.id}>
      <${Avatar} id=${j.personagem} tamanho="46px" figura humor=${j === ultimo ? 'errou' : null} /> ${i + 4}º ${j.nome} · ${pontos(j.pontos)}</span>`)}</div>` : ''}
    <p class="dica">Quem dirige pode começar uma nova partida pelo celular.</p>
  </div>`;
}

// ------------------------------------------------------------ app

function Tela() {
  switch (partida.fase) {
    case 'lobby': return html`<${Lobby} />`;
    case 'aberturaRodada': return html`<${AberturaRodada} key=${`abertura-${partida.rodadaIdx}`} />`;
    case 'lendo': case 'respondendo': case 'revelando': return html`<${TelaPergunta} key=${`p-${partida.numeroPergunta}`} />`;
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
    && partida.prazo - Date.now() < 5000 && partida.pergunta?.tipo !== 'vf';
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
    <${Ze} />
    ${roteiro.cena.flash ? html`<div class="flash" key=${roteiro.cena.flash}></div>` : ''}
    <${Vinheta} />
    ${partida.pausa ? html`<div class="pausa"><div>Pausado</div><small>Quem dirige continua pelo celular.</small></div>` : ''}
    ${erroRede ? html`<div class="aviso-rede">Sem conexão com o servidor de salas. Tentando de novo…</div>` : ''}
  </div>`;
}

function medirEscala() {
  escala = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
}

function tratarAcao(id, m) {
  const agora = Date.now();
  const diretor = id === partida.diretor;
  switch (m.acao) {
    case 'personagem': partida.escolherPersonagem(id, m.personagem); break;
    case 'config': partida.configurar(id, m.config); break;
    // trocas de tela pedidas pelo diretor passam pela vinheta do quadro que vem
    case 'iniciar':
      if (diretor && partida.fase === 'lobby') {
        roteiro.trocarComVinheta(partida.config.rodadas[0]?.tipo ?? 'multipla', () => partida.iniciar(id).ok);
      }
      break;
    case 'encerrar':
      if (diretor && !['lobby', 'podio'].includes(partida.fase)) roteiro.trocarComVinheta('podio', () => partida.encerrar(id).ok);
      break;
    case 'novaPartida':
      if (diretor && partida.fase === 'podio') roteiro.trocarComVinheta('lobby', () => partida.novaPartida(id).ok);
      break;
    case 'responder': partida.responder(id, m.valor, agora); break;
    case 'pausar': partida.pausar(id, agora); break;
    case 'continuar': partida.retomar(id, agora); break;
    case 'pular': partida.pular(id, agora); break;
    default: break;
  }
}

/** Liga a TV. Chamar depois do clique que liberou o som. */
export async function iniciarTV(raiz) {
  raiz.innerHTML = '<div class="carregando-tela">Carregando perguntas…</div>';
  const [banco] = await Promise.all([carregarBanco(), som.carregarManifesto()]);
  window.speechSynthesis?.addEventListener?.('voiceschanged', () => redesenhar());
  const historico = lerHistorico();
  partida = new Partida({ banco, historico });
  roteiro = criarRoteiro({
    partida,
    aoCena: () => redesenhar(),
    aoPodio: () => {
      partida.usadas.forEach((u) => historico.add(u));
      gravarHistorico(historico, banco.length);
    },
  });
  // cenários e reações já na memória: nenhuma troca de tela pisca
  precarregar([
    ...Object.keys(QUADROS).map((q) => `img/cenarios/${q}.webp`),
    ...PERSONAGENS.flatMap((p) => [srcPersonagem(p.id), srcPersonagem(p.id, 'acertou'), srcPersonagem(p.id, 'errou')]),
  ]);

  sala = abrirSala({
    aoAbrir: (c) => { codigo = c; erroRede = null; redesenhar(); },
    aoOla: (id, nome) => {
      const r = partida.entrar(id, nome);
      if (r.ok && !r.reconectou) som.efeito('entrou');
      return r.ok ? true : 'A sala está cheia (máximo de 16 jogadores).';
    },
    aoAcao: tratarAcao,
    aoSair: (id) => partida.desconectar(id),
    aoErro: (e) => { erroRede = e; redesenhar(); },
  });

  raiz.innerHTML = '';
  const casca = document.createElement('div');
  casca.className = 'casca-tv';
  raiz.appendChild(casca);
  medirEscala();
  render(html`<${App} />`, casca);
  window.addEventListener('resize', () => { medirEscala(); redesenhar(); });

  let versaoEnviada = -1;
  let palcoEnviado = '';
  let pausado = false;
  setInterval(() => {
    const agora = Date.now();
    partida.tique(agora);
    roteiro.verificar();
    if (Boolean(partida.pausa) !== pausado) {
      pausado = Boolean(partida.pausa);
      som.pausarSom(pausado);
    }
    // o celular só mostra acerto e colocação quando a TV revela (não estraga o suspense)
    const tv = { revelado: Boolean(roteiro.cena.detalhe), podioRevelado: roteiro.cena.podioPasso >= 3 };
    const palco = `${tv.revelado}|${tv.podioRevelado}`;
    if (partida.versao !== versaoEnviada || palco !== palcoEnviado) {
      versaoEnviada = partida.versao;
      palcoEnviado = palco;
      for (const id of sala.conectados()) sala.enviar(id, { t: 'vista', vista: { ...vistaCelular(partida, id, agora), tv } });
      redesenhar();
    } else if (partida.fase === 'respondendo') {
      redesenhar();
    }
  }, 100);

  // para testes no navegador
  window.qss = { partida, sala, roteiro };
}
