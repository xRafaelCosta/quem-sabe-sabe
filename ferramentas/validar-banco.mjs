// Confere o banco de perguntas: formato, ids, tamanhos, duplicatas e contagens.
// Uso: node ferramentas/validar-banco.mjs [--resumo]
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TIPOS_BANCO, CATEGORIAS, ehAssunto, DIFICULDADES, TEMAS_PISTAS, LIMITES, PREFIXO_ID, TEMAS_EMOJI, INICIO_PROVAVEL, MAPAS, ESTILOS_FOTO,
} from '../site/js/core/conteudo.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const pasta = join(raiz, 'site', 'dados', 'perguntas');

const erros = [];
const avisos = [];
const contagem = {};
const idsVistos = new Set();
const textosVistos = new Map();

function normalizar(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

function texto(q, campo, limite, onde) {
  const v = q[campo];
  if (typeof v !== 'string' || !v.trim()) { erros.push(`${onde}: campo "${campo}" vazio ou ausente`); return; }
  if (v.length > limite) erros.push(`${onde}: "${campo}" tem ${v.length} caracteres (máx. ${limite})`);
  if (v !== v.trim()) avisos.push(`${onde}: "${campo}" com espaço nas pontas`);
}

function lista(q, campo, n, limite, onde) {
  const v = q[campo];
  if (!Array.isArray(v) || v.length !== n) { erros.push(`${onde}: "${campo}" deve ter exatamente ${n} itens`); return; }
  v.forEach((x, i) => {
    if (typeof x !== 'string' || !x.trim()) erros.push(`${onde}: ${campo}[${i}] vazio`);
    else if (x.length > limite) erros.push(`${onde}: ${campo}[${i}] tem ${x.length} caracteres (máx. ${limite})`);
  });
  const norm = v.map(normalizar);
  if (new Set(norm).size !== norm.length) erros.push(`${onde}: "${campo}" tem itens repetidos`);
}

function indice(q, onde) {
  if (!Number.isInteger(q.correta) || q.correta < 0 || q.correta > 3) erros.push(`${onde}: "correta" deve ser 0 a 3`);
}

function registrarTexto(chave, onde) {
  const n = normalizar(chave);
  if (!n) return;
  if (textosVistos.has(n)) erros.push(`${onde}: duplicada de ${textosVistos.get(n)}`);
  else textosVistos.set(n, onde);
}

const posicoesCertas = {};
function contarPosicao(grupo, q) {
  posicoesCertas[grupo] ??= [0, 0, 0, 0];
  if (Number.isInteger(q.correta) && q.correta >= 0 && q.correta <= 3) posicoesCertas[grupo][q.correta] += 1;
}
const perguntasPorCena = {};
const LICENCA_LIVRE = /^(CC0|Public domain|PD|FAL|CC BY(-SA)? [\d.]+)/i;
const separarEmojis = new Intl.Segmenter('pt', { granularity: 'grapheme' });

const validadores = {
  lorota(q, onde) {
    texto(q, 'palavra', LIMITES.palavra, onde);
    texto(q, 'definicao', LIMITES.definicao, onde);
    lista(q, 'falsas', 2, LIMITES.definicao, onde);
    if (Array.isArray(q.falsas) && q.falsas.some((f) => normalizar(f) === normalizar(q.definicao))) erros.push(`${onde}: uma lorota da casa é igual à definição`);
    if (/[.!?]$/.test(q.definicao || '') === false) avisos.push(`${onde}: definição sem ponto final`);
    registrarTexto(`lorota ${q.palavra}`, onde);
  },
  local(q, onde) {
    texto(q, 'lugar', LIMITES.lugar, onde);
    texto(q, 'onde', LIMITES.lugar, onde);
    const m = MAPAS[q.mapa];
    if (!m) { erros.push(`${onde}: "mapa" deve ser ${Object.keys(MAPAS).join(' ou ')}`); return; }
    if ((q.categoria === 'brasil') !== (q.mapa === 'brasil')) erros.push(`${onde}: categoria brasil usa o mapa brasil (e só ela)`);
    if (typeof q.lat !== 'number' || typeof q.lon !== 'number') { erros.push(`${onde}: "lat" e "lon" devem ser números`); return; }
    if (q.lat > m.norte || q.lat < m.sul || q.lon < m.oeste || q.lon > m.leste) erros.push(`${onde}: ${q.lat}, ${q.lon} fica fora do mapa ${q.mapa}`);
    registrarTexto(`local ${q.lugar} ${q.onde}`, onde);
  },
  // Onde Fica Isso?: o mesmo que o Onde Fica?, mais a foto livre com a atribuição
  foto(q, onde) {
    validadores.local(q, onde);
    if (!ESTILOS_FOTO.includes(q.estilo)) erros.push(`${onde}: "estilo" deve ser ${ESTILOS_FOTO.join(', ')}`);
    const im = q.imagem;
    if (!im || typeof im !== 'object') { erros.push(`${onde}: falta "imagem"`); return; }
    // a foto fica junto com o site (baixada por baixar-fotos.py); origem e página apontam para o Commons
    for (const c of ['tv', 'cel']) {
      if (im[c] !== `img/fotos/${q.id}${c === 'cel' ? '-cel' : ''}.webp`) erros.push(`${onde}: imagem.${c} deve ser img/fotos/${q.id}${c === 'cel' ? '-cel' : ''}.webp`);
      else if (!existsSync(join(raiz, 'site', im[c]))) erros.push(`${onde}: falta o arquivo site/${im[c]} (rode baixar-fotos.py)`);
    }
    for (const c of ['origem', 'pagina']) {
      if (!/^https:\/\/(upload|thumb|commons)\.wikimedia\.org\//.test(im[c] ?? '')) erros.push(`${onde}: imagem.${c} deve ser um endereço do Wikimedia Commons`);
    }
    if (!LICENCA_LIVRE.test(im.licenca ?? '')) erros.push(`${onde}: licença não livre ou ausente (${im.licenca})`);
    if (!im.autor) avisos.push(`${onde}: foto sem autor`);
  },
  // Jogo da Memória: gerado por ferramentas/gerar-cenas.mjs (desenhos) e gerar-fotos-memoria.py (fotos)
  cena(q, onde) {
    if (!/^[a-z]+-\d+$/.test(q.cena ?? '')) erros.push(`${onde}: "cena" deve ser o nome da imagem (praia-1)`);
    else {
      for (const arq of [`${q.cena}.webp`, `${q.cena}-cel.webp`]) {
        if (!existsSync(join(raiz, 'site', 'img', 'memoria', arq))) erros.push(`${onde}: falta o arquivo site/img/memoria/${arq} (rode gerar-cenas.mjs ou gerar-fotos-memoria.py)`);
      }
    }
    texto(q, 'pergunta', LIMITES.pergunta, onde);
    lista(q, 'alternativas', 4, LIMITES.alternativa, onde);
    indice(q, onde);
    const noQuadro = (m) => Array.isArray(m) && m.length === 4 && m.every((n) => typeof n === 'number' && n >= 0 && n <= 100) && m[0] + m[2] <= 100.5 && m[1] + m[3] <= 100.5;
    if (!Array.isArray(q.marcas) || !q.marcas.every(noQuadro)) erros.push(`${onde}: "marcas" deve ser lista de [x, y, largura, altura] em % da imagem`);
    // cena-gerais são os desenhos; cena-brasil e cena-mundo, as fotos (gerar-fotos-memoria.py), que pedem crédito
    if (q.categoria !== 'gerais' && (!q.foto?.autor || !LICENCA_LIVRE.test(q.foto?.licenca ?? ''))) erros.push(`${onde}: foto sem autor ou sem licença livre`);
    contarPosicao('cena', q);
    perguntasPorCena[q.cena] = (perguntasPorCena[q.cena] ?? 0) + 1;
    registrarTexto(`cena ${q.cena} ${q.pergunta}`, onde);
  },
  rabisco(q, onde) {
    texto(q, 'palavra', LIMITES.palavra, onde);
    if (!Array.isArray(q.aceitas)) erros.push(`${onde}: "aceitas" deve ser lista (pode ser vazia)`);
    registrarTexto(`rabisco ${q.palavra}`, onde);
  },
  emoji(q, onde) {
    const e = q.emojis;
    if (typeof e !== 'string' || !e.trim()) { erros.push(`${onde}: "emojis" vazio`); return; }
    if (e.length > LIMITES.emojis) erros.push(`${onde}: "emojis" longo demais (${e.length} de ${LIMITES.emojis})`);
    if (/[\p{L}\p{N}\s]/u.test(e.replace(/[#*0-9]\uFE0F?\u20E3/gu, ''))) erros.push(`${onde}: "emojis" deve ter só emojis (sem letras, números ou espaços)`);
    // bandeiras não aparecem no Windows; tom de pele e emoji "colado" (ZWJ) falham em aparelhos velhos
    if (/[\u{1F1E6}-\u{1F1FF}]/u.test(e)) erros.push(`${onde}: sem bandeiras em "emojis"`);
    if (/[\u{1F3FB}-\u{1F3FF}\u200D]/u.test(e)) erros.push(`${onde}: sem tom de pele nem emoji combinado (ZWJ)`);
    // emoji que nasce "de texto" (✈ ⛰ 🌶) sai em preto e branco sem o seletor U+FE0F depois dele
    for (const m of e.matchAll(/\p{Extended_Pictographic}(?!\uFE0F)/gu)) {
      if (!/\p{Emoji_Presentation}/u.test(m[0])) erros.push(`${onde}: "${m[0]}" precisa do U+FE0F depois (senão sai sem cor)`);
    }
    const n = [...separarEmojis.segment(e)].length;
    if (n < 2 || n > 6) erros.push(`${onde}: "emojis" deve ter de 2 a 6 emojis (tem ${n})`);
    if (!TEMAS_EMOJI.includes(q.dica)) erros.push(`${onde}: dica "${q.dica}" fora de TEMAS_EMOJI`);
    texto(q, 'resposta', LIMITES.resposta, onde);
    if (!Array.isArray(q.aceitas)) erros.push(`${onde}: "aceitas" deve ser lista (pode ser vazia)`);
    else if (q.aceitas.some((a) => normalizar(a) === normalizar(q.resposta))) avisos.push(`${onde}: "aceitas" repete a resposta`);
    registrarTexto(`emoji ${q.resposta}`, onde);
    registrarTexto(`emojis ${[...e].map((c) => c.codePointAt(0).toString(16)).join(' ')}`, onde);
  },
  maioria(q, onde) {
    texto(q, 'pergunta', LIMITES.pergunta, onde);
    const n = Array.isArray(q.opcoes) ? q.opcoes.length : 0;
    if (n < 2 || n > 4) erros.push(`${onde}: "opcoes" deve ter de 2 a 4 itens`);
    else lista(q, 'opcoes', n, LIMITES.alternativa, onde);
    registrarTexto(`maioria ${q.pergunta}`, onde);
  },
  ditado(q, onde) {
    texto(q, 'inicio', LIMITES.inicioDitado, onde);
    lista(q, 'alternativas', 4, LIMITES.alternativa, onde);
    indice(q, onde);
    texto(q, 'completo', LIMITES.pergunta, onde);
    if (q.significado != null) texto(q, 'significado', LIMITES.explicacao, onde);
    const c = normalizar(q.completo ?? '');
    if (!c.startsWith(normalizar(q.inicio ?? ''))) erros.push(`${onde}: "completo" não começa com o "inicio"`);
    const certa = Array.isArray(q.alternativas) ? q.alternativas[q.correta] : '';
    if (certa && !c.endsWith(normalizar(certa))) erros.push(`${onde}: "completo" não termina com a alternativa certa`);
    contarPosicao(`ditado-${q.categoria}`, q);
    registrarTexto(`ditado ${q.inicio}`, onde);
  },
  provavel(q, onde) {
    texto(q, 'pergunta', LIMITES.pergunta, onde);
    if (typeof q.pergunta === 'string' && (!q.pergunta.startsWith(INICIO_PROVAVEL) || !q.pergunta.endsWith('?'))) {
      erros.push(`${onde}: a pergunta deve começar com "${INICIO_PROVAVEL.trim()}" e terminar com "?"`);
    }
    registrarTexto(`provavel ${q.pergunta}`, onde);
  },
  multipla(q, onde) {
    texto(q, 'pergunta', LIMITES.pergunta, onde);
    lista(q, 'alternativas', 4, LIMITES.alternativa, onde);
    indice(q, onde);
    if (q.curiosidade != null) texto(q, 'curiosidade', LIMITES.explicacao, onde);
    registrarTexto(q.pergunta, onde);
  },
  vf(q, onde) {
    texto(q, 'afirmacao', LIMITES.afirmacao, onde);
    if (typeof q.verdadeiro !== 'boolean') erros.push(`${onde}: "verdadeiro" deve ser true/false`);
    if (q.verdadeiro === false || q.explicacao != null) texto(q, 'explicacao', LIMITES.explicacao, onde);
    registrarTexto(q.afirmacao, onde);
  },
  pistas(q, onde) {
    if (!TEMAS_PISTAS.includes(q.tema)) erros.push(`${onde}: tema "${q.tema}" fora de TEMAS_PISTAS`);
    lista(q, 'pistas', 3, LIMITES.pista, onde);
    texto(q, 'resposta', LIMITES.resposta, onde);
    if (!Array.isArray(q.aceitas)) erros.push(`${onde}: "aceitas" deve ser lista (pode ser vazia)`);
    else if (q.aceitas.some((a) => normalizar(a) === normalizar(q.resposta))) avisos.push(`${onde}: "aceitas" repete a resposta`);
    if (Array.isArray(q.pistas) && q.pistas.some((p) => normalizar(p).includes(normalizar(q.resposta)))) {
      erros.push(`${onde}: uma pista contém a própria resposta`);
    }
    registrarTexto(`pistas ${q.resposta}`, onde);
  },
  ordenar(q, onde) {
    texto(q, 'enunciado', LIMITES.enunciado, onde);
    lista(q, 'itens', 4, LIMITES.item, onde);
    lista(q, 'valores', 4, LIMITES.item, onde);
    registrarTexto(q.enunciado + ' ' + (q.itens || []).join(' '), onde);
  },
  estimativa(q, onde) {
    texto(q, 'enunciado', LIMITES.enunciado, onde);
    if (typeof q.resposta !== 'number' || !Number.isFinite(q.resposta)) erros.push(`${onde}: "resposta" deve ser número`);
    if (typeof q.unidade !== 'string') erros.push(`${onde}: "unidade" deve ser texto (pode ser vazio)`);
    registrarTexto(q.enunciado, onde);
  },
  logica(q, onde) {
    texto(q, 'enunciado', LIMITES.enunciado, onde);
    lista(q, 'alternativas', 4, LIMITES.alternativa, onde);
    indice(q, onde);
    texto(q, 'explicacao', LIMITES.explicacao, onde);
    registrarTexto(q.enunciado, onde);
  },
  bomba(q, onde) {
    texto(q, 'enunciado', LIMITES.enunciado, onde);
    const inteiro = (k) => Number.isInteger(q[k]);
    if (!inteiro('resposta') || !inteiro('min') || !inteiro('max')) erros.push(`${onde}: "resposta", "min" e "max" devem ser inteiros`);
    else {
      if (!(q.min <= q.resposta && q.resposta <= q.max)) erros.push(`${onde}: a resposta ${q.resposta} está fora da faixa ${q.min}–${q.max}`);
      if (q.max - q.min < 20) erros.push(`${onde}: faixa ${q.min}–${q.max} estreita demais (mín. 20)`);
      if (q.max - q.min > 300) erros.push(`${onde}: faixa ${q.min}–${q.max} larga demais (máx. 300: chute demais)`);
      if (q.resposta === q.min || q.resposta === q.max) avisos.push(`${onde}: a resposta está na ponta da faixa`);
    }
    if (typeof q.unidade !== 'string') erros.push(`${onde}: "unidade" deve ser texto (pode ser vazio)`);
    registrarTexto(q.enunciado, onde);
  },
  pensou(q, onde) {
    texto(q, 'tema', LIMITES.temaPensou, onde);
    if (!Array.isArray(q.grupos) || q.grupos.length < 4 || q.grupos.length > 12) {
      erros.push(`${onde}: "grupos" deve ter de 4 a 12 grupos`);
      return;
    }
    const vistas = new Map();
    q.grupos.forEach((g, i) => {
      if (!Array.isArray(g) || !g.length || g.length > 12) { erros.push(`${onde}: grupos[${i}] deve ter de 1 a 12 variações`); return; }
      g.forEach((x, k) => {
        if (typeof x !== 'string' || !x.trim()) { erros.push(`${onde}: grupos[${i}][${k}] vazio`); return; }
        if (x.length > LIMITES.variante) erros.push(`${onde}: grupos[${i}][${k}] tem ${x.length} caracteres (máx. ${LIMITES.variante})`);
        const n = normalizar(x);
        if (vistas.has(n) && vistas.get(n) !== i) erros.push(`${onde}: "${x}" aparece em dois grupos`);
        else if (vistas.has(n)) avisos.push(`${onde}: "${x}" repetido no mesmo grupo`);
        vistas.set(n, i);
      });
    });
    registrarTexto(`pensou ${q.tema}`, onde);
  },
};

let arquivos = [];
try { arquivos = readdirSync(pasta).filter((f) => f.endsWith('.json')).sort(); } catch { /* pasta vazia */ }

for (const arq of arquivos) {
  const m = arq.match(/^([a-z]+)-([a-z-]+)\.json$/);
  if (!m || !TIPOS_BANCO.includes(m[1]) || !(m[2] in CATEGORIAS)) { erros.push(`${arq}: nome fora do padrão <tipo>-<categoria>.json`); continue; }
  const [, tipo, categoria] = m;
  let dados;
  try { dados = JSON.parse(readFileSync(join(pasta, arq), 'utf8')); } catch (e) { erros.push(`${arq}: JSON inválido (${e.message})`); continue; }
  if (!Array.isArray(dados)) { erros.push(`${arq}: precisa ser um array`); continue; }
  dados.forEach((q, i) => {
    const onde = `${arq}#${i + 1}${q && q.id ? ` (${q.id})` : ''}`;
    if (!q || typeof q !== 'object') { erros.push(`${onde}: item inválido`); return; }
    const esperado = new RegExp(`^${PREFIXO_ID[tipo]}-${categoria}-\\d{3,4}$`);
    if (!esperado.test(q.id || '')) erros.push(`${onde}: id fora do padrão ${PREFIXO_ID[tipo]}-${categoria}-NNN`);
    if (idsVistos.has(q.id)) erros.push(`${onde}: id repetido`);
    idsVistos.add(q.id);
    if (q.tipo !== tipo) erros.push(`${onde}: tipo "${q.tipo}" diferente do arquivo`);
    if (q.categoria !== categoria) erros.push(`${onde}: categoria "${q.categoria}" diferente do arquivo`);
    if (q.assunto != null && !ehAssunto(q.assunto)) erros.push(`${onde}: assunto "${q.assunto}" não existe`);
    if (!DIFICULDADES.includes(q.dificuldade)) erros.push(`${onde}: dificuldade inválida`);
    validadores[tipo](q, onde);
    const chave = `${tipo}`;
    contagem[chave] ??= { total: 0, facil: 0, media: 0, dificil: 0 };
    contagem[chave].total += 1;
    if (DIFICULDADES.includes(q.dificuldade)) contagem[chave][q.dificuldade] += 1;
  });
}

// Complete o Ditado e Jogo da Memória: a certa não pode cair quase sempre na mesma letra (o jogo não embaralha)
for (const [grupo, pos] of Object.entries(posicoesCertas)) {
  const n = pos.reduce((a, b) => a + b, 0);
  if (n >= 20 && pos.some((x) => x / n > 0.35 || x / n < 0.15)) erros.push(`${grupo}: a certa está mal distribuída entre A, B, C e D (${pos.join('/')})`);
}

// Jogo da Memória: a mesma imagem volta com outra pergunta, então cada uma precisa de várias
for (const [cena, n] of Object.entries(perguntasPorCena)) if (n < 8) erros.push(`cena ${cena}: só ${n} perguntas (mín. 8)`);

const total = Object.values(contagem).reduce((s, c) => s + c.total, 0);
console.log(`Arquivos: ${arquivos.length}   Perguntas: ${total}`);
for (const [tipo, c] of Object.entries(contagem)) {
  console.log(`  ${tipo.padEnd(11)} ${String(c.total).padStart(5)}   fácil ${c.facil}  média ${c.media}  difícil ${c.dificil}`);
}
if (!process.argv.includes('--resumo')) avisos.forEach((a) => console.log(`AVISO  ${a}`));
erros.forEach((e) => console.log(`ERRO   ${e}`));
console.log(erros.length ? `\n${erros.length} erro(s).` : '\nSem erros.');
process.exit(erros.length ? 1 : 0);
