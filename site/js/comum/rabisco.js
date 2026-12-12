// Rabisco: formato do desenho, regras para aplicar ações e traçado compartilhado.
// Puro (sem DOM): roda no Node. O "ctx" do traçado é um CanvasRenderingContext2D
// já escalado para a área lógica LARGURA x ALTURA.
export const LARGURA = 1000;
export const ALTURA = 750;
export const CORES = ['#1b1b1b', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#6d4c41', '#ffffff'];
export const ESPESSURAS = [6, 14, 30];
export const MAX_TRACOS = 300;
export const MAX_PONTOS = 12000;

export function contarPontos(tracos) {
  let total = 0;
  for (const t of tracos) total += t.p.length / 2;
  return total;
}

const limitar = (v, max) => Math.min(max, Math.max(0, Math.round(v)));

// devolve lista de coordenadas válidas (recortadas) ou null
function limparPontos(p) {
  if (!Array.isArray(p) || p.length === 0 || p.length % 2 !== 0) return null;
  const saida = new Array(p.length);
  for (let i = 0; i < p.length; i += 2) {
    const x = p[i];
    const y = p[i + 1];
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    saida[i] = limitar(x, LARGURA);
    saida[i + 1] = limitar(y, ALTURA);
  }
  return saida;
}

const indiceValido = (v, tam) => Number.isInteger(v) && v >= 0 && v < tam;

export function aplicarAcao(tracos, acao) {
  if (!Array.isArray(tracos) || !acao || typeof acao !== 'object') return tracos;
  if (acao.op === 'limpar') return tracos.length ? [] : tracos;
  if (acao.op === 'desfazer') return tracos.length ? tracos.slice(0, -1) : tracos;
  if (acao.op !== 'traco') return tracos;

  const { n } = acao;
  if (!Number.isInteger(n) || (n !== tracos.length && n !== tracos.length - 1) || n < 0) return tracos;
  let p = limparPontos(acao.p);
  if (!p) return tracos;

  const livre = MAX_PONTOS - contarPontos(tracos);
  if (livre <= 0) return tracos;
  if (p.length / 2 > livre) p = p.slice(0, livre * 2);

  if (n === tracos.length) {
    if (tracos.length >= MAX_TRACOS) return tracos;
    if (!indiceValido(acao.cor, CORES.length) || !indiceValido(acao.esp, ESPESSURAS.length)) return tracos;
    return [...tracos, { cor: acao.cor, esp: acao.esp, p }];
  }
  const ultimo = tracos[n];
  return [...tracos.slice(0, n), { cor: ultimo.cor, esp: ultimo.esp, p: ultimo.p.concat(p) }];
}

// ---------------------------------------------------------------- traçado
// Desenha os pontos novos de um traço (a partir do ponto "de"), suavizando por
// curvas quadráticas entre pontos médios. O mesmo código roda no celular e na TV.
export function desenharTraco(ctx, traco, de = 0) {
  const p = traco.p;
  const n = p.length / 2;
  if (n === 0 || de >= n) return;
  const cor = CORES[traco.cor];
  const larg = ESPESSURAS[traco.esp];
  ctx.strokeStyle = cor;
  ctx.fillStyle = cor;
  ctx.lineWidth = larg;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (n === 1) {
    ctx.beginPath();
    ctx.arc(p[0], p[1], larg / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const mx = (i) => (p[2 * i] + p[2 * i + 2]) / 2;
  const my = (i) => (p[2 * i + 1] + p[2 * i + 3]) / 2;
  ctx.beginPath();
  const k0 = Math.max(de, 1);
  if (k0 === 1) ctx.moveTo(p[0], p[1]);
  else ctx.moveTo(mx(k0 - 2), my(k0 - 2));
  for (let k = k0; k < n; k += 1) {
    if (k === 1) ctx.lineTo(mx(0), my(0));
    else ctx.quadraticCurveTo(p[2 * (k - 1)], p[2 * (k - 1) + 1], mx(k - 1), my(k - 1));
  }
  ctx.lineTo(p[2 * (n - 1)], p[2 * (n - 1) + 1]);
  ctx.stroke();
}

// Desenha só o que é novo. "feito" = pontos já desenhados por traço (lista de números).
// Se algo diminuiu (desfazer/limpar) redesenha tudo. Devolve o novo "feito".
export function pintarIncremental(ctx, tracos, feito) {
  let refazer = tracos.length < feito.length;
  for (let i = 0; !refazer && i < feito.length; i += 1) {
    if (tracos[i].p.length / 2 < feito[i]) refazer = true;
  }
  let base = feito;
  if (refazer) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, LARGURA, ALTURA);
    base = [];
  }
  const novo = new Array(tracos.length);
  for (let i = 0; i < tracos.length; i += 1) {
    const ja = base[i] || 0;
    const total = tracos[i].p.length / 2;
    if (total > ja) desenharTraco(ctx, tracos[i], ja);
    novo[i] = total;
  }
  return novo;
}
