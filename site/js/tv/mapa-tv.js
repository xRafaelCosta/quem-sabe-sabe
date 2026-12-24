// Mapa na TV: revela o lugar certo (estrela) e o palpite de cada jogador.
import { html } from '../../vendor/preact-htm.js';
import { MapaSVG, estadoNoPonto } from '../comum/mapa-svg.js';
import { geometria, projetar } from '../core/mapa.js';

const ESTRELA = 'M0 -1L.294 -.405L.951 -.309L.476 .155L.588 .809L0 .5L-.588 .809L-.476 .155L-.951 -.309L-.294 -.405Z';

/**
 * Na revelação o mapa aproxima na área da estrela e dos pinos (com folga e na proporção
 * do mapa), para os palpites não ficarem amontoados num pontinho.
 */
function enquadrar(g, mapa, pontos) {
  const asp = g.largura / g.altura;
  const xs = pontos.map((p) => p.x);
  const ys = pontos.map((p) => p.y);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const minimo = g.largura * (mapa === 'mundo' ? 0.13 : 0.3);
  const w = Math.min(g.largura, Math.max((x1 - x0) * 1.6, (y1 - y0) * 1.9 * asp, minimo));
  const h = w / asp;
  // as etiquetas ficam acima dos pinos: o centro sobe um pouco
  const x = Math.min(Math.max(0, (x0 + x1) / 2 - w / 2), g.largura - w);
  const y = Math.min(Math.max(0, (y0 + y1) / 2 - h * 0.58), g.altura - h);
  return { caixa: `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`, zoom: g.largura / w };
}

/**
 * `escala` aumenta pinos, estrela e letras (no celular o mapa é bem menor que na TV).
 * `folga` (fração da altura) abre espaço em cima do mapa para as etiquetas dos pinos mais ao norte
 * e um pouco embaixo (a estrela perto da borda sul). A altura total fica `altura * (1 + folga * 1.4)`.
 */
export function MapaTV({ mapa, certo = null, pinos = [], escala = 1, folga = 0 }) {
  const g = geometria(mapa);
  const alvo = certo ? projetar(mapa, certo.lat, certo.lon) : null;
  const quadro = alvo ? enquadrar(g, mapa, [alvo, ...pinos.map((p) => projetar(mapa, p.lat, p.lon))]) : null;
  let caixa = quadro?.caixa;
  let margemTopo = 0;
  let margemBase = 0;
  if (folga > 0) {
    const [qx, qy, qw, qh] = (caixa ?? `0 0 ${g.largura} ${g.altura}`).split(' ').map(Number);
    margemTopo = qh * folga;
    margemBase = qh * folga * 0.4;
    caixa = `${qx} ${(qy - margemTopo).toFixed(1)} ${qw} ${(qh + margemTopo + margemBase).toFixed(1)}`;
  }
  // tamanho dos elementos em unidades do viewBox: o mesmo na tela, com ou sem aproximação
  const u = ((mapa === 'mundo' ? 0.9 : 1.35) * escala) / (quadro?.zoom ?? 1);
  const r = 30 * u;
  const destaque = alvo && mapa === 'brasil' ? estadoNoPonto(alvo.x, alvo.y) : null;

  // Etiquetas: desce a que bater numa já colocada.
  const colocadas = [];
  const itens = certo
    ? pinos.map((p, i) => {
        const pt = projetar(mapa, p.lat, p.lon);
        // sem nome, o pino fica sem etiqueta (no celular as distâncias vão embaixo do mapa)
        if (!p.nome) return { p, i, pt, texto: null };
        const texto = `${p.nome} · ${Math.round(p.km ?? 0).toLocaleString('pt-BR')} km`;
        const larg = texto.length * 11.5 * u + 18 * u;
        let ty = pt.y - 2 * r - 26 * u;
        for (let n = 0; n < 8 && colocadas.some((c) => Math.abs(c.x - pt.x) < (c.larg + larg) / 2 && Math.abs(c.y - ty) < 30 * u); n += 1) ty -= 32 * u;
        colocadas.push({ x: pt.x, y: ty, larg });
        return { p, i, pt, texto, larg, ty };
      })
    : [];

  const filhos = html`<g class="mapa-tv-camada">
    <defs><clipPath id="mapa-rosto" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5" /></clipPath></defs>
    ${alvo && html`<g class="mapa-linhas">${itens.map((t) => html`<line key=${t.p.id ?? t.i} class="mapa-linha" style=${`animation-delay:${(0.9 + t.i * 0.15).toFixed(2)}s`}
      x1=${t.pt.x.toFixed(1)} y1=${t.pt.y.toFixed(1)} x2=${alvo.x.toFixed(1)} y2=${alvo.y.toFixed(1)} stroke-width=${4 * u} stroke-dasharray=${`${12 * u} ${9 * u}`} />`)}</g>`}
    ${itens.map((t) => html`<g key=${t.p.id ?? t.i} transform=${`translate(${t.pt.x.toFixed(1)} ${t.pt.y.toFixed(1)})`}>
      <g class="mapa-pino-tv" style=${`animation-delay:${(0.9 + t.i * 0.15).toFixed(2)}s`}>
        <ellipse cx="0" cy="0" rx=${10 * u} ry=${4 * u} fill="#000" opacity=".3" />
        <path d=${`M0 0L${-9 * u} ${-2 * r + 4 * u}L${9 * u} ${-2 * r + 4 * u}Z`} fill="#fff" />
        <circle cx="0" cy=${-r - 8 * u} r=${r + 4 * u} fill="#fff" />
        ${t.p.src ? html`<image href=${t.p.src} x=${-r} y=${-2 * r - 8 * u} width=${2 * r} height=${2 * r} clip-path="url(#mapa-rosto)" preserveAspectRatio="xMidYMid slice" />` : null}
        ${t.texto ? html`<g transform=${`translate(0 ${t.ty - t.pt.y})`}>
          <rect x=${-t.larg / 2} y=${-13 * u} width=${t.larg} height=${28 * u} rx=${14 * u} fill="#1b1030" opacity=".88" />
          <text class="[fill:#fff] [font-family:inherit] tw-font-extrabold" x="0" y=${8 * u} font-size=${21 * u} text-anchor="middle">${t.texto}</text>
        </g>` : null}
      </g>
    </g>`)}
    ${alvo && html`<g transform=${`translate(${alvo.x.toFixed(1)} ${alvo.y.toFixed(1)})`}>
      <g class="mapa-estrela"><path d=${ESTRELA} transform=${`scale(${34 * u})`} fill="#ffd23f" stroke="#fff" stroke-width=${3 * u} stroke-linejoin="round" vector-effect="non-scaling-stroke" /></g>
    </g>`}
  </g>`;

  return html`<div class="mapa-tv"><${MapaSVG} mapa=${mapa} viewBox=${caixa} margemTopo=${margemTopo} margemBase=${margemBase} destaque=${destaque} filhos=${filhos} /></div>`;
}
