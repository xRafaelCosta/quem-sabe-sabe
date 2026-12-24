// A partida da noite na sala de espera: cada rodada é um cartaz com a cara do quadro (a mesma carta
// que quem dirige vê no celular). Um cartaz por vez vai para a frente, e a legenda conta como ele é.
import { html, useState, useEffect } from '../../vendor/preact-htm.js';
import { RODADAS } from '../core/conteudo.js';
import { rotuloQtd } from '../core/config.js';
import { chavesDasRodadas, fileirasDeCartazes, ultimaDobra } from '../core/menu.js';
import { QUADROS, coresQuadro, IconeQuadro } from '../comum/quadros.js';

const TROCA_MS = 4500;

export function Cartazes({ rodadas }) {
  const [vez, setVez] = useState(0);
  const chaves = chavesDasRodadas(rodadas);
  const fila = chaves.join();
  useEffect(() => {
    setVez(0);
    if (rodadas.length < 2) return undefined;
    const t = setInterval(() => setVez((v) => v + 1), TROCA_MS);
    return () => clearInterval(t);
  }, [fila]);

  const { fileiras, colunas } = fileirasDeCartazes(rodadas.length);
  const dobra = ultimaDobra(rodadas);
  const atual = vez % rodadas.length;
  const r = rodadas[atual];
  return html`<div class="cartazes">
    <ol class=${`cartazes-fila ${fileiras > 1 ? 'duas' : colunas > 5 ? 'estreita' : ''}`} style=${`--colunas:${colunas}`}>
      ${rodadas.map((x, i) => html`<li key=${`${i}-${x.tipo}`} class=${`cartaz ${i === atual ? 'na-frente' : ''}`} style=${`${coresQuadro(x.tipo)};--i:${i}`}>
        <i class="cartaz-num">${i + 1}</i>
        ${dobra && i === rodadas.length - 1 ? html`<em class="cartaz-dobro">Vale dobro</em>` : ''}
        <${IconeQuadro} q=${x.tipo} />
        <span class="cartaz-nome"><b>${QUADROS[x.tipo]?.nome ?? RODADAS[x.tipo].nome}</b>
          ${fileiras > 1 ? '' : html`<small>${rotuloQtd(x)}</small>`}</span>
      </li>`)}
    </ol>
    <div class="cartazes-pe"><p class="cartazes-legenda" key=${`${fila}-${atual}`} style=${coresQuadro(r.tipo)}>
      ${fileiras > 1 ? html`<b>${rotuloQtd(r)}</b>` : ''}<span>${QUADROS[r.tipo]?.slogan ?? RODADAS[r.tipo].nome}</span></p></div>
  </div>`;
}
