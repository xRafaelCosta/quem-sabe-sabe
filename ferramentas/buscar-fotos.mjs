// Onde Fica Isso?: monta o banco de fotos a partir de ferramentas/fotos-lugares.json.
// Para cada lugar acha a foto livre no Wikimedia Commons (a imagem principal do item da
// Wikidata, ou a do artigo da Wikipédia em inglês), confere a licença e guarda a atribuição.
// As fotos não são baixadas: a TV e os celulares carregam direto do Commons.
//
// Uso (na raiz do projeto):
//   node ferramentas/buscar-fotos.mjs            gera site/dados/perguntas/foto-*.json
//   node ferramentas/buscar-fotos.mjs --conferir  além disso, testa se cada endereço abre
// Para trocar a foto de um lugar, ponha "arquivo": "Nome no Commons.jpg" no item da lista.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const LISTA = join(RAIZ, 'ferramentas', 'fotos-lugares.json');
const SAIDA = join(RAIZ, 'site', 'dados', 'perguntas');
const RELATORIO = join(RAIZ, 'ferramentas', 'fotos-relatorio.json');
const UA = 'QuemSabeSabe/1.0 (jogo de quiz; github.com/xRafaelCosta/quem-sabe-sabe)';
const LARGURA_TV = 1280;
const LARGURA_CEL = 500;
const conferir = process.argv.includes('--conferir');

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// Respostas guardadas em disco: rodar de novo não repete consultas (a Wikimedia limita a taxa)
const CACHE = join(RAIZ, 'ferramentas', '.cache-fotos.json');
const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
let ultimaConsulta = 0;

async function api(base, params) {
  const chave = `${base}?${new URLSearchParams(params)}`;
  if (cache[chave]) return cache[chave];
  const d = await consultar(base, params);
  cache[chave] = d;
  writeFileSync(CACHE, JSON.stringify(cache));
  return d;
}

async function consultar(base, params) {
  // GET em lotes pequenos (POST anônimo leva 429 e endereço longo demais é recusado)
  const corpo = new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  let status = null;
  for (let tentativa = 0; tentativa < 6; tentativa += 1) {
    // no máximo uma consulta por segundo
    await dormir(Math.max(0, ultimaConsulta + 1000 - Date.now()));
    ultimaConsulta = Date.now();
    const r = await fetch(`${base}?${corpo}`, { headers: { 'User-Agent': UA } }).catch((e) => ({ ok: false, status: e.message }));
    if (r.ok) return r.json();
    status = r.status;
    const espera = Number(r.headers?.get?.('retry-after')) || 5;
    await dormir((espera + 2) * 1000 * (tentativa + 1));
  }
  throw new Error(`falhou (${status}): ${base} ${String(corpo).slice(0, 200)}`);
}

function lotes(lista, n = 50) {
  const out = [];
  for (let i = 0; i < lista.length; i += n) out.push(lista.slice(i, i + n));
  return out;
}

const semTags = (s) => String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const semConsulta = (u) => String(u ?? '').split('?')[0];

/** Licenças aceitas: domínio público, CC0, CC BY e CC BY-SA (com a atribuição). */
function licencaLivre(nome) {
  return /^(CC0|Public domain|PD\b|CC BY(-SA)? \d|FAL)/i.test(nome ?? '');
}

/** Encurta o autor ("Foto: ...") para caber no rodapé da TV. */
function autorCurto(meta) {
  let a = semTags(meta.Artist?.value) || semTags(meta.Credit?.value);
  a = a.replace(/^(Photo|Foto|Photograph(ed)?|Picture)\s*(by|:)?\s*/i, '').replace(/\s*\(talk\)$/i, '');
  if (/^(Own work|Trabalho próprio|Unknown|Desconhecido)/i.test(a) || !a) a = '';
  return a.length > 48 ? `${a.slice(0, 46).trim()}…` : a;
}

async function principal() {
  const lugares = JSON.parse(readFileSync(LISTA, 'utf8'));
  const problemas = [];

  // 1) artigo da Wikipédia em inglês → item da Wikidata e imagem do artigo
  const porTitulo = new Map();
  const titulos = [...new Set(lugares.filter((l) => !l.arquivo).map((l) => l.titulo_en))];
  for (const lote of lotes(titulos, 20)) {
    const d = await api('https://en.wikipedia.org/w/api.php', {
      action: 'query', prop: 'pageprops|pageimages', ppprop: 'wikibase_item|page_image_free', piprop: 'name',
      titles: lote.join('|'), redirects: '1',
    });
    const destino = new Map(lote.map((t) => [t, t]));
    for (const n of d.query.normalized ?? []) destino.set(n.from, n.to);
    for (const rd of d.query.redirects ?? []) {
      for (const [k, v] of destino) if (v === rd.from) destino.set(k, rd.to);
    }
    const paginas = new Map((d.query.pages ?? []).map((p) => [p.title, p]));
    for (const t of lote) {
      const p = paginas.get(destino.get(t));
      porTitulo.set(t, p && !p.missing ? { qid: p.pageprops?.wikibase_item, livre: p.pageprops?.page_image_free, imagem: p.pageimage } : null);
    }
    await dormir(300);
  }

  // 2) imagem principal (P18) do item da Wikidata (uma consulta por item: o item inteiro
  // é grande demais e a Wikidata responde 429 a lotes)
  const qids = [...new Set([...porTitulo.values()].filter((x) => x?.qid).map((x) => x.qid))];
  const p18 = new Map();
  for (const id of qids) {
    const d = await api('https://www.wikidata.org/w/api.php', { action: 'wbgetclaims', entity: id, property: 'P18' });
    const lista = d.claims?.P18 ?? [];
    const v = lista.find((c) => c.rank === 'preferred') ?? lista[0];
    if (v?.mainsnak?.datavalue?.value) p18.set(id, v.mainsnak.datavalue.value);
  }

  // 3) candidatos por lugar: o arquivo escolhido à mão, a P18, a imagem do artigo
  const candidatos = lugares.map((l) => {
    if (l.arquivo) return [l.arquivo];
    const w = porTitulo.get(l.titulo_en);
    if (!w) return [];
    return [...new Set([p18.get(w.qid), w.livre, w.imagem].filter(Boolean).map((a) => a.replace(/_/g, ' ')))];
  });

  // 4) informações de cada arquivo no Commons (licença, autor, miniatura)
  const arquivos = [...new Set(candidatos.flat())];
  const info = new Map();
  for (const lote of lotes(arquivos, 12)) {
    const d = await api('https://commons.wikimedia.org/w/api.php', {
      action: 'query', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: String(LARGURA_TV),
      titles: lote.map((a) => `File:${a}`).join('|'),
    });
    const nomes = new Map(lote.map((a) => [`File:${a}`, a]));
    for (const n of d.query.normalized ?? []) nomes.set(n.to, nomes.get(n.from));
    for (const p of d.query.pages ?? []) {
      const ii = p.imageinfo?.[0];
      if (!ii || p.missing) continue;
      info.set(nomes.get(p.title) ?? p.title.replace(/^File:/, ''), ii);
    }
    await dormir(300);
  }

  // 5) monta as perguntas
  const saida = { mundo: [], brasil: [] };
  lugares.forEach((l, i) => {
    let escolhido = null;
    const motivos = [];
    for (const arq of candidatos[i]) {
      const ii = info.get(arq);
      if (!ii) { motivos.push(`${arq}: não está no Commons`); continue; }
      const meta = ii.extmetadata ?? {};
      const lic = semTags(meta.LicenseShortName?.value);
      if (!/^image\/(jpeg|png|webp)$/.test(ii.mime)) { motivos.push(`${arq}: formato ${ii.mime}`); continue; }
      if (ii.width < 800) { motivos.push(`${arq}: pequena (${ii.width}px)`); continue; }
      if (!licencaLivre(lic)) { motivos.push(`${arq}: licença ${lic}`); continue; }
      // miniatura montada a partir do original (a API às vezes devolve o original inteiro)
      const original = semConsulta(ii.url);
      const miniatura = (w) => {
        if (ii.width <= w) return original;
        const m = original.match(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/(\w\/\w\w)\/([^/]+)$/);
        return m ? `https://upload.wikimedia.org/wikipedia/commons/thumb/${m[1]}/${m[2]}/${w}px-${m[2]}` : semConsulta(ii.thumburl ?? original);
      };
      const tv = miniatura(LARGURA_TV);
      const cel = miniatura(LARGURA_CEL);
      escolhido = {
        tv, cel,
        largura: Math.min(ii.width, LARGURA_TV),
        altura: Math.round(ii.height * Math.min(1, LARGURA_TV / ii.width)),
        autor: autorCurto(meta),
        licenca: lic,
        licencaUrl: semConsulta(meta.LicenseUrl?.value) || null,
        pagina: semConsulta(ii.descriptionurl),
        arquivo: arq,
      };
      break;
    }
    if (!escolhido) {
      problemas.push({ chave: l.chave, titulo_en: l.titulo_en, motivo: motivos.join('; ') || 'sem imagem na Wikidata nem no artigo' });
      return;
    }
    const lista = saida[l.mapa];
    lista.push({
      id: `fo-${l.mapa}-${String(lista.length + 1).padStart(3, '0')}`,
      tipo: 'foto', categoria: l.mapa, dificuldade: l.dificuldade, estilo: l.foto,
      lugar: l.lugar, onde: l.onde, mapa: l.mapa, lat: l.lat, lon: l.lon,
      chave: l.chave,
      imagem: escolhido,
    });
  });

  // 6) confere se as miniaturas abrem (o Commons recusa larguras fora do padrão)
  if (conferir) {
    const todas = [...saida.mundo, ...saida.brasil];
    let falhas = 0;
    for (const lote of lotes(todas, 1)) {
      await Promise.all(lote.map(async (q) => {
        for (const campo of ['tv', 'cel']) {
          const r = await fetch(q.imagem[campo], { method: 'HEAD', headers: { 'User-Agent': UA } }).catch(() => null);
          if (!r?.ok) {
            falhas += 1;
            problemas.push({ chave: q.chave, motivo: `${campo} não abre (${r?.status ?? 'rede'}): ${q.imagem[campo]}` });
          }
        }
      }));
      await dormir(1500);
    }
    console.log(`conferidas ${todas.length * 2} miniaturas, ${falhas} com problema`);
  }

  for (const mapa of Object.keys(saida)) {
    const linhas = saida[mapa].map((q) => ` ${JSON.stringify(q)}`).join(',\n');
    writeFileSync(join(SAIDA, `foto-${mapa}.json`), `[\n${linhas}\n]\n`);
  }
  // créditos de todas as fotos (a licença CC BY pede autor, licença e link)
  const creditos = [...saida.brasil, ...saida.mundo].map((q) => `| ${q.lugar} (${q.onde}) | ${q.imagem.autor || 'não informado'} | `
    + `${q.imagem.licencaUrl ? `[${q.imagem.licenca}](${q.imagem.licencaUrl})` : q.imagem.licenca} | [${q.imagem.arquivo.replace(/\|/g, '/')}](${q.imagem.pagina}) |`);
  writeFileSync(join(RAIZ, 'docs', 'CREDITOS-FOTOS.md'), `# Créditos das fotos (Onde Fica Isso?)\n\n`
    + 'Todas as fotos são do [Wikimedia Commons](https://commons.wikimedia.org), com licença livre. '
    + 'O jogo não altera as imagens e mostra o crédito de cada uma na tela. Lista gerada por `ferramentas/buscar-fotos.mjs`.\n\n'
    + `| Lugar | Autor | Licença | Arquivo |\n|---|---|---|---|\n${creditos.join('\n')}\n`);
  writeFileSync(RELATORIO, `${JSON.stringify(problemas, null, 1)}\n`);
  console.log(`fotos: mundo ${saida.mundo.length}, brasil ${saida.brasil.length}; sem foto boa: ${problemas.length} (ver ferramentas/fotos-relatorio.json)`);
}

principal().catch((e) => { console.error(e); process.exit(1); });
