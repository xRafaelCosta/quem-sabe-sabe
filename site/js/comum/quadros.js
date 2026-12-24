// Identidade de cada quadro do programa, como numa atração de TV: cada tipo de rodada
// tem cores, cenário, logo, vinheta e música próprios. Usado pela TV e pelo celular.
import { html } from '../../vendor/preact-htm.js';
import { FASES_EQUIPES } from '../core/equipes.js';

/**
 * cores: [escura, principal, destaque]. linhas: o nome do quadro como aparece no logo.
 * musica: o fundo enquanto os jogadores respondem. cenario: a imagem de fundo (padrão: a do
 * próprio quadro; os quadros novos usam a de outro, com a tinta das suas cores).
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
    slogan: 'Duelo: uma pista para cada um.',
    cores: ['#0b4f4a', '#19c2a8', '#ffd23f'], musica: 'misterio',
  },
  raciocinio: {
    nome: 'Raciocínio', linhas: ['Raciocínio'], icone: 'lampada',
    slogan: 'Hora de botar a cabeça para funcionar.',
    cores: ['#2f5d0a', '#9be22d', '#ff7ad9'], musica: 'engrenagem',
  },
  vf: {
    nome: 'Verdadeiro ou Falso', linhas: ['Verdadeiro', 'ou Falso'], icone: 'raio',
    slogan: 'Cinco segundos por frase. Sem pensar duas vezes!',
    cores: ['#8a1010', '#ffd60a', '#22c55e'], musica: 'relampago',
  },
  pensou: {
    nome: 'Pensou Igual', linhas: ['Pensou', 'Igual'], icone: 'baloes',
    slogan: 'Não tem resposta certa: vale pensar igual à turma.',
    cores: ['#4a1366', '#c084fc', '#facc15'], musica: 'pensando', cenario: 'lobby',
  },
  aposta: {
    nome: 'Aposta', linhas: ['Aposta'], icone: 'ficha',
    slogan: 'Acertou, ganha o que apostou. Errou, perde o que apostou.',
    cores: ['#0c3b20', '#22c55e', '#facc15'], musica: 'misterio', cenario: 'podio',
  },
  berlinda: {
    nome: 'Na Berlinda', linhas: ['Na', 'Berlinda'], icone: 'holofote',
    slogan: 'Uma pessoa responde. O resto aposta se ela vai acertar.',
    cores: ['#1e1b4b', '#f97316', '#fde047'], musica: 'coracao', cenario: 'desempate',
  },
  bomba: {
    nome: 'Balão-Bomba', linhas: ['Balão-', 'Bomba'], icone: 'balao',
    slogan: 'Acerte o número e passe o balão antes que estoure!',
    cores: ['#3d0a14', '#ff4d6d', '#ffd23f'], musica: 'relampago', cenario: 'vf',
  },
  campainha: {
    nome: 'Mão na Campainha', linhas: ['Mão na', 'Campainha'], icone: 'sino',
    slogan: 'Só responde quem apertar primeiro. Errou, perde ponto!',
    cores: ['#3d1a00', '#ff9f1c', '#2ec4b6'], musica: 'coracao', cenario: 'multipla',
  },
  antesdepois: {
    nome: 'Antes ou Depois', linhas: ['Antes ou', 'Depois'], icone: 'ampulheta',
    slogan: 'O que veio primeiro? Responda rápido!',
    cores: ['#0b3954', '#00b4d8', '#ffd166'], musica: 'relampago', cenario: 'raciocinio',
  },
  ultimo: {
    nome: 'Último de Pé', linhas: ['Último', 'de Pé'], icone: 'pedestal',
    slogan: 'Errou, está fora. Quem ficar de pé leva o bônus.',
    cores: ['#2b0a3d', '#e63946', '#ffd23f'], musica: 'coracao', cenario: 'desempate',
  },
  ladrao: {
    nome: 'Ladrão de Pontos', linhas: ['Ladrão de', 'Pontos'], icone: 'saco',
    slogan: 'Acertou mais rápido? Escolha de quem roubar!',
    cores: ['#16112b', '#8338ec', '#ffbe0b'], musica: 'misterio', cenario: 'podio',
  },
  emoji: {
    nome: 'Emojinário', linhas: ['Emoji-', 'nário'], icone: 'carinha',
    slogan: 'Que charada é essa? Os emojis contam, você adivinha.',
    cores: ['#3c096c', '#ffbe0b', '#fb5607'], musica: 'misterio', cenario: 'pistas',
  },
  fuja: {
    nome: 'Fuja da Maioria', linhas: ['Fuja da', 'Maioria'], icone: 'fuga',
    slogan: 'Sem resposta certa: ganha quem escolher o que pouca gente escolheu.',
    cores: ['#03383f', '#2ec4b6', '#ff6b6b'], musica: 'pensando', cenario: 'lobby',
  },
  ditado: {
    nome: 'Complete o Ditado', linhas: ['Complete', 'o Ditado'], icone: 'aspas',
    slogan: 'O Zé começa, você termina. Quem não tem cão...',
    cores: ['#432818', '#dda15e', '#ffd166'], musica: 'pensando', cenario: 'multipla',
  },
  provavel: {
    nome: 'Quem é Mais Provável?', linhas: ['Quem é Mais', 'Provável?'], icone: 'urna',
    slogan: 'A turma vota em alguém da sala. Vote com a maioria!',
    cores: ['#4a0e4e', '#ff70a6', '#70d6ff'], musica: 'coracao', cenario: 'desempate',
  },
  lorota: {
    nome: 'Lorota', linhas: ['Lorota'], icone: 'mascara',
    slogan: 'Invente o significado e engane a turma!',
    cores: ['#2b0f54', '#f15bb5', '#fee440'], musica: 'misterio', cenario: 'pistas',
  },
  ondefica: {
    nome: 'Onde Fica?', linhas: ['Onde', 'Fica?'], icone: 'alfinete',
    slogan: 'Toque no mapa. Quem chegar mais perto leva!',
    cores: ['#03045e', '#00b4d8', '#ffd166'], musica: 'engrenagem', cenario: 'raciocinio',
  },
  fotos: {
    nome: 'Onde Fica Isso?', linhas: ['Onde Fica', 'Isso?'], icone: 'camera',
    slogan: 'Olhe a foto e escolha onde ela foi tirada!',
    cores: ['#0b3d2e', '#2ec4b6', '#ffd166'], musica: 'engrenagem', cenario: 'raciocinio',
  },
  rabisco: {
    nome: 'Rabisco', linhas: ['Rabisco'], icone: 'lapis',
    slogan: 'Um desenha, a turma adivinha!',
    cores: ['#1b4332', '#52b788', '#ffd166'], musica: 'pensando', cenario: 'lobby',
  },
  x1: {
    nome: 'Vem pro X1', linhas: ['Vem pro', 'X1'], icone: 'espadas',
    slogan: 'Escolha seu adversário. Melhor de 3: quem fizer 2 leva 500!',
    cores: ['#1a0526', '#ff006e', '#ffbe0b'], musica: 'coracao', cenario: 'desempate',
  },
  codeboom: {
    nome: 'Code BOOM', linhas: ['Code', 'BOOM'], icone: 'cadeado',
    slogan: 'Esconda seu código e descubra o dos outros. Descobriu? BOOM!',
    cores: ['#0d1b2a', '#06d6a0', '#ef476f'], musica: 'misterio', cenario: 'raciocinio',
  },
  genius: {
    nome: 'Genius', linhas: ['Genius'], icone: 'genius',
    slogan: 'Memorize as cores, repita a sequência. Errou, saiu!',
    cores: ['#14123a', '#7c5cff', '#ffd23f'], musica: 'pensando', cenario: 'raciocinio',
  },
  impostor: {
    nome: 'Jogo do Impostor', linhas: ['Jogo do', 'Impostor'], icone: 'espiao',
    slogan: 'Todo mundo sabe a palavra... menos um. Descubra o impostor!',
    cores: ['#1d0a2f', '#e63946', '#ffd23f'], musica: 'misterio', cenario: 'pistas',
  },
  presente: {
    nome: 'Presente de Grego', linhas: ['Presente', 'de Grego'], icone: 'presente',
    slogan: 'Bomba ou pontos? Só quem manda o presente sabe!',
    cores: ['#3d0a2e', '#ff2e63', '#ffd23f'], musica: 'misterio', cenario: 'pistas',
  },
  quemescreveu: {
    nome: 'Quem Escreveu?', linhas: ['Quem', 'Escreveu?'], icone: 'balaoescrita',
    slogan: 'Todos respondem escondido. Quem escreveu cada resposta?',
    cores: ['#0a2a43', '#2ec4b6', '#ffbf3f'], musica: 'misterio', cenario: 'pistas',
  },
  cassino: {
    nome: 'Cassino', linhas: ['Cassino'], icone: 'ficha',
    slogan: 'Aposte no tema, aposte na pergunta. Acertou, divide o pote!',
    cores: ['#06301a', '#22c55e', '#facc15'], musica: 'misterio', cenario: 'podio',
  },
  times: {
    nome: 'Time contra Time', linhas: ['Time contra', 'Time'], icone: 'bandeiras',
    slogan: 'O time que acertar mais leva o bônus!',
    cores: ['#0b1b4d', '#4da3ff', '#ff9a3d'], musica: 'pensando', cenario: 'multipla',
  },
  equipes: {
    nome: 'Modo Equipes', linhas: ['Modo', 'Equipes'], icone: 'bandeiras',
    slogan: 'Os pontos de cada um vão para a equipe toda!',
    cores: ['#0b1b4d', '#4da3ff', '#ff9a3d'], musica: 'pensando', cenario: 'multipla',
  },
  jogodamemoria: {
    nome: 'Jogo da Memória', linhas: ['Jogo da', 'Memória'], icone: 'olho',
    slogan: 'Cinco segundos para decorar a imagem. Depois, a pergunta!',
    cores: ['#0a3a5c', '#3ddc97', '#ffd23f'], musica: 'misterio', cenario: 'raciocinio',
  },
  relampago: {
    nome: 'Mini-game Relâmpago', linhas: ['Mini-game', 'Relâmpago'], icone: 'raio',
    slogan: 'Uns 20 segundinhos e 250 pontos para quem ganhar!',
    cores: ['#3a1a00', '#ff9500', '#fff23a'], musica: 'relampago', cenario: 'vf',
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
  if (FASES_EQUIPES.includes(partida.fase)) return 'equipes';
  if (partida.desempate) return 'desempate';
  if (partida.fase === 'relampago') return 'relampago';
  return partida.rodada?.tipo ?? 'lobby';
}

/** Quadro que entra depois do fim da rodada atual (próxima rodada, desempate ou pódio). */
export function quadroDepoisDoFimRodada(partida) {
  // mini-game relâmpago na troca (o motor decide o mesmo ao avançar)
  if (partida.fase === 'fimRodada' && partida.relampagoDaTroca()) return 'relampago';
  if (partida.rodadaIdx < partida.rodadas.length - 1) return partida.rodadas[partida.rodadaIdx + 1].tipo;
  return partida.empatadosNoTopo().length ? 'desempate' : 'podio';
}

/** Imagem de fundo do quadro. */
export function cenarioDoQuadro(q) {
  return (QUADROS[q] ?? QUADROS.lobby).cenario ?? (QUADROS[q] ? q : 'lobby');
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
  baloes: html`<svg viewBox="0 0 110 100"><path d="M8 10 H62 A6 6 0 0 1 68 16 V48 A6 6 0 0 1 62 54 H30 L16 68 V54 H8 A6 6 0 0 1 2 48 V16 A6 6 0 0 1 8 10 Z" />
    <path d="M48 36 H102 A6 6 0 0 1 108 42 V74 A6 6 0 0 1 102 80 H94 V94 L80 80 H48 A6 6 0 0 1 42 74 V42 A6 6 0 0 1 48 36 Z" opacity=".75" />
    <path d="M62 52 H88 M62 64 H88" stroke="#fff" stroke-width="7" stroke-linecap="round" /></svg>`,
  ficha: html`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="30" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="9 7" opacity=".85" />
    ${[0, 60, 120, 180, 240, 300].map((a) => html`<rect x="45" y="2" width="10" height="16" rx="2" fill="#fff" opacity=".9" transform=${`rotate(${a} 50 50)`} />`)}
    <text x="50" y="62" text-anchor="middle" font-size="34" font-weight="900" fill="#fff">$</text></svg>`,
  holofote: html`<svg viewBox="0 0 100 100"><path d="M38 4 H62 L70 34 H30 Z" /><rect x="26" y="33" width="48" height="9" rx="3" />
    <path d="M30 44 H70 L96 98 H4 Z" opacity=".35" /><ellipse cx="50" cy="94" rx="40" ry="6" opacity=".5" /></svg>`,
  balao: html`<svg viewBox="0 0 100 110"><path d="M50 4 C25 4 12 24 12 44 C12 66 32 80 46 84 L42 92 H58 L54 84 C68 80 88 66 88 44 C88 24 75 4 50 4 Z" />
    <path d="M34 22 C27 28 24 36 24 44" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6" />
    <path d="M50 92 C42 98 58 102 50 110" fill="none" stroke="currentColor" stroke-width="4" /></svg>`,
  sino: html`<svg viewBox="0 0 100 100"><path d="M50 8 C47 8 45 10 45 13 V16 C31 19 23 31 23 46 V62 L14 74 H86 L77 62 V46 C77 31 69 19 55 16 V13 C55 10 53 8 50 8 Z" />
    <circle cx="50" cy="84" r="9" /><path d="M33 40 C34 31 39 26 46 24" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6" />
    <path d="M10 30 C8 38 8 46 10 54 M90 30 C92 38 92 46 90 54" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity=".7" /></svg>`,
  ampulheta: html`<svg viewBox="0 0 100 100"><rect x="18" y="4" width="64" height="10" rx="4" /><rect x="18" y="86" width="64" height="10" rx="4" />
    <path d="M26 14 H74 C74 34 58 42 54 50 C58 58 74 66 74 86 H26 C26 66 42 58 46 50 C42 42 26 34 26 14 Z" opacity=".45" />
    <path d="M34 22 H66 C64 32 54 38 50 46 C46 38 36 32 34 22 Z M30 82 C32 70 44 64 50 58 C56 64 68 70 70 82 Z" /></svg>`,
  pedestal: html`<svg viewBox="0 0 100 100"><circle cx="50" cy="15" r="10" /><path d="M38 30 H62 L66 58 H57 L55 74 H45 L43 58 H34 Z" />
    <rect x="26" y="76" width="48" height="20" rx="3" /><path d="M14 92 l-8 -10 M86 92 l8 -10" stroke="currentColor" stroke-width="6" stroke-linecap="round" opacity=".6" /></svg>`,
  saco: html`<svg viewBox="0 0 100 100"><path d="M38 6 H62 L56 22 H44 Z" /><path d="M42 24 H58 C80 34 92 54 88 74 C85 90 70 96 50 96 C30 96 15 90 12 74 C8 54 20 34 42 24 Z" />
    <path d="M36 16 C42 22 58 22 64 16" fill="none" stroke="currentColor" stroke-width="6" />
    <text x="50" y="78" text-anchor="middle" font-size="40" font-weight="900" fill="#fff">$</text></svg>`,
  carinha: html`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" /><circle cx="35" cy="40" r="7" fill="#fff" /><circle cx="65" cy="40" r="7" fill="#fff" />
    <path d="M28 60 C36 76 64 76 72 60" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" />
    <path d="M26 24 C30 18 36 16 42 18" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6" /></svg>`,
  fuga: html`<svg viewBox="0 0 100 100"><circle cx="16" cy="30" r="10" opacity=".55" /><circle cx="16" cy="56" r="10" opacity=".55" /><circle cx="36" cy="43" r="10" opacity=".55" />
    <circle cx="16" cy="82" r="10" opacity=".55" /><circle cx="36" cy="70" r="10" opacity=".55" />
    <circle cx="72" cy="40" r="12" /><path d="M58 64 H86 M76 54 L88 64 L76 74" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" /></svg>`,
  aspas: html`<svg viewBox="0 0 100 100"><path d="M10 58 C10 34 20 20 40 14 L43 22 C33 27 28 34 28 44 H42 V78 H10 Z" />
    <path d="M56 58 C56 34 66 20 86 14 L89 22 C79 27 74 34 74 44 H88 V78 H56 Z" />
    <rect x="10" y="86" width="78" height="8" rx="4" opacity=".55" /></svg>`,
  urna: html`<svg viewBox="0 0 100 100"><path d="M34 6 H66 V40 H34 Z" fill="#fff" stroke="currentColor" stroke-width="4" />
    <path d="M40 16 H60 M40 26 H54" stroke="currentColor" stroke-width="4" stroke-linecap="round" />
    <path d="M12 40 H88 L82 94 H18 Z" /><rect x="28" y="36" width="44" height="8" rx="3" fill="#fff" opacity=".85" /></svg>`,
  mascara: html`<svg viewBox="0 0 100 100"><path d="M10 18 C30 10 70 10 90 18 C92 52 76 84 50 92 C24 84 8 52 10 18 Z" />
    <path d="M24 40 C29 33 38 33 43 40 M57 40 C62 33 71 33 76 40" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" />
    <path d="M32 60 C42 72 58 72 68 60 C60 64 40 64 32 60 Z" fill="#fff" /></svg>`,
  alfinete: html`<svg viewBox="0 0 100 100"><path d="M50 96 C40 76 18 58 18 36 A32 32 0 0 1 82 36 C82 58 60 76 50 96 Z" />
    <circle cx="50" cy="36" r="13" fill="#fff" /></svg>`,
  camera: html`<svg viewBox="0 0 100 100"><path d="M34 16 H66 L72 28 H86 C90 28 94 32 94 36 V80 C94 84 90 88 86 88 H14 C10 88 6 84 6 80 V36 C6 32 10 28 14 28 H28 Z" />
    <circle cx="50" cy="57" r="22" fill="#fff" /><circle cx="50" cy="57" r="13" /><circle cx="80" cy="40" r="5" fill="#fff" /></svg>`,
  lapis: html`<svg viewBox="0 0 100 100"><path d="M68 8 L92 32 L36 88 L12 88 L12 64 Z" />
    <path d="M12 64 L36 88 L12 88 Z" fill="#fff" opacity=".85" /><path d="M58 18 L82 42" stroke="#fff" stroke-width="6" opacity=".7" /></svg>`,
  cadeado: html`<svg viewBox="0 0 100 100"><path d="M30 44 V30 A20 20 0 0 1 70 30 V44" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" />
    <rect x="16" y="42" width="68" height="52" rx="9" /><circle cx="50" cy="63" r="7" fill="#fff" /><rect x="47" y="64" width="6" height="16" rx="3" fill="#fff" /></svg>`,
  genius: html`<svg viewBox="0 0 100 100"><rect x="6" y="6" width="42" height="42" rx="12" fill="#ef476f" /><rect x="52" y="6" width="42" height="42" rx="12" fill="#ffd23f" />
    <rect x="6" y="52" width="42" height="42" rx="12" fill="#06d6a0" /><rect x="52" y="52" width="42" height="42" rx="12" fill="#1fb6ff" /></svg>`,
  espiao: html`<svg viewBox="0 0 100 100"><path d="M26 56 C24 30 34 14 50 14 C66 14 76 30 74 56 Z" /><rect x="26" y="44" width="48" height="8" fill="#fff" opacity=".4" />
    <ellipse cx="50" cy="58" rx="44" ry="9" /><path d="M20 70 H80 C80 88 66 98 50 98 C34 98 20 88 20 70 Z" opacity=".85" />
    <rect x="28" y="73" width="44" height="12" rx="6" fill="#fff" /><circle cx="39" cy="79" r="4" /><circle cx="61" cy="79" r="4" /></svg>`,
  presente: html`<svg viewBox="0 0 100 100"><path d="M50 30 C30 30 18 22 22 12 C27 3 41 10 50 26 C59 10 73 3 78 12 C82 22 70 30 50 30 Z" fill="none" stroke="currentColor" stroke-width="8" stroke-linejoin="round" />
    <rect x="6" y="30" width="88" height="20" rx="5" /><rect x="13" y="54" width="74" height="42" rx="5" />
    <path d="M44 30 H56 V50 H44 Z M44 54 H56 V96 H44 Z" fill="#fff" opacity=".9" /></svg>`,
  balaoescrita: html`<svg viewBox="0 0 100 100"><path d="M10 12 H90 A6 6 0 0 1 96 18 V66 A6 6 0 0 1 90 72 H46 L24 92 V72 H10 A6 6 0 0 1 4 66 V18 A6 6 0 0 1 10 12 Z" />
    <path d="M20 32 H80 M20 46 H64" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85" />
    <text x="76" y="62" text-anchor="middle" font-size="26" font-weight="900" fill="#fff">?</text></svg>`,
  bandeiras: html`<svg viewBox="0 0 100 100"><path d="M46 96 L14 14" stroke="#fff" stroke-width="7" stroke-linecap="round" /><path d="M54 96 L86 14" stroke="#fff" stroke-width="7" stroke-linecap="round" />
    <path d="M13 12 C24 2 32 16 46 6 L58 38 C44 48 36 34 25 44 Z" fill="#2f80ff" /><path d="M87 12 C76 2 68 16 54 6 L42 38 C56 48 64 34 75 44 Z" fill="#ff8a1f" /></svg>`,
  olho: html`<svg viewBox="0 0 100 100"><path d="M4 54 C20 28 36 18 50 18 C64 18 80 28 96 54 C80 80 64 90 50 90 C36 90 20 80 4 54 Z" />
    <circle cx="50" cy="54" r="24" fill="#fff" /><circle cx="50" cy="54" r="14" /><circle cx="57" cy="47" r="5" fill="#fff" />
    <path d="M18 24 L10 13 M50 10 V0 M82 24 L90 13" stroke="currentColor" stroke-width="7" stroke-linecap="round" /></svg>`,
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
    <div class="tw-flex tw-flex-col tw-items-center">${Q.linhas.map((l, i) => html`<span class=${`lq-linha lq-${i + 1}`}>${l}</span>`)}</div>
  </div>`;
}
