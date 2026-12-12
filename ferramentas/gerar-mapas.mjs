// Uso: node ferramentas/gerar-mapas.mjs <brasil-uf.json> <countries-110m.json>
// Gera site/js/comum/mapas.js a partir da malha das UFs (IBGE) e dos países (Natural Earth).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { geometria, projetar } from '../site/js/core/mapa.js';

const [, , arqUf, arqPaises] = process.argv;
if (!arqUf || !arqPaises) {
  console.error('Uso: node ferramentas/gerar-mapas.mjs <brasil-uf.json> <countries-110m.json>');
  process.exit(1);
}

const UF = { 11: 'RO', 12: 'AC', 13: 'AM', 14: 'RR', 15: 'PA', 16: 'AP', 17: 'TO', 21: 'MA', 22: 'PI', 23: 'CE', 24: 'RN', 25: 'PB', 26: 'PE', 27: 'AL', 28: 'SE', 29: 'BA', 31: 'MG', 32: 'ES', 33: 'RJ', 35: 'SP', 41: 'PR', 42: 'SC', 43: 'RS', 50: 'MS', 51: 'MT', 52: 'GO', 53: 'DF' };

const SUL_AMERICA = ['Argentina', 'Bolivia', 'Chile', 'Colombia', 'Ecuador', 'Guyana', 'Paraguay', 'Peru', 'Suriname', 'Uruguay', 'Venezuela', 'French Guiana', 'Falkland Is.', 'Panama'];

/** Número com 1 casa, sem zeros inúteis (0.5 -> .5, -0.5 -> -.5). */
const num = (n) => {
  const t = (Math.round(n * 10) / 10).toString();
  return t.replace(/^(-?)0\./, '$1.');
};
/** Espaço só quando o número não começa com '-'. */
const sep = (t) => (t[0] === '-' ? t : ` ${t}`);

/** Anéis -> subpaths compactos com coordenadas projetadas. */
function caminho(mapa, aneis) {
  let d = '';
  for (const anel of aneis) {
    const pts = [];
    let ult = null;
    // anel que cruza a linha de data (Rússia, Fiji): segue contínuo para fora da borda,
    // em vez de riscar uma linha horizontal de um lado ao outro do mapa
    let ajuste = 0;
    let lonAnt = null;
    for (const [lon0, lat] of anel) {
      if (lonAnt != null && lon0 + ajuste - lonAnt > 180) ajuste -= 360;
      else if (lonAnt != null && lon0 + ajuste - lonAnt < -180) ajuste += 360;
      const lon = lon0 + ajuste;
      lonAnt = lon;
      const { x, y } = projetar(mapa, lat, lon);
      const p = [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
      if (ult && Math.hypot(p[0] - ult[0], p[1] - ult[1]) < 0.8) continue;
      pts.push(p);
      ult = p;
    }
    if (pts.length > 1 && pts[0][0] === pts.at(-1)[0] && pts[0][1] === pts.at(-1)[1]) pts.pop();
    if (pts.length < 3) continue;
    d += `M${num(pts[0][0])}${sep(num(pts[0][1]))}l`;
    let txt = '';
    for (let i = 1; i < pts.length; i += 1) {
      txt += sep(num(pts[i][0] - pts[i - 1][0])) + sep(num(pts[i][1] - pts[i - 1][1]));
    }
    d += txt.replace(/^ /, '') + 'z';
  }
  return d;
}

const aneisDe = (geo) => (geo.type === 'Polygon' ? [geo.coordinates] : geo.coordinates).flat();

/** Decodifica TopoJSON (arcos quantizados em delta). */
function decodificarTopo(topo, objeto) {
  const { scale, translate } = topo.transform;
  const arcos = topo.arcs.map((arco) => {
    let x = 0;
    let y = 0;
    return arco.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
    });
  });
  const arco = (i) => (i >= 0 ? arcos[i] : [...arcos[~i]].reverse());
  const anel = (indices) => {
    const pts = [];
    indices.forEach((i, n) => pts.push(...(n ? arco(i).slice(1) : arco(i))));
    return pts;
  };
  return topo.objects[objeto].geometries.map((g) => {
    const poligonos = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
    return { nome: g.properties?.name, aneis: poligonos.flat().map(anel) };
  });
}

const uf = JSON.parse(readFileSync(arqUf, 'utf8'));
const paises = decodificarTopo(JSON.parse(readFileSync(arqPaises, 'utf8')), 'countries').filter((p) => p.nome !== 'Antarctica');

const gb = geometria('brasil');
const gm = geometria('mundo');
const estados = uf.features
  .map((f) => ({ uf: UF[String(f.properties.codarea)], d: caminho('brasil', aneisDe(f.geometry)) }))
  .sort((a, b) => a.uf.localeCompare(b.uf));
const faltando = Object.values(UF).filter((s) => !estados.some((e) => e.uf === s));
if (faltando.length) throw new Error(`UFs sem geometria: ${faltando}`);

const vizinhos = paises.filter((p) => SUL_AMERICA.includes(p.nome)).map((p) => caminho('brasil', p.aneis)).join('');
const terra = paises.map((p) => caminho('mundo', p.aneis)).join('');

const saida = `// Gerado por ferramentas/gerar-mapas.mjs. Não editar à mão.
// Fontes: IBGE (malha das UFs) e Natural Earth (países, domínio público).
export const DESENHO_MAPAS = ${JSON.stringify({
  brasil: { largura: gb.largura, altura: gb.altura, estados, vizinhos },
  mundo: { largura: gm.largura, altura: gm.altura, terra },
})};
`;
const destino = fileURLToPath(new URL('../site/js/comum/mapas.js', import.meta.url));
writeFileSync(destino, saida);
console.log(`mapas.js: ${(saida.length / 1024).toFixed(1)} KB (estados ${estados.length}, países ${paises.length})`);
