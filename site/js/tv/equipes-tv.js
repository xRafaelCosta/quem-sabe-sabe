// Modo Equipes na TV: o sorteio, o líder escrevendo o nome, o confronto, o placar das duas equipes
// (no alto da pergunta e entre as perguntas), o roubo de uma para a outra e o pódio.
import { html } from '../../vendor/preact-htm.js';
import { Avatar, pontos, pontosComSinal } from '../comum/visual.js';
import { IconeQuadro } from '../comum/quadros.js';
import { TIMES } from '../core/times.js';
import { nomeDaEquipe, nomesCompridos } from '../core/equipes.js';

const CORES = [['#2f80ff', '#9cc7ff'], ['#ff8a1f', '#ffd0a0']];

/** Confete da cor de quem venceu (no empate, das duas). */
function Confete({ lados }) {
  const cores = lados.flatMap((k) => CORES[k]);
  return html`<div class="confete">${Array.from({ length: 40 }, (_, i) => html`<i style=${`left:${(i * 37) % 100}%;animation-delay:${(i % 10) * 0.32}s;background:${cores[i % cores.length]}`}></i>`)}</div>`;
}

/** O nome da equipe numa faixa da cor dela; nome comprido encolhe a letra. */
function NomeEquipe({ partida, lado, classe = '' }) {
  const nome = nomeDaEquipe(partida.equipes, lado);
  return html`<h2 class=${`eq-nome ${classe} ${nomesCompridos(partida.equipes) ? 'longo' : ''}`} key=${nome}><i>${TIMES[lado].icone}</i> ${nome}</h2>`;
}

/** A gente de uma equipe, com o nome embaixo de cada personagem. `deCada[i]`: quantos pontos cada um somou para a equipe. */
function Gente({ partida, ids, tam, humor = null, lider = null, deCada = null }) {
  return html`<div class=${`times-gente ${ids.length <= 3 ? 'poucos' : ''}`}>${ids.map((id, i) => {
    const j = partida.jogador(id);
    return html`<div class=${`times-j ${j?.conectado ? '' : 'fora'} ${id === lider ? 'eq-lider' : ''}`} key=${id} style=${`--i:${i}`} data-jogador=${id}>
      <${Avatar} id=${j?.personagem} tamanho=${`${id === lider ? Math.round(tam * 1.3) : tam}px`} figura humor=${humor} />
      <span>${j?.nome}</span>${deCada ? html`<b class=${`eq-cada ${deCada[i] < 0 ? 'perda' : ''}`}>${pontosComSinal(deCada[i])}</b>` : ''}</div>`;
  })}</div>`;
}

const tamanhoDaGente = (maior) => (maior <= 2 ? 180 : maior <= 3 ? 156 : maior <= 4 ? 130 : maior <= 6 ? 104 : 84);

/** Antes da primeira rodada: o sorteio, os líderes escrevendo os nomes e o confronto. */
export function TelaEquipes({ partida, cronometro }) {
  const E = partida.equipes;
  if (!E) return null;
  const { fase } = partida;
  const nomes = fase === 'equipesNome';
  const lados = [0, 1].map((lado) => partida.membros(lado));
  const tam = tamanhoDaGente(Math.max(...lados.map((x) => x.length)));
  const titulo = { equipesSorteio: 'As equipes são…', equipesNome: 'Qual é o nome da equipe?', equipesProntas: 'Está formado o confronto!' }[fase];
  return html`<div class=${`tela-times tela-equipes f-${fase}`}>
    ${nomes ? cronometro : ''}
    <h1 class="titulo" key=${titulo}>${titulo}</h1>
    <div class="times-quadros">${lados.map((ids, lado) => {
      const lider = nomes && !E.nomes[lado] ? E.lideres[lado] : null;
      return html`${lado ? html`<b class="times-vs">×</b>` : ''}<section class=${`times-quadro t${lado}`} key=${`${lado}-${E.sorteio}`}>
        <${NomeEquipe} partida=${partida} lado=${lado} classe=${E.nomes[lado] ? 'escrito' : ''} />
        <${Gente} partida=${partida} ids=${ids} tam=${tam} lider=${lider} humor=${fase === 'equipesProntas' ? 'acertou' : null} />
        ${nomes ? html`<p class="eq-escrevendo">${lider ? html`✏️ <b>${partida.jogador(lider)?.nome}</b> está escrevendo<i>…</i>` : '✔ Nome escolhido!'}</p>` : ''}
      </section>`;
    })}</div>
    <p class="roubo-dica">${fase === 'equipesSorteio' ? 'Os pontos de cada um vão para a equipe. Vence quem somar mais no final!'
      : nomes ? 'O líder foi sorteado só para escrever o nome, no celular. A equipe pode ajudar!' : ''}</p>
  </div>`;
}

/**
 * O placar das equipes no alto da tela. `antes`: a resposta ainda não apareceu, então ele mostra os
 * pontos de antes da pergunta (sem estragar a surpresa).
 */
export function PlacarEquipes({ partida, antes }) {
  const E = partida.equipes;
  const valores = antes ? E.antes : E.pontos;
  const secreto = partida.placarSecreto;
  const frente = secreto || valores[0] === valores[1] ? null : valores[0] > valores[1] ? 0 : 1;
  return html`<div class="placar-times placar-equipes">${[0, 1].map((lado) => html`${lado ? html`<b class="pt-x">×</b>` : ''}
    <div class=${`pt-time t${lado} ${frente === lado ? 'na-frente' : ''}`} key=${lado}>
      <span class="pt-nome">${TIMES[lado].icone} ${nomeDaEquipe(E, lado)}</span>
      <b class="pt-valor" key=${valores[lado]}>${secreto ? '🔒' : pontos(valores[lado])}</b>
    </div>`)}</div>`;
}

/**
 * O placar entre as perguntas e no fim da rodada: uma faixa para cada equipe, com a gente dela. As
 * faixas trocam de lugar quando a outra equipe passa na frente. `danca(id)`: quem está dançando.
 */
export function RankingEquipes({ partida, animar, danca }) {
  const E = partida.equipes;
  const secreto = partida.placarSecreto;
  const ordem = secreto ? [0, 1] : partida.rankingEquipes();
  const ordemAntes = secreto || E.antes[0] === E.antes[1] ? ordem : E.antes[0] > E.antes[1] ? [0, 1] : [1, 0];
  const lugar = (lado) => (animar ? ordem : ordemAntes).indexOf(lado);
  const empate = E.pontos[0] === E.pontos[1];
  const topo = Math.max(1, ...E.pontos);
  return html`<div class="ranking-equipes">${[0, 1].map((lado) => {
    const ids = partida.membros(lado);
    const tam = ids.length <= 4 ? 84 : ids.length <= 6 ? 68 : 54;
    const primeira = !secreto && !empate && ordem[0] === lado;
    const ganho = E.pontos[lado] - E.antes[lado];
    return html`<section class=${`eq-linha t${lado} ${primeira && animar ? 'na-frente' : ''}`} key=${lado} style=${`--lugar:${lugar(lado)};--p:${secreto ? 0 : (animar ? E.pontos[lado] : E.antes[lado]) / topo}`}>
      <span class="eq-pos">${secreto ? '?' : empate ? '=' : `${ordem.indexOf(lado) + 1}º`}</span>
      <div class="eq-meio">
        <${NomeEquipe} partida=${partida} lado=${lado} />
        <div class="eq-gente">${ids.map((id) => {
          const j = partida.jogador(id);
          const d = danca(id);
          return html`<span class=${`ranking-avatar ${j.conectado ? '' : 'fora'}`} key=${id} data-jogador=${id}>
            <span class=${`danca ${d ? (d.giro ? 'vira' : 'rebola') : ''}`} key=${d?.k ?? 0}><${Avatar} id=${j.personagem} tamanho=${`${tam}px`} figura humor=${primeira ? 'acertou' : null} />${d ? html`<i class="notas"><b>♪</b><b>♫</b><b>♪</b></i>` : ''}</span>
            <small>${j.nome}</small></span>`;
        })}</div>
      </div>
      <div class="eq-pontos"><b key=${E.pontos[lado]}>${secreto ? '🔒' : pontos(E.pontos[lado])}</b>
        ${!secreto && ganho && animar ? html`<small class=${ganho < 0 ? 'perda' : ''}>${ganho > 0 ? '+' : '−'}${pontos(Math.abs(ganho))}</small>` : ''}</div>
      <i class="eq-barra"></i>
    </section>`;
  })}</div>`;
}

/** Ladrão de Pontos: o ladrão de um lado, a equipe rival do outro; as moedas saem dela. */
export function TelaRouboEquipes({ partida }) {
  const r = partida.resultado.roubo;
  const ladrao = partida.jogador(r.ladrao);
  const vitimas = partida.membros(r.equipe);
  const minha = 1 - r.equipe;
  const tam = vitimas.length <= 4 ? 120 : vitimas.length <= 6 ? 96 : 76;
  const valor = (n) => (partida.placarSecreto ? (n > 0 ? '✓' : '✗') : `${n > 0 ? '+' : '−'}${pontos(Math.abs(n))}`);
  return html`<div class=${`tela-roubo roubo-equipes ${r.feito ? 'feito' : ''}`}>
    <h1 class="titulo">${r.escudo ? '🛡️ O escudo segurou!' : r.feito ? 'Roubado!' : html`<b>${ladrao.nome}</b> vai roubar!`}</h1>
    <div class="[flex:1] [width:100%] tw-flex tw-items-center tw-justify-center [gap:150px]">
      <div class="roubo-ladrao">
        <${Avatar} id=${ladrao.personagem} tamanho="230px" figura humor=${r.feito ? 'acertou' : null} />
        <span class="roubo-saco"><${IconeQuadro} q="ladrao" /></span>
        <span class="roubo-nome">${ladrao.nome}</span>
        <span class=${`eq-selo t${minha}`}>${TIMES[minha].icone} ${nomeDaEquipe(partida.equipes, minha)}</span>
        ${r.feito && !r.escudo ? html`<span class="roubo-valor ganho">${valor(r.valor)}</span>` : ''}
      </div>
      <section class=${`times-quadro t${r.equipe} ${r.feito && !r.escudo ? 'vitima' : ''}`}>
        <${NomeEquipe} partida=${partida} lado=${r.equipe} />
        <${Gente} partida=${partida} ids=${vitimas} tam=${tam} humor=${r.feito ? (r.escudo ? 'acertou' : 'errou') : null} />
        ${partida.placarSecreto ? '' : html`<b class="eq-cofre" key=${partida.equipes.pontos[r.equipe]}>${pontos(partida.equipes.pontos[r.equipe])}</b>`}
        ${r.feito ? html`<span class=${`roubo-valor ${r.escudo ? 'ganho' : 'perda'}`}>${r.escudo ? '🛡️' : valor(-r.valor)}</span>` : ''}
        ${r.feito && !r.escudo ? [0, 1, 2, 3, 4].map((i) => html`<i class="moeda" style=${`--m:${i}`}></i>`) : ''}
      </section>
    </div>
    <p class="roubo-dica">${r.escudo ? html`Quem segurou foi <b>${partida.jogador(r.escudoDe)?.nome}</b>.` : r.feito ? '' : 'Quem acerta mais rápido rouba da equipe rival.'}</p>
  </div>`;
}

/** O pódio das equipes: primeiro as duas com os pontos escondidos, depois a campeã e quanto cada um somou. */
export function PodioEquipes({ partida, passo }) {
  const E = partida.equipes;
  const fim = passo >= 3;
  const empate = partida.equipesEmpatadas;
  const [campea] = partida.rankingEquipes();
  const contas = [0, 1].map((lado) => partida.pontosDeCada(lado));
  const lados = [0, 1].map((lado) => (fim ? contas[lado].map((x) => x.id) : partida.membros(lado)));
  const tam = tamanhoDaGente(Math.max(...contas.map((x) => x.length)));
  const venceu = (lado) => fim && (empate || lado === campea);
  const noDesempate = !empate && E.pontos[0] === E.pontos[1];
  return html`<div class=${`tela-podio tela-times podio-equipes ${fim ? 'fim' : ''}`}>
    ${fim ? html`<${Confete} lados=${empate ? [0, 1] : [campea]} />` : ''}
    <h1 class="titulo" key=${fim}>${!fim ? 'E a equipe campeã é…' : empate ? 'Empate! As duas são campeãs!' : html`${nomeDaEquipe(E, campea)} venceu!`}</h1>
    <div class="times-quadros">${lados.map((ids, lado) => html`${lado ? html`<b class="times-vs">×</b>` : ''}
      <section class=${`times-quadro t${lado} ${venceu(lado) ? 'venceu' : fim ? 'perdeu' : ''}`} key=${lado}>
        <${NomeEquipe} partida=${partida} lado=${lado} />
        <div class="eq-total"><b key=${passo >= 2}>${fim ? pontos(E.pontos[lado]) : '?'}</b><small>pontos</small></div>
        <${Gente} partida=${partida} ids=${ids} tam=${Math.round(tam * 0.85)} humor=${fim ? (venceu(lado) ? 'acertou' : 'errou') : null} deCada=${fim ? contas[lado].map((x) => x.pontos) : null} />
        ${fim && E.roubados?.[lado] ? html`<div class="eq-roubados">💰 A rival roubou <b>${pontos(E.roubados[lado])}</b></div>` : ''}
        ${venceu(lado) ? html`<div class="times-bonus">🏆 Campeã${empate ? '' : '!'}</div>` : ''}
      </section>`)}</div>
    <p class="dica">${fim ? 'Embaixo do nome: quanto cada um somou. ' : ''}${fim && noDesempate ? 'Pontos iguais: a vitória saiu no desempate. ' : ''}Quem dirige pode começar outra partida pelo celular.</p>
  </div>`;
}
