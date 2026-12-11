// A TV: dona da partida, abre a sala, roda o roteiro e desenha o palco.
/* global qrcode */
import { html, render, useState, useEffect } from '../../vendor/preact-htm.js';
import { Partida, MAX_JOGADORES } from '../core/partida.js';
import { vistaCelular } from '../core/vista.js';
import { RODADAS, CATEGORIAS } from '../core/conteudo.js';
import { PACOTES } from '../core/config.js';
import { PONTOS } from '../core/pontuacao.js';
import { formatarNumero } from '../core/leitura.js';
import { abrirSala } from '../rede/sala.js';
import { carregarBanco, lerHistorico, gravarHistorico } from './banco.js';
import { criarRoteiro } from './roteiro.js';
import * as som from './som.js';
import {
  Avatar, Apresentador, Logo, CORES_RESPOSTA, LETRAS, COMO_JOGAR, pontos, ordinal,
} from '../comum/visual.js';

let partida;
let roteiro;
let sala;
let codigo = null;
let erroRede = null;
let redesenhar = () => {};
const urlBase = `${location.origin}${location.pathname.replace(/index\.html$/, '')}`;
const urlCurta = urlBase.replace(/^https?:\/\//, '').replace(/\/$/, '');

function qrSvg(texto) {
  const q = qrcode(0, 'M');
  q.addData(texto);
  q.make();
  return q.createSvgTag({ cellSize: 8, margin: 0, scalable: true });
}

// ------------------------------------------------------------ peças

function Topo() {
  const r = partida.rodada;
  const mostrarRodada = r && !['lobby', 'podio'].includes(partida.fase);
  return html`<header class="topo">
    <${Logo} classe="pequeno" />
    <div class="topo-meio">
      ${mostrarRodada ? html`Rodada ${partida.rodadaIdx + 1} de ${partida.rodadas.length} · <b>${r.nome}</b>
        ${r.dobro && partida.rodadas.length > 1 ? html` <span class="selo-dobro">vale dobro</span>` : ''}` : ''}
    </div>
    <div class="topo-sala">${codigo ? html`Entre na sala <b>${codigo}</b>` : 'Abrindo sala…'}</div>
  </header>`;
}

function Ze() {
  const { bolha: b, humor, falando } = roteiro.cena;
  return html`<div class="ze-canto">
    <${Apresentador} humor=${partida.pausa ? 'piscando' : humor} falando=${falando && !partida.pausa} />
    ${b ? html`<div class="bolha">${b}</div>` : ''}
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
    </div>
    <div class="lobby-dir">
      <h2>Jogadores <small>${jogadores.length} de ${MAX_JOGADORES}</small></h2>
      <div class="grade-jogadores">
        ${jogadores.map((j) => html`<div class=${`cartao-jogador ${j.conectado ? '' : 'fora'}`} key=${j.id}>
          <${Avatar} id=${j.personagem} tamanho="104px" />
          <span class="nome">${j.nome}</span>
          ${j.id === partida.diretor ? html`<i class="coroa" title="Diretor do jogo">👑</i>` : ''}
        </div>`)}
        ${jogadores.length === 0 ? html`<p class="vazio">Ninguém ainda. Quem vai ser o primeiro?</p>` : ''}
      </div>
      <div class="painel-config">
        <h3>${pacote ? `Partida ${pacote.nome} · cerca de ${pacote.minutos} min` : 'Partida personalizada'}</h3>
        <div class="chips">${cfg.rodadas.map((r, i) => html`<span class="chip">${i + 1}. ${RODADAS[r.tipo].nome} · ${r.perguntas}</span>`)}</div>
        <p>${diretor
          ? html`👑 <b>${diretor.nome}</b> é quem dirige: escolhe o jogo e aperta <b>Começar</b> no celular.`
          : 'Quem entrar primeiro dirige o jogo pelo celular.'}</p>
      </div>
    </div>
  </div>`;
}

// ------------------------------------------------------------ rodada

function AberturaRodada() {
  const r = partida.rodada;
  return html`<div class="abertura">
    <div class="abertura-num">Rodada ${partida.rodadaIdx + 1}<small> de ${partida.rodadas.length}</small></div>
    <h1 class="abertura-nome">${r.nome}</h1>
    <p class="abertura-como">${COMO_JOGAR[r.tipo]}</p>
    ${r.dobro && partida.rodadas.length > 1 ? html`<div class="selo-dobro grande">Última rodada: vale dobro!</div>` : ''}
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
    <span class="cronometro-seg">${seg}</span>
  </div>`;
}

function Alternativas({ q, revelado }) {
  const dist = revelado ? partida.resultado?.distribuicao : null;
  return html`<div class="alternativas">
    ${q.alternativas.map((a, i) => html`<div class=${`alt ${revelado ? (i === q.correta ? 'certa' : 'errada') : ''}`} style=${`--cor:${CORES_RESPOSTA[i]}`}>
      <b class="alt-letra">${LETRAS[i]}</b>
      <span class="alt-texto">${a}</span>
      ${dist ? html`<span class="alt-votos">${dist[i]}</span>` : ''}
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
  const dist = revelado ? partida.resultado?.distribuicao : null;
  const classe = (v) => (revelado ? (q.verdadeiro === v ? 'certa' : 'errada') : '');
  return html`<${Enunciado} texto=${q.afirmacao} />
    <div class="vf-opcoes">
      <div class=${`vf-op verdadeiro ${classe(true)}`}>Verdadeiro${dist ? html`<span class="alt-votos">${dist.true}</span>` : ''}</div>
      <div class=${`vf-op falso ${classe(false)}`}>Falso${dist ? html`<span class="alt-votos">${dist.false}</span>` : ''}</div>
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
    <div class="ordenar">${q.exibicao.map((idx, k) => html`<div class="item" style=${`--cor:${CORES_RESPOSTA[k]}`}>
      <b>${LETRAS[k]}</b><span>${q.itens[idx]}</span></div>`)}</div>
    <div class="dica">Toque os itens na ordem certa no celular</div>`;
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
    <div class="resposta-grande">${formatarNumero(q.resposta)}${q.unidade ? html` <small>${q.unidade}</small>` : ''}</div>
    <div class="palpites">${palpites.map(({ j, r }) => html`<div class=${`palpite ${r.maisPerto ? 'perto' : ''}`}>
      <${Avatar} id=${j.personagem} tamanho="56px" /><span>${j.nome}</span><b>${formatarNumero(r.valor)}</b></div>`)}</div>`;
}

function Faixa() {
  const ids = partida.participantes();
  const revelado = partida.fase === 'revelando' && roteiro.cena.detalhe;
  const res = partida.resultado?.porJogador;
  return html`<div class="faixa">
    ${ids.map((id) => {
      const j = partida.jogador(id);
      const r = res?.[id];
      const estado = revelado
        ? (r?.acertou ? 'acertou' : r?.respondeu ? 'errou' : 'nao')
        : (partida.respostas.has(id) ? 'respondeu' : 'esperando');
      return html`<div class=${`faixa-j ${estado} ${j.conectado ? '' : 'fora'}`} key=${id}>
        <${Avatar} id=${j.personagem} tamanho="64px" />
        <span class="faixa-nome">${j.nome}</span>
        ${revelado && r ? html`<span class="faixa-pts">${r.pontos ? `+${pontos(r.pontos)}` : '0'}</span>` : ''}
      </div>`;
    })}
    ${partida.fase === 'respondendo' ? html`<div class="faixa-cont">${partida.respostas.size}/${ids.length}</div>` : ''}
  </div>`;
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
  return html`<div class=${`tela-pergunta tipo-${q.tipo}`}>
    <div class="pergunta-cabecalho">
      ${partida.desempate
        ? html`<span class="chip ouro">Desempate</span>`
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
      return html`<div class=${`linha-ranking ${idx === 0 ? 'lider' : ''}`} key=${j.id}
          style=${`top:${lin * altura}px;left:${col * 50}%`}>
        <span class="pos">${ordinal(idx + 1)}</span>
        <${Avatar} id=${j.personagem} tamanho="64px" />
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
  const top = [rk[1], rk[0], rk[2]];
  const lugares = [2, 1, 3];
  return html`<div class="tela-podio">
    <div class="confete">${Array.from({ length: 36 }, (_, i) => html`<i style=${`left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.35}s;background:${CORES_RESPOSTA[i % 4]}`}></i>`)}</div>
    <h1 class="titulo">Fim de jogo!</h1>
    <div class="podio">
      ${top.map((j, k) => (j ? html`<div class=${`degrau lugar-${lugares[k]}`} key=${j.id}>
        <${Avatar} id=${j.personagem} tamanho=${lugares[k] === 1 ? '190px' : '140px'} />
        <span class="nome">${j.nome}</span>
        <b class="pts">${pontos(j.pontos)}</b>
        <div class="bloco">${lugares[k]}º</div>
      </div>` : html`<div class="degrau vazio"></div>`))}
    </div>
    ${rk.length > 3 ? html`<div class="resto">${rk.slice(3).map((j, i) => html`<span>${i + 4}º ${j.nome} · ${pontos(j.pontos)}</span>`)}</div>` : ''}
    <p class="dica">Quem dirige pode começar uma nova partida pelo celular.</p>
  </div>`;
}

// ------------------------------------------------------------ app

function Tela() {
  switch (partida.fase) {
    case 'lobby': return html`<${Lobby} />`;
    case 'aberturaRodada': return html`<${AberturaRodada} />`;
    case 'lendo': case 'respondendo': case 'revelando': return html`<${TelaPergunta} />`;
    case 'ranking': return html`<${TelaRanking} />`;
    case 'fimRodada': return html`<${TelaFimRodada} />`;
    case 'podio': return html`<${Podio} />`;
    default: return null;
  }
}

function App() {
  const [, setN] = useState(0);
  useEffect(() => { redesenhar = () => setN((n) => n + 1); }, []);
  return html`<div class=${`palco fase-${partida.fase}`}>
    <div class="holofotes"></div>
    ${partida.fase !== 'lobby' ? html`<${Topo} />` : ''}
    <main class="conteudo">
      <${Tela} />
    </main>
    <${Ze} />
    ${partida.pausa ? html`<div class="pausa"><div>Pausado</div><small>Quem dirige continua pelo celular.</small></div>` : ''}
    ${erroRede ? html`<div class="aviso-rede">Sem conexão com o servidor de salas. Tentando de novo…</div>` : ''}
  </div>`;
}

function ajustarPalco(el) {
  const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  el.style.transform = `translate(-50%, -50%) scale(${s})`;
}

function tratarAcao(id, m) {
  const agora = Date.now();
  switch (m.acao) {
    case 'personagem': partida.escolherPersonagem(id, m.personagem); break;
    case 'config': partida.configurar(id, m.config); break;
    case 'iniciar': partida.iniciar(id); break;
    case 'responder': partida.responder(id, m.valor, agora); break;
    case 'pausar': partida.pausar(id, agora); break;
    case 'continuar': partida.retomar(id, agora); break;
    case 'pular': partida.pular(id, agora); break;
    case 'encerrar': partida.encerrar(id); break;
    case 'novaPartida': partida.novaPartida(id); break;
    default: break;
  }
}

/** Liga a TV. Chamar depois do clique que liberou o som. */
export async function iniciarTV(raiz) {
  raiz.innerHTML = '<div class="carregando-tela">Carregando perguntas…</div>';
  const [banco] = await Promise.all([carregarBanco(), som.carregarManifesto()]);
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
  render(html`<${App} />`, casca);
  const ajustar = () => ajustarPalco(casca.firstElementChild);
  window.addEventListener('resize', ajustar);
  requestAnimationFrame(ajustar);

  let versaoEnviada = -1;
  let pausado = false;
  setInterval(() => {
    const agora = Date.now();
    partida.tique(agora);
    roteiro.verificar();
    if (Boolean(partida.pausa) !== pausado) {
      pausado = Boolean(partida.pausa);
      som.pausarSom(pausado);
    }
    if (partida.versao !== versaoEnviada) {
      versaoEnviada = partida.versao;
      for (const id of sala.conectados()) sala.enviar(id, { t: 'vista', vista: vistaCelular(partida, id, agora) });
      redesenhar();
    } else if (partida.fase === 'respondendo') {
      redesenhar();
    }
  }, 100);

  // para testes no navegador
  window.qss = { partida, sala };
}
