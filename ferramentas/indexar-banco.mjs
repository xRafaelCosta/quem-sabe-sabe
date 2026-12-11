// Gera site/dados/indice.json: a lista de arquivos do banco que a TV carrega.
// Uso: node ferramentas/indexar-banco.mjs   (rodar depois do validar-banco)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const pasta = join(raiz, 'site', 'dados', 'perguntas');
const arquivos = readdirSync(pasta).filter((f) => /^[a-z]+-[a-z-]+\.json$/.test(f)).sort().map((nome) => {
  const lista = JSON.parse(readFileSync(join(pasta, nome), 'utf8'));
  return { nome, quantidade: lista.length };
});
const total = arquivos.reduce((s, a) => s + a.quantidade, 0);
writeFileSync(join(raiz, 'site', 'dados', 'indice.json'), `${JSON.stringify({ total, arquivos }, null, 2)}\n`);
console.log(`indice.json: ${arquivos.length} arquivos, ${total} perguntas`);
