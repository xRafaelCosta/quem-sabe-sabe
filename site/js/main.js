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
async function manterTelaLigada() {
  try {
    if ('wakeLock' in navigator && document.visibilityState === 'visible') travaTela = await navigator.wakeLock.request('screen');
  } catch { /* a TV pode recusar; segue sem */ }
}

/**
 * Plano B contra a proteção de tela (Fire TV e TVs que ignoram o Wake Lock):
 * um vídeo mudo de 16 px rodando em loop num canto. Vídeo tocando = TV acordada.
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
    document.body.appendChild(v);
    videoAcordado = v;
  }
  videoAcordado.play().catch(() => {});
}

function abrirTV() {
  iniciarAudio();
  try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch { /* sem tela cheia */ }
  manterTelaLigada();
  videoAcordar();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (!travaTela || travaTela.released) manterTelaLigada();
    videoAcordar();
  });
  // qualquer tecla do controle ou toque destrava o som de novo, se a TV tiver travado
  ['keydown', 'pointerdown', 'click'].forEach((ev) => window.addEventListener(ev, destravarSom, { passive: true }));
  document.body.classList.add('modo-tv');
  // ?leve=1: TV fraca (Fire TV antigo etc.) corta as animações contínuas mais pesadas
  const leve = new URLSearchParams(location.search);
  if (leve.has('leve') && leve.get('leve') !== '0') document.body.classList.add('leve');
  import('./tv/app.js').then((m) => m.iniciarTV(raiz)).catch(falha);
}

function mostrarInicio() {
  raiz.innerHTML = `<div class="inicio">
    <div class="logo grande"><span class="logo-1">Quem Sabe,</span><span class="logo-2">Sabe!</span></div>
    <p class="inicio-sub">O jogo de perguntas da sala de casa</p>
    <button id="btn-tv" class="botao grande" autofocus>Abrir o jogo nesta TV</button>
    <button id="btn-cel" class="botao fino">Vou jogar pelo celular</button>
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
