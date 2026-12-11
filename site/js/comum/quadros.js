// Identidade de cada quadro do programa, como numa atração de TV: cada tipo de rodada
// tem cores, cenário, logo, vinheta e música próprios. Usado pela TV e pelo celular.
import { html } from '../../vendor/preact-htm.js';

/**
 * cores: [escura, principal, destaque]. linhas: o nome do quadro como aparece no logo.
 * musica: o fundo enquanto os jogadores respondem.
 */
export const QUADROS = {
  lobby: {
    nome: 'Quem Sabe, Sabe!', linhas: ['Quem Sabe,', 'Sabe!'], icone: 'estrela',
    cores: ['#3b0f7a', '#ff3d7f', '#ffd23f'], musica: 'pensando',
  },
  multipla: {
    nome: 'Múltipla Escolha', linhas: ['Múltipla', 'Escolha'], icone: 'abcd',
    slogan: 'Quatro opções, uma resposta certa.',
    cores: ['#172a7a', '#1fb6ff', '#ff3d7f'], musica: 'pensando',
  },
  pistas: {
    nome: 'Três Pistas', linhas: ['Três', 'Pistas'], icone: 'lupa',
    slogan: 'Quanto antes você matar a charada, mais vale.',
    cores: ['#0b4f4a', '#19c2a8', '#ffd23f'], musica: 'misterio',
  },
  raciocinio: {
    nome: 'Raciocínio', linhas: ['Raciocínio'], icone: 'lampada',
    slogan: 'Hora de botar a cabeça para funcionar.',
    cores: ['#2f5d0a', '#9be22d', '#ff7ad9'], musica: 'engrenagem',
  },
  vf: {
    nome: 'V ou F Relâmpago', linhas: ['V ou F', 'Relâmpago'], icone: 'raio',
    slogan: 'Cinco segundos por frase. Sem pensar duas vezes!',
    cores: ['#8a1010', '#ffd60a', '#22c55e'], musica: 'relampago',
  },
  desempate: {
    nome: 'Desempate', linhas: ['Desempate'], icone: 'espadas',
    slogan: 'Empate no topo. Só um sai daqui campeão.',
    cores: ['#220303', '#e11d48', '#ffd23f'], musica: 'coracao',
  },
  podio: {
    nome: 'Grande Final', linhas: ['Grande', 'Final'], icone: 'trofeu',
    cores: ['#5c3300', '#ffb703', '#fff3b0'], musica: 'podio',
  },
};

/** Quadro que está no ar agora. */
export function quadroDaTela(partida) {
  if (partida.fase === 'lobby') return 'lobby';
  if (partida.fase === 'podio') return 'podio';
  if (partida.desempate) return 'desempate';
  return partida.rodada?.tipo ?? 'lobby';
}

/** Quadro que entra depois do fim da rodada atual (próxima rodada, desempate ou pódio). */
export function quadroDepoisDoFimRodada(partida) {
  if (partida.rodadaIdx < partida.rodadas.length - 1) return partida.rodadas[partida.rodadaIdx + 1].tipo;
  return partida.empatadosNoTopo().length ? 'desempate' : 'podio';
}

/** Variáveis de cor do quadro, para pôr no style de um elemento. */
export function coresQuadro(q) {
  const [q1, q2, qa] = (QUADROS[q] ?? QUADROS.lobby).cores;
  return `--q1:${q1};--q2:${q2};--qa:${qa}`;
}

// ------------------------------------------------------------ ícones (desenhos originais)

const ICONES = {
  estrela: html`<svg viewBox="0 0 100 100"><path d="M50 4 L62 36 L96 38 L69 59 L79 93 L50 73 L21 93 L31 59 L4 38 L38 36 Z" /></svg>`,
  raio: html`<svg viewBox="0 0 64 100"><path d="M40 0 L4 58 H27 L18 100 L60 36 H36 Z" /></svg>`,
  lupa: html`<svg viewBox="0 0 100 100"><circle cx="40" cy="40" r="27" fill="none" stroke="currentColor" stroke-width="12" />
    <circle cx="40" cy="40" r="15" fill="currentColor" opacity=".25" /><path d="M60 60 L88 88" stroke="currentColor" stroke-width="17" stroke-linecap="round" /></svg>`,
  lampada: html`<svg viewBox="0 0 100 110"><path d="M50 8 C29 8 16 23 16 41 C16 56 27 63 31 76 H69 C73 63 84 56 84 41 C84 23 71 8 50 8 Z" />
    <rect x="33" y="81" width="34" height="9" rx="4" /><rect x="37" y="94" width="26" height="9" rx="4" />
    <path d="M50 26 C40 26 33 33 33 42" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7" /></svg>`,
  espadas: html`<svg viewBox="0 0 100 100"><g transform="rotate(45 50 50)"><path d="M46 2 H54 V66 H46 Z" /><rect x="33" y="64" width="34" height="8" rx="3" /><rect x="46" y="71" width="8" height="20" rx="3" /></g>
    <g transform="rotate(-45 50 50)"><path d="M46 2 H54 V66 H46 Z" /><rect x="33" y="64" width="34" height="8" rx="3" /><rect x="46" y="71" width="8" height="20" rx="3" /></g></svg>`,
  trofeu: html`<svg viewBox="0 0 100 100"><path d="M27 8 H73 V30 C73 48 63 58 50 60 C37 58 27 48 27 30 Z" />
    <path d="M28 15 H12 C12 33 20 40 31 43 M72 15 H88 C88 33 80 40 69 43" fill="none" stroke="currentColor" stroke-width="7" />
    <rect x="44" y="59" width="12" height="17" /><rect x="31" y="75" width="38" height="10" rx="3" /><rect x="24" y="87" width="52" height="10" rx="3" /></svg>`,
};

const CORES_ABCD = ['#ef476f', '#f7b801', '#06b6d4', '#8b5cf6'];

export function IconeQuadro({ q, classe = '' }) {
  const nome = (QUADROS[q] ?? QUADROS.lobby).icone;
  if (nome === 'abcd') {
    return html`<span class=${`ic-quadro ic-abcd ${classe}`}>${['A', 'B', 'C', 'D'].map((l, i) => html`<i style=${`background:${CORES_ABCD[i]};--i:${i}`}>${l}</i>`)}</span>`;
  }
  return html`<span class=${`ic-quadro ic-${nome} ${classe}`}>${ICONES[nome]}</span>`;
}

/** Logo do quadro: ícone e nome. `mini` é a versão de uma linha (topo da TV, celular). */
export function LogoQuadro({ q, mini = false, classe = '' }) {
  const Q = QUADROS[q] ?? QUADROS.lobby;
  if (mini) {
    return html`<span class=${`logo-quadro mini lq-${q} ${classe}`} style=${coresQuadro(q)}>
      <${IconeQuadro} q=${q} /><span class="lq-nome">${Q.nome}</span></span>`;
  }
  return html`<div class=${`logo-quadro lq-${q} ${classe}`} style=${coresQuadro(q)}>
    <${IconeQuadro} q=${q} classe="lq-icone" />
    <div class="lq-texto">${Q.linhas.map((l, i) => html`<span class=${`lq-linha lq-${i + 1}`}>${l}</span>`)}</div>
  </div>`;
}
