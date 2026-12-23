// Quem Sabe, Sabe! — registro de partidas numa planilha Google (de graça).
//
// Como ligar (uma vez):
//  1. Crie uma planilha nova no Google Planilhas (ex.: "Quem Sabe, Sabe! — Partidas").
//  2. Menu Extensões > Apps Script. Apague o que vier e cole este arquivo inteiro. Salve.
//  3. No topo, escolha a função "preparar" e clique em Executar. Autorize com a sua conta
//     (o Google avisa "app não verificado": Avançado > Acessar). Isso cria as abas.
//  4. Implantar > Nova implantação > tipo "App da Web".
//     Executar como: Eu. Quem pode acessar: Qualquer pessoa. Implantar.
//  5. Copie o endereço que termina em /exec e cole em site/js/comum/registro.js (URL_REGISTRO).
//
// Retransmissão (para celulares que o Wi-Fi não deixa falar direto com a TV):
//  1. Em dash.cloudflare.com, crie uma chave em Realtime > TURN (grátis até 1.000 GB por mês).
//  2. No Apps Script: Configurações do projeto > Propriedades do script. Crie TURN_ID (o id da chave)
//     e TURN_SEGREDO (o token dela). Nunca escreva o token no código nem no repositório.
//  3. Execute a função "testarRede" uma vez e autorize. Ela deve escrever "retransmissão ligada".
//  4. Implantar > Gerenciar implantações > editar > Nova versão (o endereço continua o mesmo).
//
// Abas: "Partidas" (uma linha por partida), "Jogadores" (uma linha por pessoa em cada partida)
// e "Resumo" (contas prontas). A mesma partida manda várias atualizações: a linha é reescrita.

const CAB_PARTIDAS = ['Partida', 'Situação', 'Início', 'Fim', 'Minutos', 'Jogadores', 'Nomes',
  'Vencedor', 'Pacote', 'Rodadas', 'Rodadas jogadas', 'Perguntas', 'Tela (aparelho)', 'Perguntas que saíram'];
const CAB_JOGADORES = ['Chave', 'Partida', 'Início', 'Minutos', 'Nome', 'Posição', 'Pontos',
  'Aparelho', 'Como jogou', 'Situação da partida'];

function aba(nome, cab) {
  const pl = SpreadsheetApp.getActive();
  let a = pl.getSheetByName(nome);
  if (!a) {
    a = pl.insertSheet(nome);
    a.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold');
    a.setFrozenRows(1);
  }
  return a;
}

/** Grava a linha cuja 1ª coluna é `chave` (ou acrescenta no fim). */
function gravar(a, chave, linha) {
  const n = a.getLastRow();
  const chaves = n > 1 ? a.getRange(2, 1, n - 1, 1).getValues() : [];
  const i = chaves.findIndex((c) => String(c[0]) === chave);
  const r = i >= 0 ? i + 2 : n + 1;
  a.getRange(r, 1, 1, linha.length).setValues([linha]);
}

const txt = (v, max) => String(v == null ? '' : v).slice(0, max || 120);
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : '');

function doPost(e) {
  const trava = LockService.getScriptLock();
  try {
    trava.waitLock(10000);
    const d = JSON.parse(e.postData.contents);
    if (!d || !/^[\w-]{6,40}$/.test(String(d.id))) return ContentService.createTextOutput('ignorado');
    const jog = (Array.isArray(d.jogadores) ? d.jogadores : []).slice(0, 16);
    const venc = jog.find((j) => Number(j.posicao) === 1);
    const terminou = d.situacao === 'concluída' || d.situacao === 'encerrada antes do fim';
    gravar(aba('Partidas', CAB_PARTIDAS), d.id, [
      d.id, txt(d.situacao, 40), txt(d.inicio, 20), txt(d.fim, 20), num(d.minutos), jog.length,
      jog.map((j) => txt(j.nome, 24)).join(', '), terminou && venc ? txt(venc.nome, 24) : '',
      txt(d.pacote, 40), txt(d.rodadas, 300), num(d.rodadasJogadas), num(d.perguntas), txt(d.tela, 80),
      (Array.isArray(d.perguntasIds) ? d.perguntasIds : []).slice(0, 400).map((x) => txt(x, 60)).join(' '),
    ]);
    const aj = aba('Jogadores', CAB_JOGADORES);
    jog.forEach((j) => {
      gravar(aj, `${d.id}|${txt(j.id, 60)}`, [
        `${d.id}|${txt(j.id, 60)}`, d.id, txt(d.inicio, 20), num(d.minutos), txt(j.nome, 24),
        num(j.posicao), num(j.pontos), txt(j.aparelho, 80), txt(j.jeito, 20), txt(d.situacao, 40),
      ]);
    });
    return ContentService.createTextOutput('ok');
  } catch (err) {
    return ContentService.createTextOutput('erro');
  } finally {
    trava.releaseLock();
  }
}

/**
 * A TV pergunta: "que perguntas estes nomes já viram?" (?nomes=ana|beto). Responde os ids das
 * partidas em que algum deles jogou, as mais recentes primeiro, para a TV não repetir.
 */
function doGet(e) {
  const saida = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  if (e && e.parameter && e.parameter.rede) return saida({ iceServers: servidoresRede() });
  try {
    const nomes = new Set(String((e && e.parameter && e.parameter.nomes) || '').toLowerCase().split('|')
      .map((n) => n.trim()).filter(Boolean).slice(0, 16));
    if (!nomes.size) return saida({ ids: [] });
    const pl = SpreadsheetApp.getActive();
    const aj = pl.getSheetByName('Jogadores');
    const ap = pl.getSheetByName('Partidas');
    if (!aj || !ap || aj.getLastRow() < 2 || ap.getLastRow() < 2) return saida({ ids: [] });
    const partidas = new Set(aj.getRange(2, 2, aj.getLastRow() - 1, 4).getValues()
      .filter((l) => nomes.has(String(l[3]).trim().toLowerCase())).map((l) => String(l[0])));
    const col = CAB_PARTIDAS.length;
    const linhas = ap.getRange(2, 1, ap.getLastRow() - 1, col).getValues()
      .filter((l) => partidas.has(String(l[0])))
      .sort((a, b) => String(b[2]).localeCompare(String(a[2])));
    const ids = [];
    const visto = new Set();
    linhas.forEach((l) => String(l[col - 1]).split(' ').forEach((id) => {
      if (id && !visto.has(id) && ids.length < 5000) { visto.add(id); ids.push(id); }
    }));
    return saida({ ids });
  } catch (err) {
    return saida({ ids: [] });
  }
}

/** Servidores com senha temporária (24 h), guardados por 6 h. Sem chave configurada: []. */
function servidoresRede() {
  try {
    const cache = CacheService.getScriptCache();
    const pronto = cache.get('rede');
    if (pronto) return JSON.parse(pronto);
    const p = PropertiesService.getScriptProperties();
    const id = p.getProperty('TURN_ID');
    const segredo = p.getProperty('TURN_SEGREDO');
    if (!id || !segredo) return [];
    const r = UrlFetchApp.fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, {
      method: 'post', contentType: 'application/json', headers: { Authorization: `Bearer ${segredo}` },
      payload: JSON.stringify({ ttl: 86400 }), muteHttpExceptions: true,
    });
    const lista = [].concat(JSON.parse(r.getContentText()).iceServers || []);
    if (lista.length) cache.put('rede', JSON.stringify(lista), 21600);
    return lista;
  } catch (err) {
    return [];
  }
}

function testarRede() {
  Logger.log(servidoresRede().length ? 'retransmissão ligada' : 'sem retransmissão: confira TURN_ID e TURN_SEGREDO');
}

/** Rodar uma vez pelo editor: cria as abas e o Resumo com as contas. */
function preparar() {
  aba('Partidas', CAB_PARTIDAS);
  aba('Jogadores', CAB_JOGADORES);
  const pl = SpreadsheetApp.getActive();
  const r = pl.getSheetByName('Resumo') || pl.insertSheet('Resumo', 0);
  r.clear();
  // a planilha em português separa argumentos com ";" e colunas de matriz com "\\"; em inglês, ","
  const ingles = String(pl.getSpreadsheetLocale()).indexOf('en') === 0;
  const F = (f) => f.split(/("[^"]*")/).map((p, i) => (i % 2 ? p
    : ingles ? p.replace(/¦/g, ',') : p.replace(/,/g, ';').replace(/¦/g, '\\'))).join('');
  r.getRange('A1:B8').setValues([
    ['Resumo', ''],
    ['Partidas registradas', F('=COUNTA(Partidas!A2:A)')],
    ['Partidas concluídas', F('=COUNTIF(Partidas!B2:B,"concluída")')],
    ['Pessoas diferentes (pelo nome)', F('=IFERROR(ROWS(UNIQUE(FILTER(LOWER(Jogadores!E2:E),Jogadores!E2:E<>""))),0)')],
    ['Horas jogadas (soma das partidas)', F('=ROUND(SUM(Partidas!E2:E)/60,1)')],
    ['Média de minutos por partida', F('=IFERROR(ROUND(AVERAGE(Partidas!E2:E),0),0)')],
    ['Média de jogadores por partida', F('=IFERROR(ROUND(AVERAGE(Partidas!F2:F),1),0)')],
    ['Última partida', F('=IF(COUNTA(Partidas!C2:C)=0,"",MAX(ARRAYFORMULA(IFERROR(DATEVALUE(LEFT(Partidas!C2:C,10))+TIMEVALUE(RIGHT(Partidas!C2:C,5))))))')],
  ]);
  r.getRange('A10').setValue('Por pessoa');
  r.getRange('A11').setFormula(F('=IFERROR(QUERY(Jogadores!E2:G,"select E, count(E), sum(G) where E <> \'\' group by E order by count(E) desc label E \'Nome\', count(E) \'Partidas\', sum(G) \'Pontos somados\'",0),"Sem partidas ainda")'));
  r.getRange('E10').setValue('Por mês');
  r.getRange('E11').setFormula(F('=IFERROR(QUERY({ARRAYFORMULA(LEFT(Partidas!C2:C,7))¦Partidas!E2:E¦Partidas!F2:F},"select Col1, count(Col1), sum(Col2), sum(Col3) where Col1 <> \'\' group by Col1 order by Col1 desc label Col1 \'Mês\', count(Col1) \'Partidas\', sum(Col2) \'Minutos\', sum(Col3) \'Jogadores (soma)\'",0),"Sem partidas ainda")'));
  r.getRange('A1').setFontWeight('bold').setFontSize(14);
  r.getRange('A10').setFontWeight('bold');
  r.getRange('E10').setFontWeight('bold');
  r.getRange('B8').setNumberFormat('dd/mm/yyyy hh:mm');
  r.autoResizeColumns(1, 8);
  // a aba vazia que vem com a planilha nova sai
  ['Página1', 'Sheet1'].forEach((n) => {
    const v = pl.getSheetByName(n);
    if (v && v.getLastRow() === 0 && pl.getSheets().length > 1) pl.deleteSheet(v);
  });
}
