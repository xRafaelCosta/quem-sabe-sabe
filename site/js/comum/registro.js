// Registro de partidas: a TV manda para uma planilha Google (Apps Script, de graça) quem jogou,
// quando e por quanto tempo. Se o endereço estiver vazio ou a rede falhar, o jogo segue igual:
// nada aqui espera resposta nem lança erro. Como montar a planilha: ferramentas/registro-partidas.gs.

/** Endereço do "App da Web" do Apps Script (termina em /exec). Vazio = registro desligado. */
export const URL_REGISTRO = 'https://script.google.com/macros/s/AKfycbwk6hBqXgQa8ZmClbLghhdLRoTDZo4tLTfjZd8GaOgu72QYkXICDq7n8ydsvm7tRG7gEw/exec';

/** Envia um retrato da partida; a planilha atualiza a mesma linha pelo id. */
export function registrar(dados, { saindo = false } = {}) {
  if (!URL_REGISTRO) return;
  try {
    const corpo = JSON.stringify(dados);
    // fechando a aba: só o sendBeacon garante a entrega
    if (saindo && navigator.sendBeacon) {
      navigator.sendBeacon(URL_REGISTRO, new Blob([corpo], { type: 'text/plain' }));
      return;
    }
    // text/plain e no-cors: o Apps Script recebe sem a consulta prévia de CORS (que ele não responde)
    fetch(URL_REGISTRO, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: corpo })
      .catch(() => {});
  } catch { /* registro nunca atrapalha o jogo */ }
}

const doisDig = (n) => String(n).padStart(2, '0');
/** Id curto da partida: data/hora local + 4 letras (o mesmo id liga início, rodadas e fim). */
export function novoIdPartida(agora = new Date()) {
  const d = `${agora.getFullYear()}${doisDig(agora.getMonth() + 1)}${doisDig(agora.getDate())}-${doisDig(agora.getHours())}${doisDig(agora.getMinutes())}`;
  return `${d}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Perguntas que estes nomes já viram em partidas registradas (qualquer TV, qualquer celular).
 * Responde [] se o registro estiver desligado, a rede falhar ou demorar mais de 6 s.
 */
export async function perguntasVistasPor(nomes) {
  const lista = [...new Set(nomes.map((n) => String(n).trim().toLowerCase()).filter(Boolean))].slice(0, 16);
  if (!URL_REGISTRO || !lista.length) return [];
  try {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tempo = setTimeout(() => ctrl?.abort(), 6000);
    const r = await fetch(`${URL_REGISTRO}?nomes=${encodeURIComponent(lista.join('|'))}`, { signal: ctrl?.signal });
    clearTimeout(tempo);
    const d = await r.json();
    return Array.isArray(d?.ids) ? d.ids.filter((x) => typeof x === 'string').slice(0, 5000) : [];
  } catch { return []; }
}
