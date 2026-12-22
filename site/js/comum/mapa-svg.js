// Mapa desenhado em SVG (mar, terra, estados). Sem texto; `filhos` entram por cima.
import { html } from '../../vendor/preact-htm.js';
import { DESENHO_MAPAS } from './mapas.js';

/**
 * `viewBox` (texto) permite aproximar; sem ele mostra o mapa inteiro.
 * `margemTopo` e `margemBase` esticam o mar para cima e para baixo (quando o enquadramento passa da borda).
 * `destaque` (sigla da UF) pinta um estado de leve. `svgRef` e demais props vão para o <svg>.
 */
export function MapaSVG({ mapa, viewBox, filhos = null, destaque = null, svgRef = null, margemTopo = 0, margemBase = 0, ...resto }) {
  const d = DESENHO_MAPAS[mapa];
  const caixa = viewBox ?? `0 0 ${d.largura} ${d.altura}`;
  const mar = `mapa-mar-${mapa}`;
  return html`<svg class=${`mapa-svg mapa-${mapa}`} viewBox=${caixa} preserveAspectRatio="xMidYMid meet" ref=${svgRef} ...${resto}>
    <defs>
      <linearGradient id=${mar} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2a6fdb" /><stop offset="1" stop-color="#1d4e89" />
      </linearGradient>
    </defs>
    <rect class="mapa-mar" x="0" y=${-margemTopo} width=${d.largura} height=${d.altura + margemTopo + margemBase} fill=${`url(#${mar})`} />
    ${mapa === 'brasil'
      ? html`<path class="mapa-vizinhos" d=${d.vizinhos} />
        <g class="mapa-estados">${d.estados.map((e) => html`<path key=${e.uf} d=${e.d} />`)}</g>
        ${destaque ? html`<path class="mapa-destaque" d=${d.estados.find((e) => e.uf === destaque)?.d ?? ''} />` : null}`
      : html`<path class="mapa-terra" d=${d.terra} />`}
    ${filhos}
  </svg>`;
}

const lista = (t) => (t.match(/-?\d*\.?\d+/g) || []).map(Number);
const cacheEstados = new Map();

/** Anéis (pontos absolutos) de um path gerado por gerar-mapas.mjs. */
function aneis(d) {
  return d.split('M').slice(1).map((sp) => {
    const [ini, resto = ''] = sp.split('l');
    let [x, y] = lista(ini);
    const pts = [[x, y]];
    const n = lista(resto);
    for (let i = 0; i + 1 < n.length; i += 2) {
      x += n[i];
      y += n[i + 1];
      pts.push([x, y]);
    }
    return pts;
  });
}

/** Sigla da UF que contém o ponto (coordenadas do viewBox do Brasil), ou null. */
export function estadoNoPonto(x, y) {
  for (const e of DESENHO_MAPAS.brasil.estados) {
    if (!cacheEstados.has(e.uf)) cacheEstados.set(e.uf, aneis(e.d));
    let dentro = false;
    for (const anel of cacheEstados.get(e.uf)) {
      let in_ = false;
      for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
        const [xi, yi] = anel[i];
        const [xj, yj] = anel[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) in_ = !in_;
      }
      if (in_) dentro = !dentro;
    }
    if (dentro) return e.uf;
  }
  return null;
}
