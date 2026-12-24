// O palco no celular: o cenário do quadro, o Zé com o balão e os personagens da sala,
// como na TV. Só desenha; quem responde são os componentes de app.js.
import { html, useRef, useLayoutEffect } from '../../vendor/preact-htm.js';
import { Avatar, Apresentador, pontos, movimento } from '../comum/visual.js';
import { cenarioDoQuadro } from '../comum/quadros.js';

/** Atrás de tudo: a arte do quadro (a mesma da TV), a tinta com as cores dele e os holofotes. */
export function CenarioCel({ q }) {
  const arte = cenarioDoQuadro(q);
  return html`<div class="cel-cenario" aria-hidden="true">
    <div class="cel-arte" key=${arte} style=${`background-image:url(img/cenarios/${arte}.webp)`}></div>
    <div class="cel-tinta"></div>
    <div class="cel-luzes"><i></i><i></i></div>
  </div>`;
}

const ALTURA_DO_ZE = 88; // menos que isso e ele não cabe com o balão

/**
 * O Zé em pé no palco, com o balão ao lado: aparece nas horas em que não há nada para tocar.
 * Ocupa a sobra da tela. Quando ela não dá, some e a fala vai para a faixa do alto (FalaZe):
 * quem avisa é o `data-ze` na raiz, medido aqui.
 */
export function ZeNoPalco({ v }) {
  const t = v.tv?.bolha;
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const raiz = el?.closest('.cel-jogo');
    if (!raiz) return undefined;
    // o balão inteiro precisa caber: uma fala comprida num canto baixinho sairia cortada
    const medir = () => {
      const balao = el.querySelector('.zp-balao')?.offsetHeight ?? 0;
      raiz.dataset.ze = el.clientHeight >= Math.max(ALTURA_DO_ZE, balao) ? 'cabe' : 'nao';
    };
    medir();
    const olho = typeof ResizeObserver === 'function' ? new ResizeObserver(medir) : null;
    olho?.observe(el);
    return () => { olho?.disconnect(); delete raiz.dataset.ze; };
  }, [t]);
  return html`<div class="ze-palco" ref=${ref}>
    <div class="zp-ze"><${Apresentador} humor=${v.tv?.humor ?? 'feliz'} falando=${Boolean(v.tv?.falando)} /></div>
    ${t ? html`<p class="zp-balao" key=${t}>${t}</p>` : ''}
  </div>`;
}

/** Colunas da fileira de personagens: uma linha até 8, duas daí em diante. */
const colunas = (n) => (n <= 8 ? n : Math.ceil(n / 2));

/** Os personagens enquanto a pergunta corre: balançam e ganham o ✔ quando respondem. */
export function QuemRespondeu({ v }) {
  const lista = v.quemRespondeu;
  if (!lista || lista.length < 2) return null;
  const feitos = lista.filter((j) => j.feito).length;
  const lendo = v.fase === 'lendo';
  const acertam = ['emoji', 'rabisco'].includes(v.pergunta?.tipo);
  const mandei = v.longe && v.pergunta?.respondi && v.pergunta?.minha != null;
  return html`<div class="quem-resp" style=${`--cols:${colunas(lista.length)}`}>
    ${lendo ? '' : html`<small>${mandei ? html`<b class="ja-foi">✔ Resposta enviada!</b> ` : ''}${feitos === lista.length ? (acertam ? 'Todos acertaram!' : 'Todos responderam!') : `${feitos} de ${lista.length} já ${acertam ? 'acertaram' : 'responderam'}`}</small>`}
    <div class=${`fila-cel ${lista.length > 8 ? 'cheia' : ''}`}>${lista.map((j, k) => html`
      <span class=${`fc-j ${j.feito ? 'feito' : lendo ? '' : 'falta'} ${j.eu ? 'eu' : ''} ${movimento(j.personagem)}`} key=${`${j.nome}-${k}`} title=${j.nome}>
        <${Avatar} id=${j.personagem} tamanho="44px" figura />${j.feito ? html`<i>✔</i>` : ''}
        <b>${j.eu ? 'Você' : j.nome}</b></span>`)}</div>
  </div>`;
}

/** Na revelação: os mesmos personagens comemoram ou lamentam, com os pontos de cada um. */
export function FilaDaRevelacao({ todos }) {
  if (!todos || todos.length < 2) return null;
  return html`<div class="rev-fila" style=${`--cols:${colunas(todos.length)}`}>
    <div class=${`fila-cel ${todos.length > 8 ? 'cheia' : ''}`}>${todos.map((j, k) => {
      const feliz = j.acertou || j.pontos > 0;
      return html`<span class=${`fc-j ${feliz ? 'acertou' : 'errou'} ${j.eu ? 'eu' : ''}`} key=${`${j.nome}-${k}`} title=${j.nome}>
        <${Avatar} id=${j.personagem} tamanho="44px" figura humor=${feliz ? 'acertou' : 'errou'} />
        <b>${j.eu ? 'Você' : j.nome}</b>
        <em class=${j.pontos ? (j.pontos > 0 ? 'mais' : 'menos') : 'zero'}>${j.pontos ? `${j.pontos > 0 ? '+' : '−'}${pontos(Math.abs(j.pontos))}` : j.acertou ? '✔' : j.valor ? '✖' : '–'}</em></span>`;
    })}</div>
  </div>`;
}

/** Um punhado de rostos com o nome embaixo (quem caiu, quem descobriu). */
export function Rostos({ gente, max = 8, tamanho = '46px' }) {
  const mostra = gente.length > max ? gente.slice(0, max - 1) : gente;
  return html`<span class="rostos">${mostra.map((j, k) => html`<span class=${j.eu ? 'eu' : ''} key=${k}>
    <${Avatar} id=${j.personagem} tamanho=${tamanho} /><b>${j.eu ? 'Você' : j.nome}</b></span>`)}
    ${gente.length > mostra.length ? html`<span class="rostos-mais">+${gente.length - mostra.length}</span>` : ''}</span>`;
}
