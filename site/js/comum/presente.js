// Presente de Grego: a cena que a TV e o celular desenham igual. O presente voa de pessoa em pessoa
// e abre na mão de quem ficou. As medidas são em `em`: quem usa só escolhe o tamanho da letra.
import { html } from '../../vendor/preact-htm.js';
import { Avatar, pontos } from './visual.js';

const LACO = 'M100 66 C60 66 40 48 48 32 C56 16 84 28 100 60 C116 28 144 16 152 32 C160 48 140 66 100 66 Z';

/** A caixa com a tampa solta. `bomba` só vem quando ela já abriu. */
function Caixa({ aberta, bomba, valor }) {
  return html`<svg class="gr-caixa" viewBox="0 -50 200 250" aria-hidden="true">
    <path class="gr-fundo" d="M24 98 L40 84 H160 L176 98 Z" />
    ${aberta ? html`<g class="gr-dentro">${bomba ? html`
      <circle cx="100" cy="60" r="46" fill="#15131f" stroke="#fff" stroke-width="5" />
      <path d="M74 44 C78 34 86 29 95 28" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".55" />
      <rect x="112" y="6" width="26" height="20" rx="5" fill="#15131f" stroke="#fff" stroke-width="5" transform="rotate(38 125 16)" />
      <path d="M134 6 C142 -8 154 -10 162 -4" fill="none" stroke="#e9c48a" stroke-width="7" stroke-linecap="round" />
      <path class="gr-faisca" d="M164 -30 L169 -12 L186 -14 L174 -2 L184 12 L167 7 L158 21 L156 4 L140 0 L155 -9 Z" fill="#ffb703" stroke="#fff" stroke-width="3" />`
      : html`<path d="M100 -34 L122 16 L176 20 L135 55 L148 108 L100 79 L52 108 L65 55 L24 20 L78 16 Z" fill="#ffd23f" stroke="#fff" stroke-width="6" stroke-linejoin="round" />
      <text x="100" y="60" text-anchor="middle" font-size=${valor > 999 ? 30 : 36} font-weight="900" fill="#4a2a00">${pontos(valor)}</text>`}</g>` : ''}
    <rect class="gr-corpo" x="24" y="96" width="152" height="100" rx="10" />
    <path d="M152 96 H166 A10 10 0 0 1 176 106 V186 A10 10 0 0 1 166 196 H152 Z" fill="#000" opacity=".16" />
    <rect class="gr-fita" x="86" y="96" width="28" height="100" />
    <g class="gr-tampa">
      <path class="gr-fita" d=${LACO} /><path d="M100 62 C74 60 58 48 60 38 C64 28 84 36 100 62 C116 36 136 28 140 38 C142 48 126 60 100 62 Z" fill="#000" opacity=".18" />
      <rect class="gr-corpo claro" x="14" y="66" width="172" height="34" rx="9" /><rect class="gr-fita" x="86" y="66" width="28" height="34" />
      <circle class="gr-fita" cx="100" cy="62" r="11" />
    </g>
  </svg>`;
}

/** Voltou para quem mandou? (o nome não se repete na sala) */
const devolvido = (caminho) => caminho.length === 3 && caminho[2].nome === caminho[0].nome;

const PAPEL_2 = { ficou: 'ficou com ele', passou: 'passou adiante', devolveu: 'devolveu' };

/**
 * `caminho`: as pessoas por quem o presente passou ({ nome, personagem, pontos?, eu? }); a última está com
 * ele. `cena`: o nome como aparece, se for diferente (com a cor da equipe). `estado`: 'fechado', 'abrindo' ou 'aberto' (só aí se sabe da `bomba`). `conta`: o que a pessoa
 * ganhou ou perdeu, já escrito. `salvo`: era bomba, mas o escudo segurou.
 */
export function CenaPresente({ caminho, decisao = null, estado = 'fechado', bomba = false, valor, conta = null, salvo = false, decidindo = false }) {
  const voltou = devolvido(caminho);
  const onde = voltou ? 0 : caminho.length - 1;
  const aberto = estado === 'aberto';
  // a 3ª pessoa só existe se a 2ª passar para alguém novo
  const semTerceira = voltou || (caminho.length === 2 && (decisao === 'ficou' || estado !== 'fechado'));
  const papeis = [
    voltou ? 'tem que ficar' : 'viu o que tem',
    caminho.length < 2 ? 'fica ou passa' : voltou ? PAPEL_2.devolveu : caminho.length === 3 ? PAPEL_2.passou : decisao === 'ficou' || estado !== 'fechado' ? PAPEL_2.ficou : 'fica ou passa?',
    'tem que ficar',
  ];
  return html`<div class=${`gr-cena ${estado} ${aberto ? (bomba ? 'bum' : 'bom') : ''} ${salvo ? 'salvo' : ''}`}>
    <div class="gr-voo" style=${`--onde:${onde}`}><div class="gr-pulo" key=${caminho.length}>
      ${aberto ? html`<i class="gr-raios"></i>` : ''}
      <${Caixa} aberta=${aberto} bomba=${bomba} valor=${valor} />
    </div></div>
    ${[0, 1, 2].map((i) => {
      const j = i === 2 && voltou ? null : caminho[i];
      const comEle = i === onde;
      return html`<div class=${`gr-lugar ${j ? '' : 'livre'} ${comEle ? 'com-ele' : ''} ${i === 2 && semTerceira ? 'sem' : ''}`} key=${i}>
        ${j ? html`<${Avatar} id=${j.personagem} tamanho="20em" figura humor=${aberto && comEle ? (bomba && !salvo ? 'errou' : 'acertou') : null} />` : html`<span class="gr-vaga"><i>?</i></span>`}
        ${aberto && comEle && conta ? html`<span class="gr-conta"><b>${conta}</b></span>` : ''}
        <b class=${`gr-nome ${(j?.nome ?? '').length > 10 ? 'longo' : ''}`}>${j ? (j.eu ? 'Você' : j.cena ?? j.nome) : ''}</b>
        ${j?.pontos != null ? html`<span class="gr-pontos">${pontos(j.pontos)}</span>` : ''}
        <small class=${decidindo && i === 1 && comEle ? 'pisca' : ''}>${papeis[i]}</small>
      </div>`;
    })}
  </div>`;
}
