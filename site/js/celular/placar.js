// O placar entre as perguntas e o pódio no celular, com a mesma cena da TV.
import { html } from '../../vendor/preact-htm.js';
import { Avatar, pontos, ordinal } from '../comum/visual.js';
import { LogoQuadro } from '../comum/quadros.js';

/** O placar inteiro numa tela: as linhas sobem ou descem do lugar de antes, como na TV. */
export function PlacarPalco({ v, titulo }) {
  const lista = v.placar;
  if (!lista?.length) return null;
  const duas = lista.length > 8;
  const topo = Math.max(1, lista[0].pontos);
  return html`<div class="pp">
    <div class="pp-topo"><h3>${titulo}</h3>${v.eu?.posicao ? html`<span>Você está em <b>${ordinal(v.eu.posicao)}</b></span>` : ''}</div>
    <ol class=${duas ? 'duas' : ''} style=${`--linhas:${duas ? Math.ceil(lista.length / 2) : lista.length}`} key=${`${v.fase}-${v.rodada?.idx}-${v.rodada?.pergunta}`}>${lista.map((j, i) => {
      const passos = j.antes == null ? 0 : j.antes - i;
      return html`<li class=${`${j.eu ? 'eu' : ''} ${i < 3 ? `pos${i + 1}` : ''}`} key=${`${j.nome}-${i}`} style=${`--de:${duas ? 0 : passos};--i:${i};--p:${Math.max(0, j.pontos) / topo}`}>
        <span class="pp-pos">${i + 1}º</span><${Avatar} id=${j.personagem} tamanho="38px" />
        <span class="pp-nome">${j.eu ? 'Você' : j.nome}</span>
        ${passos ? html`<i class=${passos > 0 ? 'sobe' : 'desce'}>${passos > 0 ? '▲' : '▼'}${Math.abs(passos)}</i>` : ''}
        <b>${pontos(j.pontos)}</b></li>`;
    })}</ol>
  </div>`;
}

const ORDEM = [1, 0, 2]; // 2º à esquerda, 1º no meio, 3º à direita

/** O pódio abre em passos junto com a TV (3º, 2º e 1º) e depois mostra o resto da turma. */
export function PodioCel({ v, confete }) {
  // TV aberta numa versão antiga só avisa quando tudo já foi mostrado
  const passo = !v.tv || v.tv.podioRevelado ? 3 : v.tv.podioPasso ?? 0;
  const abre = (i) => passo >= 3 - i;
  const fim = passo >= 3;
  const resto = (v.placar ?? []).slice(3);
  const pos = v.eu?.posicao;
  return html`<div class=${`podio-cel ${fim ? 'fim' : ''}`}>
    ${fim ? confete : ''}
    ${fim ? html`<h1>Fim de jogo!</h1>` : html`<${LogoQuadro} q="podio" />`}
    <div class="pod-degraus">${ORDEM.filter((i) => v.podio?.[i]).map((i) => {
      const j = v.podio[i];
      const eu = pos === i + 1;
      return html`<div class=${`pod-j p${i + 1} ${abre(i) ? 'aberto' : ''} ${eu && abre(i) ? 'eu' : ''}`} key=${i}>
        ${abre(i) ? html`<${Avatar} id=${j.personagem} tamanho=${i ? '72px' : '96px'} figura humor="acertou" /><span>${eu ? 'Você' : j.nome}</span>` : html`<span class="pod-duvida">?</span>`}
        <div class="pod-degrau"><b>${i + 1}º</b>${abre(i) ? html`<small>${pontos(j.pontos)}</small>` : ''}</div></div>`;
    })}</div>
    ${fim && pos ? html`<div class="pod-meu">
      ${pos > 3 ? html`<${Avatar} id=${v.eu.personagem} tamanho="60px" figura humor=${pos === v.eu.total ? 'errou' : null} />` : ''}
      <span>${pos === 1 ? '🏆 Você venceu!' : html`Você ficou em <b>${ordinal(pos)}</b> de ${v.eu.total}`}<small>${pontos(v.eu.pontos)} pontos</small></span></div>` : ''}
    ${fim && resto.length ? html`<ol class=${`pod-resto ${resto.length > 5 ? 'duas' : ''}`}>${resto.map((j, i) => html`
      <li class=${j.eu ? 'eu' : ''} key=${i}><b>${i + 4}º</b><${Avatar} id=${j.personagem} tamanho="30px" /><span>${j.eu ? 'Você' : j.nome}</span><em>${pontos(j.pontos)}</em></li>`)}</ol>` : ''}
    ${!fim ? html`<p class="pod-aviso">Revelando o pódio…</p>` : ''}
  </div>`;
}
