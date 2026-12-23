// Jogo da Memória: uma imagem fica alguns segundos na tela, some, e vem uma pergunta sobre ela.
// Cada imagem tem várias perguntas no banco (tipo 'cena'); na mesma rodada ela pode voltar com outra.
import { embaralhar, sortear } from './aleatorio.js';

/** Os dois tamanhos da imagem de uma pergunta: a da TV e a do celular de quem joga longe. */
export function imagemDaCena(q) {
  return { tv: `img/memoria/${q.cena}.webp`, cel: `img/memoria/${q.cena}-cel.webp` };
}

/** Imagens diferentes numa rodada de `n` perguntas: um terço das perguntas repete uma imagem já vista. */
export function imagensNaRodada(n) {
  return Math.max(1, Math.ceil((n * 2) / 3));
}

/** 'praia-2' → 'praia': as versões de um lugar são parecidas e não saem na mesma rodada. */
const lugarDaCena = (cena) => cena.replace(/-\d+$/, '');

/**
 * A ordem das imagens da rodada (índices de 0 a nImagens − 1). Todas aparecem; as que sobram
 * repetem uma já vista, nunca logo em seguida, primeiro as que apareceram menos vezes.
 */
export function ordemDasImagens(n, nImagens, rng) {
  const ordem = [];
  const vezes = [];
  let repetir = n - nImagens;
  while (ordem.length < n) {
    const novas = nImagens - vezes.length;
    const ultima = ordem[ordem.length - 1];
    let podem = vezes.map((_, i) => i).filter((i) => i !== ultima);
    if (!novas && !podem.length) podem = [ultima]; // só uma imagem na rodada
    const repete = repetir > 0 && podem.length && (!novas || rng() < repetir / (repetir + novas));
    if (repete) {
      const menos = Math.min(...podem.map((i) => vezes[i]));
      const i = sortear(podem.filter((x) => vezes[x] === menos), rng);
      vezes[i] += 1;
      repetir -= 1;
      ordem.push(i);
    } else {
      vezes.push(1);
      ordem.push(vezes.length - 1);
    }
  }
  return ordem;
}

/** Desenhos e fotos se alternam, começando por um dos dois no sorteio; quando um acaba, segue o outro. */
function alternar(desenhos, fotos, rng) {
  const [a, b] = rng() < 0.5 ? [desenhos, fotos] : [fotos, desenhos];
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter(Boolean);
}

/**
 * Escolhe as imagens da rodada: fora as que já saíram na partida, um lugar de cada, as menos vistas
 * antes, metade desenho e metade foto de verdade.
 */
function escolherImagens(quantas, porImagem, usadasAgora, historico, rng) {
  const vistas = (cena) => porImagem.get(cena).filter((q) => historico.has(q.id)).length;
  const naPartida = (cena) => porImagem.get(cena).some((q) => usadasAgora.has(q.id));
  const fila = embaralhar([...porImagem.keys()], rng)
    .sort((a, b) => Number(naPartida(a)) - Number(naPartida(b)) || vistas(a) - vistas(b));
  const lugares = new Set();
  const umaDeCada = fila.filter((c) => !lugares.has(lugarDaCena(c)) && lugares.add(lugarDaCena(c)));
  const ehFoto = (cena) => Boolean(porImagem.get(cena)[0].foto);
  const escolhidas = alternar(umaDeCada.filter((c) => !ehFoto(c)), umaDeCada.filter(ehFoto), rng);
  // rodada com mais imagens do que lugares: completa com outras versões
  return [...escolhidas, ...fila.filter((c) => !escolhidas.includes(c))].slice(0, quantas);
}

/**
 * As perguntas da rodada, já como múltipla escolha (as alternativas ficam na ordem do banco: a voz
 * gravada diz a letra). `escolher(lista, repetida, k)` decide qual pergunta sai entre as livres.
 */
export function montarRodadaDeCenas(n, cenas, { historico, usadasAgora, rng, escolher }) {
  const porImagem = new Map();
  for (const q of cenas) porImagem.set(q.cena, [...(porImagem.get(q.cena) ?? []), q]);
  if (!porImagem.size) return [];
  const imagens = escolherImagens(Math.min(imagensNaRodada(n), porImagem.size), porImagem, usadasAgora, historico, rng);
  const vistas = new Set();
  const perguntas = [];
  for (const [k, i] of ordemDasImagens(n, imagens.length, rng).entries()) {
    const cena = imagens[i];
    const livres = porImagem.get(cena).filter((q) => !usadasAgora.has(q.id));
    const novas = livres.filter((q) => !historico.has(q.id));
    const q = livres.length ? escolher(novas.length ? novas : livres, vistas.has(cena), k) : null;
    if (!q) continue;
    usadasAgora.add(q.id);
    perguntas.push({ ...q, tipo: 'multipla', imagemRepetida: vistas.has(cena) });
    vistas.add(cena);
  }
  return perguntas;
}
