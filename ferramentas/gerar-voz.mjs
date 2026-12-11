// Gera a voz do Zé Holofote (Gemini TTS, voz Sadachbia) para as falas e as perguntas.
//
// O plano gratuito do Gemini para fala permite poucos pedidos por dia (cerca de 10), então
// cada pedido lê um LOTE de trechos com pausas longas entre eles, e o áudio é cortado nos
// silêncios. O script retoma de onde parou: pula o que já existe em site/audio e para
// sozinho quando a cota do dia acaba. É só rodar de novo no dia seguinte.
//
// Uso (na raiz do projeto):
//   node ferramentas/gerar-voz.mjs --contar          quanto falta, sem chamar nada
//   node ferramentas/gerar-voz.mjs --amostra         um pedido só, com algumas falas, para ouvir
//   node ferramentas/gerar-voz.mjs                   gera o que falta (até --pedidos, padrão 10)
// Opções: --pedidos N   --lote-trechos N (padrão 30)   --lote-letras N (padrão 1800)
//         --modelo nome   --voz nome (padrão Sadachbia)   --saida pasta (padrão site/audio)
//         --simular (testa o corte sem chamar a API: gera tons no lugar da voz)
//
// A chave vem da variável de ambiente GEMINI_API_KEY e NUNCA fica no repositório.
// Use uma chave de projeto SEM faturamento ativado: assim nada é cobrado, e o pior que
// acontece é a cota do dia acabar.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(RAIZ, 'site');
const TAXA = 24000; // o Gemini devolve PCM 16 bits, mono, 24 kHz
const API = 'https://generativelanguage.googleapis.com/v1beta';

// ------------------------------------------------------------ opções

const args = process.argv.slice(2);
const opcao = (nome, padrao) => {
  const i = args.indexOf(`--${nome}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : padrao;
};
const tem = (nome) => args.includes(`--${nome}`);
const CFG = {
  contar: tem('contar'),
  amostra: tem('amostra'),
  simular: tem('simular'),
  pedidos: Number(opcao('pedidos', tem('amostra') ? 1 : 10)),
  loteTrechos: Number(opcao('lote-trechos', tem('amostra') ? 6 : 30)),
  loteLetras: Number(opcao('lote-letras', 1800)),
  modelo: opcao('modelo', null),
  voz: opcao('voz', 'Sadachbia'),
  saida: path.resolve(RAIZ, opcao('saida', 'site/audio')),
};

// ------------------------------------------------------------ trechos

async function carregarTrechos() {
  const imp = (p) => import(pathToFileURL(path.join(SITE, p)).href);
  const { trechosDaPergunta } = await imp('js/core/leitura.js');
  const { todasAsFalas } = await imp('js/tv/falas.js');
  const falas = todasAsFalas();
  const perguntas = [];
  const pasta = path.join(SITE, 'dados', 'perguntas');
  for (const arq of fs.readdirSync(pasta).filter((a) => a.endsWith('.json')).sort()) {
    for (const q of JSON.parse(fs.readFileSync(path.join(pasta, arq), 'utf8'))) perguntas.push(trechosDaPergunta(q));
  }
  // ordem fixa mas misturada: a cobertura cresce por igual entre tipos e temas
  embaralhar(perguntas, 20261211);
  return [...falas, ...perguntas.flat()];
}

function embaralhar(lista, semente) {
  let s = semente >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
  for (let i = lista.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
}

const arquivoDe = (chave) => path.join(CFG.saida, `${chave}.mp3`);

/** Junta trechos em lotes sem quebrar uma pergunta no meio. */
function montarLotes(pendentes) {
  const lotes = [];
  let atual = [];
  let letras = 0;
  const grupoDe = (chave) => chave.replace(/-(p\d|r)$/, '');
  for (let i = 0; i < pendentes.length; i += 1) {
    const t = pendentes[i];
    const novoGrupo = !atual.length || grupoDe(atual[atual.length - 1].chave) !== grupoDe(t.chave);
    if (atual.length && novoGrupo && (atual.length >= CFG.loteTrechos || letras + t.texto.length > CFG.loteLetras)) {
      lotes.push(atual);
      atual = [];
      letras = 0;
    }
    atual.push(t);
    letras += t.texto.length;
  }
  if (atual.length) lotes.push(atual);
  return lotes;
}

// ------------------------------------------------------------ API

function chave() {
  const k = process.env.GEMINI_API_KEY?.trim();
  if (!k) {
    console.error('Falta a chave: defina a variável de ambiente GEMINI_API_KEY (ela não fica no repositório).');
    process.exit(1);
  }
  return k;
}

async function escolherModelo(k) {
  if (CFG.modelo) return CFG.modelo;
  const r = await fetch(`${API}/models?pageSize=1000`, { headers: { 'x-goog-api-key': k } });
  if (!r.ok) throw new Error(`não consegui listar os modelos (${r.status}): ${(await r.text()).slice(0, 300)}`);
  const nomes = (await r.json()).models
    .filter((m) => /tts/i.test(m.name) && (m.supportedGenerationMethods ?? []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''));
  if (!nomes.length) throw new Error('nenhum modelo de voz (tts) disponível para esta chave');
  // prefere o flash mais novo (o pro gasta mais cota)
  const versao = (n) => Number((n.match(/(\d+(?:\.\d+)?)/) ?? [0, 0])[1]);
  nomes.sort((a, b) => (/flash/.test(b) - /flash/.test(a)) || (versao(b) - versao(a)));
  return nomes[0];
}

const ESTILO = fs.readFileSync(path.join(RAIZ, 'ferramentas', 'voz-estilo.txt'), 'utf8').trim();

function prompt(lote) {
  const corpo = lote.map((t) => t.texto).join('\n\n');
  if (lote.length === 1) return `${ESTILO}\n\nLeia em voz alta, exatamente como está escrito:\n\n${corpo}`;
  return `${ESTILO}\n\nLeia em voz alta, na ordem, cada parágrafo abaixo, exatamente como está escrito. `
    + 'Entre um parágrafo e o seguinte, fique em silêncio por dois segundos inteiros. '
    + 'Não pule nenhum parágrafo e não acrescente nada.\n\n'
    + corpo;
}

class CotaEsgotada extends Error {}

async function falarLote(k, modelo, lote) {
  const corpo = {
    contents: [{ parts: [{ text: prompt(lote) }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: CFG.voz } } },
    },
  };
  for (let tentativa = 1; tentativa <= 4; tentativa += 1) {
    const r = await fetch(`${API}/models/${modelo}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': k, 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
    if (r.ok) {
      const j = await r.json();
      const dado = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData?.data;
      if (!dado) throw new Error(`resposta sem áudio: ${JSON.stringify(j).slice(0, 300)}`);
      return Buffer.from(dado, 'base64');
    }
    const texto = await r.text();
    if (r.status === 429) {
      // cota do dia: não adianta insistir; limite por minuto: espera e tenta de novo
      if (/per ?day|PerDay|daily/i.test(texto)) throw new CotaEsgotada(texto.slice(0, 300));
      const espera = 25 * tentativa;
      console.log(`  limite por minuto; esperando ${espera} s…`);
      await new Promise((ok) => setTimeout(ok, espera * 1000));
      continue;
    }
    if (r.status >= 500 && tentativa < 4) {
      await new Promise((ok) => setTimeout(ok, 5000 * tentativa));
      continue;
    }
    throw new Error(`erro ${r.status}: ${texto.slice(0, 300)}`);
  }
  throw new CotaEsgotada('limite por minuto não liberou');
}

/** Modo --simular: tons no lugar da voz, com pausas curtas dentro do trecho e longas entre trechos. */
function simularLote(lote) {
  const partes = [];
  const tom = (seg, hz) => {
    const n = Math.round(seg * TAXA);
    const b = Buffer.alloc(n * 2);
    for (let i = 0; i < n; i += 1) b.writeInt16LE(Math.round(Math.sin((2 * Math.PI * hz * i) / TAXA) * 9000), i * 2);
    return b;
  };
  const silencio = (seg) => Buffer.alloc(Math.round(seg * TAXA) * 2);
  partes.push(silencio(0.3));
  lote.forEach((t, k) => {
    const dur = Math.max(0.8, t.texto.length / 15);
    partes.push(tom(dur * 0.55, 220 + k * 7), silencio(0.35), tom(dur * 0.45, 260));
    partes.push(silencio(k < lote.length - 1 ? 1.6 + (k % 3) * 0.3 : 0.4));
  });
  return Buffer.concat(partes);
}

// ------------------------------------------------------------ corte nos silêncios

function silencios(pcm) {
  const tmp = path.join(CFG.saida, '_lote.pcm');
  fs.writeFileSync(tmp, pcm);
  // o ffmpeg escreve o relatório do silencedetect no stderr
  const r = spawnSync('ffmpeg', ['-hide_banner', '-f', 's16le', '-ar', String(TAXA), '-ac', '1', '-i', tmp,
    '-af', 'silencedetect=noise=-38dB:d=0.22', '-f', 'null', '-'], { encoding: 'utf8' });
  return { tmp, log: r.stderr ?? '' };
}

function lerSilencios(log) {
  const lista = [];
  let inicio = null;
  for (const linha of log.split(/\r?\n/)) {
    const a = linha.match(/silence_start: ([\d.]+)/);
    if (a) inicio = Number(a[1]);
    const b = linha.match(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/);
    if (b && inicio != null) { lista.push({ ini: inicio, fim: Number(b[1]), dur: Number(b[2]) }); inicio = null; }
  }
  return lista;
}

function rodarFfmpeg(argsFf) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...argsFf], { stdio: ['ignore', 'ignore', 'pipe'] });
}

/** Corta o áudio do lote em um pedaço por trecho. Devolve [{ini, fim}] ou um motivo de recusa. */
function cortes(lote, total, sil) {
  const borda = sil.filter((s) => s.ini <= 0.05);
  const comeco = borda.length ? borda[0].fim : 0;
  const final = sil.find((s) => s.fim >= total - 0.05);
  const termino = final ? final.ini : total;
  const meio = sil.filter((s) => s.ini > comeco + 0.1 && s.fim < termino - 0.1);
  const n = lote.length;
  if (n === 1) return { pedacos: [{ ini: comeco, fim: termino }] };
  if (meio.length < n - 1) return { erro: `achei ${meio.length} pausas para ${n} trechos` };
  // os n-1 silêncios mais longos são as divisas entre os trechos
  const divisas = [...meio].sort((a, b) => b.dur - a.dur).slice(0, n - 1).sort((a, b) => a.ini - b.ini);
  const menor = Math.min(...divisas.map((d) => d.dur));
  if (menor < 0.45) return { erro: `pausa entre trechos curta demais (${menor.toFixed(2)} s)` };
  const pedacos = [];
  let ini = comeco;
  for (const d of divisas) { pedacos.push({ ini, fim: d.ini }); ini = d.fim; }
  pedacos.push({ ini, fim: termino });
  // a duração de cada pedaço tem de bater com o tamanho do texto (pega trecho pulado ou juntado)
  const letras = lote.reduce((s, t) => s + t.texto.length, 0);
  const falado = pedacos.reduce((s, p) => s + (p.fim - p.ini), 0);
  for (let i = 0; i < n; i += 1) {
    const esperado = (falado * lote[i].texto.length) / letras;
    const razao = (pedacos[i].fim - pedacos[i].ini) / Math.max(0.6, esperado);
    if (razao < 0.4 || razao > 2.5) return { erro: `o trecho ${i + 1} não bate com o texto (razão ${razao.toFixed(2)})` };
  }
  return { pedacos };
}

function salvarLote(lote, pcm) {
  const total = pcm.length / 2 / TAXA;
  const { tmp, log } = silencios(pcm);
  const r = cortes(lote, total, lerSilencios(log));
  if (r.erro) {
    const revisar = path.join(CFG.saida, '_revisar');
    fs.mkdirSync(revisar, { recursive: true });
    const nome = `lote-${Date.now()}`;
    rodarFfmpeg(['-y', '-f', 's16le', '-ar', String(TAXA), '-ac', '1', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', '48k', path.join(revisar, `${nome}.mp3`)]);
    fs.writeFileSync(path.join(revisar, `${nome}.txt`), lote.map((t) => `${t.chave}\t${t.texto}`).join('\n'));
    fs.rmSync(tmp, { force: true });
    return { ok: false, erro: r.erro };
  }
  r.pedacos.forEach((p, i) => {
    const destino = arquivoDe(lote[i].chave);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    const ini = Math.max(0, p.ini - 0.06);
    const fim = Math.min(total, p.fim + 0.12);
    rodarFfmpeg(['-y', '-f', 's16le', '-ar', String(TAXA), '-ac', '1', '-i', tmp, '-ss', ini.toFixed(3), '-to', fim.toFixed(3),
      '-af', 'afade=t=in:d=0.02', '-c:a', 'libmp3lame', '-b:a', '40k', destino]);
  });
  fs.rmSync(tmp, { force: true });
  return { ok: true };
}

/** O manifesto é a lista das chaves com mp3; a TV só toca o que estiver nele. */
function atualizarManifesto() {
  const chaves = [];
  const varrer = (pasta, prefixo) => {
    if (!fs.existsSync(pasta)) return;
    for (const a of fs.readdirSync(pasta, { withFileTypes: true })) {
      if (a.isDirectory() && !a.name.startsWith('_')) varrer(path.join(pasta, a.name), `${prefixo}${a.name}/`);
      else if (a.name.endsWith('.mp3')) chaves.push(`${prefixo}${a.name.slice(0, -4)}`);
    }
  };
  varrer(CFG.saida, '');
  chaves.sort();
  fs.writeFileSync(path.join(CFG.saida, 'manifesto.json'), `${JSON.stringify(chaves)}\n`);
  return chaves.length;
}

// ------------------------------------------------------------ principal

async function main() {
  fs.mkdirSync(CFG.saida, { recursive: true });
  const trechos = await carregarTrechos();
  const pendentes = trechos.filter((t) => !fs.existsSync(arquivoDe(t.chave)));
  const letras = pendentes.reduce((s, t) => s + t.texto.length, 0);
  const lotes = montarLotes(CFG.amostra ? pendentes.slice(0, CFG.loteTrechos) : pendentes);
  console.log(`Trechos: ${trechos.length} no total, ${pendentes.length} faltando (${letras.toLocaleString('pt-BR')} letras, `
    + `cerca de ${Math.round(letras / 15 / 60)} min de fala). Lotes: ${lotes.length}.`);
  if (CFG.contar || !pendentes.length) return;

  const k = CFG.simular ? null : chave();
  const modelo = CFG.simular ? 'simulado' : await escolherModelo(k);
  console.log(`Modelo: ${modelo} · voz ${CFG.voz} · até ${CFG.pedidos} pedido(s) agora.`);
  let feitos = 0;
  let gerados = 0;
  for (const lote of lotes.slice(0, CFG.pedidos)) {
    feitos += 1;
    process.stdout.write(`Pedido ${feitos}: ${lote.length} trechos… `);
    let pcm;
    try {
      pcm = CFG.simular ? simularLote(lote) : await falarLote(k, modelo, lote);
    } catch (e) {
      if (e instanceof CotaEsgotada) { console.log('\nA cota de hoje acabou. Rode de novo amanhã (zera à meia-noite do Pacífico).'); break; }
      throw e;
    }
    const r = salvarLote(lote, pcm);
    if (r.ok) { gerados += lote.length; console.log('ok'); } else console.log(`recusado (${r.erro}); o áudio ficou em _revisar`);
    atualizarManifesto();
    if (!CFG.simular && feitos < Math.min(CFG.pedidos, lotes.length)) await new Promise((ok) => setTimeout(ok, 21000)); // 3 por minuto
  }
  const n = atualizarManifesto();
  console.log(`Pronto: ${gerados} trechos novos. Manifesto com ${n} áudios; faltam ${pendentes.length - gerados}.`);
}

main().catch((e) => { console.error(`Erro: ${e.message}`); process.exit(1); });
