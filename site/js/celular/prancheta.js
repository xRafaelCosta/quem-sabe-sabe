// Rabisco no celular: o jogador da vez desenha com o dedo.
// Desenha na hora e manda à TV ações pequenas, agrupadas a cada ~80 ms.
import { html, useState, useEffect, useRef } from '../../vendor/preact-htm.js';
import { LARGURA, ALTURA, CORES, ESPESSURAS, aplicarAcao, pintarIncremental } from '../comum/rabisco.js';

const INTERVALO = 80;
const DIST_MIN = 3;

export function Prancheta({ palavra, aoAcao }) {
  const ref = useRef(null);
  const est = useRef({ tracos: [], feito: [], ctx: null, ativo: false, fila: [], ultimo: null, timer: 0, n: 0, cor: 0, esp: 1 });
  const aoAcaoRef = useRef(aoAcao);
  aoAcaoRef.current = aoAcao;
  const [cor, setCor] = useState(0);
  const [esp, setEsp] = useState(1);
  est.current.cor = cor;
  est.current.esp = esp;

  const enviar = (acao) => { try { aoAcaoRef.current?.(acao); } catch { /* sem rede */ } };

  const preparar = () => {
    const canvas = ref.current;
    if (!canvas) return;
    const e = est.current;
    const dpr = window.devicePixelRatio || 1;
    const larg = Math.max(1, Math.round(canvas.clientWidth * dpr));
    if (canvas.width === larg && e.ctx) return;
    canvas.width = larg;
    canvas.height = Math.round(larg * ALTURA / LARGURA);
    e.ctx = canvas.getContext('2d');
    e.ctx.setTransform(larg / LARGURA, 0, 0, larg / LARGURA, 0, 0);
    e.ctx.fillStyle = '#ffffff';
    e.ctx.fillRect(0, 0, LARGURA, ALTURA);
    e.feito = [];
    e.feito = pintarIncremental(e.ctx, e.tracos, e.feito);
  };

  useEffect(() => {
    preparar();
    window.addEventListener('resize', preparar);
    return () => {
      window.removeEventListener('resize', preparar);
      clearTimeout(est.current.timer);
    };
  }, []);

  const redesenhar = () => {
    const e = est.current;
    if (!e.ctx) preparar();
    if (e.ctx) e.feito = pintarIncremental(e.ctx, e.tracos, e.feito);
  };

  const despachar = () => {
    const e = est.current;
    clearTimeout(e.timer);
    e.timer = 0;
    if (!e.fila.length) return;
    enviar({ op: 'traco', n: e.n, cor: e.cor0, esp: e.esp0, p: e.fila });
    e.fila = [];
  };

  const posicao = (ev) => {
    const r = ref.current.getBoundingClientRect();
    return [
      Math.max(0, Math.min(LARGURA, Math.round((ev.clientX - r.left) * LARGURA / r.width))),
      Math.max(0, Math.min(ALTURA, Math.round((ev.clientY - r.top) * ALTURA / r.height))),
    ];
  };

  const adicionar = (x, y) => {
    const e = est.current;
    const acao = { op: 'traco', n: e.n, cor: e.cor0, esp: e.esp0, p: [x, y] };
    const novo = aplicarAcao(e.tracos, acao);
    if (novo === e.tracos) return;
    e.tracos = novo;
    e.fila.push(x, y);
    e.ultimo = [x, y];
    redesenhar();
    if (!e.timer) e.timer = setTimeout(despachar, INTERVALO);
  };

  const baixar = (ev) => {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    ev.preventDefault();
    const e = est.current;
    try { ref.current.setPointerCapture(ev.pointerId); } catch { /* ok */ }
    e.ativo = true;
    e.n = e.tracos.length;
    e.cor0 = e.cor;
    e.esp0 = e.esp;
    e.fila = [];
    const [x, y] = posicao(ev);
    adicionar(x, y);
  };

  const mover = (ev) => {
    const e = est.current;
    if (!e.ativo) return;
    ev.preventDefault();
    const eventos = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev];
    for (const q of (eventos.length ? eventos : [ev])) {
      const [x, y] = posicao(q);
      if (e.ultimo && Math.hypot(x - e.ultimo[0], y - e.ultimo[1]) < DIST_MIN) continue;
      adicionar(x, y);
    }
  };

  const soltar = () => {
    const e = est.current;
    if (!e.ativo) return;
    e.ativo = false;
    e.ultimo = null;
    despachar();
  };

  const desfazer = () => {
    const e = est.current;
    if (e.ativo) return;
    const novo = aplicarAcao(e.tracos, { op: 'desfazer' });
    if (novo === e.tracos) return;
    e.tracos = novo;
    redesenhar();
    enviar({ op: 'desfazer' });
  };

  const limpar = () => {
    const e = est.current;
    if (e.ativo) return;
    const novo = aplicarAcao(e.tracos, { op: 'limpar' });
    if (novo === e.tracos) return;
    e.tracos = novo;
    redesenhar();
    enviar({ op: 'limpar' });
  };

  return html`
    <div class="tw-flex tw-flex-col [gap:10px] [width:100%] [max-width:560px] [margin:0_auto] [padding:8px] [box-sizing:border-box]">
      <div class="rabisco-palavra"><span>Desenhe:</span> <strong>${palavra}</strong></div>
      <canvas class="rabisco-canvas" ref=${ref}
        onPointerDown=${baixar} onPointerMove=${mover} onPointerUp=${soltar}
        onPointerCancel=${soltar} onLostPointerCapture=${soltar}></canvas>
      <div class="tw-flex tw-justify-between [gap:6px]">
        ${CORES.map((c, i) => html`
          <button type="button" key=${i} class=${`rabisco-cor${i === cor ? ' ativa' : ''}`}
            style=${`background:${c}`} aria-label=${i === CORES.length - 1 ? 'Borracha' : `Cor ${i + 1}`}
            onClick=${() => { setCor(i); if (i === CORES.length - 1) setEsp(2); }}>${i === CORES.length - 1 ? '🧽' : ''}</button>
        `)}
      </div>
      <div class="tw-flex tw-items-center [gap:8px]">
        <div class="tw-flex [gap:6px]">
          ${ESPESSURAS.map((v, i) => html`
            <button type="button" key=${i} class=${`rabisco-tamanho${i === esp ? ' ativo' : ''}`}
              aria-label=${['Fino', 'Grosso', 'Largo'][i]} onClick=${() => setEsp(i)}>
              <i style=${`width:${6 + i * 8}px;height:${6 + i * 8}px`}></i>
            </button>
          `)}
        </div>
        <button type="button" class="rabisco-botao" onClick=${desfazer}>↶ Desfazer</button>
        <button type="button" class="rabisco-botao" onClick=${limpar}>🗑 Limpar</button>
      </div>
    </div>`;
}
