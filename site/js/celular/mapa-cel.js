// Mapa no celular: toque para pôr o pino, aproximar para ajustar, confirmar.
import { html, useState, useRef } from '../../vendor/preact-htm.js';
import { MapaSVG } from '../comum/mapa-svg.js';
import { geometria, desprojetar } from '../core/mapa.js';

const ZOOM = 3;
const TOLERANCIA_PX = 8;
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

export function MapaCel({ mapa, aoResponder, aoMarcar }) {
  const g = geometria(mapa);
  const L = g.largura;
  const A = g.altura;
  const [pino, setPino] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [centro, setCentro] = useState({ x: L / 2, y: A / 2 });
  const [enviado, setEnviado] = useState(false);
  const svg = useRef(null);
  const arrasto = useRef(null);

  const w = L / zoom;
  const h = A / zoom;
  const vx = limitar(centro.x - w / 2, 0, L - w);
  const vy = limitar(centro.y - h / 2, 0, A - h);
  const viewBox = `${vx.toFixed(2)} ${vy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`;

  /** Tela -> coordenadas do viewBox (considera o letterbox). */
  function paraViewBox(e) {
    const el = svg.current;
    const m = el?.getScreenCTM();
    if (!m) return null;
    const pt = el.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(m.inverse());
    return { x: limitar(p.x, 0, L), y: limitar(p.y, 0, A), escala: m.a };
  }

  function aoPressionar(e) {
    if (enviado) return;
    const p = paraViewBox(e);
    arrasto.current = { x0: e.clientX, y0: e.clientY, centro, escala: p?.escala ?? 1, moveu: false };
    try { svg.current.setPointerCapture(e.pointerId); } catch { /* sem captura */ }
  }

  function aoMover(e) {
    const a = arrasto.current;
    if (!a) return;
    const dx = e.clientX - a.x0;
    const dy = e.clientY - a.y0;
    // arrastou o dedo (mesmo sem aproximar): é gesto de rolar/arrastar, não de pôr o pino
    if (!a.moveu && Math.hypot(dx, dy) > TOLERANCIA_PX) a.moveu = true;
    if (a.moveu && zoom > 1) {
      setCentro({
        x: limitar(a.centro.x - dx / a.escala, w / 2, L - w / 2),
        y: limitar(a.centro.y - dy / a.escala, h / 2, A - h / 2),
      });
    }
  }

  function aoSoltar(e) {
    const a = arrasto.current;
    arrasto.current = null;
    if (!a || a.moveu || enviado) return;
    const p = paraViewBox(e);
    if (!p) return;
    setPino({ x: p.x, y: p.y });
    // a TV guarda o pino: se o tempo acabar sem "Confirmar", vale este
    aoMarcar?.(desprojetar(mapa, p.x, p.y));
  }

  function aproximar() {
    const c = pino ?? { x: L / 2, y: A / 2 };
    setCentro({ x: limitar(c.x, L / ZOOM / 2, L - L / ZOOM / 2), y: limitar(c.y, A / ZOOM / 2, A - A / ZOOM / 2) });
    setZoom(ZOOM);
  }

  function afastar() {
    setZoom(1);
    setCentro({ x: L / 2, y: A / 2 });
  }

  function confirmar() {
    if (!pino || enviado) return;
    setEnviado(true);
    aoResponder(desprojetar(mapa, pino.x, pino.y));
  }

  // Alfinete desenhado em ~24x36 e escalado para ter tamanho constante na tela.
  const s = (w / L) * 3.4;
  const filhos = pino
    ? html`<g transform=${`translate(${pino.x.toFixed(2)} ${pino.y.toFixed(2)}) scale(${s.toFixed(4)})`} class="mapa-pino-cel">
        <ellipse cx="0" cy="0" rx="9" ry="3.5" fill="#000" opacity=".3" />
        <path d="M0 0C-3 -8 -12 -14 -12 -24A12 12 0 0 1 12 -24C12 -14 3 -8 0 0Z" fill="#e63946" stroke="#fff" stroke-width="2" stroke-linejoin="round" />
        <circle cx="0" cy="-24" r="4.6" fill="#fff" />
      </g>`
    : null;

  return html`<div class="mapa-cel">
    <div class="mapa-cel-area" style=${`--ar:${(L / A).toFixed(4)}`}>
      <${MapaSVG} mapa=${mapa} viewBox=${viewBox} filhos=${filhos} svgRef=${svg}
        style=${`aspect-ratio:${L}/${A}`}
        onPointerDown=${aoPressionar} onPointerMove=${aoMover} onPointerUp=${aoSoltar} onPointerCancel=${() => { arrasto.current = null; }} />
    </div>
    <div class="mapa-cel-lado">
    <p class="[margin:10px_4px_8px] tw-text-center [font-size:15px] [opacity:.85]">${enviado ? 'Resposta enviada!' : pino ? (zoom === 1 ? 'Toque de novo para mover o pino.' : 'Arraste para andar pelo mapa; toque para mover o pino.') : 'Toque no mapa para pôr o pino.'}</p>
    <div class="tw-grid [grid-template-columns:1fr_1fr] [gap:10px]">
      <button class="mapa-btn" disabled=${enviado || zoom > 1} onClick=${aproximar}>🔍 Aproximar</button>
      <button class="mapa-btn" disabled=${enviado || zoom === 1} onClick=${afastar}>Afastar</button>
      <button class="mapa-btn mapa-confirmar" disabled=${!pino || enviado} onClick=${confirmar}>Confirmar</button>
    </div>
    </div>
  </div>`;
}
