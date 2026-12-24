// Peças visuais usadas na TV e no celular.
import { html } from '../../vendor/preact-htm.js';
import { personagem, lerCriado } from '../core/personagens.js';
import { srcDesenho } from './desenho-personagem.js';

/** Liga quando as artes de site/img/ estiverem prontas. */
export const ARTES = { personagens: true, apresentador: true };

/** Expressões do Zé (site/img/ze/<nome>.webp). */
export const HUMORES = ['feliz', 'falando', 'suspense', 'surpresa', 'zoando', 'decepcionado', 'comemorando', 'piscando'];

/** Marcador provisório de cada personagem até chegar a arte. */
const EMOJI = {
  'vovo-roqueira': '👵', 'capivara': '🦫', 'pao-de-queijo': '🧀', 'nerdao': '🤓',
  'marombeiro': '💪', 'diva-karaoke': '🎤', 'gato-preguica': '🐱', 'papagaio': '🦜',
  'controle-remoto': '📺', 'coxinha': '🍗', 'tia-do-zap': '📱', 'tiozao-churrasco': '🍖',
  'astronauta': '🚀', 'caramelo': '🐶', 'robozinho': '🤖', 'bruxinha': '🧹',
  'pirata': '🏴‍☠️', 'abacaxi-surfista': '🍍', 'galinha-caipira': '🐔', 'peao-rodeio': '🤠',
  'vovo-domino': '👴', 'bola-futebol': '⚽', 'acai': '🍇', 'coruja-dj': '🦉',
};

export const CORES_RESPOSTA = ['#ef476f', '#f7b801', '#06b6d4', '#8b5cf6'];
export const LETRAS = ['A', 'B', 'C', 'D'];
// reações que o celular manda para a TV (emotes e frases prontas: sem texto livre)
export const EMOTES = ['😂', '👏', '😱', '🔥', '😭', '🤔', '💪', '😴'];
export const FRASES = ['Essa é minha!', 'Tá fácil!', 'Chutei!', 'Socorro!', 'Duvido!', 'Ihhh...', 'Bora!', 'Pensa rápido!'];

// o jeito de cada personagem se mexer no palco (classe mov-<nome>)
const MOVIMENTOS = {
  quica: ['bola-futebol', 'pao-de-queijo'],
  flutua: ['astronauta', 'coruja-dj'],
  voa: ['bruxinha', 'papagaio'],
  abana: ['caramelo', 'tiozao-churrasco'],
  pulinho: ['coxinha', 'galinha-caipira', 'acai'],
  robo: ['controle-remoto', 'robozinho', 'nerdao'],
  requebra: ['diva-karaoke', 'tia-do-zap'],
  surfa: ['abacaxi-surfista', 'pirata', 'peao-rodeio'],
  rock: ['vovo-roqueira', 'marombeiro'],
  preguica: ['gato-preguica', 'capivara', 'vovo-domino'],
};
const MOVIMENTO_DE = Object.fromEntries(Object.entries(MOVIMENTOS).flatMap(([m, ids]) => ids.map((id) => [id, m])));
export const movimento = (personagemId) => `mov-${MOVIMENTO_DE[personagemId] ?? 'quica'}`;

// Lorota: até 9 definições na votação (8 inventadas + a verdadeira)
export const LETRAS_9 = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
export const CORES_9 = [...CORES_RESPOSTA, '#10b981', '#f97316', '#6366f1', '#ec4899', '#0ea5e9'];

/** Arte do personagem; `humor` 'acertou' ou 'errou' troca pela reação. */
export function srcPersonagem(id, humor = null) {
  const criado = lerCriado(id);
  if (criado) return srcDesenho(criado.aparencia, humor);
  return `img/personagens/${id}${humor ? `-${humor}` : ''}.webp`;
}

const imagensGuardadas = new Map();
/** Baixa as imagens antes de precisar, para a troca de expressão não piscar. */
export function precarregar(srcs) {
  for (const s of srcs) {
    if (imagensGuardadas.has(s)) continue;
    const i = new Image();
    i.decoding = 'async';
    i.src = s;
    imagensGuardadas.set(s, i);
  }
}

/**
 * Personagem num disco colorido. `figura`: a arte sai do disco por cima (fica maior e
 * "pula" para fora), usada no palco; sem figura, recorte redondo simples.
 */
// medidas em "vw" são do celular: em tela grande (computador, tablet) ficam no máximo como em um celular grande
function limitarVw(t) {
  const m = /^(\d*\.?\d+)vw$/.exec(t);
  return m ? `min(${t}, ${Math.round(parseFloat(m[1]) * 44) / 10}px)` : t;
}

export function Avatar({ id, tamanho: tamanhoBruto = '96px', classe = '', figura = false, humor = null }) {
  const tamanho = limitarVw(tamanhoBruto);
  const p = personagem(id);
  const cor = p?.cor ?? '#5b4b8a';
  if (figura && ARTES.personagens && p) {
    return html`<div class=${`avatar figura ${humor ? `humor-${humor}` : ''} ${classe}`} style=${`width:${tamanho};height:${tamanho};--cor:${cor}`} title=${p.nome}>
      <img src=${srcPersonagem(p.id, humor)} alt=${p.nome} draggable="false" />
    </div>`;
  }
  const estilo = `width:${tamanho};height:${tamanho};background:${cor};font-size:calc(${tamanho} * .55)`;
  return html`<div class=${`avatar ${classe}`} style=${estilo} title=${p?.nome ?? ''}>
    ${ARTES.personagens && p
      ? html`<img src=${srcPersonagem(p.id, humor)} alt=${p.nome} draggable="false" />`
      : html`<span class="avatar-emoji">${p ? EMOJI[p.id] : '❔'}</span>`}
  </div>`;
}

/**
 * Zé Holofote. `humor` escolhe a expressão; falando (e feliz) usa a pose de fala e balança.
 * Todas as imagens ficam carregadas e só uma aparece, para a troca não piscar.
 */
export function Apresentador({ humor = 'feliz', falando = false }) {
  if (!ARTES.apresentador) return html`<${ZeDesenho} falando=${falando} />`;
  const base = HUMORES.includes(humor) ? humor : 'feliz';
  const atual = falando && base === 'feliz' ? 'falando' : base;
  return html`<div class=${`ze ze-arte ${falando ? 'falando' : ''}`} aria-label="Zé Holofote">
    ${HUMORES.map((h) => html`<img key=${h} src=${`img/ze/${h}.webp`} alt="" draggable="false" class=${h === atual ? 'ativo' : ''} />`)}
  </div>`;
}

/** Desenho simples de reserva, se a arte for desligada. */
function ZeDesenho({ falando }) {
  return html`<svg class=${`ze ${falando ? 'falando' : ''}`} viewBox="0 0 200 240" aria-label="Zé Holofote">
    <defs><radialGradient id="luz" cx="50%" cy="0%" r="90%"><stop offset="0" stop-color="#fff6c2" stop-opacity=".9"/><stop offset="1" stop-color="#fff6c2" stop-opacity="0"/></radialGradient></defs>
    <path d="M60 0 L140 0 L200 240 L0 240 Z" fill="url(#luz)" opacity=".35"/>
    <path d="M40 240 Q40 170 100 165 Q160 170 160 240 Z" fill="#c81d4e"/>
    <path d="M85 168 L100 200 L115 168 Z" fill="#fff"/>
    <path d="M78 178 L100 188 L78 198 Z M122 178 L100 188 L122 198 Z" fill="#ffd23f"/>
    <circle cx="100" cy="188" r="6" fill="#ffd23f"/>
    <ellipse cx="100" cy="110" rx="52" ry="58" fill="#f2b48a"/>
    <path d="M48 98 Q50 45 100 44 Q152 45 152 98 Q140 66 100 64 Q62 66 48 98 Z" fill="#2b2118"/>
    <path d="M60 60 Q100 20 140 60" stroke="#2b2118" stroke-width="10" fill="none" stroke-linecap="round"/>
    <circle cx="80" cy="104" r="9" fill="#fff"/><circle cx="120" cy="104" r="9" fill="#fff"/>
    <circle cx="82" cy="106" r="5" fill="#2b2118"/><circle cx="122" cy="106" r="5" fill="#2b2118"/>
    <path d="M68 88 Q80 80 92 88 M108 88 Q120 80 132 88" stroke="#2b2118" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M74 132 Q100 120 126 132 Q112 126 100 130 Q88 126 74 132 Z" fill="#2b2118"/>
    <path class="boca" d="M82 140 Q100 162 118 140 Z" fill="#7a1f2b"/>
    <circle cx="48" cy="112" r="9" fill="#f2b48a"/><circle cx="152" cy="112" r="9" fill="#f2b48a"/>
  </svg>`;
}

export function Logo({ classe = '' }) {
  return html`<div class=${`logo ${classe}`}><span class="[color:#fff] [text-shadow:0_.06em_0_#c81d4e,_0_.1em_.2em_rgba(0,0,0,.5)]">Quem Sabe,</span><span class="logo-2">Sabe!</span></div>`;
}

export function pontos(n) {
  return Number(n || 0).toLocaleString('pt-BR');
}

export function ordinal(n) {
  return `${n}º`;
}

/** Modo Equipes: as regras que mudam (ninguém joga contra a própria equipe). */
export const COMO_JOGAR_EQUIPES = {
  pistas: 'Duelo de dois por pergunta, um de cada equipe. A 1ª pista é de um: errou, a 2ª vai para o outro, e a 3ª volta. Quem acerta com menos pistas ganha mais para a equipe. Quem está de fora torce!',
  ladrao: 'Múltipla escolha valendo pontos. Quem acertar mais rápido rouba 250 pontos da equipe rival.',
  codeboom: 'Cada um esconde no celular um código de 2 números (0 a 9, pode repetir). Em cada turno, cada um vira alvo e só a equipe rival chuta o código inteiro, todos ao mesmo tempo: verde é número certo na posição, vermelho é errado. Descobriu? O alvo é destruído e a sua equipe leva +250. Destruído continua chutando. Quem sobrar com o código inteiro leva +750. Acaba quando só sobrarem códigos de uma equipe.',
  x1: 'Cada um chama no celular alguém da equipe rival que ainda não duelou. Só a dupla responde: quem acertar primeiro marca o ponto. Quem fizer 2 leva o X1 e +500 para a equipe. Se os dois errarem duas perguntas seguidas, o duelo acaba. Quem está de fora torce!',
  impostor: 'Todos recebem no celular a mesma palavra secreta, menos um: o impostor, que só sabe o tema. Cada um escreve uma palavra que combine, duas vezes, e as palavras aparecem para todos. Depois o jogo conta de qual equipe é o impostor, e só a equipe rival vota em quem é. Se ele escapar (empate no topo também vale), leva +1000 para a equipe. Pegou, perdeu: ele não ganha nada. Quem votar nele leva +500.',
  quemescreveu: 'Uma pergunta pessoal: todos respondem escondido no celular. Depois as respostas aparecem uma a uma, sem nome, e só a equipe rival tenta adivinhar quem escreveu. Os autores são revelados no final. Acertou o autor, +250. Quem escreveu leva +150 por cada rival que errar. Vale imitar o jeito de um aliado!',
  lorota: 'Aparece uma palavra rara. Invente no celular um significado com cara de verdade. Depois todos votam na definição verdadeira: acertou, +500. Cada pessoa da equipe rival que cair na sua mentira dá +250. Enganar um aliado não vale nada.',
  rabisco: 'Cada um desenha uma vez, e as equipes se revezam. Quem desenha vê a palavra secreta no celular e desenha com o dedo. Só a equipe dele chuta, no celular: quem acerta antes ganha mais, e quem desenhou ganha por cada acerto. A equipe rival assiste.',
  presente: 'Cada um começa com um presente uma vez. Quem recebe vê no celular se tem 500 pontos ou uma bomba, e é obrigado a passar para alguém da equipe rival. Essa pessoa não vê o que tem dentro e escolhe: ficar, ou passar de volta para alguém da outra equipe, que é obrigado a ficar. O presente abre na mão de quem ficou: pontos, +500; bomba, −500. São 15 segundos para escolher: se a primeira demorar, o jogo sorteia para quem vai; se a segunda demorar, ela fica com o presente.',
  cassino: 'Cada pergunta é uma mão. Primeiro só o tema: quem abre escolhe a aposta mínima (50, 100, 250 ou 500) e os outros vão (pondo o mesmo valor) ou ficam de fora sem perder nada. Depois vem a pergunta, sem as alternativas: cada um aposta de novo, e a maior aposta vira a mesa. Quem apostou menos paga ou corre (e perde o que pôs no tema). Quem ficou vê as alternativas: quem acertar divide o pote, quem errar perde o que pôs. Só vale equipe contra equipe: se só uma quis ir, todos recuperam o que puseram; se a rival inteira correr, o pote fica com quem sobrou. Tudo entra e sai dos pontos da equipe.',
  berlinda: 'Cada pessoa vai para a berlinda e responde sozinha. Só a equipe rival aposta se ela vai acertar ou errar: quem adivinhar ganha 500, e ela ganha 500 se acertar.',
};

export const COMO_JOGAR = {
  multipla: 'Leia a pergunta na TV e toque a letra certa no celular. Acertou, +500, e quem responde rápido ganha um bônus (até +250).',
  pistas: 'Duelo de dois por pergunta. A 1ª pista é de um: errou, a 2ª vai para o outro, e a 3ª volta. Quem acerta com menos pistas ganha mais. Antes de cada duelo, quem está de fora vota em quem vai ganhar: acertou, +250.',
  raciocinio: 'Ordenar, memória, conta, estimativa e lógica. Cada pergunta diz como responder.',
  vf: 'Cinco segundos por frase: verdadeiro ou falso? Acertos seguidos multiplicam os pontos.',
  pensou: 'A TV mostra um tema e você digita o que a maioria vai escrever. Quanto mais gente escrever igual a você, mais pontos.',
  aposta: 'Antes de cada pergunta, já sabendo o tema, você aposta 250, 500, 750 ou 1000. Acertou, ganha o que apostou; errou, perde a aposta.',
  bomba: 'O balão passa de mão em mão. Com ele, você chuta o número até acertar em cheio: o jogo diz se é mais ou menos. Acertou, passa adiante (+250). Estourou na sua mão, perde 500!',
  campainha: 'A pergunta aparece na TV e o celular vira uma campainha. Quem apertar primeiro responde sozinho: acertou, +500; errou, −250 e fica sem apertar na próxima. Depois do primeiro aperto, ninguém mais aperta.',
  antesdepois: 'Duas coisas na tela: toque na que veio primeiro. Poucos segundos cada, e acertos seguidos multiplicam os pontos.',
  ultimo: 'Errou, está fora da rodada (se todos errarem, ninguém sai). Cada acerto vale 250, e quem ficar de pé até o fim leva +500.',
  ladrao: 'Múltipla escolha valendo pontos. Quem acertar mais rápido escolhe de quem roubar 250 pontos.',
  emoji: 'Os emojis na TV contam um filme, uma música, um ditado (a TV diz qual). Digite o que é: 3 chances. No meio do tempo aparecem as primeiras letras. Antes delas vale 500 ou 250; depois, 100.',
  fuja: 'Pergunta de opinião, sem resposta certa. Ganha quem ficar na opção que MENOS gente escolheu: +250, ou +500 se ficar sozinho. Empatou tudo, ninguém ganha.',
  ditado: 'O Zé começa um ditado e você escolhe o final certo entre quatro. Cuidado com os finais inventados! Quanto mais rápido, mais pontos.',
  lorota: 'A TV mostra uma palavra rara. Invente no celular um significado com cara de verdade. Depois todos votam na definição verdadeira: acertou, +500; cada um que cair na sua mentira dá +250 para você.',
  ondefica: 'A TV pergunta onde fica um lugar. Toque no mapa do celular (dá para aproximar) e confirme. Quanto mais perto, mais pontos; o mais perto de todos ganha bônus.',
  rabisco: 'Cada um desenha uma vez. Quem desenha vê a palavra secreta no celular e desenha com o dedo; os outros chutam no celular. Quem acerta antes ganha mais, e quem desenhou ganha por cada acerto.',
  provavel: 'A TV pergunta "quem é mais provável de..." e cada um vota em alguém da sala. Votou no mais votado, +500. Quem recebe os votos não perde nada.',
  codeboom: 'Cada um esconde no celular um código de 2 números (0 a 9, pode repetir). Em cada turno, cada um vira alvo e os outros chutam o código inteiro ao mesmo tempo: verde é número certo na posição, vermelho é errado. Descobriu? O alvo é destruído e você leva +250. Destruído continua chutando. Quem sobrar com o código inteiro leva +750.',
  genius: 'A TV acende uma sequência de cores e todos repetem no celular ao mesmo tempo. A cada volta entra uma cor nova. Errou, está fora! Cada volta sobrevivida vale +50, e quem sobrar de pé leva +750. Se os últimos errarem juntos, empatam e todos levam o bônus.',
  impostor: 'Todos recebem no celular a mesma palavra secreta, menos um: o impostor, que só sabe o tema. Cada um escreve uma palavra que combine (não vale a palavra secreta), duas vezes, e as palavras aparecem na TV. Depois todos votam em quem é o impostor. Se ele escapar (empate no topo também vale), leva +1000. Pegou, perdeu: ele não ganha nada. Quem votar nele leva +500.',
  cassino: 'Cada pergunta é uma mão de pôquer. Primeiro a TV mostra só o tema: quem abre escolhe a aposta mínima (50, 100, 250 ou 500) e os outros vão (pondo o mesmo valor no pote) ou ficam de fora sem perder nada. Depois aparece a pergunta, sem as alternativas: cada um aposta de novo, e a maior aposta vira a mesa. Quem apostou menos paga para completar ou corre (e perde o que pôs no tema). Se todos correrem, quem apostou mais leva o pote sozinho. Quem ficou vê as alternativas: quem acertar divide o pote, quem errar perde o que pôs. Quem correu ou ficou de fora acompanha a pergunta no celular, só olhando. Exemplo: 4 foram com 100 (pote 400); você aposta 250, os outros pagam: pote 1.000. Se só você acertar, leva 1.000 (lucro de 750). Se ninguém acertar, o pote some. Quem abre muda a cada pergunta.',
  presente: 'Cada um começa com um presente uma vez. Quem recebe vê no celular se tem 500 pontos ou uma bomba, e é obrigado a passar para alguém. A segunda pessoa não vê o que tem dentro e escolhe: ficar ou passar (pode até devolver). Se passar, a terceira é obrigada a ficar. O presente abre na mão de quem ficou: pontos, +500; bomba, −500. São 15 segundos para escolher: se a primeira demorar, o jogo sorteia para quem vai; se a segunda demorar, ela fica com o presente.',
  quemescreveu: 'A TV faz uma pergunta pessoal e todos respondem escondido no celular. Depois as respostas aparecem uma a uma, embaralhadas e sem nome, e todos tentam adivinhar quem escreveu (não vale votar em si, e o autor não vota na dele). Os autores só são revelados no final, depois de todas as respostas votadas. Acertou o autor, +250. Quem escreveu leva +150 por cada pessoa que chutou outra. Vale imitar o jeito de outro jogador!',
  times: 'O jogo sorteia os times Azul e Laranja. Cada um responde por si e ganha os próprios pontos. No fim, o time com a maior porcentagem de acertos leva +500 para cada jogador. Empatou, os dois ganham.',
  jogodamemoria: 'Uma imagem fica 5 segundos na TV. Decore tudo! Ela some e vem uma pergunta sobre um detalhe: toque a resposta certa no celular. Acertou, +500, e quem responde rápido ganha um bônus (até +250). A mesma imagem pode voltar com outra pergunta.',
  x1: 'Do líder até o último, cada um chama no celular alguém que ainda não duelou. Só a dupla responde: quem acertar primeiro marca o ponto. Quem fizer 2 leva o X1 e +500. Se os dois errarem duas perguntas seguidas, o duelo acaba. Antes de cada duelo, quem está de fora vota em quem vai ganhar: acertou, +250. Número ímpar? Quem sobrar escolhe qual dos perdedores enfrenta: ninguém fica de fora.',
  berlinda: 'Cada pessoa vai para a berlinda e responde sozinha. Os outros apostam se ela vai acertar ou errar: quem adivinhar ganha 500, e ela ganha 500 se acertar.',
};

