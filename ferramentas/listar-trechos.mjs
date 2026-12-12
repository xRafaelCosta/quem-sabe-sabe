// Lista, em JSON, tudo o que o apresentador fala com voz gravada: [{chave, texto}].
// As falas do Zé vêm primeiro, depois os trechos das perguntas do banco.
// Serve ao gerar-voz-edge.py (e a quem quiser conferir o texto de cada áudio).
//
// Uso (na raiz do projeto):  node ferramentas/listar-trechos.mjs > trechos.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(RAIZ, 'site');
const imp = (p) => import(pathToFileURL(path.join(SITE, p)).href);

const { trechosDaPergunta, temAudio } = await imp('js/core/leitura.js');
const { todasAsFalas } = await imp('js/tv/falas.js');

const trechos = todasAsFalas().map(({ chave, texto }) => ({ chave, texto }));
const pasta = path.join(SITE, 'dados', 'perguntas');
for (const arq of fs.readdirSync(pasta).filter((a) => a.endsWith('.json')).sort()) {
  for (const q of JSON.parse(fs.readFileSync(path.join(pasta, arq), 'utf8'))) {
    if (temAudio(q)) trechos.push(...trechosDaPergunta(q));
  }
}
process.stdout.write(JSON.stringify(trechos));
