// Rabisco na TV: canvas 4:3 que desenha só o que chegou de novo.
import { html, useEffect, useRef } from '../../vendor/preact-htm.js';
import { LARGURA, ALTURA, pintarIncremental } from '../comum/rabisco.js';

const ESCALA = 2; // resolução interna 2000x1500: nítido sem pesar

export function QuadroDesenho({ tracos, geracao = 0 }) {
  const ref = useRef(null);
  const estado = useRef({ ctx: null, feito: [], geracao: 0 });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const e = estado.current;
    if (!e.ctx) {
      canvas.width = LARGURA * ESCALA;
      canvas.height = ALTURA * ESCALA;
      e.ctx = canvas.getContext('2d');
      e.ctx.setTransform(ESCALA, 0, 0, ESCALA, 0, 0);
      e.ctx.fillStyle = '#ffffff';
      e.ctx.fillRect(0, 0, LARGURA, ALTURA);
      e.feito = [];
    }
    // desfez ou limpou: apaga tudo e redesenha (o traço novo pode ter o mesmo tamanho do desfeito)
    if (e.geracao !== geracao) {
      e.geracao = geracao;
      e.ctx.fillStyle = '#ffffff';
      e.ctx.fillRect(0, 0, LARGURA, ALTURA);
      e.feito = [];
    }
    e.feito = pintarIncremental(e.ctx, tracos || [], e.feito);
  });

  return html`<div class="[width:100%] [height:100%] tw-flex tw-items-center tw-justify-center"><canvas class="rabisco-tv-canvas" ref=${ref}></canvas></div>`;
}
