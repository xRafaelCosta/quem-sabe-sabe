// Porta de entrada: com ?s=CODIGO vira controle de celular; sem, mostra a tela
// inicial (a TV aperta "Abrir o jogo nesta TV").
import { iniciarAudio, destravarSom, testarSom, estadoSom, nomeDaVozSistema, infoVozes, infoGravada, carregarManifesto } from './tv/som.js';

const raiz = document.getElementById('app');
const codigo = (new URLSearchParams(location.search).get('s') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

function falha(e) {
  console.error(e);
  raiz.innerHTML = '<div class="carregando-tela">Não deu para abrir o jogo. Recarregue a página.</div>';
}

function abrirCelular(c) {
  import('./celular/app.js').then((m) => m.iniciarCelular(raiz, c || null)).catch(falha);
}

let travaTela = null;
let erroTrava = '';
async function manterTelaLigada() {
  try {
    if ('wakeLock' in navigator && document.visibilityState === 'visible' && (!travaTela || travaTela.released)) {
      travaTela = await navigator.wakeLock.request('screen');
      erroTrava = '';
    }
  } catch (e) { erroTrava = e?.name ?? 'erro'; } // a TV pode recusar; segue com o vídeo
}

/**
 * Plano B contra a proteção de tela (Fire TV e TVs que ignoram o Wake Lock): um vídeo mudo
 * em loop do tamanho da tela, por trás do palco. O navegador só segura a tela acordada por
 * vídeo "visível" e grande; um de 2 px num canto ele ignora.
 */
let videoAcordado = null;
function videoAcordar() {
  if (!videoAcordado) {
    const v = document.createElement('video');
    v.src = 'img/acordado.mp4';
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('aria-hidden', 'true');
    v.className = 'video-acordado';
    // se a TV pausar o vídeo por conta própria, ele volta
    ['pause', 'ended', 'stalled', 'suspend'].forEach((ev) => v.addEventListener(ev, () => {
      if (document.visibilityState === 'visible') setTimeout(() => v.play().catch(() => {}), 500);
    }));
    document.body.appendChild(v);
    videoAcordado = v;
  }
  if (videoAcordado.paused) videoAcordado.play().catch(() => {});
}

/** As duas defesas juntas; roda ao abrir, a cada 10 s e a cada tecla do controle. */
function ficarAcordado() {
  if (document.visibilityState !== 'visible') return;
  manterTelaLigada();
  videoAcordar();
  diagnostico();
}

/** ?diag=1: um cantinho na TV mostra se a trava de tela e o vídeo estão valendo. */
const comDiag = new URLSearchParams(location.search).has('diag');
let caixaDiag = null;
function diagnostico() {
  if (!comDiag) return;
  if (!caixaDiag) {
    caixaDiag = document.createElement('div');
    caixaDiag.className = 'diag-acordado';
    document.body.appendChild(caixaDiag);
  }
  const trava = !('wakeLock' in navigator) ? 'sem suporte' : travaTela && !travaTela.released ? 'ativa' : `solta${erroTrava ? ` (${erroTrava})` : ''}`;
  const v = videoAcordado;
  const video = !v ? 'sem vídeo' : v.paused ? 'parado' : `tocando ${Math.round(v.currentTime)} s`;
  caixaDiag.textContent = `Trava de tela: ${trava} · Vídeo: ${video}`;
}

function abrirTV() {
  iniciarAudio();
  try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch { /* sem tela cheia */ }
  ficarAcordado();
  setInterval(ficarAcordado, 10000);
  document.addEventListener('visibilitychange', ficarAcordado);
  document.addEventListener('fullscreenchange', ficarAcordado);
  // qualquer tecla do controle ou toque destrava o som de novo, se a TV tiver travado
  ['keydown', 'pointerdown', 'click'].forEach((ev) => window.addEventListener(ev, () => { destravarSom(); ficarAcordado(); }, { passive: true }));
  document.body.classList.add('modo-tv');
  // modo leve: TV fraca corta as animações contínuas mais pesadas. Liga sozinho em Fire TV /
  // Android TV ou se a tela engasgar nos primeiros segundos; ?leve=1 força, ?leve=0 desliga.
  const leve = new URLSearchParams(location.search);
  if (leve.has('leve')) { if (leve.get('leve') !== '0') document.body.classList.add('leve'); }
  else if (tvFraca()) document.body.classList.add('leve');
  else medirQuadros((lento) => { if (lento) document.body.classList.add('leve'); });
  import('./tv/app.js').then((m) => m.iniciarTV(raiz)).catch(falha);
}

/** Fire TV, Android TV e afins: aparelhos de TV com processador fraco. */
function tvFraca() {
  const ua = navigator.userAgent;
  return /\bAFT|Silk|AndroidTV|Android TV|BRAVIA|SmartTV|SMART-TV|Tizen|Web0S|webOS|CrKey/i.test(ua)
    || (navigator.deviceMemory != null && navigator.deviceMemory <= 2);
}

/** Mede uns 4 s de quadros; se a média passar de ~30 ms (menos de 33 quadros/s), é TV fraca. */
function medirQuadros(fim) {
  const tempos = [];
  let antes = null;
  const passo = (agora) => {
    if (document.hidden) { antes = null; requestAnimationFrame(passo); return; }
    if (antes != null) tempos.push(agora - antes);
    antes = agora;
    if (tempos.length < 240) { requestAnimationFrame(passo); return; }
    tempos.sort((a, b) => a - b);
    const meio = tempos.slice(20, -20); // tira os extremos (carregamento, troca de aba)
    fim(meio.reduce((s, x) => s + x, 0) / meio.length > 30);
  };
  setTimeout(() => requestAnimationFrame(passo), 3000); // depois que a tela inicial assentou
}

function mostrarInicio() {
  raiz.innerHTML = `<div class="inicio">
    <div class="logo grande"><span class="logo-1">Quem Sabe,</span><span class="logo-2">Sabe!</span></div>
    <p class="inicio-sub">O jogo de perguntas da sala de casa</p>
    <button id="btn-tv" class="botao grande" autofocus>Abrir o jogo nesta TV</button>
    <button id="btn-cel" class="botao fino">Vou jogar pelo celular ou computador</button>
    <button id="btn-som" class="botao fino">Testar o som</button>
    <p id="res-som" class="dica">Na TV, aperte o botão do meio do controle.</p>
  </div>`;
  const btn = document.getElementById('btn-tv');
  btn.addEventListener('click', abrirTV);
  carregarManifesto(); // para o "Testar o som" já saber se há voz gravada
  document.getElementById('btn-som').addEventListener('click', () => {
    testarSom();
    const res = document.getElementById('res-som');
    // a lista de vozes e o começo da fala chegam um instante depois: confere de novo
    const mostrar = (final) => {
      const v = infoVozes();
      const g = infoGravada();
      const nome = nomeDaVozSistema();
      const efeitos = estadoSom() === 'ok' ? 'Música e efeitos: ligados' : 'Música e efeitos: travados (aperte de novo)';
      const lista = !v.api ? 'este navegador não tem leitor de voz'
        : `vozes no aparelho: ${v.total}${v.linguas.length ? ` (${v.linguas.join(', ')})` : ''}`;
      const narracao = !final ? 'testando a narração…'
        : g.total ? (g.tocou ? `Narração gravada: funcionando (${g.total} áudios)` : 'Narração gravada: não tocou (aperte de novo)')
          : v.falou ? `Narração: funcionando${nome ? ` (${nome})` : ''}`
            : 'Narração: o aparelho não falou (o apresentador fala pelo balão)';
      res.textContent = `${efeitos} · ${narracao} · ${lista}`;
    };
    mostrar(false);
    setTimeout(() => mostrar(true), 8000);
  });
  document.getElementById('btn-cel').addEventListener('click', () => abrirCelular(null));
  btn.focus();
}

if (codigo) abrirCelular(codigo);
else mostrarInicio();
