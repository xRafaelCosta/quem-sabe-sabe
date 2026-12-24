// Jogos de enganar (Quem Escreveu? e Impostor) no celular: na revelação, dizer com todas as
// letras se acertou, em quem a pessoa votou e quem caiu em quem.
import { html } from '../../vendor/preact-htm.js';
import { Avatar, pontos } from '../comum/visual.js';
import { Rostos } from './palco.js';

/** A faixa grande de cima: verde (deu certo) ou vermelha (não deu), com o meu personagem. */
function Veredito({ v, bom, neutro = false, titulo, children, pts }) {
  return html`<div class=${`eng-ver ${neutro ? 'nao' : bom ? 'acertou' : 'errou'}`}>
    ${v.eu?.personagem ? html`<${Avatar} id=${v.eu.personagem} tamanho="68px" figura humor=${neutro ? null : bom ? 'acertou' : 'errou'} />` : ''}
    <div class="eng-txt"><b class=${`eng-titulo ${titulo.length > 16 ? 'longo' : ''}`}>${titulo}</b>${children}</div>
    ${pts ? html`<b class="rev-pontos">+${pontos(pts)}</b>` : ''}
  </div>`;
}

/** "Caíram (3)" com os rostos e os nomes. */
function Grupo({ tipo, titulo, gente, vazio, cheia }) {
  if (!gente.length && !vazio) return null;
  return html`<div class=${`eng-grupo ${tipo}`}><b>${titulo}${gente.length ? ` (${gente.length})` : ''}</b>
    ${gente.length ? html`<${Rostos} gente=${gente} max=${cheia ? 12 : 8} tamanho="42px" />` : html`<small>${vazio}</small>`}</div>`;
}

const SINAL = { acertou: '✔', errou: '✖', minha: '✎', nada: '–' };
const ROTULO = { acertou: 'acertou', errou: 'errou', minha: 'era a sua', nada: 'não votou' };

/** Quem Escreveu?: como fui em cada resposta da pergunta. */
function Historico({ lista }) {
  if (!lista || lista.length < 2) return null;
  const certas = lista.filter((x) => x === 'acertou').length;
  const valiam = lista.filter((x) => x !== 'minha').length;
  return html`<div class="eng-hist"><small>Nesta pergunta você acertou <b>${certas} de ${valiam}</b></small>
    <div>${lista.map((x, i) => html`<i class=${x} key=${i} title=${`Resposta ${i + 1}: ${ROTULO[x]}`}>${SINAL[x]}</i>`)}</div></div>`;
}

export function ResultadoQE({ v, r, pergunta, resposta }) {
  // TV aberta numa versão antiga não manda em quem votei nem os nomes de quem caiu
  const enganados = Array.isArray(r.enganados) ? r.enganados : [];
  const acertaram = Array.isArray(r.acertaram) ? r.acertaram : [];
  const cheia = Math.max(enganados.length, acertaram.length) > 4;
  const titulo = r.souAutor
    ? (r.enganei ? `Você enganou ${r.enganei === 1 ? '1 pessoa' : `${r.enganei} pessoas`}!` : enganados.length + acertaram.length ? 'Todo mundo te descobriu!' : 'Ninguém votou na sua')
    : r.acertei ? '✔ Acertou!' : r.votei ? '✖ Errou!' : 'Você não votou';
  const voto = r.meuVoto ? html`<p>Seu voto: <b>${r.meuVoto.nome}</b> ${r.acertei ? '✔' : '✖'}</p>` : '';
  return html`<div class="eng">
    <${Veredito} v=${v} bom=${r.souAutor ? r.enganei > 0 : r.acertei} neutro=${!r.souAutor && !r.votei} titulo=${titulo} pts=${v.secreto ? 0 : r.pontos}>
      ${r.souAutor ? html`<p>Esta resposta era sua</p>` : voto}
    <//>
    <div class="eng-carta"><small>${pergunta}</small><q>${resposta.texto}</q>
      <div class="eng-autor"><${Avatar} id=${r.autor.personagem} tamanho="46px" /><span>Quem escreveu:<b>${r.souAutor ? 'você!' : r.autor.nome}</b></span></div></div>
    <div class=${`eng-grupos ${cheia ? 'cheia' : ''}`}>
      <${Grupo} cheia=${cheia} tipo="caiu" titulo=${r.souAutor ? 'Caíram na sua' : 'Erraram'} gente=${enganados} vazio=${r.souAutor ? 'Ninguém caiu' : 'Ninguém errou'} />
      <${Grupo} cheia=${cheia} tipo="viu" titulo=${r.souAutor ? 'Te descobriram' : 'Acertaram'} gente=${acertaram} vazio=${r.souAutor ? 'Ninguém descobriu' : 'Ninguém acertou'} />
    </div>
    <${Historico} lista=${r.historico} />
  </div>`;
}

export function ResultadoImpostor({ v, r }) {
  const enganados = Array.isArray(r.enganados) ? r.enganados : [];
  const acertaram = Array.isArray(r.acertaram) ? r.acertaram : [];
  const cheia = Math.max(enganados.length, acertaram.length) > 4;
  const titulo = r.souImpostor ? (r.descoberto ? 'Você foi pego!' : 'Você escapou!')
    : r.acertei ? 'Você descobriu o impostor!' : r.meuVoto ? 'Errou o voto!' : 'Você não votou';
  return html`<div class="eng">
    <${Veredito} v=${v} bom=${r.souImpostor ? !r.descoberto : r.acertei} neutro=${!r.souImpostor && !r.acertei && !r.meuVoto} titulo=${titulo} pts=${v.secreto ? 0 : r.pontos}>
      ${r.meuVoto && !r.souImpostor ? html`<p>Seu voto: <b>${r.meuVoto.nome}</b> ${r.acertei ? '✔' : '✖'}</p>` : ''}
      ${r.souImpostor && r.descoberto ? html`<p>Pegou, perdeu: o impostor não ganha nada</p>` : ''}
    <//>
    <div class="eng-carta impostor">
      <div class="eng-autor"><${Avatar} id=${r.impostor.personagem} tamanho="64px" figura humor=${r.descoberto ? 'errou' : 'acertou'} />
        <span>O impostor era<b>${r.souImpostor ? 'você!' : r.impostor.nome}</b><small>${r.descoberto ? 'A turma pegou' : 'Escapou da turma'}</small></span></div>
      <p>A palavra era <b>${r.palavra}</b> <small>(${r.tema})</small></p>
    </div>
    <div class=${`eng-grupos ${cheia ? 'cheia' : ''}`}>
      <${Grupo} cheia=${cheia} tipo="caiu" titulo=${r.souImpostor ? 'Você enganou' : 'O impostor enganou'} gente=${enganados} vazio="Ninguém foi enganado" />
      <${Grupo} cheia=${cheia} tipo="viu" titulo=${r.souImpostor ? 'Te descobriram' : 'Descobriram'} gente=${acertaram} vazio="Ninguém descobriu" />
    </div>
  </div>`;
}
