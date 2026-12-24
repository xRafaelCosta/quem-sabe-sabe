// Jogos de enganar na TV: na revelação, quem acertou de um lado e quem caiu do outro, com o
// nome e o rosto de cada um. Vale para o Quem Escreveu?, o Impostor e a Lorota.
import { html } from '../../vendor/preact-htm.js';
import { Avatar, pontos } from '../comum/visual.js';

const LETRAS = 'ABCDEFGHI';

/** "Ana, Bia e Caio" */
export function juntarNomes(nomes) {
  if (nomes.length < 2) return nomes[0] ?? '';
  return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}

function Lado({ tipo, titulo, gente, vazio, colunas, secreto }) {
  if (!gente.length) return html`<div class=${`qc-lado ${tipo} vazio`}><b>${vazio}</b></div>`;
  // todo mundo ganhou o mesmo: o valor vai uma vez só, no título
  const iguais = gente.every((j) => j.pts === gente[0].pts);
  const mostra = (n) => n > 0 && !secreto;
  return html`<div class=${`qc-lado ${tipo}`} style=${`--cols:${colunas}`}>
    <h3><i>${tipo === 'viu' ? '✔' : '✖'}</i> ${titulo} <small>(${gente.length})</small>${iguais && mostra(gente[0].pts) ? html`<b class="rel-mais">+${pontos(gente[0].pts)}${gente.length > 1 ? ' cada' : ''}</b>` : ''}</h3>
    <div class="qc-gente">${gente.map((j, k) => html`<div class="qc-j" key=${j.id} style=${`animation-delay:${k * 0.07}s`}>
      <${Avatar} id=${j.personagem} tamanho="54px" figura humor=${tipo === 'viu' ? 'acertou' : 'errou'} />
      <span><b>${j.nome}</b>${j.votouEm ? html`<small>votou em ${j.votouEm}</small>` : ''}</span>
      ${!iguais && mostra(j.pts) ? html`<b class="rel-mais">+${pontos(j.pts)}</b>` : ''}</div>`)}</div>
  </div>`;
}

/**
 * Dois quadros lado a lado. `certos` e `errados`: [{ id, nome, personagem, pts, votouEm }];
 * `sem`: nomes de quem não votou.
 */
export function QuemCaiu({ certos, errados, sem = [], titulos, vazios, secreto = false }) {
  if (!certos.length && !errados.length) return null;
  const so = !certos.length || !errados.length;
  const colunas = (n) => (so ? (n > 8 ? 3 : n > 1 ? 2 : 1) : n > 4 ? 2 : 1);
  return html`<div class=${`qc ${so ? 'so' : ''} ${Math.max(certos.length, errados.length) <= 4 ? 'folga' : ''}`}>
    <div class="qc-lados">
      <${Lado} tipo="viu" titulo=${titulos[0]} vazio=${vazios[0]} gente=${certos} colunas=${colunas(certos.length)} secreto=${secreto} />
      <${Lado} tipo="caiu" titulo=${titulos[1]} vazio=${vazios[1]} gente=${errados} colunas=${colunas(errados.length)} secreto=${secreto} />
    </div>
    ${sem.length ? html`<p>${sem.length > 1 ? 'Não votaram' : 'Não votou'}: ${juntarNomes(sem)}</p>` : ''}
  </div>`;
}

/**
 * Lorota: ficam na tela só a verdadeira e as que enganaram alguém, cada uma com o autor e quem
 * caiu; as que não enganaram ninguém viram uma linha (que some com a sala `cheia`). `jogador(id)` devolve { nome, personagem }.
 */
export function LorotaRevelada({ opcoes, jogador, cores, cheia = false }) {
  const mostra = opcoes.map((o, i) => ({ o, i })).filter(({ o }) => o.verdadeira || o.eleitores?.length);
  const resto = opcoes.filter((o) => !o.verdadeira && !o.casa && !o.eleitores?.length)
    .flatMap((o) => o.autores).map((id) => jogador(id)?.nome).filter(Boolean);
  const muitas = mostra.length > 3;
  return html`<div class=${`lr ${muitas ? 'duas' : ''}`}>${mostra.map(({ o, i }, k) => {
    const votos = (o.eleitores ?? []).map(jogador).filter(Boolean);
    const autores = (o.autores ?? []).map(jogador).filter(Boolean);
    const soRostos = muitas && votos.length > 4;
    return html`<div class=${`lr-op ${o.verdadeira ? 'verdadeira' : 'colou'}`} key=${i} style=${`--cor:${cores[i]};--i:${k}`}>
      <b class="alt-letra">${LETRAS[i]}</b>
      <div class="lr-meio">
        <span class="lr-texto">${o.texto}</span>
        <div class="lr-gente">
          ${o.verdadeira ? html`<i class="lorota-selo">verdade!</i>` : o.casa ? html`<i class="lorota-selo casa">lorota da casa</i>`
            : html`<span class="lr-autor">${autores.map((j) => html`<${Avatar} id=${j.personagem} tamanho="44px" />`)}<span>lorota de <b>${juntarNomes(autores.map((j) => j.nome))}</b></span></span>`}
          ${votos.length ? html`<span class="lr-votos"><b>${o.verdadeira ? (votos.length > 1 ? 'acertaram' : 'acertou') : (votos.length > 1 ? 'caíram' : 'caiu')}${votos.length > 1 ? ` ${votos.length}` : ''}:</b>
            ${votos.map((j) => html`<span class="lr-j"><${Avatar} id=${j.personagem} tamanho="36px" />${soRostos ? '' : j.nome}</span>`)}</span>`
            : html`<span class="lr-votos"><b>ninguém acertou</b></span>`}
        </div>
      </div>
    </div>`;
  })}</div>
  ${resto.length && !cheia ? html`<p class="lr-resto">Ninguém caiu ${resto.length > 1 ? 'nas lorotas' : 'na lorota'} de ${juntarNomes(resto)}</p>` : ''}`;
}

const COM_PALAVRAS = true; // as palavras de cada suspeito ao lado dos votos (Rafa ainda vai escolher)

/**
 * Impostor: uma linha por suspeito, com o rosto e o nome de quem votou nele. Antes da revelação as
 * linhas são todas iguais; depois, a do impostor acende e cada voto vira certo ou errado.
 * `linhas`: [{ id, nome, personagem, palavras, eleitores: [{ id, nome, personagem }] }], na ordem
 * dos votos; `impostor`: { id, pego, pts, ptsVoto }, só depois de revelado.
 */
export function Suspeitos({ linhas, impostor = null, sem = [] }) {
  const mostra = linhas.filter((s) => s.eleitores.length || s.id === impostor?.id);
  const resto = linhas.filter((s) => !mostra.includes(s)).map((s) => s.nome);
  const quais = (l) => (l.length > 6 ? `${l.length} pessoas` : juntarNomes(l));
  const muitos = mostra.length > 6;
  return html`<div class=${`sus ${muitos ? 'duas' : ''} ${mostra.length <= 4 ? 'folga' : ''} ${COM_PALAVRAS ? 'com-palavras' : ''} ${impostor ? 'revelado' : ''}`}>
    ${mostra.map((s, k) => {
    const era = s.id === impostor?.id;
    const n = s.eleitores.length;
    const soRostos = n > (muitos ? 2 : mostra.length <= 4 ? 9 : COM_PALAVRAS ? 3 : 5);
    return html`<div class=${`sus-j ${era ? 'era' : ''}`} key=${s.id} style=${`animation-delay:${k * 0.08}s`}>
      <${Avatar} id=${s.personagem} tamanho=${muitos ? '58px' : '78px'} figura humor=${era ? (impostor.pego ? 'errou' : 'acertou') : null} />
      <span class="sus-nome"><b class=${s.nome.length > 9 ? 'longo' : ''}>${s.nome}</b>${era ? html`<i>🕵️ impostor</i>` : html`<small>${n} ${n === 1 ? 'voto' : 'votos'}</small>`}</span>
      ${COM_PALAVRAS ? html`<span class="sus-palavras">${s.palavras.map((p) => html`<b class=${!p ? 'vazia' : p.length > 11 ? 'longa' : ''}>${p ?? '—'}</b>`)}</span>` : ''}
      <span class=${`sus-votos ${n > 5 && !soRostos ? 'mini' : ''}`}>${n ? s.eleitores.map((e) => html`<span class=${`sus-v ${e.id === impostor?.id ? 'neutro' : ''}`} key=${e.id}><${Avatar} id=${e.personagem} tamanho=${muitos ? '40px' : '48px'} />${soRostos ? '' : html`<b>${e.nome}</b>`}</span>`)
      : html`<em>ninguém votou aqui!</em>`}</span>
      ${era ? html`<span class="sus-fim">${n && impostor.ptsVoto ? html`<b class="rel-mais">+${pontos(impostor.ptsVoto)}${n > 1 ? ' cada' : ''}</b>` : ''}</span>` : ''}
    </div>`;
  })}
    ${resto.length || sem.length ? html`<p>${resto.length ? `Sem nenhum voto: ${quais(resto)}` : ''}${resto.length && sem.length ? '. ' : ''}${sem.length ? `${sem.length > 1 ? 'Não votaram' : 'Não votou'}: ${quais(sem)}` : ''}</p>` : ''}
  </div>`;
}
