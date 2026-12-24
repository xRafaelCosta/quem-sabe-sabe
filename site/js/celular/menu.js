// O menu da partida no celular: cada rodada é uma carta com as cores do quadro. Quem dirige
// sorteia, arrasta, troca e coloca jogos; os outros veem a mesma fila e como se joga cada um.
import { html, useState, useEffect, useRef } from '../../vendor/preact-htm.js';
import { RODADAS, TEMAS } from '../core/conteudo.js';
import { PACOTES, LIMITES_CONFIG, MIN_JOGADORES, configDoPacote, comModo, qtdPadrao, limitesQtd, rotuloQtd } from '../core/config.js';
import { avisoEquipes } from '../core/equipes.js';
import {
  gruposDeJogos, quantosFaltam, saiSemGente, chavesDasRodadas, moverRodada, ultimaDobra, resumoAjustes, mesmaConfig, jogosDoModo,
} from '../core/menu.js';
import { QUADROS, coresQuadro, IconeQuadro, LogoQuadro } from '../comum/quadros.js';

const TIPOS = Object.keys(RODADAS);
const nomeDo = (tipo) => QUADROS[tipo]?.nome ?? RODADAS[tipo]?.nome ?? tipo;
const LEQUE = ['vf', 'rabisco', 'x1', 'emoji']; // as cartinhas do botão "Personalizar"
const pessoas = (n) => (n === 1 ? '1 jogador' : `${n} jogadores`);
const semMovimento = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

// sorteio: as cartas giram e param uma a uma, de cima para baixo
const PASSO_GIRO = 75;
const paraNo = (i) => 5 + i * 2;

/** O que o diretor mexeu aparece na hora, sem esperar a TV devolver; a TV continua mandando. */
function useConfigNaHora(daTv, enviar) {
  const [local, setLocal] = useState(null);
  const recebida = JSON.stringify(daTv);
  useEffect(() => { if (local && mesmaConfig(local, daTv)) setLocal(null); }, [recebida, local]);
  useEffect(() => {
    if (!local) return undefined;
    const t = setTimeout(() => setLocal(null), 2500);
    return () => clearTimeout(t);
  }, [local]);
  return [local ?? daTv, (nova) => { if (enviar(nova)) setLocal(nova); }];
}

// ------------------------------------------------------------ peças

// tocar duas vezes no "Pronto" não pode cair no "Começar o jogo!", que está logo embaixo
let fechouEm = -1e9;
export const folhaAcabouDeFechar = () => performance.now() - fechouEm < 450;

/** Folha que sobe por cima da tela. Fecha no ✕, tocando fora ou com Esc. */
export function Folha({ rotulo, classe = '', estilo = '', aoFechar, children }) {
  const fundo = useRef(null);
  useEffect(() => {
    document.body.classList.add('com-folha');
    fundo.current?.firstElementChild?.focus({ preventScroll: true });
    const tecla = (e) => {
      const abertas = document.querySelectorAll('.folha-fundo');
      if (e.key === 'Escape' && abertas[abertas.length - 1] === fundo.current) aoFechar();
    };
    window.addEventListener('keydown', tecla);
    return () => {
      window.removeEventListener('keydown', tecla);
      fechouEm = performance.now();
      if (document.querySelectorAll('.folha-fundo').length <= 1) document.body.classList.remove('com-folha');
    };
  }, []);
  return html`<div class="folha-fundo" ref=${fundo} onClick=${(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
    <section class=${`folha ${classe}`} style=${estilo} role="dialog" aria-modal="true" aria-label=${rotulo} tabindex="-1">
      ${children}
    </section>
  </div>`;
}

export const Fechar = ({ aoFechar }) => html`<button type="button" class="folha-x" aria-label="Fechar" onClick=${aoFechar}>✕</button>`;

/** O miolo da carta de uma rodada: ícone, nome, quantidade e os selos. */
function MioloCarta({ r, num, dobra, faltam }) {
  return html`<span class="carta-icone"><i>${num}</i><${IconeQuadro} q=${r.tipo} /></span>
    <span class="carta-nome"><b>${nomeDo(r.tipo)}</b>
      <small>${rotuloQtd(r)}${dobra ? html`<em class="carta-dobro">Vale dobro</em>` : ''}${faltam ? html`<em>precisa de ${MIN_JOGADORES[r.tipo]}</em>` : ''}</small></span>`;
}

/** Como se joga, com a cara do quadro. O que vai embaixo depende de quem abriu. */
function FolhaJogo({ tipo, comoJogar, faltam = 0, n, aoFechar, children }) {
  return html`<${Folha} rotulo=${nomeDo(tipo)} classe="folha-jogo" estilo=${coresQuadro(tipo)} aoFechar=${aoFechar}>
    <header><${LogoQuadro} q=${tipo} /><${Fechar} aoFechar=${aoFechar} /></header>
    <div class="folha-miolo">
      ${QUADROS[tipo]?.slogan ? html`<p class="folha-slogan">${QUADROS[tipo].slogan}</p>` : ''}
      ${faltam ? html`<p class="folha-falta">Precisa de ${pessoas(MIN_JOGADORES[tipo])}. Na sala: ${n}.</p>` : ''}
      ${children}
      <h3>Como joga</h3>
      <p class="folha-como">${comoJogar(tipo)}</p>
    </div>
  <//>`;
}

// ------------------------------------------------------------ a fila de rodadas

/** As cartas da partida. Com `aoMover`, a alça da direita arrasta a carta para outro lugar. */
function Fila({ rodadas, n, giro = null, aoTocar, aoMover, vibrar }) {
  const [arrasto, setArrasto] = useState(null); // { de, para, dy }
  const pegada = useRef(null);
  const chaves = chavesDasRodadas(rodadas);
  const dobra = ultimaDobra(rodadas);

  const pegar = (e, i) => {
    const li = e.currentTarget.closest('li');
    const vizinha = li.nextElementSibling ?? li.previousElementSibling;
    if (!vizinha) return;
    const caixa = li.getBoundingClientRect();
    pegada.current = {
      i, y: e.clientY + window.scrollY,
      passo: Math.abs(vizinha.getBoundingClientRect().top - caixa.top),
      escala: caixa.height / li.offsetHeight || 1, // o computador aumenta a tela com zoom
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setArrasto({ de: i, para: i, dy: 0 });
    vibrar(20);
  };
  const arrastar = (e) => {
    const p = pegada.current;
    if (!p) return;
    // perto da borda a página acompanha o dedo
    if (e.clientY > window.innerHeight - 150) window.scrollBy(0, 9);
    else if (e.clientY < 110) window.scrollBy(0, -9);
    const dy = e.clientY + window.scrollY - p.y;
    const para = Math.min(Math.max(p.i + Math.round(dy / p.passo), 0), rodadas.length - 1);
    setArrasto((a) => { if (a && a.para !== para) vibrar(8); return { de: p.i, para, dy: dy / p.escala }; });
  };
  const soltar = (e, vale) => {
    const p = pegada.current;
    pegada.current = null;
    if (p && vale && arrasto && arrasto.para !== p.i) aoMover(p.i, arrasto.para);
    setArrasto(null);
  };
  const deslocar = (i) => {
    if (!arrasto) return '';
    const { de, para, dy } = arrasto;
    if (i === de) return `transform:translateY(${dy}px) scale(1.03);`;
    const passo = pegada.current ? pegada.current.passo / pegada.current.escala : 0;
    if (i > de && i <= para) return `transform:translateY(${-passo}px);`;
    if (i < de && i >= para) return `transform:translateY(${passo}px);`;
    return '';
  };

  return html`<ol class=${`fila ${arrasto ? 'arrastando' : ''}`} aria-busy=${giro != null}>${rodadas.map((r, i) => {
    const girando = giro != null && giro < paraNo(i);
    const mostra = girando ? { tipo: TIPOS[(giro * 7 + i * 5) % TIPOS.length], perguntas: r.perguntas } : r;
    const miolo = html`<${MioloCarta} r=${mostra} num=${i + 1} dobra=${!girando && dobra && i === rodadas.length - 1} faltam=${girando ? 0 : quantosFaltam(r.tipo, n)} />`;
    return html`<li key=${chaves[i]} class=${`carta ${girando ? 'girando' : giro != null ? 'parou' : ''} ${arrasto?.de === i ? 'na-mao' : ''}`} style=${coresQuadro(mostra.tipo) + ';' + deslocar(i)}>
      <button type="button" class="carta-toque" disabled=${girando} onClick=${() => aoTocar(i)}>${miolo}</button>
      ${aoMover && rodadas.length > 1 ? html`<button type="button" class="carta-alca" aria-label=${`Mudar ${nomeDo(r.tipo)} de lugar`}
        onPointerDown=${(e) => pegar(e, i)} onPointerMove=${arrastar} onPointerUp=${(e) => soltar(e, true)} onPointerCancel=${(e) => soltar(e, false)}
        onKeyDown=${(e) => {
          const d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
          if (d && rodadas[i + d]) { e.preventDefault(); aoMover(i, i + d); }
        }}><i></i></button>` : ''}
    </li>`;
  })}</ol>`;
}

// ------------------------------------------------------------ escolher os jogos

/** Todos os jogos, por jeito de jogar. Tocar põe na partida; tocar de novo tira.
 *  Com `trocar` (a posição de uma rodada), tocar troca aquela rodada e fecha. */
function EscolherJogos({ rodadas, n, equipes = false, trocar = null, aoMudar, aoTrocar, aoFechar, vibrar, comoJogar }) {
  const [lista, setLista] = useState(rodadas);
  const [grupo, setGrupo] = useState('todos');
  const [info, setInfo] = useState(null);
  const [cheia, setCheia] = useState(false);
  const max = LIMITES_CONFIG.rodadasMax;
  const trocando = trocar != null;
  const grupos = gruposDeJogos(jogosDoModo(equipes));
  const mudar = (nova) => { setLista(nova); setCheia(false); if (nova.length) aoMudar(nova); };
  const bloqueado = (tipo) => saiSemGente(tipo, n);
  const tocar = (tipo) => {
    if (bloqueado(tipo)) { setInfo(tipo); return; }
    vibrar(15);
    if (trocando) { aoTrocar(tipo); return; }
    if (lista.some((r) => r.tipo === tipo)) mudar(lista.filter((r) => r.tipo !== tipo));
    else if (lista.length >= max) setCheia(true);
    else mudar([...lista, { tipo, perguntas: qtdPadrao(tipo, n) }]);
  };
  const dentro = info && lista.some((r) => r.tipo === info);
  return html`<${Folha} rotulo="Escolher os jogos" classe="folha-jogos" aoFechar=${aoFechar}>
    <header>
      <h2>${trocando ? html`Trocar <em>${nomeDo(rodadas[trocar].tipo)}</em> por…` : 'Escolha os jogos'}</h2>
      <${Fechar} aoFechar=${aoFechar} />
    </header>
    <nav class="filtros" aria-label="Tipo de jogo">${[{ id: 'todos', nome: 'Todos', icone: '🎬' }, ...grupos].map((g) => html`
      <button type="button" class=${grupo === g.id ? 'sel' : ''} aria-pressed=${grupo === g.id} onClick=${() => setGrupo(g.id)}>${g.icone} ${g.nome}</button>`)}</nav>
    <div class="folha-miolo">${grupos.filter((g) => grupo === 'todos' || grupo === g.id).map((g) => html`<section key=${g.id} class="grupo-jogos">
      ${grupo === 'todos' ? html`<h3>${g.nome}</h3>` : ''}
      <div class="baralho">${g.tipos.map((tipo) => {
        const lugares = trocando ? [] : lista.flatMap((r, i) => (r.tipo === tipo ? [i + 1] : []));
        const faltam = quantosFaltam(tipo, n);
        return html`<div key=${tipo} class=${`jogo ${lugares.length ? 'dentro' : ''} ${bloqueado(tipo) ? 'falta-gente' : ''}`} style=${coresQuadro(tipo)}>
          <button type="button" class="jogo-toque" aria-pressed=${lugares.length > 0} onClick=${() => tocar(tipo)}>
            <${IconeQuadro} q=${tipo} /><b>${nomeDo(tipo)}</b>
            ${faltam ? html`<small>${MIN_JOGADORES[tipo]}+ jogadores</small>` : ''}
          </button>
          ${lugares.length ? html`<i class="jogo-lugar" aria-label=${`Rodada ${lugares.join(' e ')}`}>${lugares.join('·')}</i>` : ''}
          <button type="button" class="jogo-info" aria-label=${`Como joga ${nomeDo(tipo)}`} onClick=${() => setInfo(tipo)}><i>?</i></button>
        </div>`;
      })}</div>
    </section>`)}</div>
    ${trocando ? '' : html`<footer>
      <div class="na-partida"><span>${cheia ? `A partida já tem ${max} rodadas. Tire uma para colocar outra.`
        : lista.length ? `${lista.length} de ${max} rodadas` : 'Toque nos jogos para montar a partida'}</span>
        ${lista.length ? html`<button type="button" class="limpar" onClick=${() => mudar([])}>Tirar todas</button>` : ''}</div>
      <div class="na-partida-fichas" aria-hidden="true">${chavesDasRodadas(lista).map((k, i) => html`<span key=${k} style=${coresQuadro(lista[i].tipo)}><${IconeQuadro} q=${lista[i].tipo} /></span>`)}</div>
      <button type="button" class="botao" disabled=${!lista.length} onClick=${aoFechar}>Pronto</button>
    </footer>`}
    ${info ? html`<${FolhaJogo} tipo=${info} comoJogar=${comoJogar} n=${n} faltam=${quantosFaltam(info, n)} aoFechar=${() => setInfo(null)}>
      ${bloqueado(info) ? '' : html`<button type="button" class="botao" onClick=${() => { setInfo(null); tocar(info); }}>
        ${trocando ? 'Trocar por este' : dentro ? 'Tirar da partida' : 'Colocar na partida'}</button>`}
    <//>` : ''}
  <//>`;
}

// ------------------------------------------------------------ ajustes

function Ajustes({ cfg, mandar, aoFechar }) {
  const ligados = cfg.miniGames !== false;
  const todos = Object.keys(TEMAS);
  // "Desmarcar todos" só vale na tela: a partida continua com todos até o primeiro toque em um tema
  const [doZero, setDoZero] = useState(false);
  const temas = (categorias) => { setDoZero(false); mandar({ ...cfg, categorias }); };
  const alternarMini = () => {
    const { miniGames, ...resto } = cfg;
    mandar(ligados ? { ...resto, miniGames: false } : resto);
  };
  return html`<${Folha} rotulo="Ajustes da partida" classe="folha-ajustes" aoFechar=${aoFechar}>
    <header><h2>Ajustes da partida</h2><${Fechar} aoFechar=${aoFechar} /></header>
    <div class="folha-miolo">
      <h3>Tempo para responder</h3>
      <div class="segmentos">${[['curto', 'Curto'], ['normal', 'Normal'], ['longo', 'Longo']].map(([k, nome]) => html`
        <button type="button" class=${cfg.tempo === k ? 'sel' : ''} aria-pressed=${cfg.tempo === k} onClick=${() => mandar({ ...cfg, tempo: k })}>${nome}</button>`)}</div>
      <button type="button" class=${`chave ${ligados ? 'ligada' : ''}`} role="switch" aria-checked=${ligados} onClick=${alternarMini}>
        <span><b>Mini-games</b><small>Surpresas no meio das rodadas e desafios rápidos entre elas</small></span><i></i></button>
      <div class="temas-topo"><h3>Temas das perguntas</h3>
        ${doZero || cfg.categorias.length < todos.length
          ? html`<button type="button" onClick=${() => temas(todos)}>Marcar todos</button>`
          : html`<button type="button" onClick=${() => setDoZero(true)}>Desmarcar todos</button>`}</div>
      ${doZero ? html`<p class="temas-dica" role="status">Toque nos temas que vão entrar.</p>` : ''}
      <div class="temas">${Object.entries(TEMAS).map(([k, nome]) => {
        const marcados = doZero ? [] : cfg.categorias;
        const sel = marcados.includes(k);
        const unico = sel && marcados.length === 1; // sempre sobra pelo menos um tema
        return html`<button type="button" class=${`tema ${sel ? 'sel' : ''}`} aria-pressed=${sel} disabled=${unico}
          onClick=${() => temas(sel ? marcados.filter((c) => c !== k) : [...marcados, k])}>${nome}</button>`;
      })}</div>
    </div>
  <//>`;
}

// ------------------------------------------------------------ o menu

/** Uma rodada aberta por quem dirige: quantidade, trocar, mudar de lugar, repetir e tirar. */
function FolhaRodada({ rodadas, i, n, comoJogar, aoMudar, aoIr, aoTrocar, aoFechar }) {
  const r = rodadas[i];
  const { min, max } = limitesQtd(r.tipo);
  const passo = (d) => aoMudar(rodadas.map((x, k) => (k === i ? { ...x, perguntas: x.perguntas + d } : x)));
  const mover = (d) => { aoMudar(moverRodada(rodadas, i, i + d)); aoIr(i + d); };
  const total = rodadas.length;
  return html`<${FolhaJogo} tipo=${r.tipo} comoJogar=${comoJogar} n=${n} faltam=${quantosFaltam(r.tipo, n)} aoFechar=${aoFechar}>
    ${max > min ? html`<div class="quantos">
      <button type="button" aria-label="Menos" disabled=${r.perguntas <= min} onClick=${() => passo(-1)}>−</button>
      <b aria-live="polite">${rotuloQtd(r)}</b>
      <button type="button" aria-label="Mais" disabled=${r.perguntas >= max} onClick=${() => passo(1)}>+</button>
    </div>` : html`<div class="quantos fixa"><b>${rotuloQtd(r)}</b></div>`}
    <div class="acoes-rodada">
      <button type="button" class="larga" onClick=${aoTrocar}>🔁 Trocar por outro jogo</button>
      <button type="button" disabled=${i === 0} onClick=${() => mover(-1)}>↑ Subir</button>
      <button type="button" disabled=${i === total - 1} onClick=${() => mover(1)}>↓ Descer</button>
      <button type="button" disabled=${total >= LIMITES_CONFIG.rodadasMax} onClick=${() => { aoMudar([...rodadas.slice(0, i + 1), { ...r }, ...rodadas.slice(i + 1)]); aoFechar(); }}>Repetir</button>
      <button type="button" class="tirar" disabled=${total <= LIMITES_CONFIG.rodadasMin} onClick=${() => { aoFechar(); aoMudar(rodadas.filter((_, k) => k !== i)); }}>Tirar</button>
    </div>
  <//>`;
}

const MODOS = [
  { equipes: false, icone: '🙋', nome: 'Individual', texto: 'Cada um soma os próprios pontos.' },
  { equipes: true, icone: '👥', nome: 'Equipes', texto: 'Duas equipes sorteadas. Quem acerta soma para a equipe toda.' },
];

/** O modo da partida: os pontos são de cada um ou da equipe. */
function Modos({ cfg, presentes, aoMudar }) {
  const modo = MODOS[cfg.equipes ? 1 : 0];
  const aviso = cfg.equipes ? avisoEquipes(presentes) : null;
  return html`<div class="modos">
    <div class="modos-botoes" role="group" aria-label="Modo da partida">${MODOS.map((m) => html`
      <button type="button" class=${m === modo ? 'sel' : ''} aria-pressed=${m === modo} onClick=${() => { if (m !== modo) aoMudar(m.equipes); }}>
        <span aria-hidden="true">${m.icone}</span> ${m.nome}</button>`)}</div>
    <p>${modo.texto}</p>
    ${aviso ? html`<p class="falta-na-sala" role="status">${aviso}</p>` : ''}
  </div>`;
}

/** Quem dirige monta a partida: tamanho sorteado ou jogo por jogo. */
export function MenuPartida({ cfg: daTv, n = 99, presentes = n, enviar, vibrar, comoJogar }) {
  const [cfg, mandar] = useConfigNaHora(daTv, enviar);
  const [folha, setFolha] = useState(null); // 'jogos' | 'ajustes' | { rodada } | { trocar }
  const [giro, setGiro] = useState(null);
  const { rodadas } = cfg;
  const pronta = PACOTES[cfg.pacote];
  const fechar = () => setFolha(null);
  // mexeu nas rodadas: a partida passa a ser do jeito de quem dirige
  const montar = (novas) => mandar({ ...cfg, rodadas: novas, pacote: 'personalizado' });
  const sortear = (pacote) => {
    mandar(comModo({ ...cfg, pacote, rodadas: configDoPacote(pacote).rodadas }, cfg.equipes));
    vibrar(30);
    if (!semMovimento()) setGiro(0);
  };
  useEffect(() => {
    if (giro == null) return undefined;
    if (giro > paraNo(rodadas.length - 1) + 4) { setGiro(null); return undefined; }
    if (rodadas.some((_, i) => paraNo(i) === giro)) vibrar(10);
    const t = setTimeout(() => setGiro(giro + 1), PASSO_GIRO);
    return () => clearTimeout(t);
  }, [giro]);

  const faltando = rodadas.filter((r) => (pronta ? quantosFaltam(r.tipo, n) > 0 : saiSemGente(r.tipo, n)));
  const aberta = folha?.rodada != null && rodadas[folha.rodada] ? folha.rodada : null;
  return html`<div class="config menu-partida">
    <h2>Monte a partida</h2>
    <${Modos} cfg=${cfg} presentes=${presentes} aoMudar=${(equipes) => { vibrar(20); mandar(comModo(cfg, equipes)); }} />
    <div class="tamanhos" role="group" aria-label="Tamanho da partida">${Object.entries(PACOTES).map(([k, p]) => html`
      <button type="button" class=${cfg.pacote === k ? 'sel' : ''} aria-pressed=${cfg.pacote === k} onClick=${() => sortear(k)}>
        <span class="pilha" aria-hidden="true">${Array.from({ length: p.qtdRodadas }, () => html`<i></i>`)}</span>
        <b>${p.nome}</b><small>~${p.minutos} min</small></button>`)}
      <button type="button" class=${`personalizar ${pronta ? '' : 'sel'}`} aria-pressed=${!pronta} onClick=${() => setFolha('jogos')}>
        <span class="leque" aria-hidden="true">${LEQUE.map((q, i) => html`<i style=${`${coresQuadro(q)};--g:${(i - 1.5) * 9}deg;--y:${Math.abs(i - 1.5) * 1.5}px`}><${IconeQuadro} q=${q} /></i>`)}</span>
        <b>Personalizar</b><small>${pronta ? 'escolha jogo por jogo' : `${rodadas.length} ${rodadas.length === 1 ? 'rodada' : 'rodadas'} · toque para escolher`}</small></button>
    </div>
    <div class="fila-topo"><h3>Rodadas</h3>
      ${pronta ? html`<button type="button" class="sortear" disabled=${giro != null} onClick=${() => sortear(cfg.pacote)}><span class=${giro != null ? 'rolando' : ''}>🎲</span> Sortear outras</button>` : ''}</div>
    <${Fila} rodadas=${rodadas} n=${n} giro=${giro} vibrar=${vibrar}
      aoTocar=${(i) => setFolha({ rodada: i })} aoMover=${(de, para) => { vibrar(20); montar(moverRodada(rodadas, de, para)); }} />
    ${faltando.length && giro == null ? html`<p class="falta-na-sala">${faltando.length === 1 ? html`<b>${nomeDo(faltando[0].tipo)}</b> precisa de ${pessoas(MIN_JOGADORES[faltando[0].tipo])}.` : `${faltando.length} rodadas precisam de mais gente na sala.`}
      ${' '}Se ninguém mais entrar, ${pronta ? (faltando.length === 1 ? 'outra rodada entra no lugar.' : 'outras entram no lugar.') : (faltando.length === 1 ? 'essa rodada fica de fora.' : 'elas ficam de fora.')}</p>` : ''}
    ${rodadas.length < LIMITES_CONFIG.rodadasMax ? html`<button type="button" class="mais-rodada" onClick=${() => setFolha('jogos')}><i>+</i> Colocar outro jogo</button>` : ''}
    <button type="button" class="abre-ajustes" onClick=${() => setFolha('ajustes')}><span><b>Ajustes</b><small>${resumoAjustes(cfg)}</small></span><i>›</i></button>
    ${folha === 'jogos' ? html`<${EscolherJogos} rodadas=${rodadas} n=${n} equipes=${cfg.equipes} aoMudar=${montar} aoFechar=${fechar} vibrar=${vibrar} comoJogar=${comoJogar} />` : ''}
    ${folha?.trocar != null ? html`<${EscolherJogos} rodadas=${rodadas} n=${n} equipes=${cfg.equipes} trocar=${folha.trocar} aoFechar=${fechar} vibrar=${vibrar} comoJogar=${comoJogar}
      aoTrocar=${(tipo) => { montar(rodadas.map((r, k) => (k === folha.trocar ? { tipo, perguntas: qtdPadrao(tipo, n) } : r))); fechar(); }} />` : ''}
    ${folha === 'ajustes' ? html`<${Ajustes} cfg=${cfg} mandar=${(nova) => { vibrar(10); mandar(nova); }} aoFechar=${fechar} />` : ''}
    ${aberta != null ? html`<${FolhaRodada} rodadas=${rodadas} i=${aberta} n=${n} comoJogar=${comoJogar} aoFechar=${fechar}
      aoMudar=${(novas) => { vibrar(10); montar(novas); }} aoIr=${(i) => setFolha({ rodada: i })} aoTrocar=${() => setFolha({ trocar: aberta })} />` : ''}
  </div>`;
}

/** Na sala de espera, a partida escolhida por quem dirige (tocar numa carta mostra como joga). */
export function PartidaEscolhida({ cfg, n = 99, presentes = n, vibrar, comoJogar }) {
  const [aberta, setAberta] = useState(null);
  if (!cfg?.rodadas?.length) return null;
  const pac = PACOTES[cfg.pacote];
  const r = aberta == null ? null : cfg.rodadas[aberta];
  return html`<div class="partida-escolhida menu-partida">
    <div class="fila-topo"><h3>${pac ? `Partida ${pac.nome} · ~${pac.minutos} min` : 'Partida personalizada'}</h3></div>
    ${cfg.equipes ? html`<p class="modo-escolhido"><b>👥 Equipes</b> ${avisoEquipes(presentes) ?? MODOS[1].texto}</p>` : ''}
    <p class="fila-dica">Toque num jogo para ver como joga.</p>
    <${Fila} rodadas=${cfg.rodadas} n=${n} vibrar=${vibrar} aoTocar=${setAberta} />
    ${r ? html`<${FolhaJogo} tipo=${r.tipo} comoJogar=${comoJogar} n=${n} aoFechar=${() => setAberta(null)}>
      <div class="quantos fixa"><b>${rotuloQtd(r)}</b></div><//>` : ''}
  </div>`;
}
