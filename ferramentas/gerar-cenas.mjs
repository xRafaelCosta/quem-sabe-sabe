// Jogo da Memória: gera as imagens (site/img/memoria/) e o banco de perguntas (cena-gerais.json).
// As cenas ficam em ferramentas/cenas/: cada uma é desenhada em algumas versões, com cores,
// quantidades e objetos diferentes, e as perguntas saem do que foi desenhado de verdade.
//
// Uso (na raiz do projeto):
//   npm i --no-save @iconify-json/fluent-emoji     os objetos (Microsoft, licença MIT)
//   node ferramentas/gerar-cenas.mjs [--so praia] [--previa pasta]
// Precisa do playwright instalado (global serve) e do Chrome. Depois: npm run validar e gravar a voz.
// A imagem é sempre a mesma para a mesma versão. Se uma pergunta mudar, apague o mp3 dela.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Cena, criarSorteio, LARGURA, ALTURA } from './cenas/desenho.mjs';
import { CENAS } from './cenas/cenas.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(join(raiz, 'package.json'));
const arg = (nome) => { const i = process.argv.indexOf(nome); return i > 0 ? process.argv[i + 1] : null; };
const so = arg('--so');
const previa = arg('--previa');

const icones = req('@iconify-json/fluent-emoji/icons.json');
let chromium;
try { ({ chromium } = req('playwright')); } catch { ({ chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright')); }

const pastaImg = previa ?? join(raiz, 'site', 'img', 'memoria');
mkdirSync(pastaImg, { recursive: true });

/** Vira pergunta do banco: as 4 alternativas, com a certa bem distribuída entre A, B, C e D. */
function fechar(q, letra, s) {
  if (q.numero != null) {
    // números seguidos, em ordem; a certa cai na letra pedida (sem número negativo)
    const pos = Math.min(letra, q.numero);
    const alternativas = [0, 1, 2, 3].map((i) => String(q.numero - pos + i));
    return { alternativas, correta: pos };
  }
  const alternativas = s.embaralhar(q.erradas);
  alternativas.splice(letra, 0, q.certa);
  return { alternativas, correta: letra };
}

/** Avisa quando um objeto cobre outro (a caixa do desenho tem folga, então só conta de 30% para cima). */
function conferirCobertos(nome, zonas) {
  zonas.forEach((a, i) => zonas.slice(i + 1).forEach((b) => {
    const [ax, ay, aw, ah] = a.caixa; const [bx, by, bw, bh] = b.caixa;
    const w = Math.min(ax + aw, bx + bw) - Math.max(ax, bx); const h = Math.min(ay + ah, by + bh) - Math.max(ay, by);
    if (w > 0 && h > 0 && (w * h) / Math.min(aw * ah, bw * bh) > 0.3) console.log(`AVISO ${nome}: ${a.nome} e ${b.nome} se cobrem`);
  }));
}

const banco = [];
const svgs = [];
const uso = [0, 0, 0, 0];
for (const { id, versoes, montar } of CENAS) {
  if (so && !id.includes(so)) continue;
  for (let v = 1; v <= versoes; v += 1) {
    const nome = `${id}-${v}`;
    const s = criarSorteio(id, v);
    const c = new Cena(nome, s, icones);
    montar(c, s, v);
    conferirCobertos(nome, c.zonas);
    svgs.push({ nome, svg: c.montar() });
    const vistas = new Set();
    for (const q of c.perguntas) {
      const chave = `${q.pergunta} ${q.certa ?? ''}`;
      if (vistas.has(chave)) throw new Error(`${nome}: pergunta repetida "${q.pergunta}"`);
      vistas.add(chave);
      // a letra menos usada até agora (empate: sorteio)
      const menor = Math.min(...uso);
      const letra = s.qualquer([0, 1, 2, 3].filter((i) => uso[i] === menor));
      const f = fechar(q, letra, s);
      uso[f.correta] += 1;
      banco.push({
        id: `me-gerais-${String(banco.length + 1).padStart(3, '0')}`, tipo: 'cena', categoria: 'gerais', dificuldade: q.dificuldade,
        cena: nome, pergunta: q.pergunta, ...f, marcas: q.marcas,
      });
    }
  }
}

const navegador = await chromium.launch({ channel: 'chrome' });
async function fotografar(lista) {
  const pagina = await navegador.newPage({ viewport: { width: LARGURA, height: ALTURA } });
  const cdp = await pagina.context().newCDPSession(pagina);
  for (const { nome, svg } of lista) {
    for (const [sufixo, w, h, q] of [['', LARGURA, ALTURA, 82], ['-cel', 960, 540, 78]]) {
      await pagina.setViewportSize({ width: w, height: h });
      await pagina.setContent(`<body style="margin:0;background:#fff;width:${w}px;height:${h}px">${svg}</body>`);
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'webp', quality: q });
      writeFileSync(join(pastaImg, `${nome}${sufixo}.webp`), Buffer.from(data, 'base64'));
    }
  }
}
const partes = [0, 1, 2].map((k) => svgs.filter((_, i) => i % 3 === k));
await Promise.all(partes.map(fotografar));
await navegador.close();

const linhas = `[\n${banco.map((q) => JSON.stringify(q)).join(',\n')}\n]\n`;
if (previa) writeFileSync(join(previa, 'perguntas.json'), linhas);
else if (!so) writeFileSync(join(raiz, 'site', 'dados', 'perguntas', 'cena-gerais.json'), linhas);
console.log(`${svgs.length} imagens, ${banco.length} perguntas; certa em A/B/C/D: ${uso.join('/')}`);
