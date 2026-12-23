// Jogo da Memória: os objetos que mudam de cor (ou de hora, de número, de tempo lá fora).
// Cada função desenha na cena `c` e devolve a caixa [x, y, largura, altura] do que desenhou.
import { CORES } from './desenho.mjs';

const esc = (cor) => CORES[cor][2];
const cl = (cor) => CORES[cor][0];
const med = (cor) => CORES[cor][1];

/** Balão de festa: x, y é o meio do balão; o barbante desce até `ate`. */
export function balao(c, x, y, t, cor, ate = y + t * 1.7, puxa = 0) {
  c.linha(`M${x} ${y + t * 0.6} C${x + 14} ${y + t * 0.9} ${x - 14 + puxa / 2} ${y + t * 1.2} ${x + puxa} ${ate}`, '#ffffffaa', 3);
  c.forma(`M${x} ${y - t * 0.6} C${x + t * 0.62} ${y - t * 0.6} ${x + t * 0.58} ${y + t * 0.22} ${x} ${y + t * 0.6} C${x - t * 0.58} ${y + t * 0.22} ${x - t * 0.62} ${y - t * 0.6} ${x} ${y - t * 0.6} Z`, c.grad([cl(cor), med(cor), esc(cor)], { radial: true }));
  c.forma(`M${x - 9} ${y + t * 0.68} L${x} ${y + t * 0.57} L${x + 9} ${y + t * 0.68} Z`, esc(cor));
  c.svg(`<ellipse cx="${x - t * 0.2}" cy="${y - t * 0.27}" rx="${t * 0.08}" ry="${t * 0.15}" fill="#fff" opacity=".65" transform="rotate(25 ${x - t * 0.2} ${y - t * 0.27})"/>`);
  return [x - t * 0.5, y - t * 0.6, t, t * 1.3];
}

/** Presente: x é o meio, y é a base. */
export function presente(c, x, y, w, h, cor, fita) {
  c.sombra(x, y, w * 0.55, 12);
  c.ret(x - w / 2, y - h, w, h, c.tinta(cor), 8);
  c.ret(x - w * 0.56, y - h - h * 0.05, w * 1.12, h * 0.26, c.tinta(cor), 8);
  c.ret(x - w * 0.09, y - h * 1.05, w * 0.18, h * 1.05, c.tinta(fita));
  c.forma(`M${x} ${y - h * 1.04} C${x - w * 0.45} ${y - h * 1.6} ${x - w * 0.55} ${y - h * 1.02} ${x} ${y - h * 1.04} C${x + w * 0.45} ${y - h * 1.6} ${x + w * 0.55} ${y - h * 1.02} ${x} ${y - h * 1.04} Z`, c.tinta(fita));
  c.elipse(x, y - h * 1.07, w * 0.08, h * 0.07, esc(fita));
  return [x - w * 0.58, y - h * 1.36, w * 1.16, h * 1.38];
}

/** Relógio de parede marcando uma hora cheia (ou e meia). */
export function relogio(c, x, y, r, hora, meia = false, aro = '#3b4252') {
  c.elipse(x + 5, y + 9, r, r, '#000', 'opacity=".18"');
  c.elipse(x, y, r, r, aro);
  c.elipse(x, y, r * 0.86, r * 0.86, '#fffdf5');
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6;
    const g = i % 3 === 0;
    c.linha(`M${x + Math.sin(a) * r * 0.76} ${y - Math.cos(a) * r * 0.76} L${x + Math.sin(a) * r * (g ? 0.6 : 0.68)} ${y - Math.cos(a) * r * (g ? 0.6 : 0.68)}`, '#2b2e38', g ? 7 : 4);
  }
  const ah = (((hora % 12) + (meia ? 0.5 : 0)) * Math.PI) / 6;
  const am = meia ? Math.PI : 0;
  c.linha(`M${x} ${y} L${x + Math.sin(ah) * r * 0.42} ${y - Math.cos(ah) * r * 0.42}`, '#1b1d25', 11);
  c.linha(`M${x} ${y} L${x + Math.sin(am) * r * 0.62} ${y - Math.cos(am) * r * 0.62}`, '#e5262b', 7);
  c.elipse(x, y, 9, 9, '#1b1d25');
  return [x - r, y - r, 2 * r, 2 * r];
}
export const horaPorExtenso = (h, meia) => `${h}${meia ? ' e meia' : h === 1 ? ' hora' : ' horas'}`;

export const TEMPOS_JANELA = { sol: 'Um dia de sol', chuva: 'Chuva', neve: 'Neve', lua: 'Noite com lua', arco: 'Um arco-íris' };

/** Janela com o tempo lá fora. */
export function janela(c, x, y, w, h, tempo, cortina = null, moldura = '#ffffff') {
  const ceu = { sol: ['#5fc0ff', '#c9eeff'], chuva: ['#5b6b80', '#93a5b8'], neve: ['#a9c3dc', '#eaf4ff'], lua: ['#0c1440', '#2d3a86'], arco: ['#79c9ff', '#e2f6ff'] }[tempo];
  c.ret(x - 14, y - 14, w + 28, h + 28, c.grad(['#ffffff', '#d5d9e4']), 12);
  const id = `j${c.k += 1}`;
  c.defs.push(`<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/></clipPath>`);
  c.svg(`<g clip-path="url(#${id})">`);
  c.ret(x, y, w, h, c.grad(ceu));
  const chao = { sol: '#6cc24a', chuva: '#4d6b4a', neve: '#ffffff', lua: '#1d3a3a', arco: '#79cf57' }[tempo];
  c.elipse(x + w * 0.3, y + h * 1.12, w * 0.6, h * 0.35, chao);
  c.elipse(x + w * 0.85, y + h * 1.15, w * 0.5, h * 0.35, chao, 'opacity=".85"');
  if (tempo === 'sol') { c.elipse(x + w * 0.64, y + h * 0.27, w * 0.13, w * 0.13, '#ffd83b'); c.elipse(x + w * 0.64, y + h * 0.27, w * 0.19, w * 0.19, '#ffe98a', 'opacity=".4"'); }
  if (tempo === 'lua') {
    const lx = x + w * 0.65; const ly = y + h * 0.26; const lr = w * 0.13; c.forma(`M${lx} ${ly - lr} A${lr} ${lr} 0 1 0 ${lx + lr} ${ly + lr * 0.35} A${lr * 0.86} ${lr * 0.86} 0 0 1 ${lx} ${ly - lr} Z`, '#fff3b0');
    for (const [a, b] of [[0.12, 0.2], [0.3, 0.42], [0.42, 0.14], [0.2, 0.62], [0.55, 0.55]]) c.elipse(x + w * a, y + h * b, 4, 4, '#fff');
  }
  if (tempo === 'chuva') { c.elipse(x + w * 0.35, y + h * 0.2, w * 0.25, h * 0.12, '#3f4d5e'); c.elipse(x + w * 0.62, y + h * 0.17, w * 0.27, h * 0.13, '#4a596b'); for (let i = 0; i < 14; i += 1) c.linha(`M${x + w * (0.08 + i * 0.066)} ${y + h * (0.38 + ((i * 7) % 5) * 0.09)} l-9 26`, '#d7ecff', 5); }
  if (tempo === 'neve') for (let i = 0; i < 24; i += 1) c.elipse(x + w * ((i * 0.7549 + 0.3) % 1), y + h * 0.84 * ((i * 0.5698 + 0.2) % 1), 6, 6, '#fff');
  if (tempo === 'arco') ['#ff5a5a', '#ff9f1c', '#ffe14d', '#4cd97b', '#3aa0ff', '#9b5de5'].forEach((cor, i) => c.svg(`<circle cx="${x + w * 0.5}" cy="${y + h * 0.95}" r="${w * 0.5 - i * 12}" fill="none" stroke="${cor}" stroke-width="13"/>`));
  c.svg('</g>');
  c.ret(x + w / 2 - 6, y, 12, h, moldura); c.ret(x, y + h / 2 - 6, w, 12, moldura);
  c.ret(x - 24, y + h + 10, w + 48, 18, c.grad(['#ffffff', '#c6ccda']), 6);
  if (cortina) {
    const t = c.tinta(cortina, { x2: 1, y2: 0 });
    c.ret(x - 60, y - 44, w + 120, 14, '#8a6a4a', 7);
    c.forma(`M${x - 50} ${y - 34} H${x + w * 0.24} C${x + w * 0.2} ${y + h * 0.5} ${x + w * 0.02} ${y + h * 0.7} ${x - 10} ${y + h + 44} H${x - 50} Z`, t);
    c.forma(`M${x + w + 50} ${y - 34} H${x + w * 0.76} C${x + w * 0.8} ${y + h * 0.5} ${x + w * 0.98} ${y + h * 0.7} ${x + w + 10} ${y + h + 44} H${x + w + 50} Z`, t);
    return [x - 60, y - 44, w + 120, h + 96];
  }
  return [x - 14, y - 14, w + 28, h + 42];
}

/** Quadro na parede com um objeto dentro. */
export function quadro(c, x, y, w, h, icone, fundo = '#dff1ff', moldura = '#a8743c') {
  c.ret(x + 6, y + 10, w, h, '#000', 8, 'opacity=".18"');
  c.ret(x, y, w, h, c.grad([moldura, '#6d4519']), 8);
  c.ret(x + 16, y + 16, w - 32, h - 32, fundo, 3);
  const t = Math.min(w, h) * 0.66;
  c.icone(icone, x + w / 2, y + h / 2 + t / 2, t, { sombra: false });
  return [x, y, w, h];
}

export function sofa(c, x, y, w, h, cor) {
  const t = c.tinta(cor);
  c.sombra(x + w / 2, y + h, w * 0.52, 22);
  c.ret(x + 40, y + h - 26, 26, 30, '#5b3a1c', 5); c.ret(x + w - 66, y + h - 26, 26, 30, '#5b3a1c', 5);
  c.ret(x + 30, y, w - 60, h * 0.75, t, 44);
  c.linha(`M${x + w / 2} ${y + 22} V${y + h * 0.5}`, esc(cor), 5, 'opacity=".5"');
  c.ret(x + 40, y + h * 0.48, w - 80, h * 0.4, c.grad([cl(cor), med(cor)]), 26);
  c.linha(`M${x + w / 2} ${y + h * 0.52} V${y + h * 0.84}`, esc(cor), 5, 'opacity=".5"');
  c.ret(x, y + h * 0.3, 90, h * 0.64, t, 40); c.ret(x + w - 90, y + h * 0.3, 90, h * 0.64, t, 40);
  return [x, y, w, h];
}

export function tapete(c, x, y, rx, ry, cor, listra = '#ffffff') {
  c.elipse(x, y, rx, ry, med(cor)); c.elipse(x, y, rx * 0.86, ry * 0.8, listra, 'opacity=".55"'); c.elipse(x, y, rx * 0.78, ry * 0.7, med(cor)); c.elipse(x, y, rx * 0.4, ry * 0.34, cl(cor));
  return [x - rx, y - ry, 2 * rx, 2 * ry];
}

export function abajur(c, x, y, h, cor) {
  c.sombra(x, y, 60, 12);
  c.ret(x - 46, y - 16, 92, 16, '#6b4a2b', 8); c.ret(x - 6, y - h * 0.75, 12, h * 0.75, '#8a6a4a');
  c.elipse(x, y - h * 0.62, h * 0.3, h * 0.2, '#fff3b0', 'opacity=".35"');
  c.forma(`M${x - 46} ${y - h} H${x + 46} L${x + 82} ${y - h * 0.66} H${x - 82} Z`, c.tinta(cor));
  return [x - 82, y - h, 164, h * 0.36];
}

/** Carro de lado: x é o meio, y é a base das rodas. */
export function carro(c, x, y, w, cor, vira = false) {
  const h = w * 0.4;
  const p = (a, b) => `${(x + (vira ? -1 : 1) * a * w).toFixed(1)} ${(y - b * h).toFixed(1)}`;
  c.sombra(x, y, w * 0.52, 14, 0.3);
  c.forma(`M${p(-0.5, 0.2)} L${p(-0.5, 0.5)} Q${p(-0.5, 0.62)} ${p(-0.4, 0.62)} L${p(-0.32, 0.64)} L${p(-0.2, 0.98)} Q${p(-0.18, 1.04)} ${p(-0.12, 1.04)} L${p(0.12, 1.04)} Q${p(0.18, 1.04)} ${p(0.21, 0.98)} L${p(0.31, 0.66)} L${p(0.44, 0.58)} Q${p(0.5, 0.55)} ${p(0.5, 0.45)} L${p(0.5, 0.2)} Z`, c.tinta(cor));
  c.forma(`M${p(-0.25, 0.65)} L${p(-0.165, 0.93)} L${p(-0.015, 0.93)} L${p(-0.015, 0.65)} Z`, '#d5f0ff');
  c.forma(`M${p(0.02, 0.65)} L${p(0.02, 0.93)} L${p(0.155, 0.93)} L${p(0.245, 0.65)} Z`, '#d5f0ff');
  c.linha(`M${p(0, 0.6)} L${p(0, 0.24)}`, esc(cor), 3, 'opacity=".6"');
  c.linha(`M${p(-0.08, 0.52)} L${p(-0.03, 0.52)}`, '#fff', 5);
  c.elipse(x + (vira ? -1 : 1) * 0.475 * w, y - 0.44 * h, w * 0.02, h * 0.07, '#fff7c2');
  for (const a of [-0.29, 0.29]) { c.elipse(x + a * w, y - h * 0.18, h * 0.21, h * 0.21, '#1c1e26'); c.elipse(x + a * w, y - h * 0.18, h * 0.11, h * 0.11, '#c9ced9'); }
  return [x - w / 2, y - h * 1.04, w, h * 1.04];
}

/** Casa com porta colorida, número e janelas. */
export function casa(c, x, y, w, h, parede, telhado, porta, numero, acesas = 2) {
  c.ret(x, y - h, w, h, c.grad([cl(parede), med(parede)], { x2: 1 }));
  c.forma(`M${x - 26} ${y - h + 6} L${x + w / 2} ${y - h - w * 0.4} L${x + w + 26} ${y - h + 6} Z`, c.tinta(telhado));
  const jw = w * 0.2;
  [[0.1, 0.1], [0.7, 0.1]].forEach(([a, b], i) => {
    c.ret(x + w * a - 7, y - h + h * b - 7 + 20, jw + 14, jw + 14, '#fff', 5);
    c.ret(x + w * a, y - h + h * b + 20, jw, jw, i < acesas ? '#ffe680' : '#4a5a78', 2);
    c.ret(x + w * a + jw / 2 - 3, y - h + h * b + 20, 6, jw, '#fff'); c.ret(x + w * a, y - h + h * b + 17 + jw / 2, jw, 6, '#fff');
  });
  const pw = w * 0.3; const ph = h * 0.5; const px = x + w / 2 - pw / 2;
  c.ret(px - 9, y - ph - 9, pw + 18, ph + 9, '#fff', 7); c.ret(px, y - ph, pw, ph, c.tinta(porta), 5);
  c.elipse(px + pw * 0.82, y - ph * 0.45, 7, 7, '#ffe14d');
  const caixas = { porta: [px - 9, y - ph - 9, pw + 18, ph + 9], casa: [x, y - h, w, h], telhado: [x - 26, y - h - w * 0.4, w + 52, w * 0.4 + 6],
    acesas: [0.1, 0.7].slice(0, acesas).map((a) => [x + w * a - 7, y - h + h * 0.1 + 13, jw + 14, jw + 14]) };
  if (numero != null) {
    c.ret(x + w / 2 - 35, y - h + h * 0.14, 70, 48, '#fff', 8, 'stroke="#2b2e38" stroke-width="4"');
    c.texto(x + w / 2, y - h + h * 0.14 + 37, numero, 38);
    caixas.numero = [x + w / 2 - 35, y - h + h * 0.14, 70, 48];
  }
  return caixas;
}

export function guardaSol(c, x, y, t, cor, cor2 = 'Branco') {
  c.sombra(x + 26, y, t * 0.42, 16, 0.18);
  c.linha(`M${x} ${y - t * 0.95} L${x + 16} ${y}`, '#c9a26b', 13);
  const topo = y - t * 1.12;
  const base = y - t * 0.66;
  const n = 6;
  for (let i = 0; i < n; i += 1) {
    const a = x - t * 0.6 + (t * 1.2 * i) / n; const b = a + (t * 1.2) / n;
    c.forma(`M${x} ${topo} Q${(a + x) / 2 - (x - a) * 0.28} ${topo + 14} ${a} ${base} Q${(a + b) / 2} ${base + 22} ${b} ${base} Q${(b + x) / 2 - (x - b) * 0.28} ${topo + 14} ${x} ${topo} Z`, i % 2 ? med(cor2) : med(cor));
  }
  c.elipse(x, topo, 9, 9, '#fff');
  return [x - t * 0.6, topo - 6, t * 1.2, t * 0.56];
}

export function toalha(c, x, y, w, h, cor, listra = 'Branco') {
  c.forma(`M${x + h * 0.6} ${y} H${x + w + h * 0.6} L${x + w} ${y + h} H${x} Z`, med(cor));
  for (const k of [0.12, 0.8]) c.forma(`M${x + h * 0.6 + w * k} ${y} h${w * 0.08} l${-h * 0.6} ${h} h${-w * 0.08} Z`, med(listra));
  return [x, y, w + h * 0.6, h];
}

export function camiseta(c, x, y, t, cor) {
  c.forma(`M${x - t * 0.2} ${y} Q${x} ${y + t * 0.13} ${x + t * 0.2} ${y} L${x + t * 0.52} ${y + t * 0.2} L${x + t * 0.4} ${y + t * 0.42} L${x + t * 0.28} ${y + t * 0.35} V${y + t} H${x - t * 0.28} V${y + t * 0.35} L${x - t * 0.4} ${y + t * 0.42} L${x - t * 0.52} ${y + t * 0.2} Z`, c.tinta(cor), `stroke="${esc(cor)}" stroke-width="3"`);
  return [x - t * 0.52, y, t * 1.04, t];
}
export function calca(c, x, y, t, cor) {
  c.forma(`M${x - t * 0.26} ${y} H${x + t * 0.26} L${x + t * 0.32} ${y + t} H${x + t * 0.07} L${x} ${y + t * 0.36} L${x - t * 0.07} ${y + t} H${x - t * 0.32} Z`, c.tinta(cor), `stroke="${esc(cor)}" stroke-width="3"`);
  return [x - t * 0.32, y, t * 0.64, t];
}
export function vestido(c, x, y, t, cor) {
  c.forma(`M${x - t * 0.16} ${y} Q${x} ${y + t * 0.16} ${x + t * 0.16} ${y} L${x + t * 0.2} ${y + t * 0.36} L${x + t * 0.42} ${y + t} H${x - t * 0.42} L${x - t * 0.2} ${y + t * 0.36} Z`, c.tinta(cor), `stroke="${esc(cor)}" stroke-width="3"`);
  c.linha(`M${x - t * 0.2} ${y + t * 0.36} H${x + t * 0.2}`, '#ffffffcc', 8);
  return [x - t * 0.42, y, t * 0.84, t];
}
export function meia(c, x, y, t, cor, vira = false) {
  const s = vira ? -1 : 1;
  c.forma(`M${x - s * t * 0.15} ${y} H${x + s * t * 0.15} V${y + t * 0.58} Q${x + s * t * 0.5} ${y + t * 0.66} ${x + s * t * 0.46} ${y + t * 0.86} Q${x + s * t * 0.42} ${y + t} ${x + s * t * 0.18} ${y + t} Q${x - s * t * 0.15} ${y + t} ${x - s * t * 0.15} ${y + t * 0.7} Z`, c.tinta(cor), `stroke="${esc(cor)}" stroke-width="3"`);
  c.ret(x - t * 0.19, y - 4, t * 0.38, t * 0.17, '#fff', 6);
  return [x - t * 0.5, y - 4, t, t + 4];
}

export function barraca(c, x, y, w, cor) {
  const h = w * 0.62;
  c.sombra(x, y, w * 0.56, 20);
  c.forma(`M${x} ${y - h} L${x + w / 2} ${y} H${x - w / 2} Z`, c.tinta(cor));
  c.forma(`M${x} ${y - h} L${x + w * 0.17} ${y} H${x - w * 0.17} Z`, '#2a1f1a');
  c.forma(`M${x} ${y - h} L${x - w * 0.02} ${y - h * 0.35} L${x - w * 0.26} ${y} H${x - w * 0.17} Z`, cl(cor));
  c.linha(`M${x - w / 2} ${y} l-44 22 M${x + w / 2} ${y} l44 22`, '#e8dcc0', 4);
  c.linha(`M${x} ${y - h} v-20`, '#8a6a4a', 7);
  return [x - w / 2, y - h, w, h];
}

export function caneca(c, x, y, t, cor) {
  c.sombra(x, y, t * 0.5, 9);
  c.svg(`<ellipse cx="${x + t * 0.42}" cy="${y - t * 0.48}" rx="${t * 0.22}" ry="${t * 0.26}" fill="none" stroke="${med(cor)}" stroke-width="${t * 0.12}"/>`);
  c.ret(x - t * 0.4, y - t * 0.95, t * 0.8, t * 0.95, c.tinta(cor, { x2: 1, y2: 0 }), t * 0.12);
  c.elipse(x, y - t * 0.94, t * 0.4, t * 0.1, '#5a3218'); c.svg(`<ellipse cx="${x}" cy="${y - t * 0.94}" rx="${t * 0.4}" ry="${t * 0.1}" fill="none" stroke="${cl(cor)}" stroke-width="5"/>`);
  return [x - t * 0.42, y - t * 1.05, t * 1.08, t * 1.08];
}

export function livro(c, x, y, w, h, cor) {
  c.ret(x, y - h, w, h, c.tinta(cor, { x2: 1, y2: 0 }), 4); c.ret(x + w * 0.2, y - h * 0.86, w * 0.6, h * 0.07, '#ffffffbb'); c.ret(x + w * 0.2, y - h * 0.2, w * 0.6, h * 0.07, '#ffffffbb');
  return [x, y - h, w, h];
}

export function pipa(c, x, y, t, cor, cor2) {
  c.linha(`M${x} ${y + t * 0.6} C${x + 60} ${y + t} ${x - 60} ${y + t * 1.3} ${x + 30} ${y + t * 1.75}`, '#ffffff', 4);
  c.forma(`M${x} ${y - t * 0.6} L${x + t * 0.42} ${y - t * 0.1} L${x} ${y + t * 0.6} L${x - t * 0.42} ${y - t * 0.1} Z`, c.tinta(cor), 'stroke="#fff" stroke-width="5"');
  c.linha(`M${x} ${y - t * 0.6} V${y + t * 0.6} M${x - t * 0.42} ${y - t * 0.1} H${x + t * 0.42}`, '#ffffffcc', 4);
  for (const [a, b] of [[14, 0.95], [-6, 1.25], [14, 1.55]]) c.forma(`M${x + a} ${y + t * b} l-20 -11 v22 z M${x + a} ${y + t * b} l20 -11 v22 z`, med(cor2));
  return [x - t * 0.42, y - t * 0.6, t * 0.84, t * 1.2];
}

export function submarino(c, x, y, w, cor) {
  const h = w * 0.4;
  const t = c.tinta(cor);
  c.ret(x - w * 0.1, y - h * 0.95, w * 0.24, h * 0.5, t, 14); c.linha(`M${x + w * 0.04} ${y - h * 0.9} V${y - h * 1.3} H${x + w * 0.12}`, esc(cor), 13);
  c.forma(`M${x - w * 0.62} ${y - h * 0.35} L${x - w * 0.48} ${y} L${x - w * 0.62} ${y + h * 0.35} Z`, esc(cor));
  c.elipse(x, y, w * 0.5, h * 0.52, t);
  for (const a of [-0.22, 0.03, 0.28]) { c.elipse(x + a * w, y - 4, h * 0.17, h * 0.17, '#f4d35e'); c.elipse(x + a * w, y - 4, h * 0.12, h * 0.12, '#cdf3ff'); }
  return [x - w * 0.62, y - h * 1.3, w * 1.12, h * 1.85];
}

/** Placa de madeira com um texto. */
export function placa(c, x, y, w, h, texto, { tam = h * 0.55, fundo = '#c99458', fundo2 = '#8d5f2f', cor = '#3b2208', haste = 0 } = {}) {
  if (haste) c.ret(x - 9, y + h - 4, 18, haste, '#7a4f26');
  c.ret(x - w / 2 + 4, y + 7, w, h, '#000', 10, 'opacity=".2"');
  c.ret(x - w / 2, y, w, h, c.grad([fundo, fundo2]), 10); c.svg(`<rect x="${x - w / 2 + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="7" fill="none" stroke="#ffffff55" stroke-width="3"/>`);
  c.texto(x, y + h / 2 + tam * 0.36, texto, tam, cor);
  return [x - w / 2, y, w, h];
}

export function prateleira(c, x, y, w) {
  c.ret(x, y, w, 20, c.grad(['#c98f55', '#8a5a2b']), 5); c.ret(x + 40, y + 20, 16, 30, '#7a4f26', 3); c.ret(x + w - 56, y + 20, 16, 30, '#7a4f26', 3);
}

export function nuvem(c, x, y, t, op = 0.95) {
  for (const [a, b, r] of [[-0.35, 0, 0.22], [0, -0.1, 0.32], [0.35, 0, 0.24], [0.1, 0.06, 0.24], [-0.15, 0.06, 0.24]]) c.elipse(x + a * t, y + b * t, r * t, r * t * 0.8, '#fff', `opacity="${op}"`);
}

export function arvore(c, x, y, t, copa = ['#7ed957', '#2f9e44', '#1c6b2c']) {
  c.sombra(x, y, t * 0.3, 14); c.ret(x - t * 0.06, y - t * 0.42, t * 0.12, t * 0.42, c.grad(['#9a6a3a', '#5f3d1c'], { x2: 1, y2: 0 }), 6);
  const f = c.grad(copa, { radial: true });
  c.elipse(x - t * 0.2, y - t * 0.52, t * 0.23, t * 0.2, f); c.elipse(x + t * 0.2, y - t * 0.52, t * 0.23, t * 0.2, f); c.elipse(x, y - t * 0.7, t * 0.3, t * 0.28, f);
}
export function pinheiro(c, x, y, t) {
  c.ret(x - t * 0.05, y - t * 0.16, t * 0.1, t * 0.16, '#5f3d1c');
  for (const [a, w] of [[0.12, 0.34], [0.36, 0.27], [0.58, 0.2]]) c.forma(`M${x} ${y - t * (a + 0.42)} L${x + t * w} ${y - t * a} H${x - t * w} Z`, c.grad(['#3f9a5a', '#1d5a34']));
}

export function peixe(c, x, y, t, cor, vira = false) {
  const s = vira ? 1 : -1; // -1: nada para a esquerda
  c.forma(`M${x - s * t * 0.3} ${y} L${x - s * t * 0.58} ${y - t * 0.24} Q${x - s * t * 0.5} ${y} ${x - s * t * 0.58} ${y + t * 0.24} Z`, esc(cor));
  c.forma(`M${x - s * t * 0.08} ${y - t * 0.2} Q${x - s * t * 0.1} ${y - t * 0.42} ${x - s * t * 0.28} ${y - t * 0.36} L${x - s * t * 0.2} ${y - t * 0.12} Z`, esc(cor));
  c.elipse(x, y, t * 0.42, t * 0.27, c.tinta(cor));
  c.svg(`<path d="M${x + s * t * 0.12} ${y - t * 0.24} Q${x + s * t * 0.02} ${y} ${x + s * t * 0.12} ${y + t * 0.24}" fill="none" stroke="#ffffff" stroke-width="7" opacity=".7"/>`);
  c.elipse(x + s * t * 0.25, y - t * 0.05, t * 0.065, t * 0.065, '#fff'); c.elipse(x + s * t * 0.265, y - t * 0.05, t * 0.036, t * 0.036, '#111');
  return [x - t * 0.58, y - t * 0.38, t * 1.05, t * 0.7];
}
