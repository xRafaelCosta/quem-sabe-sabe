// Confere o banco de perguntas: formato, ids, tamanhos, duplicatas e contagens.
// Uso: node ferramentas/validar-banco.mjs [--resumo]
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TIPOS_BANCO, CATEGORIAS, DIFICULDADES, TEMAS_PISTAS, LIMITES, PREFIXO_ID,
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

const validadores = {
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
    if (!DIFICULDADES.includes(q.dificuldade)) erros.push(`${onde}: dificuldade inválida`);
    validadores[tipo](q, onde);
    const chave = `${tipo}`;
    contagem[chave] ??= { total: 0, facil: 0, media: 0, dificil: 0 };
    contagem[chave].total += 1;
    if (DIFICULDADES.includes(q.dificuldade)) contagem[chave][q.dificuldade] += 1;
  });
}

const total = Object.values(contagem).reduce((s, c) => s + c.total, 0);
console.log(`Arquivos: ${arquivos.length}   Perguntas: ${total}`);
for (const [tipo, c] of Object.entries(contagem)) {
  console.log(`  ${tipo.padEnd(11)} ${String(c.total).padStart(5)}   fácil ${c.facil}  média ${c.media}  difícil ${c.dificil}`);
}
if (!process.argv.includes('--resumo')) avisos.forEach((a) => console.log(`AVISO  ${a}`));
erros.forEach((e) => console.log(`ERRO   ${e}`));
console.log(erros.length ? `\n${erros.length} erro(s).` : '\nSem erros.');
process.exit(erros.length ? 1 : 0);
