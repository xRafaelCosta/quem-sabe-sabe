// Modo Equipes no celular: o sorteio, o líder escrevendo o nome, o confronto, o placar das duas
// equipes e o pódio, com a mesma cara da TV.
import { html, useState, useEffect } from '../../vendor/preact-htm.js';
import { Avatar, pontos, pontosComSinal } from '../comum/visual.js';
import { LogoQuadro } from '../comum/quadros.js';
import { TAMANHO_NOME_EQUIPE, limparNomeEquipe } from '../core/equipes.js';

/** Um dos dois nomes é comprido? A letra encolhe nos dois, para ficarem do mesmo tamanho. */
const longo = (E) => (E.times.some((t) => t.nome.length > 14) ? 'longo' : '');

/** A bolinha da cor da equipe de alguém, para pôr antes do nome (nada no modo Individual). */
export function marcaEquipe(v, nome) {
  const time = v.equipes?.times.find((t) => t.membros.some((x) => x.nome === nome));
  return time ? `${time.icone} ` : '';
}

/** O nome da equipe no meio de uma frase: a cor e o nome não se separam na quebra de linha. */
export const nomeEquipe = (time) => html`<b class="eq-frase">${time.icone} ${time.nome}</b>`;

/**
 * As duas equipes lado a lado, com a gente de cada uma. `extra(lado)`: o que vai embaixo do nome.
 * `deCada`: no pódio, quanto cada um somou para a equipe (e quanto a rival roubou).
 */
function Quadros({ E, extra = () => '', classe = () => '', deCada = false }) {
  return html`<div class="times-cel-quadros">${E.times.map((t, k) => html`<section class=${`t${k} ${classe(k)}`} key=${k}>
    <h3 class=${longo(E)}>${t.icone} ${t.nome}</h3>
    ${extra(k)}
    <ul>${(deCada && t.deCada ? t.deCada : t.membros).map((x, i) => html`<li class=${`${x.eu ? 'eu' : ''} ${x.fora ? 'fora' : ''}`} key=${i}><${Avatar} id=${x.personagem} tamanho="min(8vw, 4.2dvh, 34px)" /><span class="eq-quem">${x.eu ? 'Você' : x.nome}</span>${deCada && t.deCada ? html`<b class=${`eq-cada ${x.pontos < 0 ? 'perda' : ''}`}>${pontosComSinal(x.pontos)}</b>` : ''}</li>`)}</ul>
    ${deCada && t.roubados ? html`<small class="eq-roubados">💰 A rival roubou <b>${pontos(t.roubados)}</b></small>` : ''}
  </section>`)}</div>`;
}

/** Só o líder sorteado vê: o campo com o nome da equipe. */
function EscreverNome({ E, acao, vibrar }) {
  const [txt, setTxt] = useState('');
  const nome = limparNomeEquipe(txt);
  const enviar = (e) => {
    e.preventDefault();
    if (nome && acao('nomeEquipe', { valor: nome })) vibrar(40);
  };
  return html`<form class="digitar eq-form" onSubmit=${enviar}>
    <input value=${txt} maxlength=${TAMANHO_NOME_EQUIPE} autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Nome da equipe"
      onInput=${(e) => setTxt(e.target.value)} placeholder="Nome da equipe" />
    ${E.nome.repetido ? html`<p class="eq-repetido" role="alert">A outra equipe já escolheu esse nome. Escreva outro!</p>` : ''}
    <button class="botao grande" type="submit" disabled=${!nome}>Usar este nome</button>
  </form>`;
}

/** Antes da primeira rodada: o sorteio, o nome e o confronto. */
export function EquipesCel({ v, acao, vibrar }) {
  const E = v.equipes;
  const minha = E.minha == null ? null : E.times[E.minha];
  useEffect(() => { vibrar(E.nome?.escrevo ? [60, 50, 60] : 50); }, [v.fase, E.sorteio, Boolean(E.nome?.escrevo)]);
  let titulo = minha ? html`Você está na <b>${minha.icone} ${minha.nome}</b>!` : 'Você entra numa equipe já já';
  if (v.fase === 'equipesProntas') titulo = html`<b>${E.times[0].nome}</b> × <b>${E.times[1].nome}</b>`;
  const n = E.nome;
  const cor = E.minha == null ? '' : `t${E.minha}`;
  if (v.fase === 'equipesNome' && n?.escrevo) {
    return html`<div class="times-cel eq-cel">
      <div class=${`times-cel-titulo ${cor}`}>Você é líder da equipe!</div>
      <p class="eq-explica">Escreva o nome da sua equipe. Pode pedir ideias para a turma.</p>
      <${EscreverNome} E=${E} acao=${acao} vibrar=${vibrar} />
    </div>`;
  }
  if (v.fase === 'equipesNome' && n) {
    const lider = minha ? n.lideres[E.minha] : null;
    const pronto = minha && n.escritos[E.minha];
    titulo = !minha ? 'As equipes estão escolhendo os nomes'
      : pronto ? html`Sua equipe é <b>${minha.nome}</b>!` : html`<b>${lider?.nome}</b> escreve o nome da sua equipe`;
    return html`<div class="times-cel eq-cel">
      <div class=${`times-cel-titulo ${cor}`}>${titulo}</div>
      ${minha && !pronto ? html`<p class="eq-explica">Ajude com uma ideia boa!</p>` : ''}
      <${Quadros} E=${E} extra=${(k) => html`<small class="eq-estado">${n.escritos[k] ? '✔ Nome escolhido' : `✏️ ${n.lideres[k]?.eu ? 'Você' : n.lideres[k]?.nome ?? ''} está escrevendo…`}</small>`} />
    </div>`;
  }
  return html`<div class="times-cel eq-cel">
    <div class=${`times-cel-titulo ${cor}`}>${titulo}</div>
    <${Quadros} E=${E} />
    ${v.fase === 'equipesSorteio' && v.souDiretor ? html`<button class="botao" onClick=${() => { if (acao('sortearEquipes')) vibrar(40); }}>🔀 Sortear de novo</button>` : ''}
    <small class="times-cel-dica">Os pontos de cada um vão para a equipe toda. Vence a equipe que somar mais.</small>
  </div>`;
}

/** Quem chegou no meio e ainda não tem equipe: por que está de fora e quando entra. */
export function EsperaEquipe({ v }) {
  if (!v.equipes?.espera || ['lobby', 'podio'].includes(v.fase)) return null;
  return html`<div class="time-cel eq-espera">${v.equipes.espera === 'par'
    ? 'As equipes estão iguais. Você entra quando chegar mais uma pessoa.'
    : 'Você entra numa equipe na próxima rodada.'}</div>`;
}

/** O placar das duas equipes. `antes`: a TV ainda não mostrou a resposta. */
export function PlacarEquipesCel({ v, titulo = null, antes = false }) {
  const E = v.equipes;
  const valores = E.times.map((t) => (antes ? t.antes : t.pontos));
  const topo = Math.max(1, ...valores.map((x) => x ?? 0));
  const frente = v.secreto || valores[0] === valores[1] ? null : valores[0] > valores[1] ? 0 : 1;
  const ordem = frente === 1 ? [1, 0] : [0, 1];
  return html`<div class="eq-placar-cel">
    ${titulo ? html`<h3>${titulo}</h3>` : ''}
    ${ordem.map((k) => {
      const t = E.times[k];
      const ganho = (t.pontos ?? 0) - (t.antes ?? 0);
      return html`<section class=${`t${k} ${k === E.minha ? 'minha' : ''} ${frente === k ? 'na-frente' : ''}`} key=${k} style=${`--p:${v.secreto ? 0 : valores[k] / topo}`}>
        <div class="eq-pl-topo"><span class=${`eq-pl-nome ${longo(E)}`}>${t.icone} ${t.nome}${k === E.minha ? html`<small>sua equipe</small>` : ''}</span>
          <b>${v.secreto ? '🔒' : pontos(valores[k])}</b></div>
        <div class="eq-pl-gente">${t.membros.map((x, i) => html`<span class=${`${x.eu ? 'eu' : ''} ${x.fora ? 'fora' : ''}`} key=${i} title=${x.nome}><${Avatar} id=${x.personagem} tamanho="30px" /></span>`)}
          ${!v.secreto && !antes && ganho ? html`<em class=${ganho < 0 ? 'perda' : ''}>${ganho > 0 ? '+' : '−'}${pontos(Math.abs(ganho))}</em>` : ''}</div>
      </section>`;
    })}
    ${v.secreto ? html`<p>Placar secreto: só no pódio!</p>` : frente == null ? html`<p>Tudo igual!</p>` : ''}
  </div>`;
}

/** O pódio das equipes começou, mas a TV ainda não disse quem venceu. */
export const suspenseDoPodio = (v) => Boolean(v.equipes && v.fase === 'podio' && v.tv && !v.tv.podioRevelado && (v.tv.podioPasso ?? 0) < 3);

/** O pódio das equipes, junto com a TV: primeiro o suspense, depois a campeã. */
export function PodioEquipesCel({ v, confete }) {
  const E = v.equipes;
  const fim = !suspenseDoPodio(v);
  const [campea] = E.ordem ?? [0];
  const ganhei = E.empate || E.minha === campea;
  const titulo = !fim ? 'E a equipe campeã é…' : E.empate ? 'Empate! As duas são campeãs!'
    : E.minha == null ? html`<b>${E.times[campea].nome}</b> venceu!` : ganhei ? '🏆 Sua equipe venceu!' : html`<b>${E.times[campea].nome}</b> venceu!`;
  return html`<div class="times-cel eq-cel eq-podio">
    ${fim && ganhei && E.minha != null ? confete : ''}
    ${fim ? '' : html`<${LogoQuadro} q="podio" />`}
    <div class=${`times-cel-titulo ${fim ? `t${E.empate ? E.minha ?? 0 : campea}` : ''}`}>${titulo}</div>
    <${Quadros} E=${E} deCada=${fim} classe=${(k) => (fim ? (E.empate || k === campea ? 'venceu' : 'perdeu') : '')}
      extra=${(k) => html`<div class="times-cel-pct"><b>${fim ? pontos(E.times[k].pontos) : '?'}</b><small>pontos</small></div>`} />
    ${fim ? html`<small class="times-cel-dica">Ao lado de cada nome: quanto a pessoa somou para a equipe.</small>` : ''}
    ${fim && !E.empate && E.times[0].pontos === E.times[1].pontos ? html`<small class="times-cel-dica">Pontos iguais: a vitória saiu no desempate.</small>` : ''}
  </div>`;
}

/** Ladrão de Pontos em equipes: os pontos saem da equipe rival inteira. */
export function RouboEquipesCel({ v }) {
  const rb = v.roubo;
  if (!rb.feito) {
    return html`<div class="aviso-cel olhe"><${Avatar} id=${rb.ladrao.personagem} tamanho="24vw" />
      ${rb.souLadrao ? html`<b>Você acertou mais rápido!</b>Os pontos vêm da equipe <b>${rb.equipe}</b>.` : html`<b>${rb.ladrao.nome}</b> vai roubar ${rb.souVitima ? 'da sua equipe' : html`da equipe ${rb.equipe}`}…`}
      ${rb.souVitima ? html`<small>Segurem o cofre!</small>` : ''}</div>`;
  }
  const texto = rb.escudo
    ? (rb.escudoDe?.eu ? html`Seu escudo segurou! <b>${rb.ladrao.nome}</b> não levou nada.` : html`O escudo de <b>${rb.escudoDe?.nome}</b> segurou o roubo!`)
    : rb.souLadrao ? html`Você roubou <b>${pontos(rb.valor)}</b> da equipe <b>${rb.equipe}</b>!`
      : rb.souVitima ? html`<b>${rb.ladrao.nome}</b> roubou <b>${pontos(rb.valor)}</b> pontos da sua equipe!`
        : html`<b>${rb.ladrao.nome}</b> roubou <b>${pontos(rb.valor)}</b> da equipe <b>${rb.equipe}</b>!`;
  const bom = rb.escudo ? rb.souVitima : rb.minhaRoubou;
  return html`<div class=${`roubo-cel ${bom ? 'ganhou' : !rb.escudo && rb.souVitima ? 'perdeu' : ''}`}>
    <div class="olho">${rb.escudo ? '🛡️' : rb.souVitima ? '😱' : '💰'}</div>
    <p>${texto}</p>
    ${rb.escudo || v.secreto || v.equipes.minha == null ? '' : html`<div class=${`res-pontos ${rb.minhaRoubou ? '' : 'perda'}`}>${rb.minhaRoubou ? '+' : '−'}${pontos(rb.valor)}</div>`}
  </div>`;
}
