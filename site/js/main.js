// Porta de entrada: com ?s=CODIGO vira controle de celular; sem, mostra a tela
// inicial (a TV aperta "Abrir o jogo nesta TV").
import { iniciarAudio } from './tv/som.js';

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

function abrirTV() {
  iniciarAudio();
  try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch { /* sem tela cheia */ }
  manterTelaLigada();
  document.addEventListener('visibilitychange', () => { if (!travaTela || travaTela.released) manterTelaLigada(); });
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
    <p class="dica">Na TV, aperte o botão do meio do controle.</p>
  </div>`;
  const btn = document.getElementById('btn-tv');
  btn.addEventListener('click', abrirTV);
  document.getElementById('btn-cel').addEventListener('click', () => abrirCelular(null));
  btn.focus();
}

if (codigo) abrirCelular(codigo);
else mostrarInicio();
