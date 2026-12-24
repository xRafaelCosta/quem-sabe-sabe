// A revelação no celular, como no palco da TV: o meu resultado em cima, a pergunta com a
// resposta certa acesa, quem marcou o quê e os personagens reagindo. Cabe numa tela, sem rolar.
import { html, useState } from '../../vendor/preact-htm.js';
import { Avatar, CORES_RESPOSTA, LETRAS, CORES_9, LETRAS_9, pontos } from '../comum/visual.js';
import { QuadroDesenho } from '../tv/quadro-desenho.js';
import { Rostos } from './palco.js';

/** Rostinhos de quem marcou uma opção; sala cheia vira "+3". */
function Quem({ lugares, todos, max = 6 }) {
  if (!lugares?.length) return null;
  const mostra = lugares.length > max ? lugares.slice(0, max - 1) : lugares;
  return html`<span class="rev-quem">${mostra.map((k) => html`<span class=${todos[k]?.eu ? 'eu' : ''} key=${k}><${Avatar} id=${todos[k]?.personagem} tamanho="28px" /></span>`)}
    ${lugares.length > mostra.length ? html`<b>+${lugares.length - mostra.length}</b>` : ''}</span>`;
}

/** As alternativas no mesmo lugar e na mesma cor: a certa acende, as outras apagam. */
function Opcoes({ q, todos, duas }) {
  const temCerta = q.itens.some((x) => x.certa);
  return html`<ol class=${`rev-opcoes ${duas ? 'duas' : ''}`}>${q.itens.map((x, i) => html`
    <li class=${`${x.certa ? 'certa' : temCerta ? 'apagada' : ''} ${x.minha ? 'minha' : ''}`} style=${`--cor:${CORES_RESPOSTA[i]}`} key=${i}>
      <b class="rev-letra">${x.certa ? '✔' : x.minha && temCerta ? '✖' : LETRAS[i]}</b><span class="rev-txt">${x.texto}</span>
      <${Quem} lugares=${x.quem} todos=${todos} max=${duas ? 4 : 5} />${q.contar ? html`<b class="rev-conta">${x.quem.length}</b>` : ''}</li>`)}</ol>`;
}

/** V ou F e Antes ou Depois: as duas cartas lado a lado. */
function Duas({ q, todos }) {
  return html`<div class=${`rev-duas ${q.tipo}`}>${q.itens.map((x, i) => html`
    <div class=${`rev-carta c${i} ${x.certa ? 'certa' : 'apagada'} ${x.minha ? 'minha' : ''}`} key=${i}>
      ${x.detalhe ? html`<small>${x.certa ? '1º · ' : ''}${x.detalhe}</small>` : ''}
      <b>${x.certa ? '✔ ' : x.minha ? '✖ ' : ''}${x.texto}</b>
      <${Quem} lugares=${x.quem} todos=${todos} max=${8} /></div>`)}</div>`;
}

/** Ordenar: a ordem certa e em que lugar você pôs cada item. */
function Ordem({ q }) {
  return html`<ol class="rev-ordem">${q.itens.map((x, i) => html`
    <li class=${x.minha == null ? '' : x.minha === i + 1 ? 'ok' : 'fora'} key=${i}><b>${i + 1}º</b><span class="rev-txt">${x.texto}${x.detalhe ? html` <small>${x.detalhe}</small>` : ''}</span>
      ${x.minha == null ? '' : html`<em>${x.minha === i + 1 ? '✔' : `você: ${x.minha}º`}</em>`}</li>`)}</ol>`;
}

/** Quem é Mais Provável?: os mais votados e quem votou em cada um. */
function Votos({ q, todos }) {
  const max = Math.max(1, ...q.itens.map((x) => x.quem.length));
  const mostra = q.itens.slice(0, 5);
  const resto = q.itens.length - mostra.length;
  return html`<ol class="rev-votos">${mostra.map((x, i) => html`
    <li class=${`${x.certa ? 'certa' : ''} ${x.minha ? 'minha' : ''}`} key=${i} style=${`--p:${x.quem.length / max}`}>
      <${Avatar} id=${x.personagem} tamanho="38px" /><span class="rev-txt">${x.eu ? 'Você' : x.texto}</span>
      <${Quem} lugares=${x.quem} todos=${todos} max=${5} /><b class="rev-conta">${x.quem.length}</b></li>`)}
    ${resto > 0 ? html`<li class="rev-resto">e mais ${resto} ${resto === 1 ? 'pessoa votada' : 'pessoas votadas'}</li>` : ''}</ol>`;
}

/** Pensou Igual: os grupos que escreveram a mesma coisa; quem ficou sozinho vai embaixo. */
function Grupos({ q, todos }) {
  const grupos = q.itens.filter((x) => x.quem.length > 1);
  const sos = q.itens.filter((x) => x.quem.length === 1);
  return html`<div class="rev-grupos">
    ${grupos.map((x, i) => html`<div class=${`rev-grupo ${i === 0 ? 'certa' : ''} ${x.minha ? 'minha' : ''}`} key=${i}>
      <b class="rev-conta">${x.quem.length}</b><span class="rev-txt">${x.texto}</span><${Quem} lugares=${x.quem} todos=${todos} max=${6} /></div>`)}
    ${sos.length ? html`<p class="rev-sos"><small>Sozinhos:</small>${sos.map((x, i) => html`
      <span class=${x.minha ? 'minha' : ''} key=${i}><${Avatar} id=${todos[x.quem[0]]?.personagem} tamanho="22px" />${x.texto}</span>`)}</p>` : ''}
  </div>`;
}

/** Lorota: a verdadeira, quem inventou cada mentira e, com nome, quem caiu nela. */
function Lorotas({ q, todos }) {
  // sala cheia: as mentiras em que ninguém caiu viram uma linha só
  const cheia = q.itens.length > 5;
  const some = (x) => cheia && !x.certa && !x.quem.length && !x.autores.some((a) => a.eu);
  const nomes = (l) => l.map((k) => (todos[k]?.eu ? 'você' : todos[k]?.nome)).join(', ');
  const autoria = (x) => {
    if (x.casa) return 'lorota da casa';
    if (x.autores.some((a) => a.eu)) return x.autores.length > 1 ? `sua lorota (e de ${x.autores.filter((a) => !a.eu).map((a) => a.nome).join(', ')})` : 'sua lorota';
    return `lorota de ${x.autores.map((a) => a.nome).join(' e ')}`;
  };
  const quemFoi = (x) => {
    const n = x.quem.length;
    if (!n) return x.certa ? 'ninguém achou' : 'ninguém caiu';
    return `${x.certa ? (n > 1 ? 'acharam' : 'achou') : n > 1 ? 'caíram' : 'caiu'}: ${nomes(x.quem)}`;
  };
  const fora = q.itens.filter(some);
  return html`<ol class=${`rev-lorotas ${q.itens.length > 5 ? 'cheia' : ''}`}>
    ${q.itens.map((x, i) => (some(x) ? '' : html`<li class=${`${x.certa ? 'certa' : x.quem.length ? 'colou' : 'apagada'} ${x.minha ? 'minha' : ''}`} style=${`--cor:${CORES_9[i]}`} key=${i}>
      <b class="rev-letra">${x.certa ? '✔' : LETRAS_9[i]}</b>
      <div class="rev-lor-meio"><span class="rev-txt">${x.texto}</span>
        <small><b>${x.certa ? 'A verdadeira!' : autoria(x)}</b> · ${quemFoi(x)}</small></div>
      ${cheia ? '' : html`<${Quem} lugares=${x.quem} todos=${todos} max=${4} />`}</li>`))}
    ${fora.length ? html`<li class="rev-resto">Ninguém caiu nas lorotas de ${fora.map((x) => (x.casa ? 'casa' : x.autores.map((a) => a.nome).join(' e '))).join(', ')}</li>` : ''}
  </ol>`;
}

/** O que cada um respondeu, quando não há opções para mostrar (números, palpites, pinos). */
function Palpites({ todos }) {
  if (!todos || todos.length < 2) return null;
  const ordem = todos.slice().sort((a, b) => (b.pontos ?? 0) - (a.pontos ?? 0) || Number(b.acertou) - Number(a.acertou) || Number(Boolean(b.valor)) - Number(Boolean(a.valor)));
  return html`<ul class=${`rev-palpites ${todos.length > 8 ? 'cheia' : ''}`}>${ordem.map((j, k) => html`
    <li class=${`${j.acertou || j.pontos > 0 ? 'ok' : j.valor ? 'erro' : 'nada'} ${j.eu ? 'eu' : ''}`} key=${k}>
      <${Avatar} id=${j.personagem} tamanho="30px" />
      <span class="rev-txt"><small>${j.eu ? 'Você' : j.nome}</small><b>${j.valor || 'não respondeu'}</b></span>
      ${j.pontos ? html`<em>${j.pontos > 0 ? '+' : '−'}${pontos(Math.abs(j.pontos))}</em>` : html`<em class="zero">${j.acertou ? '✔' : j.valor ? '✖' : '–'}</em>`}</li>`)}</ul>`;
}

function Quadro({ v, r, mapa }) {
  const q = r.quadro;
  const todos = r.todos ?? [];
  const foto = r.cena || v.pergunta?.foto;
  switch (q.tipo) {
    case 'opcoes': return html`<${Opcoes} q=${q} todos=${todos} duas=${Boolean(foto)} />`;
    case 'vf': case 'cartas': return html`<${Duas} q=${q} todos=${todos} />`;
    case 'ordem': return html`<${Ordem} q=${q} />`;
    case 'votos': return html`<${Votos} q=${q} todos=${todos} />`;
    case 'grupos': return html`<${Grupos} q=${q} todos=${todos} />`;
    case 'lorota': return html`<${Lorotas} q=${q} todos=${todos} />`;
    case 'mapa': return html`${mapa}<${Palpites} todos=${todos} />`;
    case 'emoji': return html`<div class="rev-resposta"><span class="rev-emojis">${q.emojis}</span><b>${q.resposta}</b></div><${Palpites} todos=${todos} />`;
    case 'desenho': return html`${v.pergunta?.tracos ? html`<div class="rev-desenho"><${QuadroDesenho} key=${v.pergunta.n} tracos=${v.pergunta.tracos} geracao=${v.pergunta.geracao} /></div>` : ''}
      <div class="rev-resposta"><small>A palavra era</small><b>${q.resposta}</b></div><${Palpites} todos=${todos} />`;
    default: return html`<div class="rev-resposta"><small>Resposta certa</small><b>${q.resposta}</b></div><${Palpites} todos=${todos} />`;
  }
}

/** Estes quadros já trazem a resposta de cada um: dispensam a fileira de personagens embaixo. */
export const COM_PALPITES = ['resposta', 'emoji', 'mapa', 'desenho'];

/** Curiosidade depois da resposta: duas linhas; tocar mostra o resto. */
function Extra({ texto }) {
  const [aberto, setAberto] = useState(false);
  return html`<p class=${`rev-extra ${aberto ? 'aberto' : ''}`} onClick=${() => setAberto(!aberto)}>💡 ${texto}</p>`;
}

/**
 * `ver`: o que app.js já decidiu sobre o meu resultado
 * { classe: 'acertou' | 'errou' | 'nao', titulo, linha, feliz, assistiu, selos: [texto] }.
 */
export function Revelacao({ v, ver, confete = null, mapa = null, imagem = null }) {
  const r = v.resultado;
  const q = r.quadro;
  const lo = r.lorota;
  const pergunta = q.tipo === 'lorota' ? html`O que significa <b>${v.pergunta?.palavra}?</b>` : v.pergunta?.tipo === 'pensou' ? html`O que a maioria escreveu? <b>${v.pergunta.texto}</b>` : v.pergunta?.tipo === 'local' ? html`${v.pergunta.lugar} fica em <b>${r.certo}</b>` : v.pergunta?.foto ? null : v.pergunta?.texto;
  return html`<section class=${`rev q-${q.tipo} ${ver.classe}`} key=${v.pergunta?.n}>
    ${confete}
    <div class="rev-veredito">
      ${v.eu?.personagem ? html`<${Avatar} id=${v.eu.personagem} tamanho="64px" figura humor=${ver.assistiu ? null : ver.feliz ? 'acertou' : 'errou'} />` : ''}
      <div class="rev-ver-txt"><b class=${`rev-titulo ${ver.titulo.length > 16 ? 'longo' : ''}`}>${ver.titulo}</b>
        ${ver.linha ? html`<p>${ver.linha}</p>` : ''}
        ${ver.selos.length ? html`<div class="rev-selos">${ver.selos.map((s) => html`<span key=${s}>${s}</span>`)}</div>` : ''}</div>
      ${r.pontos && !v.secreto ? html`<b class=${`rev-pontos ${r.pontos < 0 ? 'perda' : ''}`}>${r.pontos > 0 ? '+' : '−'}${pontos(Math.abs(r.pontos))}</b>` : ''}
    </div>
    ${lo?.enganados?.length ? html`<div class=${`rev-enganei ${lo.enganados.length > 3 ? 'muitos' : ''}`}><b>🤥 Você enganou ${lo.enganados.length === 1 ? '1 pessoa' : `${lo.enganados.length} pessoas`}!</b><${Rostos} gente=${lo.enganados} max=${6} tamanho="40px" /></div>` : ''}
    ${pergunta ? html`<p class="rev-pergunta">${pergunta}</p>` : ''}
    ${imagem}
    <${Quadro} v=${v} r=${r} mapa=${mapa} />
    ${r.extra && q.tipo !== 'emoji' && q.tipo !== 'cartas' ? html`<${Extra} texto=${r.extra} />` : ''}
  </section>`;
}
