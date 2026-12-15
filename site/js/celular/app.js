// O celular: entra na sala, escolhe personagem, responde e (se for o diretor)
// configura e controla a partida. Só desenha o que a TV manda.
import { html, render, useState, useEffect, useRef } from '../../vendor/preact-htm.js';
import { conectar, idDoAparelho } from '../rede/controle.js';
import { PERSONAGENS, personagem } from '../core/personagens.js';
import { RODADAS, CATEGORIAS } from '../core/conteudo.js';
import { PACOTES, LIMITES_CONFIG, configDoPacote, qtdPadrao, limitesQtd, rotuloQtd } from '../core/config.js';
import { PONTOS } from '../core/pontuacao.js';
import { TAMANHO_NOME } from '../core/partida.js';
import {
  Avatar, Logo, CORES_RESPOSTA, LETRAS, CORES_9, LETRAS_9, COMO_JOGAR, EMOTES, FRASES, pontos, ordinal, precarregar, srcPersonagem,
} from '../comum/visual.js';
import { coresQuadro, LogoQuadro } from '../comum/quadros.js';
import { LIMITES } from '../core/conteudo.js';
import { MapaCel } from './mapa-cel.js';
import { Prancheta } from './prancheta.js';
import { QuadroDesenho } from '../tv/quadro-desenho.js';

// ?j=2 simula outro aparelho no mesmo navegador (testes)
const SUFIXO = (new URLSearchParams(location.search).get('j') || '').replace(/\W/g, '').slice(0, 8);
const CHAVE_NOME = `qss-nome${SUFIXO ? `-${SUFIXO}` : ''}`;
// sala desta aba: recarregar a página volta direto para o jogo, sem pedir o nome de novo
const CHAVE_SALA = `qss-sala${SUFIXO ? `-${SUFIXO}` : ''}`;
// longe da TV: o celular mostra a pergunta, as alternativas, a resposta e o placar.
// O convite de longe abre com &longe=1; depois a escolha fica guardada no aparelho.
const CHAVE_LONGE = `qss-longe${SUFIXO ? `-${SUFIXO}` : ''}`;
if (new URLSearchParams(location.search).get('longe') === '1') {
  try { localStorage.setItem(CHAVE_LONGE, '1'); } catch { /* sem armazenamento */ }
}
const lerLonge = () => { try { return localStorage.getItem(CHAVE_LONGE) === '1'; } catch { return false; } };
let rede = null;

function acao(nome, dados) {
  return rede ? rede.acao(nome, dados) : false;
}

function vibrar(ms = 40) {
  // o navegador só deixa vibrar depois do primeiro toque na tela
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try { navigator.vibrate?.(ms); } catch { /* sem vibração */ }
}

// ------------------------------------------------------------ entrada

function Entrada({ codigoInicial, aoEntrar }) {
  const [codigo, setCodigo] = useState(codigoInicial ?? '');
  const [nome, setNome] = useState(() => localStorage.getItem(CHAVE_NOME) ?? '');
  const valido = /^[A-Z]{4}$/.test(codigo) && nome.trim().length > 0;
  const enviar = (e) => {
    e.preventDefault();
    if (!valido) return;
    localStorage.setItem(CHAVE_NOME, nome.trim());
    aoEntrar(codigo, nome.trim());
  };
  return html`<form class="cel-entrada" onSubmit=${enviar}>
    <${Logo} classe="medio" />
    ${!codigoInicial ? html`<label>Código da sala
      <input class="campo-codigo" value=${codigo} maxlength="4" autocapitalize="characters" autocomplete="off"
        onInput=${(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} placeholder="ABCD" />
    </label>` : html`<p class="sala-info">Sala <b>${codigo}</b></p>`}
    <label>Seu nome
      <input value=${nome} maxlength=${TAMANHO_NOME} autocomplete="nickname"
        onInput=${(e) => setNome(e.target.value)} placeholder="Como quer aparecer na TV" />
    </label>
    <button class="botao grande" type="submit" disabled=${!valido}>Entrar no jogo</button>
  </form>`;
}

// ------------------------------------------------------------ lobby

function EscolherPersonagem({ v }) {
  const livres = new Set(v.livres ?? []);
  return html`<div class="escolher">
    <h2>Escolha seu personagem</h2>
    <div class="grade-personagens">
      ${PERSONAGENS.map((p) => {
        const meu = v.eu.personagem === p.id;
        const pode = livres.has(p.id) || meu;
        return html`<button class=${`op-personagem ${meu ? 'meu' : ''}`} disabled=${!pode}
            onClick=${() => { vibrar(); acao('personagem', { personagem: p.id }); }}>
          <${Avatar} id=${p.id} tamanho="17vw" />
          <span>${p.nome}</span>
        </button>`;
      })}
    </div>
  </div>`;
}

function Passo({ valor, min, max, aoMudar }) {
  return html`<span class="passo">
    <button type="button" disabled=${valor <= min} onClick=${() => aoMudar(valor - 1)}>−</button>
    <b>${valor}</b>
    <button type="button" disabled=${valor >= max} onClick=${() => aoMudar(valor + 1)}>+</button>
  </span>`;
}

function Configurar({ cfg }) {
  const [aberto, setAberto] = useState(cfg.pacote === 'personalizado');
  const L = LIMITES_CONFIG;
  const mandar = (novo) => acao('config', { config: novo });
  const personal = (mudanca) => mandar({ ...cfg, ...mudanca, pacote: 'personalizado' });
  const mudarRodada = (i, r) => personal({ rodadas: cfg.rodadas.map((x, k) => (k === i ? r : x)) });
  const mover = (i, d) => {
    const rs = cfg.rodadas.slice();
    [rs[i], rs[i + d]] = [rs[i + d], rs[i]];
    personal({ rodadas: rs });
  };
  return html`<div class="config">
    <h2>Escolha a partida</h2>
    <div class="pacotes">
      ${Object.entries(PACOTES).map(([k, p]) => html`<button class=${`pacote ${cfg.pacote === k ? 'sel' : ''}`}
          onClick=${() => { setAberto(false); mandar({ ...configDoPacote(k), tempo: cfg.tempo, categorias: cfg.categorias }); }}>
        <b>${p.rodadas ? `📷 ${p.nome}` : p.nome}</b><small>~${p.minutos} min</small></button>`)}
      <button class=${`pacote ${cfg.pacote === 'personalizado' || aberto ? 'sel' : ''}`} onClick=${() => setAberto(!aberto)}>
        <b>Personalizar</b><small>${aberto ? 'fechar' : 'do seu jeito'}</small></button>
    </div>
    ${cfg.pacote !== 'personalizado' && !aberto ? html`<p class="dica-pacote">${PACOTES[cfg.pacote]?.rodadas
      ? '📷 Fotos de lugares do Brasil e do mundo: escolha entre quatro lugares onde a foto foi tirada.'
      : '🎲 As rodadas são sorteadas. Toque de novo na partida para sortear outras.'}</p>` : ''}
    <ol class="lista-rodadas">${cfg.rodadas.map((r, i) => html`<li>
      ${aberto ? html`<select value=${r.tipo} onChange=${(e) => mudarRodada(i, { tipo: e.target.value, perguntas: qtdPadrao(e.target.value) })}>
          ${Object.entries(RODADAS).map(([k, d]) => html`<option value=${k}>${d.nome}</option>`)}
        </select>
        <${Passo} valor=${r.perguntas} min=${limitesQtd(r.tipo).min} max=${limitesQtd(r.tipo).max}
          aoMudar=${(n) => mudarRodada(i, { ...r, perguntas: n })} />
        ${r.tipo === 'berlinda' || r.tipo === 'pistas' ? html`<small class="qtd-obs">por pessoa</small>` : ''}
        ${r.tipo === 'fuja' || r.tipo === 'provavel' || r.tipo === 'lorota' ? html`<small class="qtd-obs">3+ jogadores</small>` : ''}
        ${r.tipo === 'rabisco' ? html`<small class="qtd-obs">por pessoa · 2+</small>` : ''}
        <span class="mover">
          <button type="button" disabled=${i === 0} onClick=${() => mover(i, -1)}>↑</button>
          <button type="button" disabled=${i === cfg.rodadas.length - 1} onClick=${() => mover(i, 1)}>↓</button>
          <button type="button" disabled=${cfg.rodadas.length <= L.rodadasMin} onClick=${() => personal({ rodadas: cfg.rodadas.filter((_, k) => k !== i) })}>✕</button>
        </span>`
        : html`<span>${RODADAS[r.tipo].nome}</span><small>${rotuloQtd(r)}</small>`}
    </li>`)}</ol>
    ${aberto ? html`
      ${cfg.rodadas.length < L.rodadasMax ? html`<button class="botao fino" onClick=${() => personal({ rodadas: [...cfg.rodadas, { tipo: 'multipla', perguntas: 5 }] })}>+ Rodada</button>` : ''}
      <h3>Tempo para responder</h3>
      <div class="segmentos">${[['curto', 'Curto'], ['normal', 'Normal'], ['longo', 'Longo']].map(([k, n]) => html`
        <button class=${cfg.tempo === k ? 'sel' : ''} onClick=${() => personal({ tempo: k })}>${n}</button>`)}</div>
      <h3>Temas</h3>
      <div class="temas">${Object.entries(CATEGORIAS).map(([k, n]) => {
        const sel = cfg.categorias.includes(k);
        return html`<button class=${`tema ${sel ? 'sel' : ''}`}
          onClick=${() => personal({ categorias: sel ? cfg.categorias.filter((c) => c !== k) : [...cfg.categorias, k] })}>${n}</button>`;
      })}</div>` : ''}
  </div>`;
}

function Lobby({ v }) {
  const [trocar, setTrocar] = useState(false);
  const escolher = !v.eu.personagem || trocar;
  useEffect(() => {
    setTrocar(false);
    if (v.eu.personagem) precarregar([srcPersonagem(v.eu.personagem, 'acertou'), srcPersonagem(v.eu.personagem, 'errou')]);
  }, [v.eu.personagem]);
  return html`<div class="cel-lobby">
    ${escolher ? html`<${EscolherPersonagem} v=${v} />` : html`<div class="meu-perfil">
      <${Avatar} id=${v.eu.personagem} tamanho="24vw" />
      <div class="perfil-info"><b>${personagem(v.eu.personagem)?.nome}</b><button class="botao fino" onClick=${() => setTrocar(true)}>Trocar</button></div>
    </div>`}
    <p class="na-sala">Na sala: ${v.lobby.jogadores.map((j) => j.nome).join(', ')}</p>
    <${OndeEstou} v=${v} />
    ${v.souDiretor ? html`
      <${Configurar} cfg=${v.lobby.config} />
      <button class="botao grande comecar" onClick=${() => { vibrar(60); acao('iniciar'); }}>Começar o jogo!</button>`
      : html`<${PartidaEscolhida} cfg=${v.lobby.config} /><div class="aguarde">Aguardando quem dirige escolher a partida e começar…</div>`}
  </div>`;
}

/** Perto ou longe da TV, e o convite para quem vai jogar de outro lugar. */
function OndeEstou({ v }) {
  const [aviso, setAviso] = useState(null);
  const convidar = async () => {
    const url = `${location.origin}${location.pathname}?s=${v.codigo}&longe=1`;
    const texto = `Vem jogar Quem Sabe, Sabe! comigo. Sala ${v.codigo}, é só abrir:`;
    try {
      if (navigator.share) { await navigator.share({ title: 'Quem Sabe, Sabe!', text: texto, url }); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    try {
      await navigator.clipboard.writeText(`${texto} ${url}`);
      setAviso('Link copiado! Cole no WhatsApp de quem está longe.');
    } catch { setAviso(url); }
  };
  return html`<div class="onde-estou">
    <div class="segmentos">
      <button class=${v.longe ? '' : 'sel'} onClick=${() => v.mudarLonge(false)}>📺 Estou vendo a TV</button>
      <button class=${v.longe ? 'sel' : ''} onClick=${() => v.mudarLonge(true)}>📱 Estou longe</button>
    </div>
    <small>${v.longe ? 'Você vê as perguntas, as respostas e o placar aqui no celular.' : 'Perguntas e placar na TV; o celular é o controle.'}</small>
    <button class="botao fino convidar" onClick=${convidar}>📨 Convidar quem está longe</button>
    ${aviso ? html`<small class="aviso-link">${aviso}</small>` : ''}
  </div>`;
}

// ------------------------------------------------------------ longe da TV

/** As regras do quadro; para quem está longe, sem mandar olhar a TV. */
const COMO_JOGAR_LONGE = {
  multipla: 'Leia a pergunta aqui e toque na alternativa certa. Quanto mais rápido, mais pontos.',
  pensou: 'Aparece um tema e você digita o que a maioria vai escrever. Quanto mais gente escrever igual a você, mais pontos.',
  campainha: 'A pergunta aparece aqui e o celular vira uma campainha. Quem apertar primeiro responde sozinho: acertou, +800; errou, −300 e a vez passa.',
  emoji: 'Os emojis contam um filme, uma música, um ditado... Digite o que é: você tem 3 chances. Antes da dica vale até 1000; depois, até 500.',
  lorota: 'Aparece uma palavra rara. Invente um significado com cara de verdade. Depois todos votam na definição verdadeira: acertou, +500; cada um que cair na sua mentira dá +300 para você.',
  ondefica: 'Aparece o nome de um lugar. Toque no mapa (dá para aproximar) e confirme. Quanto mais perto, mais pontos; o mais perto de todos ganha bônus.',
  provavel: 'Aparece "quem é mais provável de..." e cada um vota em alguém da sala. Votou no mais votado, +500. Quem recebe os votos não perde nada.',
};
const comoJogar = (tipo, longe) => (longe && COMO_JOGAR_LONGE[tipo]) || COMO_JOGAR[tipo];

/** A fala do Zé na TV, em legenda, para quem não está vendo a TV. */
function FalaZe({ v }) {
  const t = v.tv?.bolha;
  if (!v.longe || !t) return null;
  return html`<div class="fala-ze" key=${t}><img src="img/ze/falando.webp" alt="" /><p><b>Zé:</b> ${t}</p></div>`;
}

/** Quem já respondeu: o ✔ que a TV mostra embaixo de cada personagem. */
function QuemRespondeu({ v }) {
  const lista = v.quemRespondeu;
  if (!lista || lista.length < 2) return null;
  const feitos = lista.filter((j) => j.feito).length;
  return html`<div class="quem-resp">
    <small>${feitos === lista.length ? 'Todos responderam!' : `${feitos} de ${lista.length} já ${v.pergunta?.tipo === 'emoji' || v.pergunta?.tipo === 'rabisco' ? 'acertaram' : 'responderam'}`}</small>
    <div>${lista.map((j) => html`<span class=${`${j.feito ? 'feito' : ''} ${j.eu ? 'eu' : ''}`} title=${j.nome}>
      <${Avatar} id=${j.personagem} tamanho="11vw" />${j.feito ? html`<i>✔</i>` : ''}</span>`)}</div>
  </div>`;
}

/** Na revelação, o que cada um respondeu (o que a TV mostra embaixo dos personagens). */
function RespostasDeTodos({ r }) {
  if (!r?.todos || r.todos.length < 2) return null;
  const ordem = r.todos.slice().sort((a, b) => (b.pontos ?? 0) - (a.pontos ?? 0) || Number(b.acertou) - Number(a.acertou));
  return html`<div class="todos-resp"><h3>Quem respondeu o quê</h3>
    <ul>${ordem.map((j) => html`<li class=${`${j.acertou ? 'ok' : j.valor ? 'erro' : 'nada'} ${j.eu ? 'eu' : ''}`}>
      <${Avatar} id=${j.personagem} tamanho="8vw" />
      <span class="tr-nome">${j.eu ? 'Você' : j.nome}</span>
      <span class="tr-valor">${j.valor || 'não respondeu'}</span>
      ${j.pontos ? html`<b>${j.pontos > 0 ? '+' : '−'}${pontos(Math.abs(j.pontos))}</b>` : html`<b class="tr-zero">${j.acertou ? '✔' : '✖'}</b>`}
    </li>`)}</ul></div>`;
}

/** Na sala de espera, a partida escolhida por quem dirige. */
function PartidaEscolhida({ cfg }) {
  if (!cfg?.rodadas?.length) return null;
  const pac = PACOTES[cfg.pacote];
  return html`<div class="partida-escolhida">
    <h3>${pac ? `${pac.rodadas ? '📷 ' : ''}${pac.nome} · ~${pac.minutos} min` : 'Partida personalizada'}</h3>
    <ol>${cfg.rodadas.map((r) => html`<li><span>${RODADAS[r.tipo]?.nome ?? r.tipo}</span><small>${rotuloQtd(r)}</small></li>`)}</ol>
  </div>`;
}

/** O que a TV mostra (para quem está longe): tema, pergunta e, se quiser, as alternativas. */
function CartaoPergunta({ v, alternativas = false }) {
  const p = v.pergunta;
  if (!v.longe || !p?.texto) return null;
  return html`<div class="cel-pergunta">
    ${p.categoria && p.tipo !== 'pensou' ? html`<small>${p.categoria}</small>` : ''}
    ${p.foto ? html`<${FotoCel} foto=${p.foto} key=${p.n} pequena />` : ''}
    <p class="cel-enunciado">${p.tipo === 'pensou' ? html`O que a maioria vai escrever? <b>${p.texto}</b>` : p.texto}</p>
    ${p.tipo === 'emoji' && p.emojis ? html`<div class="emoji-cel no-cartao">${p.emojis}</div>` : ''}
    ${alternativas && p.alternativas ? html`<ol class="cel-alts">${p.alternativas.map((a, i) => html`
      <li style=${`--cor:${CORES_RESPOSTA[i]}`}><b>${LETRAS[i]}</b><span>${a}</span></li>`)}</ol>` : ''}
    ${alternativas && p.tipo === 'ordenar' && p.itens ? html`<ol class="cel-alts">${p.itens.map((a, i) => html`
      <li style=${`--cor:${CORES_RESPOSTA[i]}`}><b>${LETRAS[i]}</b><span>${a}</span></li>`)}</ol>` : ''}
  </div>`;
}

/** Memória: avisa, mostra a sequência e esconde, junto com a TV. */
function Memorizar({ v }) {
  const fase = v.tv?.memoria;
  if (fase === 'mostrando' && v.pergunta?.sequencia) {
    return html`<div class="cel-memoria"><small>Memorize!</small>
      <div class="memoria-seq-cel">${v.pergunta.sequencia.map((e, i) => html`<span key=${i} style=${`animation-delay:${i * 0.12}s`}>${e}</span>`)}</div></div>`;
  }
  if (fase === 'antes') return html`<div class="aviso-cel"><div class="olho">🧠</div>Memorize a sequência!<small>Ela aparece aqui em instantes</small></div>`;
  return html`<${CartaoPergunta} v=${v} alternativas />`;
}

/** Placar inteiro, em ordem, com você em destaque. */
function PlacarCel({ v, titulo }) {
  if (!v.placar?.length) return null;
  return html`<div class="placar-cel">
    ${titulo ? html`<h3>${titulo}</h3>` : ''}
    <ol>${v.placar.map((j, i) => html`<li class=${`${j.eu ? 'eu' : ''} ${i < 3 ? `pos${i + 1}` : ''}`}>
      <span class="pc-pos">${i + 1}º</span><${Avatar} id=${j.personagem} tamanho="9vw" />
      <span class="pc-nome">${j.eu ? 'Você' : j.nome}</span><b>${pontos(j.pontos)}</b></li>`)}</ol>
  </div>`;
}

// ------------------------------------------------------------ respostas

function Escolha({ aoResponder, alternativas }) {
  // longe da TV, cada botão traz o texto da alternativa
  if (alternativas) {
    return html`<div class="botoes-resposta com-texto">${alternativas.map((a, i) => html`
      <button class="resp" style=${`--cor:${CORES_RESPOSTA[i]}`} onClick=${() => aoResponder(i, `${LETRAS[i]} · ${a}`)}>
        <b>${LETRAS[i]}</b><span>${a}</span></button>`)}</div>`;
  }
  return html`<div class="botoes-resposta">${LETRAS.map((l, i) => html`
    <button class="resp" style=${`--cor:${CORES_RESPOSTA[i]}`} onClick=${() => aoResponder(i, l)}>${l}</button>`)}</div>`;
}

function VF({ aoResponder }) {
  return html`<div class="botoes-vf">
    <button class="resp verdadeiro" onClick=${() => aoResponder(true, 'Verdadeiro')}>Verdadeiro</button>
    <button class="resp falso" onClick=${() => aoResponder(false, 'Falso')}>Falso</button>
  </div>`;
}

/** Antes ou Depois: as duas coisas viram dois botões grandes. */
function DuasCartas({ opcoes, aoResponder }) {
  return html`<div class="botoes-ad">
    <small>O que veio primeiro?</small>
    ${opcoes.map((o, i) => html`<button class=${`resp ad c${i}`} onClick=${() => aoResponder(i, o)}>${o}</button>`)}
  </div>`;
}

/** Mão na Campainha: o celular vira a campainha; quem tem a vez ganha os botões. */
function CampainhaCel({ v, aoResponder }) {
  const c = v.campainha;
  const [apertei, setApertei] = useState(false);
  useEffect(() => { setApertei(false); }, [v.pergunta.n]);
  if (c.minhaVez) {
    const p = v.pergunta;
    return html`<div class="vez-cel"><b>É a sua vez!</b><small>Responda antes do tempo acabar</small></div>
      ${v.longe ? html`<${CartaoPergunta} v=${{ ...v, pergunta: { ...p, alternativas: null } }} />` : ''}
      <${Escolha} aoResponder=${aoResponder} alternativas=${v.longe ? p.alternativas : null} />`;
  }
  if (c.tentei) {
    return html`<div class="aviso-cel"><div class="olho">😬</div><b>Não foi dessa vez.</b>Agora é com os outros.</div>
      <${CartaoPergunta} v=${v} alternativas />`;
  }
  if (c.naFila || (apertei && !c.podeApertar)) {
    return html`<div class="aviso-cel"><div class="olho">✋</div><b>Você está na fila!</b>
      ${c.vez ? html`Se <b>${c.vez.nome}</b> errar, é a sua vez.` : 'Já vai ser a sua vez.'}</div>
      <${CartaoPergunta} v=${v} alternativas />`;
  }
  const apertar = () => { if (acao('apertar')) { vibrar(90); setApertei(true); } };
  return html`<${CartaoPergunta} v=${v} alternativas />
    ${c.vez ? html`<p class="campainha-vez"><b>${c.vez.nome}</b> está respondendo. Aperte para entrar na fila!</p>` : ''}
    <button class="campainha-cel" onClick=${apertar}><span>APERTAR</span></button>`;
}

/** Ladrão de Pontos: quem rouba escolhe a vítima; os outros acompanham. */
function RouboCel({ v }) {
  const rb = v.roubo;
  if (rb.feito) {
    let texto;
    if (rb.souLadrao) texto = html`Você roubou <b>${pontos(rb.valor)}</b> de <b>${rb.vitima.nome}</b>!`;
    else if (rb.souVitima) texto = html`<b>${rb.ladrao.nome}</b> roubou <b>${pontos(rb.valor)}</b> pontos de você!`;
    else texto = html`<b>${rb.ladrao.nome}</b> roubou <b>${pontos(rb.valor)}</b> de <b>${rb.vitima.nome}</b>.`;
    return html`<div class=${`roubo-cel ${rb.souLadrao ? 'ganhou' : rb.souVitima ? 'perdeu' : ''}`}>
      <div class="olho">${rb.souVitima ? '😱' : '💰'}</div>
      <p>${texto}</p>
      ${rb.souLadrao && !v.secreto ? html`<div class="res-pontos">+${pontos(rb.valor)}</div>` : ''}
      ${rb.souVitima && !v.secreto ? html`<div class="res-pontos perda">−${pontos(rb.valor)}</div>` : ''}
    </div>`;
  }
  if (rb.souLadrao && rb.alvos) {
    return html`<div class="roubo-cel"><b>Você acertou mais rápido!</b><small>De quem você vai roubar?</small></div>
      <div class="alvos-roubo">${rb.alvos.map((a, i) => html`<button class="alvo" onClick=${() => { if (acao('roubar', { alvo: i })) vibrar(60); }}>
        <${Avatar} id=${a.personagem} tamanho="14vw" /><span>${a.nome}</span>${a.pontos != null ? html`<b>${pontos(a.pontos)}</b>` : ''}</button>`)}</div>`;
  }
  return html`<div class="aviso-cel olhe"><${Avatar} id=${rb.ladrao.personagem} tamanho="24vw" />
    <b>${rb.ladrao.nome}</b> vai roubar alguém…<small>Segure a carteira!</small></div>`;
}

/** Emojinário: os emojis, a dica quando abrir e até 3 chutes. */
function EmojiCel({ v }) {
  const p = v.pergunta;
  const [txt, setTxt] = useState('');
  const ref = useRef();
  useEffect(() => { setTxt(''); ref.current?.focus(); }, [p.n, p.chutes.length]);
  const topo = html`${v.longe && p.categoria ? html`<small class="tema-cel">${p.categoria}</small>` : ''}<div class="emoji-cel">${p.emojis}</div>
    ${p.dica ? html`<div class="emoji-dica-cel">Dica: <b>${p.dica}</b></div>` : ''}`;
  if (p.acertei) {
    return html`${topo}<div class="enviado"><div class="check">✔</div><b>Acertou!</b><small>Os pontos aparecem na revelação.</small></div>`;
  }
  const erros = p.chutes.length ? html`<ul class="chutes-cel">${p.chutes.map((c) => html`<li>✖ ${c}</li>`)}</ul>` : '';
  if (p.chances <= 0) {
    return html`${topo}<div class="aviso-cel"><div class="olho">😬</div><b>Acabaram suas chances.</b>Agora é torcer!</div>${erros}`;
  }
  const enviar = (e) => {
    e.preventDefault();
    const t = txt.trim();
    if (t && acao('responder', { valor: t })) vibrar(30);
  };
  return html`${topo}
    <form class="digitar" onSubmit=${enviar}>
      <div class="valendo">${p.chances === 1 ? 'Última chance!' : `${p.chances} chances`} · ${p.dica ? 'valendo até 500' : 'valendo até 1000'}</div>
      <input ref=${ref} value=${txt} maxlength="40" autocomplete="off" autocorrect="off" spellcheck="false"
        onInput=${(e) => setTxt(e.target.value)} placeholder="O que é?" />
      <button class="botao grande" type="submit" disabled=${!txt.trim()}>Enviar</button>
    </form>${erros}`;
}

/** Lorota: primeiro escreve a mentira; depois vota na definição verdadeira. */
function LorotaCel({ v }) {
  const p = v.pergunta;
  const [txt, setTxt] = useState('');
  const ref = useRef();
  useEffect(() => { setTxt(''); }, [p.n]);
  useEffect(() => { if (p.etapa === 'escrever') ref.current?.focus(); }, [p.n, p.etapa]);
  const topo = html`<div class="lorota-cel">O que significa <b>${p.palavra}?</b></div>`;
  if (p.etapa === 'escrever') {
    if (p.minhaMentira) {
      return html`${topo}<div class="enviado"><div class="check">🤥</div><b>Lorota enviada!</b><span>${p.minhaMentira}</span><small>Aguarde os outros…</small></div>`;
    }
    const enviar = (e) => {
      e.preventDefault();
      const t = txt.trim();
      if (t.length < 3) return;
      if (acao('responder', { valor: t })) vibrar(30);
    };
    return html`${topo}
      <form class="digitar lorota-form" onSubmit=${enviar}>
        <div class="valendo">Invente um significado <b>com cara de verdade</b></div>
        <textarea ref=${ref} value=${txt} maxlength=${LIMITES.definicao} rows="3" autocomplete="off" spellcheck="true"
          onInput=${(e) => setTxt(e.target.value.replace(/\n/g, ' '))} placeholder="Ex.: Espécie de peixe de água doce."></textarea>
        <small class="lorota-conta">${txt.length}/${LIMITES.definicao}</small>
        <button class="botao grande" type="submit" disabled=${txt.trim().length < 3}>Enviar lorota</button>
        ${p.recusada ? html`<small class="aviso-erro">Essa é a verdadeira! Invente outra.</small>` : html`<small>Se escrever a verdadeira, não vale: tem que inventar!</small>`}
      </form>`;
  }
  if (p.respondi) {
    return html`${topo}<div class="enviado"><div class="check">✔</div><b>Voto enviado!</b><span>${p.opcoes?.[p.meuVoto] ?? ''}</span><small>Aguarde os outros…</small></div>`;
  }
  return html`${topo}
    <div class="lorota-votar"><small>Qual é a <b>verdadeira</b>?</small>
      ${(p.opcoes ?? []).map((o, i) => html`<button class=${`resp lorota-op-cel ${i === p.minha ? 'minha' : ''}`} style=${`--cor:${CORES_9[i]}`}
        disabled=${i === p.minha} onClick=${() => { if (acao('responder', { valor: i })) vibrar(30); }}>
        <b>${LETRAS_9[i]}</b><span>${o}</span>${i === p.minha ? html`<small>sua lorota</small>` : ''}</button>`)}
    </div>`;
}

/** Onde Fica Isso?: quem joga de longe vê a foto no celular (tocar aumenta), com o crédito. */
function FotoCel({ foto, pequena = false }) {
  const [grande, setGrande] = useState(false);
  const [erro, setErro] = useState(false);
  if (erro) return html`<div class="foto-cel erro">📷 Olhe a foto na TV</div>`;
  return html`<figure class=${`foto-cel ${pequena && !grande ? 'pequena' : ''}`} onClick=${() => setGrande(!grande)}>
    <img src=${foto.src} alt="" decoding="async" onError=${() => setErro(true)} />
    <figcaption>${foto.credito}</figcaption>
  </figure>`;
}

/** Onde Fica?: o mapa para tocar, aproximar e confirmar. */
function LocalCel({ v }) {
  const p = v.pergunta;
  if (p.respondi) return html`<div class="enviado"><div class="check">📍</div><b>Pino no mapa!</b><small>Aguarde os outros…</small></div>`;
  return html`<div class="local-cel">Onde fica <b>${p.lugar}?</b></div>
    <${MapaCel} key=${p.n} mapa=${p.mapa} aoMarcar=${(valor) => acao('pino', { valor })}
      aoResponder=${(valor) => { if (acao('responder', { valor })) vibrar(30); }} />`;
}

/** Rabisco: quem desenha ganha a prancheta; os outros chutam até acertar. */
function RabiscoCel({ v }) {
  const p = v.pergunta;
  const [txt, setTxt] = useState('');
  const ref = useRef();
  useEffect(() => { setTxt(''); ref.current?.focus(); }, [p.n, p.meusChutes?.length]);
  if (p.souDesenhista) {
    return html`<${Prancheta} key=${`${p.n}-${p.palavra}`} palavra=${p.palavra} aoAcao=${(dados) => acao('rabisco', { dados })} />
      <div class="rabisco-rodape">
        ${p.podeTrocar ? html`<button class="botao fino" onClick=${() => { if (acao('trocarPalavra')) vibrar(20); }}>🔄 Trocar a palavra (1 vez)</button>` : ''}
        <small>${p.acertaram ? `${p.acertaram} já ${p.acertaram === 1 ? 'acertou' : 'acertaram'}!` : 'Não escreva letras: só desenho!'}</small>
      </div>`;
  }
  const quem = p.desenhista ? html`<div class="rabisco-quem"><${Avatar} id=${p.desenhista.personagem} tamanho="12vw" /><span><b>${p.desenhista.nome}</b> está desenhando</span></div>` : '';
  const desenho = p.tracos ? html`<div class="rabisco-cel-quadro"><${QuadroDesenho} key=${p.n} tracos=${p.tracos} geracao=${p.geracao} /></div>` : '';
  const mascara = html`<div class="rabisco-mascara">${p.mascara}</div>`;
  if (p.acertei) {
    return html`${quem}${desenho}<div class="enviado"><div class="check">✔</div><b>Acertou!</b><small>Quanto mais cedo, mais pontos.</small></div>`;
  }
  const enviar = (e) => {
    e.preventDefault();
    const t = txt.trim();
    if (t && acao('responder', { valor: t })) vibrar(30);
  };
  const erros = p.meusChutes?.length ? html`<ul class="chutes-cel">${p.meusChutes.map((c) => html`<li>✖ ${c}</li>`)}</ul>` : '';
  return html`${quem}${desenho}${mascara}
    <form class="digitar" onSubmit=${enviar}>
      <input ref=${ref} value=${txt} maxlength="40" autocomplete="off" autocorrect="off" spellcheck="false"
        onInput=${(e) => setTxt(e.target.value)} placeholder="O que é o desenho?" />
      <button class="botao grande" type="submit" disabled=${!txt.trim()}>Chutar</button>
      <small>Pode chutar quantas vezes quiser.${p.tracos ? '' : ' Olhe o desenho na TV!'}</small>
    </form>${erros}`;
}

/** Quem é Mais Provável?: um botão para cada pessoa da sala (pode votar em si mesmo). */
function VotoCel({ candidatos, aoResponder }) {
  return html`<div class="votar-cel"><small>Vote em alguém da sala</small>
    <div class="alvos-roubo">${candidatos.map((c, i) => html`<button class="alvo" onClick=${() => aoResponder(i, c.eu ? 'Você mesmo' : c.nome)}>
      <${Avatar} id=${c.personagem} tamanho="14vw" /><span>${c.eu ? 'Eu' : c.nome}</span></button>`)}</div>
  </div>`;
}

function Texto({ aoResponder, pistaIdx, pensou = false }) {
  const [txt, setTxt] = useState('');
  const ref = useRef();
  useEffect(() => { ref.current?.focus(); }, []);
  return html`<form class="digitar" onSubmit=${(e) => { e.preventDefault(); if (txt.trim()) aoResponder(txt.trim(), txt.trim()); }}>
    ${pensou
      ? html`<div class="valendo">Escreva o que <b>a maioria</b> vai escrever</div>`
      : html`<div class="valendo">Pista ${pistaIdx + 1} de 3 · valendo <b>${PONTOS.pistas[pistaIdx]}</b></div>`}
    <input ref=${ref} value=${txt} maxlength="40" autocomplete="off" autocorrect="off" spellcheck="false"
      onInput=${(e) => setTxt(e.target.value)} placeholder=${pensou ? 'Sua resposta' : 'Seu palpite'} />
    <button class="botao grande" type="submit" disabled=${!txt.trim()}>${pensou ? 'Enviar' : 'Enviar palpite'}</button>
    <small>${pensou ? 'Pense rápido e simples: uma ou duas palavras.' : 'Uma chance nesta pista. Errou, a próxima vai para o outro.'}</small>
  </form>`;
}

/** Três Pistas: a dupla do duelo, com destaque para quem está na vez. */
function Dupla({ d }) {
  return html`<div class=${`dupla-cel ${d.vez != null ? 'tem-vez' : ''}`}>${d.jogadores.map((j, i) => html`
    ${i === 1 ? html`<b class="vs">×</b>` : ''}
    <span class=${`${d.vez === i ? 'na-vez' : ''} ${j.id === 'eu' ? 'eu' : ''}`}>
      <${Avatar} id=${j.personagem} tamanho="18vw" /><small>${j.id === 'eu' ? 'Você' : j.nome}</small>
    </span>`)}</div>`;
}

function ErrosDuelo({ d }) {
  if (!d.erros.length) return null;
  return html`<ul class="erros-duelo">${d.erros.map((e) => html`
    <li><span>${e.nome}</span> ${e.valor == null ? html`<i>não respondeu</i>` : html`<s>${e.valor}</s>`}</li>`)}</ul>`;
}

/** Três Pistas: na sua vez você vê a pista e digita; senão acompanha o adversário. */
function DueloCel({ v, aoResponder }) {
  const d = v.duelo;
  const idx = Math.max(0, d.pistas.length - 1);
  const acompanhar = v.longe && d.pistas.length ? html`
    ${d.tema ? html`<p class="duelo-tema">Tema: <b>${d.tema}</b></p>` : ''}
    <ol class="pistas-cel">${d.pistas.map((t, i) => html`<li class=${i === idx ? 'atual' : ''}>${t}</li>`)}</ol>` : '';
  if (!d.euJogo) {
    return html`<div class="duelo-cel"><p class="duelo-titulo">Duelo das pistas</p><${Dupla} d=${d} />
      ${acompanhar || html`<p>Assista na TV! Na próxima pergunta pode ser você.</p>`}<${ErrosDuelo} d=${d} /></div>`;
  }
  if (!d.minhaVez) {
    const outro = d.jogadores[d.vez]?.nome ?? 'O outro';
    return html`<div class="duelo-cel"><${Dupla} d=${d} />
      <p><b>Vez de ${outro}.</b>${idx < 2 ? ' Se errar, a próxima pista é sua!' : d.ultimaChance ? ' É a última chance.' : ' Se errar, você tem uma última chance!'}</p>${acompanhar}<${ErrosDuelo} d=${d} /></div>`;
  }
  return html`<div class="duelo-cel minha-vez">
    <p class="duelo-titulo">${d.ultimaChance ? 'Última chance!' : 'Sua vez!'}</p>
    ${d.tema ? html`<p class="duelo-tema">Tema: <b>${d.tema}</b></p>` : ''}
    <ol class="pistas-cel">${d.pistas.map((t, i) => html`<li class=${i === idx ? 'atual' : ''}>${t}</li>`)}</ol>
    <${ErrosDuelo} d=${d} />
    <${Texto} key=${idx} aoResponder=${aoResponder} pistaIdx=${idx} />
  </div>`;
}

/** Balão-Bomba: quem está com o balão chuta; os outros acompanham (e o próximo se prepara). */
function BombaCel({ v }) {
  const b = v.bomba;
  const [txt, setTxt] = useState('');
  const ref = useRef();
  const ultimo = b.chutes[b.chutes.length - 1];
  useEffect(() => { if (b.souDono) { vibrar(ultimo ? 40 : [60, 40, 60]); ref.current?.focus(); } }, [b.souDono, b.chutes.length]);
  const lista = html`<div class="chutes-cel">${b.chutes.slice(-6).map((c) => html`
    <span class=${`chute-cel ${c.dica}`}>${pontos(c.valor)} ${c.dica === 'mais' ? '▲' : '▼'}</span>`)}</div>`;
  if (!b.souDono) {
    return html`<div class="bomba-cel">
      ${b.souProximo ? html`<p class="bomba-aviso">Você é o próximo! Prepare-se…</p>` : ''}
      ${b.dono ? html`<div class="sorteado-cel"><${Avatar} id=${b.dono.personagem} tamanho="16vw" /><span>O balão está com <b>${b.dono.nome}</b></span></div>` : ''}
      <p class="bomba-pergunta">${b.pergunta.enunciado}</p>
      <p class="bomba-faixa">Entre <b>${pontos(b.faixa[0])}</b> e <b>${pontos(b.faixa[1])}</b></p>
      ${lista}
    </div>`;
  }
  const enviar = (e) => {
    e.preventDefault();
    if (!/\d/.test(txt)) return;
    if (acao('responder', { valor: txt.trim() })) vibrar(20);
    setTxt('');
    ref.current?.focus();
  };
  return html`<div class="bomba-cel minha">
    <p class="bomba-aviso">🎈 O balão está com você!</p>
    <p class="bomba-pergunta">${b.pergunta.enunciado}</p>
    ${ultimo ? html`<div class=${`dica-bomba ${ultimo.dica}`} key=${b.chutes.length}>${pontos(ultimo.valor)}? <b>${ultimo.dica === 'mais' ? '▲ MAIS' : '▼ MENOS'}</b></div>` : ''}
    <p class="bomba-faixa">Entre <b>${pontos(b.faixa[0])}</b> e <b>${pontos(b.faixa[1])}</b>${b.pergunta.unidade ? ` ${b.pergunta.unidade}` : ''}</p>
    <form class="digitar" onSubmit=${enviar}>
      <div class="numero-linha">
        <input ref=${ref} value=${txt} inputmode="numeric" maxlength="9" autocomplete="off"
          onInput=${(e) => setTxt(e.target.value.replace(/[^\d]/g, ''))} placeholder="?" />
      </div>
      <button class="botao grande" type="submit" disabled=${!/\d/.test(txt)}>Chutar</button>
    </form>
    ${lista}
  </div>`;
}

/** Aposta (quanto arriscar) e Berlinda (vai acertar ou errar), antes da pergunta. */
function Apostar({ v }) {
  const a = v.aposta;
  const [enviado, setEnviado] = useState(null);
  useEffect(() => { setEnviado(null); vibrar(50); }, [v.pergunta?.n]);
  if (!a) return html`<div class="aviso-cel olhe"><div class="olho">👀</div>${v.longe ? 'Aguarde…' : 'Olhe para a TV'}</div>`;
  if (a.souSorteado) {
    return html`<div class="aviso-cel olhe berlinda-eu"><b>Você está na berlinda!</b><div class="olho">🔦</div>
      Os outros estão apostando se você vai acertar. A pergunta vem já já!</div>`;
  }
  if (!a.participa) return html`<div class="aviso-cel">Você entra na próxima rodada.${v.longe ? '' : ' Assista na TV!'}</div>`;
  const minha = a.minha ?? enviado;
  if (minha != null) {
    const rotulo = a.modo === 'aposta' ? `${pontos(minha)} pontos` : (minha ? 'Vai acertar' : 'Vai errar');
    return html`<div class="enviado"><div class="check">✔</div><b>Aposta feita!</b><span>${rotulo}</span><small>Aguarde os outros…</small></div>`;
  }
  const apostar = (valor) => { if (acao('apostar', { valor })) { vibrar(30); setEnviado(valor); } };
  if (a.modo === 'aposta') {
    return html`<div class="apostar">
      ${a.categoria ? html`<p class="apostar-tema">Tema: <b>${a.categoria}</b></p>` : ''}
      <p class="apostar-regra">Quanto você aposta? Acertou, ganha o <b>dobro</b>. Errou, <b>perde</b> a aposta.</p>
      <div class="botoes-aposta">${(a.opcoes ?? []).map((x, i) => html`
        <button class="resp aposta" style=${`--cor:${CORES_RESPOSTA[i]}`} onClick=${() => apostar(x)}>
          ${i === 3 && v.eu.pontos >= 1000 ? html`<small>Tudo!</small>` : ''}${pontos(x)}</button>`)}</div>
    </div>`;
  }
  return html`<div class="apostar">
    ${a.sorteado ? html`<div class="sorteado-cel"><${Avatar} id=${a.sorteado.personagem} tamanho="16vw" /><span><b>${a.sorteado.nome}</b> está na berlinda</span></div>` : ''}
    ${a.categoria ? html`<p class="apostar-tema">Tema: <b>${a.categoria}</b></p>` : ''}
    <div class="botoes-vf">
      <button class="resp verdadeiro" onClick=${() => apostar(true)}>Vai acertar</button>
      <button class="resp falso" onClick=${() => apostar(false)}>Vai errar</button>
    </div>
  </div>`;
}

/** O que você apostou, para lembrar enquanto a pergunta corre. */
function MinhaAposta({ v }) {
  const a = v.aposta;
  if (!a || a.souSorteado || a.minha == null) return null;
  return html`<div class="minha-aposta">Sua aposta: <b>${a.modo === 'aposta' ? `${pontos(a.minha)} pontos` : (a.minha ? 'vai acertar' : 'vai errar')}</b></div>`;
}

function NumeroDigitado({ aoResponder, unidade }) {
  const [txt, setTxt] = useState('');
  const ref = useRef();
  useEffect(() => { ref.current?.focus(); }, []);
  return html`<form class="digitar" onSubmit=${(e) => { e.preventDefault(); if (txt.trim()) aoResponder(txt.trim(), `${txt.trim()} ${unidade}`); }}>
    <p class="dica-cel">Digite o número${unidade ? ` (em ${unidade})` : ''} e envie</p>
    <div class="numero-linha">
      <input ref=${ref} value=${txt} inputmode="decimal" maxlength="15" autocomplete="off"
        onInput=${(e) => setTxt(e.target.value.replace(/[^\d.,\s-]/g, ''))} placeholder="0" />
      ${unidade ? html`<span>${unidade}</span>` : ''}
    </div>
    <button class="botao grande" type="submit" disabled=${!/\d/.test(txt)}>Enviar</button>
  </form>`;
}

function Ordenar({ itens, aoResponder }) {
  const [ordem, setOrdem] = useState([]);
  const tocar = (k) => {
    vibrar(20);
    setOrdem(ordem.includes(k) ? ordem.filter((x) => x !== k) : [...ordem, k]);
  };
  return html`<div class="ordenar-cel">
    <p>Toque na ordem certa (toque de novo para desfazer)</p>
    ${itens.map((it, k) => {
      const n = ordem.indexOf(k);
      return html`<button class=${`item-ord ${n >= 0 ? 'marcado' : ''}`} style=${`--cor:${CORES_RESPOSTA[k]}`} onClick=${() => tocar(k)}>
        <b>${n >= 0 ? `${n + 1}º` : LETRAS[k]}</b><span>${it}</span></button>`;
    })}
    <button class="botao grande" disabled=${ordem.length !== itens.length}
      onClick=${() => aoResponder(ordem, ordem.map((k) => itens[k]).join(' → '))}>Enviar ordem</button>
  </div>`;
}

function Responder({ v }) {
  const p = v.pergunta;
  const [enviado, setEnviado] = useState(null);
  useEffect(() => { setEnviado(null); vibrar(50); }, [p.n]);
  const responder = (valor, rotulo) => {
    if (acao('responder', { valor })) { vibrar(30); setEnviado(rotulo); }
  };
  if (v.bomba) return html`<${BombaCel} v=${v} />`;
  // Três Pistas: o duelo tem várias vezes na mesma pergunta, cada uma com sua chance
  if (p.tipo === 'pistas' && v.duelo) {
    return html`<${DueloCel} v=${v} aoResponder=${(valor) => { if (acao('responder', { valor })) vibrar(30); }} />`;
  }
  if (!p.participa && v.aposta?.sorteado) {
    return html`<div class="aviso-cel olhe">
      <${Avatar} id=${v.aposta.sorteado.personagem} tamanho="24vw" />
      <b>${v.aposta.sorteado.nome}</b> está respondendo…
      <${MinhaAposta} v=${v} /></div><${CartaoPergunta} v=${v} alternativas />`;
  }
  if (!p.participa && v.ultimo && !v.ultimo.vivo) {
    return html`<div class="aviso-cel"><div class="olho">🪦</div><b>Você caiu!</b>Torça (ou seque) quem ainda está de pé.</div>
      <${CartaoPergunta} v=${v} alternativas />`;
  }
  if (!p.participa) {
    if (v.longe) return html`<p class="so-assiste">${v.desempate ? 'Desempate entre os líderes' : 'Você entra na próxima rodada'}</p><${CartaoPergunta} v=${v} alternativas />`;
    return html`<div class="aviso-cel">${v.desempate ? 'Desempate entre os líderes. Assista na TV!' : 'Você entra na próxima rodada. Assista na TV!'}</div>`;
  }
  if (v.campainha) return html`<${CampainhaCel} v=${v} aoResponder=${(valor) => { if (acao('responder', { valor })) vibrar(30); }} />`;
  if (p.tipo === 'emoji') return html`<${EmojiCel} v=${v} />`;
  if (p.tipo === 'lorota') return html`<${LorotaCel} v=${v} />`;
  if (p.tipo === 'local') return html`<${LocalCel} v=${v} />`;
  if (p.tipo === 'rabisco') return html`<${RabiscoCel} v=${v} />`;
  if (p.respondi || enviado != null) {
    return html`<div class="enviado"><div class="check">✔</div><b>Resposta enviada!</b>${enviado != null ? html`<span>${enviado}</span>` : ''}<small>Aguarde os outros…</small></div>
      ${v.longe && !['multipla', 'logica', 'memoria', 'ditado', 'maioria'].includes(p.tipo) ? html`<${CartaoPergunta} v=${v} />` : ''}`;
  }
  const comTexto = v.longe && p.alternativas;
  const cartao = v.longe && !comTexto ? html`<${CartaoPergunta} v=${v} />` : comTexto ? html`<${CartaoPergunta} v=${{ ...v, pergunta: { ...p, alternativas: null } }} />` : '';
  return html`${cartao}${botoesDeResposta(p, responder, comTexto)}`;
}

function botoesDeResposta(p, responder, comTexto) {
  switch (p.tipo) {
    case 'multipla': case 'logica': case 'memoria': case 'ditado': return html`<${Escolha} aoResponder=${responder} alternativas=${comTexto ? p.alternativas : null} />`;
    // opinião: as opções vão sempre escritas (são 2 a 4, curtas)
    case 'maioria': return html`<${Escolha} aoResponder=${responder} alternativas=${p.alternativas} />`;
    case 'provavel': return html`<${VotoCel} candidatos=${p.candidatos} aoResponder=${responder} />`;
    case 'vf': return html`<${VF} aoResponder=${responder} />`;
    case 'antesdepois': return html`<${DuasCartas} opcoes=${p.opcoes} aoResponder=${responder} />`;
    case 'pistas': return html`<${Texto} aoResponder=${responder} pistaIdx=${p.pistaIdx ?? 0} />`;
    case 'pensou': return html`<${Texto} aoResponder=${responder} pensou />`;
    case 'ordenar': return html`<${Ordenar} itens=${p.itens} aoResponder=${responder} />`;
    default: return html`<${NumeroDigitado} aoResponder=${responder} unidade=${p.unidade ?? ''} />`;
  }
}

function Relogio({ v }) {
  const [, setN] = useState(0);
  const estado = useRef({ n: null, v: null, total: 1, fim: 0 });
  const p = v.pergunta;
  // na campainha o relógio recomeça a cada vez; no roubo, conta o tempo do ladrão
  const ms = v.fase === 'roubando' ? v.roubo?.restanteMs : p?.restanteMs;
  if (ms != null) {
    const e = estado.current;
    const vez = `${p?.n}-${v.fase}-${v.campainha?.vez?.nome ?? ''}-${v.campainha?.erros.length ?? ''}`;
    if (e.n !== vez) { e.n = vez; e.total = Math.max(1, ms); }
    if (e.v !== v.v) { e.v = v.v; e.fim = Date.now() + ms; }
  }
  useEffect(() => {
    const t = setInterval(() => setN((n) => n + 1), 200);
    return () => clearInterval(t);
  }, []);
  if (!['respondendo', 'apostando', 'roubando'].includes(v.fase) || ms == null) return null;
  const e = estado.current;
  const resta = v.pausado ? ms : Math.max(0, e.fim - Date.now());
  return html`<div class="relogio-cel"><div style=${`width:${Math.min(100, (resta / e.total) * 100)}%`}></div><span>${Math.ceil(resta / 1000)}</span></div>`;
}

function Resultado({ v }) {
  const r = v.resultado;
  const feliz = r && (r.bomba ? !r.bomba.estourouComigo : (r.acertou || r.pontos > 0));
  // o celular vibra no resultado: curtinho duas vezes no acerto, longo no erro
  useEffect(() => { if (r?.respondeu || r?.bomba) vibrar(feliz ? [60, 50, 60] : 250); }, [v.pergunta?.n]);
  if (!r) return html`<div class="aviso-cel">${v.longe ? 'Aguarde…' : 'Olhe a TV…'}</div>`;
  const caiuAntes = Boolean(v.ultimo && !v.ultimo.vivo && !r.eliminado);
  const assistiu = (v.duelo && !v.duelo.euJogo) || (r.bomba && !r.bomba.estourouComigo && !r.bomba.passes) || caiuAntes;
  const classe = assistiu ? 'nao' : feliz ? 'acertou' : r.respondeu ? 'errou' : 'nao';
  const tipo = v.pergunta?.tipo;
  let titulo = r.acertou ? 'Acertou!' : !r.respondeu ? 'Não respondeu' : (tipo === 'estimativa' && r.pontos ? 'Chegou perto!' : 'Errou!');
  // a própria resposta só aparece quando é diferente da certa
  let linha = html`${r.minha && !r.acertou ? html`Sua resposta: <b>${r.minha}</b><br />` : ''}Resposta: <b>${r.certo}</b>`;
  if (r.apostador) {
    titulo = r.acertou ? 'Acertou a aposta!' : r.respondeu ? 'Errou a aposta!' : 'Não apostou';
    const nome = v.aposta?.sorteado?.nome ?? 'Quem estava na berlinda';
    linha = html`${nome} ${r.sorteadoAcertou ? 'acertou' : r.respostaSorteado ? html`respondeu <b>${r.respostaSorteado}</b>` : 'não respondeu'}<br />Resposta: <b>${r.certo}</b>`;
  } else if (r.bomba) {
    const bb = r.bomba;
    titulo = bb.estourouComigo ? '💥 Estourou na sua mão!' : bb.passes ? `Passou o balão ${bb.passes === 1 ? '1 vez' : `${bb.passes} vezes`}!` : bb.quem ? 'Ufa, escapou!' : 'Balão guardado';
    linha = html`${bb.quem && !bb.estourouComigo ? html`Estourou com <b>${bb.quem}</b><br />` : ''}${r.certo ? html`Resposta: <b>${r.certo}</b>` : ''}`;
  } else if (v.duelo && !v.duelo.euJogo) {
    const nomes = v.duelo.jogadores.map((j) => j.nome).join(' × ');
    titulo = 'Duelo encerrado';
    linha = html`${nomes}<br />Resposta: <b>${r.certo}</b>`;
  } else if (caiuAntes) {
    titulo = 'Você está fora desta rodada';
  } else if (r.campeaoUltimo) {
    titulo = 'Ficou de pé até o fim!';
  } else if (r.campainhaRodada) {
    titulo = r.acertou ? 'Apertou e acertou!' : !r.apertou ? 'Não apertou' : !r.respondeu ? 'Demorou!' : 'Errou!';
  } else if (r.fuja) {
    const f = r.fuja;
    titulo = r.acertou ? (f.sozinho ? 'Sozinho! Fugiu de todo mundo!' : 'Fugiu da maioria!')
      : !r.respondeu ? 'Não respondeu' : f.empate ? 'Ninguém conseguiu fugir!' : 'Ficou com a maioria!';
    linha = html`${r.minha ? html`Você escolheu: <b>${r.minha}</b><br />` : ''}${f.opcoes.map((o, i) => html`${i ? ' · ' : ''}${o.texto} <b>${o.n}</b>`)}`;
  } else if (r.provavel) {
    const pv = r.provavel;
    const topo = pv.votos.filter((x) => x.n === pv.votos[0]?.n);
    titulo = r.acertou ? 'Votou com a turma!' : !r.respondeu ? 'Não votou' : pv.ninguem ? 'Cada um votou num diferente!' : 'A turma pensou diferente!';
    linha = html`${r.minha ? html`Você votou em: <b>${r.minha}</b><br />` : ''}${pv.ninguem ? 'Ninguém recebeu mais de um voto'
      : html`${pv.empate ? 'Empate: ' : 'Mais votado: '}<b>${topo.map((x) => (x.eu ? 'você' : x.nome)).join(' e ')}</b> (${topo[0].n} votos)`}`;
  } else if (r.lorota) {
    const lo = r.lorota;
    titulo = r.acertou && lo.enganou ? 'Acertou e ainda enganou!' : r.acertou ? 'Achou a verdadeira!' : lo.enganou ? 'Sua lorota colou!' : !r.respondeu ? 'Não votou' : 'Caiu na lorota!';
    linha = html`${lo.enganou ? html`Caíram na sua lorota: <b>${lo.enganou} ${lo.enganou === 1 ? 'pessoa' : 'pessoas'}</b><br />` : ''}${!r.acertou && r.respondeu
      ? html`Você caiu ${lo.caiNaCasa ? 'numa lorota da casa' : html`na lorota de <b>${lo.autoresDoMeuVoto.join(' e ')}</b>`}<br />` : ''}Verdade: <b>${r.certo}</b>`;
  } else if (r.rabisco) {
    const rb = r.rabisco;
    if (rb.souDesenhista) {
      titulo = rb.acertaram ? `${rb.acertaram} ${rb.acertaram === 1 ? 'pessoa acertou' : 'pessoas acertaram'} seu desenho!` : 'Ninguém acertou seu desenho!';
      linha = html`A palavra era <b>${r.certo}</b>`;
    } else {
      titulo = r.acertou ? (rb.posicao === 1 ? 'Acertou primeiro!' : 'Acertou!') : !r.respondeu ? 'Não chutou' : 'Não acertou!';
      linha = html`Desenho de <b>${rb.desenhista}</b><br />A palavra era <b>${r.certo}</b>`;
    }
  } else if (tipo === 'local') {
    titulo = r.pontos >= 900 ? 'Na mosca!' : r.pontos >= 500 ? 'Pertinho!' : r.pontos > 0 ? 'Chegou perto!' : !r.respondeu ? 'Não respondeu' : 'Longe demais!';
    linha = html`${r.minha ? html`Seu pino ficou a <b>${r.minha}</b><br />` : ''}Fica em: <b>${r.certo}</b>`;
  } else if (tipo === 'emoji') {
    titulo = r.acertou ? (r.comDica ? 'Acertou com a dica!' : 'Acertou antes da dica!') : !r.respondeu ? 'Não respondeu' : 'Errou!';
  } else if (tipo === 'pensou') {
    titulo = !r.respondeu ? 'Não respondeu' : r.iguais ? `Pensou igual a mais ${r.iguais === 1 ? '1 pessoa' : `${r.iguais} pessoas`}!` : 'Ninguém pensou igual a você!';
    linha = html`Você escreveu: <b>${r.valor ?? '—'}</b>${r.certo ? html`<br />A mais escrita: <b>${r.certo}</b>` : ''}`;
  }
  return html`<div class=${`resultado ${classe} ${v.longe ? 'compacto' : ''}`}>
    ${v.eu?.personagem && !assistiu ? html`<img class="reacao" src=${srcPersonagem(v.eu.personagem, feliz ? 'acertou' : 'errou')} alt="" draggable="false" />` : ''}
    <div class="res-titulo">${titulo}</div>
    ${r.pontos > 0 && !v.secreto ? html`<div class="res-pontos">+${pontos(r.pontos)}</div>` : ''}
    ${r.pontos < 0 && !v.secreto ? html`<div class="res-pontos perda">−${pontos(-r.pontos)}</div>` : ''}
    ${r.aposta ? html`<div class="selo">Aposta: ${pontos(r.aposta)}</div>` : ''}
    ${r.maisPerto ? html`<div class="selo">Mais perto de todos!</div>` : ''}
    ${r.sequencia >= 2 && r.acertou && !r.apostador && !['pensou', 'maioria', 'provavel', 'rabisco'].includes(tipo) && !r.aposta && !r.campainhaRodada && !v.ultimo ? html`<div class="selo">🔥 ${r.sequencia} seguidas</div>` : ''}
    ${r.provavel?.souMaisVotado ? html`<div class="selo">😅 A turma escolheu você!</div>` : ''}
    ${r.campeaoUltimo ? html`<div class="selo">🏆 Bônus de quem ficou de pé: +${pontos(r.bonus)}</div>` : ''}
    ${r.eliminado ? html`<div class="selo perda">Você caiu da rodada</div>` : ''}
    ${v.ultimo?.vivo && !r.campeaoUltimo ? html`<div class="selo">${r.acertou ? 'Continua de pé!' : 'Todos erraram: ninguém caiu!'}</div>` : ''}
    <div class="res-certo">${linha}</div>
    ${v.longe && v.pergunta?.texto && !r.bomba ? html`<p class="res-pergunta">${v.pergunta.texto}</p>` : ''}
    ${v.longe && r.extra ? html`<p class="res-extra">${r.extra}</p>` : ''}
  </div>${v.longe ? html`<${RespostasDeTodos} r=${r} />` : ''}`;
}

/** Emotes e frases prontas que aparecem saindo do seu personagem na TV. */
function BarraReacoes({ v }) {
  const [ate, setAte] = useState(0);
  const [frases, setFrases] = useState(false);
  useEffect(() => {
    if (!ate) return undefined;
    const t = setTimeout(() => setAte(0), Math.max(0, ate - Date.now()));
    return () => clearTimeout(t);
  }, [ate]);
  // sem personagem não há quem mostrar na TV; quem desenha no Rabisco precisa da tela inteira
  if (!v.eu?.personagem) return null;
  if (v.pergunta?.souDesenhista && ['lendo', 'respondendo'].includes(v.fase)) return null;
  const espera = ate > Date.now();
  const mandar = (nome, dados, ms) => {
    if (espera) return;
    if (acao(nome, dados)) { vibrar(15); setAte(Date.now() + ms); setFrases(false); }
  };
  return html`<div class="reacoes-cel">
    ${frases ? html`<div class="frases-cel">${FRASES.map((f, i) => html`
      <button disabled=${espera} onClick=${() => mandar('frase', { i }, 2500)}>${f}</button>`)}</div>` : ''}
    <div class=${`emotes-cel ${espera ? 'espera' : ''}`}>
      ${EMOTES.map((e) => html`<button disabled=${espera} onClick=${() => mandar('reagir', { emoji: e }, 1500)}>${e}</button>`)}
      <button class=${`btn-frases ${frases ? 'aberto' : ''}`} aria-label="Frases" onClick=${() => setFrases(!frases)}>💬</button>
    </div>
  </div>`;
}

/** Placar entre rodadas: cada toque faz o seu personagem girar ou pular na TV. */
function Dancar() {
  const [n, setN] = useState(0);
  return html`<button class="botao-dancar" key=${n} onClick=${() => { if (acao('dancar')) { vibrar(20); setN(n + 1); } }}>
    💃 Dançar!<small>Toque e veja seu personagem na TV</small></button>`;
}

function Posicao({ v }) {
  if (v.secreto) {
    return html`<div class="posicao secreta"><div class="pos-num">🔒</div><div class="pos-pts">Placar secreto: só no pódio!</div></div>`;
  }
  return html`<div class="posicao">
    <div class="pos-num">${v.eu.posicao ? ordinal(v.eu.posicao) : '–'}<small> de ${v.eu.total}</small></div>
    <div class="pos-pts">${pontos(v.eu.pontos)} pontos</div>
  </div>`;
}

/** Arte do personagem no fim: comemora no pódio, lamenta em último. */
function ReacaoFinal({ v }) {
  const { posicao, total, personagem } = v.eu ?? {};
  if (!personagem) return null;
  let humor = null;
  if (posicao === 1) humor = 'acertou';
  else if (total > 1 && posicao === total) humor = 'errou';
  else if (posicao <= 3) humor = 'acertou';
  return html`<img class=${`reacao final ${humor ?? ''}`} src=${srcPersonagem(personagem, humor)} alt="" draggable="false" />`;
}

// ------------------------------------------------------------ jogo

function Diretor({ v }) {
  const [confirmar, setConfirmar] = useState(false);
  useEffect(() => { if (confirmar) { const t = setTimeout(() => setConfirmar(false), 3000); return () => clearTimeout(t); } return undefined; }, [confirmar]);
  if (!v.souDiretor || v.fase === 'lobby') return null;
  if (v.fase === 'podio') {
    return html`<div class="barra-diretor"><button class="botao" onClick=${() => acao('novaPartida')}>Nova partida</button></div>`;
  }
  return html`<div class="barra-diretor">
    ${v.pausado
      ? html`<button class="botao" onClick=${() => acao('continuar')}>▶ Continuar</button>`
      : html`<button class="botao" onClick=${() => acao('pausar')}>⏸ Pausar</button>`}
    <button class="botao" onClick=${() => acao('pular')}>⏭ Pular</button>
    <button class=${`botao ${confirmar ? 'perigo' : ''}`} onClick=${() => (confirmar ? acao('encerrar') : setConfirmar(true))}>
      ${confirmar ? 'Toque de novo' : '⏹ Encerrar'}</button>
  </div>`;
}

/** Quadro no ar, para o celular usar as mesmas cores da TV. */
function quadroDoCelular(v) {
  if (v.fase === 'lobby') return 'lobby';
  if (v.fase === 'podio') return 'podio';
  if (v.desempate) return 'desempate';
  return v.rodada?.tipo ?? 'lobby';
}

function Jogo({ v }) {
  useEffect(() => { window.scrollTo(0, 0); }, [v.fase, v.pergunta?.n]);
  let corpo;
  switch (v.fase) {
    case 'lobby': corpo = html`<${Lobby} v=${v} />`; break;
    case 'aberturaRodada':
      corpo = html`<div class="cel-rodada">
        <small>Rodada ${v.rodada.idx + 1} de ${v.rodada.total}</small>
        <${LogoQuadro} q=${v.rodada.tipo} />
        ${v.rodada.dobro && v.rodada.total > 1 ? html`<div class="selo-dobro">Vale dobro!</div>` : ''}
        <p>${comoJogar(v.rodada.tipo, v.longe)}</p>
      </div>`;
      break;
    case 'apostando': corpo = html`<${Relogio} v=${v} /><${Apostar} v=${v} />`; break;
    case 'lendo':
      if (v.bomba) {
        corpo = html`<div class="aviso-cel olhe">
          <small>Balão ${v.rodada?.pergunta} de ${v.rodada?.perguntas}</small>
          <div class="olho">🎈</div>
          ${v.bomba.souDono ? html`<b>O balão começa com você!</b>` : html`<span>Balão novo! Começa com <b>${v.bomba.dono?.nome}</b></span>`}
        </div>`;
        break;
      }
      if (v.duelo) {
        const d = v.duelo;
        corpo = html`<div class="aviso-cel olhe duelo-cel">
          <small>Pergunta ${v.rodada?.pergunta}</small>
          <p class="duelo-titulo">${d.euJogo ? 'Você está no duelo!' : 'Duelo das pistas'}</p>
          <${Dupla} d=${d} />
          ${v.longe && d.tema ? html`<p class="duelo-tema">Tema: <b>${d.tema}</b></p>` : ''}
          <p>${d.euJogo ? (d.souPrimeiro ? 'Você começa: a 1ª pista é sua.' : `${d.jogadores[0].nome} começa. Se errar, a 2ª pista é sua.`) : v.longe ? 'Acompanhe as pistas aqui.' : 'Olhe para a TV'}</p>
        </div>`;
        break;
      }
      if (v.pergunta?.tipo === 'rabisco') {
        const p = v.pergunta;
        corpo = p.souDesenhista
          ? html`<div class="aviso-cel olhe"><small>Sua vez de desenhar!</small><div class="olho">✏️</div>A palavra é<b class="rabisco-palavra-lendo">${p.palavra}</b>Prepare o dedo!</div>`
          : html`<div class="aviso-cel olhe"><small>Rabisco</small><${Avatar} id=${p.desenhista?.personagem} tamanho="22vw" /><b>${p.desenhista?.nome ?? ''}</b> vai desenhar. Prepare os chutes!</div>`;
        break;
      }
      if (v.longe) {
        corpo = html`<div class="cel-lendo">
          ${v.desempate ? html`<b>Desempate!</b>` : html`<small>Pergunta ${v.rodada?.pergunta} de ${v.rodada?.perguntas}</small>`}
          ${v.aposta?.souSorteado ? html`<b>Você está na berlinda!</b>` : ''}
          <${MinhaAposta} v=${v} />
          ${v.pergunta?.tipo === 'memoria' ? html`<${Memorizar} v=${v} />` : html`<${CartaoPergunta} v=${v} />`}
          <p class="dica-cel">Prepare-se: já vai valer!</p>
        </div>`;
        break;
      }
      corpo = html`<div class="aviso-cel olhe">
        ${v.desempate ? html`<b>Desempate!</b>` : html`<small>Pergunta ${v.rodada?.pergunta}</small>`}
        <div class="olho">${v.aposta?.souSorteado ? '🔦' : v.rodada?.tipo === 'campainha' ? '🔔' : '👀'}</div>${v.aposta?.souSorteado ? 'Você está na berlinda! Olhe a pergunta na TV'
          : v.rodada?.tipo === 'campainha' ? 'Leia a pergunta na TV e prepare o dedo!' : 'Olhe para a TV'}
        <${MinhaAposta} v=${v} />
      </div>`;
      break;
    case 'respondendo': corpo = html`<${Relogio} v=${v} />${v.pergunta?.participa ? html`<${MinhaAposta} v=${v} />` : ''}<${Responder} v=${v} />
      ${v.longe || v.pergunta?.respondi || !v.pergunta?.participa ? html`<${QuemRespondeu} v=${v} />` : ''}`; break;
    case 'roubando': corpo = v.roubo ? html`${v.roubo.souLadrao && !v.roubo.feito ? html`<${Relogio} v=${v} />` : ''}<${RouboCel} v=${v} />` : html`<div class="aviso-cel olhe">Olhe a TV…</div>`; break;
    case 'revelando':
      corpo = v.tv && !v.tv.revelado
        ? html`<div class="aviso-cel olhe suspense"><b>Respostas encerradas!</b><div class="olho">🥁</div>${v.longe ? 'E a resposta certa é…' : 'A resposta vai aparecer na TV'}</div>`
        : html`<${Resultado} v=${v} />${v.longe ? html`<${PlacarCel} v=${v} titulo="Placar" />` : ''}`;
      break;
    case 'ranking': case 'fimRodada':
      corpo = html`<${Posicao} v=${v} />${v.longe ? '' : html`<${Dancar} />`}${v.longe ? html`<${PlacarCel} v=${v} titulo=${v.fase === 'fimRodada' ? `Fim da rodada ${(v.rodada?.idx ?? 0) + 1}` : ''} />` : ''}`;
      break;
    case 'podio':
      if (v.tv && !v.tv.podioRevelado) {
        corpo = html`<div class="aviso-cel olhe suspense"><${LogoQuadro} q="podio" /><div class="olho">🥁</div>${v.longe ? 'Revelando o pódio…' : 'Olhe para a TV!'}</div>`;
        break;
      }
      corpo = html`<div class="cel-podio">
        <${ReacaoFinal} v=${v} />
        <h1>Fim de jogo!</h1>
        <${Posicao} v=${v} />
        ${v.longe && v.placar?.length > 3 ? html`<${PlacarCel} v=${v} titulo="Placar final" />`
          : html`<ol>${v.podio.map((j) => html`<li><${Avatar} id=${j.personagem} tamanho="12vw" /> ${j.nome} <b>${pontos(j.pontos)}</b></li>`)}</ol>`}
      </div>`;
      break;
    default: corpo = html`<div class="aviso-cel">Reconectando…</div>`;
  }
  // pontos e posição no topo só mudam quando a TV mostra a resposta (sem estragar a surpresa)
  const suspense = v.fase === 'revelando' && !v.tv?.revelado;
  const ptsTopo = (v.eu?.pontos ?? 0) - (suspense && !v.bomba ? (v.resultado?.pontos ?? 0) : 0);
  const mostraPos = v.eu?.posicao && v.eu.total > 1 && !suspense && !['lobby', 'podio'].includes(v.fase);
  return html`<div class="cel-jogo" style=${coresQuadro(quadroDoCelular(v))}>
    <header class="cel-topo">
      <${Avatar} id=${v.eu?.personagem} tamanho="11vw" />
      <span class="cel-nome">${v.eu?.nome}${v.souDiretor ? ' 👑' : ''}</span>
      <b class="cel-pts">${v.secreto ? html`<span title="Placar secreto até o pódio">🔒</span>` : pontos(ptsTopo)}${mostraPos ? html`<small class="cel-pos">${ordinal(v.eu.posicao)}</small>` : ''}</b>
      ${v.fase !== 'lobby' ? html`<button class="cel-onde" title=${v.longe ? 'Estou longe da TV' : 'Estou vendo a TV'}
        onClick=${() => v.mudarLonge(!v.longe)}>${v.longe ? '📱' : '📺'}</button>` : ''}
    </header>
    <main class="cel-corpo"><${FalaZe} v=${v} />${corpo}</main>
    <footer class="cel-rodape">
      <${BarraReacoes} v=${v} />
      <${Diretor} v=${v} />
    </footer>
    ${v.pausado ? html`<div class="cel-pausa">Jogo pausado</div>` : ''}
  </div>`;
}

const MENSAGENS = {
  conectando: 'Conectando na TV…',
  'sem-sala': 'Sala não encontrada. Confira o código na TV.',
  recusado: 'A TV recusou a entrada.',
};

// a tela do celular não apaga no meio do jogo; o navegador solta a trava quando o
// celular troca de app, então pede de novo na volta
let travaTela = null;
function manterTelaAcesa() {
  try {
    if (document.visibilityState !== 'visible' || (travaTela && !travaTela.released)) return;
    navigator.wakeLock?.request('screen').then((t) => { travaTela = t; }).catch(() => {});
  } catch { /* sem suporte */ }
}
document.addEventListener('visibilitychange', () => { if (rede) manterTelaAcesa(); });
// com o teclado aberto a fileira de emotes some (não cobre o campo de resposta)
document.addEventListener('focusin', (e) => { if (e.target.matches?.('input, textarea')) document.body.classList.add('digitando'); });
document.addEventListener('focusout', () => document.body.classList.remove('digitando'));

function App({ codigoInicial }) {
  const [entrou, setEntrou] = useState(null);
  useEffect(() => {
    const nome = localStorage.getItem(CHAVE_NOME);
    if (codigoInicial && nome && sessionStorage.getItem(CHAVE_SALA) === codigoInicial) entrar(codigoInicial, nome);
  }, []);
  const [vista, setVista] = useState(null);
  const [status, setStatus] = useState(null);
  const [longe, setLonge] = useState(lerLonge);
  const mudarLonge = (sim) => {
    setLonge(sim);
    acao('longe', { longe: sim });
    try { localStorage.setItem(CHAVE_LONGE, sim ? '1' : '0'); } catch { /* sem armazenamento */ }
    vibrar(20);
  };

  const entrar = (codigo, nome) => {
    setEntrou({ codigo, nome });
    sessionStorage.setItem(CHAVE_SALA, codigo);
    manterTelaAcesa();
    rede = conectar(codigo, {
      id: idDoAparelho(SUFIXO),
      nome: () => nome,
      aoVista: (v) => setVista(v),
      aoStatus: (s, detalhe) => {
        setStatus({ s, detalhe });
        // a TV precisa saber quem joga longe (no Rabisco, o desenho vai para o celular)
        if (s === 'conectado' && lerLonge()) acao('longe', { longe: true });
      },
    });
    history.replaceState(null, '', `?s=${codigo}${SUFIXO ? `&j=${SUFIXO}` : ''}`);
  };

  if (!entrou) return html`<${Entrada} codigoInicial=${codigoInicial} aoEntrar=${entrar} />`;
  const faixa = status && status.s !== 'conectado'
    ? html`<div class=${`faixa-status ${status.s}`}>${status.detalhe || MENSAGENS[status.s]}
        ${status.s === 'recusado' || status.s === 'sem-sala' ? html` <button class="botao fino" onClick=${() => { sessionStorage.removeItem(CHAVE_SALA); location.assign(location.pathname); }}>Voltar</button>` : ''}</div>`
    : null;
  return html`${faixa}${vista ? html`<${Jogo} v=${{ ...vista, longe, mudarLonge, codigo: entrou.codigo }} />` : html`<div class="aviso-cel">Conectando na sala ${entrou.codigo}…</div>`}`;
}

export function iniciarCelular(raiz, codigo) {
  document.body.classList.add('modo-celular');
  raiz.innerHTML = ''; // tira o "Carregando…" (ou a tela inicial), que o Preact deixaria embaixo
  render(html`<${App} codigoInicial=${codigo} />`, raiz);
}
