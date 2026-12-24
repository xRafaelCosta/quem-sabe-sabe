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

const SINAL = { acertou: '✔', errou: '✖', minha: '✎', nada: '–', aliado: '🤝' };
const ROTULO = { acertou: 'acertou', errou: 'errou', minha: 'era a sua', nada: 'não votou', aliado: 'de um aliado' };

/** Quem Escreveu?: como fui em cada resposta da pergunta. */
function Historico({ lista }) {
  if (!lista || lista.length < 2) return null;
  const certas = lista.filter((x) => x === 'acertou').length;
  const valiam = lista.filter((x) => x !== 'minha' && x !== 'aliado').length;
  if (!valiam) return null;
  return html`<div class="eng-hist"><small>Nesta pergunta você acertou <b>${certas} de ${valiam}</b></small>
    <div>${lista.map((x, i) => html`<i class=${x} key=${i} title=${`Resposta ${i + 1}: ${ROTULO[x]}`}>${SINAL[x]}</i>`)}</div></div>`;
}

export function ResultadoQE({ v, r, pergunta, resposta, lados = null }) {
  const doAliado = Boolean(lados?.souDaEquipeDele) && !r.souAutor; // modo Equipes: quem votou foi a rival
  // TV aberta numa versão antiga não manda em quem votei nem os nomes de quem caiu
  const enganados = Array.isArray(r.enganados) ? r.enganados : [];
  const acertaram = Array.isArray(r.acertaram) ? r.acertaram : [];
  const cheia = Math.max(enganados.length, acertaram.length) > 4;
  const titulo = r.souAutor
    ? (r.enganei ? `Você enganou ${r.enganei === 1 ? '1 pessoa' : `${r.enganei} pessoas`}!` : enganados.length + acertaram.length ? (lados ? 'A rival te descobriu!' : 'Todo mundo te descobriu!') : 'Ninguém votou na sua')
    : doAliado ? (enganados.length ? 'Seu aliado enganou a rival!' : acertaram.length ? 'A rival descobriu!' : 'Ninguém votou nessa')
    : r.acertei ? '✔ Acertou!' : r.votei ? '✖ Errou!' : 'Você não votou';
  const voto = r.meuVoto ? html`<p>Seu voto: <b>${r.meuVoto.nome}</b> ${r.acertei ? '✔' : '✖'}</p>` : '';
  return html`<div class="eng">
    <${Veredito} v=${v} bom=${r.souAutor ? r.enganei > 0 : doAliado ? enganados.length > 0 : r.acertei} neutro=${doAliado ? !enganados.length : !r.souAutor && !r.votei} titulo=${titulo} pts=${v.secreto ? 0 : r.pontos}>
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

/**
 * Impostor: a mesma lista de suspeitos da TV, com as palavras e quem votou em cada um. Antes da
 * revelação (`revelado` falso) nada diz quem era; depois, a linha do impostor acende.
 */
export function SuspeitosCel({ r, voltas = [] }) {
  // TV aberta numa versão antiga não manda quem votou em quem
  if (!r.votos?.some((s) => Array.isArray(s.eleitores))) return null;
  const era = r.revelado ? r.impostor.i : -1;
  const linhas = r.votos.map((s, i) => ({ ...s, i })).sort((a, b) => b.n - a.n);
  const mostra = linhas.filter((s) => s.eleitores.length || s.i === era);
  // lista comprida: o impostor vai para o topo, para não ficar escondido embaixo
  if (mostra.length > 6) mostra.sort((a, b) => (b.i === era) - (a.i === era));
  const resto = linhas.filter((s) => !mostra.includes(s) && !s.aliado); // `aliado`: em equipes, não podia receber voto
  return html`<div class=${`sus-cel ${mostra.length > 6 ? 'duas' : mostra.length > 4 ? 'justa' : ''} ${mostra.length > 10 ? 'lotada' : ''} ${r.revelado ? 'revelado' : ''}`}>
    ${mostra.map((s) => html`<div class=${`sus-cj ${s.i === era ? 'era' : ''} ${s.eu ? 'eu' : ''}`} key=${s.i}>
      <${Avatar} id=${s.personagem} tamanho="42px" humor=${s.i === era ? (r.descoberto ? 'errou' : 'acertou') : null} />
      <span class="sus-cn"><b class=${!s.eu && s.nome.length > 9 ? 'longo' : ''}>${s.eu ? 'Você' : s.nome}</b>${s.i === era ? html`<i>impostor</i>` : ''}
        <small class="sus-cp">${voltas.map((x) => (x[s.i]?.texto ?? '—').replaceAll(' ', '\u00a0').replaceAll('-', '\u2011')).join('\u00a0· ')}</small></span>
      ${s.eleitores.length ? html`<span class=${`sus-cv ${s.eleitores.length > 4 ? 'muitos' : s.eleitores.length > 2 ? 'varios' : ''}`}>${s.eleitores.map((e, k) => html`<span class=${`${e.eu ? 'eu' : ''} ${e.nome === r.impostor?.nome ? 'neutro' : ''}`} key=${k}><${Avatar} id=${e.personagem} tamanho="34px" /><b>${e.eu ? 'Você' : e.nome}</b></span>`)}</span>`
      : html`<em>ninguém votou aqui!</em>`}
    </div>`)}
    ${resto.length ? html`<p>Sem nenhum voto: ${resto.length > 6 ? `${resto.length} pessoas` : resto.map((s) => (s.eu ? 'você' : s.nome)).join(', ')}</p>` : ''}
  </div>`;
}

/** Impostor: se eu descobri, quem era, a palavra e quem votou em quem. */
export function ResultadoImpostor({ v, r, voltas, lados = null }) {
  const doAliado = Boolean(lados?.souDaEquipeDele) && !r.souImpostor; // modo Equipes: quem votou foi a rival
  const enganados = Array.isArray(r.enganados) ? r.enganados : [];
  const titulo = r.souImpostor ? (r.descoberto ? 'Você foi pego!' : 'Você escapou!')
    : doAliado ? (r.descoberto ? 'Pegaram o seu aliado!' : 'Seu aliado escapou!')
    : r.acertei ? 'Você descobriu o impostor!' : r.meuVoto ? 'Errou o voto!' : 'Você não votou';
  const enganei = enganados.length > 3 ? `${enganados.length} pessoas` : enganados.map((j) => j.nome).join(enganados.length === 2 ? ' e ' : ', ');
  return html`<div class="eng eng-imp">
    <${Veredito} v=${v} bom=${r.souImpostor || doAliado ? !r.descoberto : r.acertei} neutro=${!r.souImpostor && !doAliado && !r.acertei && !r.meuVoto} titulo=${titulo} pts=${v.secreto ? 0 : r.pontos}>
      ${r.meuVoto && !r.souImpostor ? html`<p>Seu voto: <b>${r.meuVoto.nome}</b> ${r.acertei ? '✔' : '✖'}</p>` : ''}
      ${r.souImpostor ? html`<p>${enganados.length ? html`Você enganou <b>${enganei}</b>` : 'Ninguém foi enganado'}</p>` : ''}
    <//>
    <div class="eng-carta impostor">
      <div class="eng-autor"><${Avatar} id=${r.impostor.personagem} tamanho="54px" figura humor=${r.descoberto ? 'errou' : 'acertou'} />
        <span>O impostor era<b class=${!r.souImpostor && r.impostor.nome.length > 9 ? 'longa' : ''}>${r.souImpostor ? 'você!' : r.impostor.nome}</b><small>${lados ? (r.descoberto ? 'A equipe rival pegou' : 'Escapou da rival') : r.descoberto ? 'A turma pegou' : 'Escapou da turma'}</small></span></div>
      <div class="eng-palavra">A palavra era<b class=${r.palavra.length > 9 ? 'longa' : ''}>${r.palavra}</b><small>${r.tema}</small></div>
    </div>
    ${v.longe ? html`<${SuspeitosCel} r=${r} voltas=${voltas} />` : ''}
  </div>`;
}
