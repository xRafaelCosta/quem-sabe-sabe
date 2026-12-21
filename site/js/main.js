// Porta de entrada: com ?s=CODIGO vira controle de celular; sem, mostra a tela
// inicial (a TV aperta "Abrir o jogo nesta TV").
import { iniciarAudio, destravarSom } from './tv/som.js';
import { mostrarNovidades, avisarSeNova } from './comum/novidades.js';

const raiz = document.getElementById('app');
const codigo = (new URLSearchParams(location.search).get('s') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

function falha(e) {
  console.error(e);
  raiz.innerHTML = '<div class="tw-min-h-screen tw-flex tw-items-center tw-justify-center tw-text-[28px] tw-opacity-[.85] tw-text-center tw-p-5">Não deu para abrir o jogo. Recarregue a página.</div>';
}

function abrirCelular(c) {
  import('./celular/app.js').then((m) => { m.iniciarCelular(raiz, c || null); avisarSeNova(); }).catch(falha);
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
    // a trilha de áudio do vídeo é silêncio puro; ele toca SEM mudo de propósito: o Chromium/Silk
    // e o Fire OS só seguram a tela acordada por mídia com som (vídeo mudo é tratado como enfeite)
    v.muted = false;
    v.volume = 1;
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
  if (videoAcordado.paused || videoAcordado.muted) {
    videoAcordado.muted = false;
    videoAcordado.play().catch(() => {
      // sem um toque recente a TV pode recusar som: toca mudo por ora e tenta com som no próximo botão
      videoAcordado.muted = true;
      videoAcordado.play().catch(() => {});
    });
  }
  try { if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing'; } catch { /* sem suporte */ }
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
  const video = !v ? 'sem vídeo' : v.paused ? 'parado' : `tocando ${Math.round(v.currentTime)} s${v.muted ? ' (mudo)' : ' (com som)'}`;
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
  raiz.innerHTML = `<div class="inicio tw-h-screen tw-overflow-y-auto tw-flex tw-flex-col tw-items-center tw-justify-center tw-gap-[clamp(6px,2vh,22px)] tw-text-center tw-p-[clamp(8px,2vh,24px)]">
    <div class="logo grande"><span class="[color:#fff] [text-shadow:0_.06em_0_#c81d4e,_0_.1em_.2em_rgba(0,0,0,.5)]">Quem Sabe,</span><span class="logo-2">Sabe!</span></div>
    <p class="inicio-sub tw-m-0 tw-text-[length:clamp(14px,min(2.2vw,3vh),30px)] tw-opacity-[.85]">O jogo de perguntas da sala de casa</p>
    <button id="btn-tv" class="botao grande" autofocus>Abrir o jogo nesta TV</button>
    <button id="btn-cel" class="botao fino">Vou jogar pelo celular ou computador</button>
    <button id="btn-novidades" class="botao fino">✨ Novidades</button>
    <p class="dica">Na TV, aperte o botão do meio do controle.</p>
  </div>`;
  const btn = document.getElementById('btn-tv');
  btn.addEventListener('click', abrirTV);
  document.getElementById('btn-cel').addEventListener('click', () => abrirCelular(null));
  document.getElementById('btn-novidades').addEventListener('click', () => mostrarNovidades({ todas: true }));
  btn.focus();
  avisarSeNova({ aoFechar: () => btn.focus() });
}

if (codigo) abrirCelular(codigo);
else mostrarInicio();
