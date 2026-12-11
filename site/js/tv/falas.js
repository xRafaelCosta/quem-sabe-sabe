// Falas do Zé Holofote. Tom: animador de auditório, zoeira leve, sem palavrão
// e sem dizer nome de jogador (a TV mostra os nomes). Cada fala tem chave
// `f/<grupo>-<n>` para o áudio gravado.

export const FALAS = {
  boasVindas: [
    'Boa noite, meu povo! Aqui é o Zé Holofote. Pega o celular, aponta pro código e vem pro palco!',
    'Alô, alô, plateia! Celular na mão e câmera no código, que o holofote já está ligado!',
    'Chegou a hora! Escaneia o código aí na tela e escolhe o seu personagem.',
  ],
  inicio: [
    'Valendo! O show vai começar!',
    'Atenção, plateia: luzes, câmera... e perguntas!',
    'Pode apertar o cinto, que hoje o holofote não perdoa!',
  ],
  multipla: [
    'Rodada de múltipla escolha! Quatro alternativas, uma certa. E quanto mais rápido, mais ponto!',
    'Múltipla escolha na área! Olha a pergunta na TV e responde no celular, rapidinho!',
  ],
  pistas: [
    'Rodada das três pistas! Eu vou soltando as dicas e você digita o palpite. Uma chance só: quem arrisca cedo leva mais!',
    'Três pistas! Quanto menos pista você precisar, mais ponto você leva. Mas errou, já era!',
  ],
  raciocinio: [
    'Rodada de raciocínio! Agora é cabeça: ordem, memória, conta e lógica.',
    'Hora de esquentar os neurônios! Vem aí conta, memória, lógica e muito mais.',
  ],
  vf: [
    'Verdadeiro ou falso relâmpago! Cinco segundos por frase, e acerto seguido multiplica os pontos!',
    'Relâmpago! Verdadeiro ou falso, cinco segundinhos cada. Acertou em sequência, o ponto cresce!',
  ],
  dobro: [
    'E atenção: esta é a última rodada, e vale o dobro! Ainda dá pra virar!',
    'Última rodada, valendo o dobro! Quem está lá atrás, a hora é agora!',
  ],
  memorize: [
    'Memorize! Olha bem, que vai sumir!',
    'Presta atenção na tela... grava tudo!',
  ],
  desempate: [
    'Empate no primeiro lugar! Vamos para o desempate: quem chegar mais perto do número leva a coroa!',
    'Deu empate lá em cima! Pergunta de desempate: chega mais perto quem sabe!',
  ],
  todosAcertaram: [
    'Todo mundo acertou! Essa foi de graça, hein?',
    'Acerto geral! Plateia inteligente é outra coisa.',
    'Unanimidade! Até eu fiquei com inveja.',
  ],
  ninguemAcertou: [
    'Ninguém acertou! O holofote ficou no escuro.',
    'Zero acertos! Vou fingir que essa era difícil mesmo.',
    'Ninguém? Nem no chute? Que fase!',
  ],
  soUm: [
    'Só uma pessoa acertou! Aplausos para o gênio da noite!',
    'Uma pessoa só na certa! O resto foi passear.',
  ],
  poucos: [
    'Pouca gente acertou! Essa separou quem sabe de quem chuta.',
    'Pouquinha gente na certa. Quem sabe, sabe!',
  ],
  maioria: [
    'A maioria acertou! Quem errou, calma: ainda dá tempo.',
    'Boa parte acertou. Os outros estavam distraídos, né?',
  ],
  maisPerto: [
    'Quem chegou mais perto leva o bônus!',
    'Na estimativa vale o chute caprichado!',
  ],
  sequenciaVF: [
    'Olha a sequência pegando fogo!',
    'Acertando em série! O multiplicador está trabalhando!',
  ],
  liderMudou: [
    'Virada no placar! Temos um novo líder!',
    'Mudou tudo! Tem gente nova no topo!',
  ],
  empateTopo: [
    'Empate lá em cima! Está quente essa disputa!',
  ],
  placar: [
    'Olha o placar!',
    'Vamos ver como está a disputa.',
    'Placar atualizado, fresquinho!',
  ],
  fimRodada: [
    'Fim da rodada! Respira, toma uma água e vem pra próxima.',
    'Acabou essa rodada! Quem está atrás ainda pode virar.',
    'Rodada encerrada! E a próxima promete.',
  ],
  podio: [
    'Fim de jogo! Aplausos para o campeão lá no topo do pódio!',
    'Temos um campeão! Quem sabe, sabe... e quem não sabe pede revanche!',
  ],
  pausa: ['Intervalo! Já voltamos.'],
};

/** Monta a fala sorteando uma variação. */
export function fala(grupo, rng = Math.random) {
  const lista = FALAS[grupo];
  const i = Math.floor(rng() * lista.length);
  return { chave: `f/${grupo}-${i + 1}`, texto: lista[i], bolha: true };
}

/** Comentário depois da revelação, conforme quantos acertaram. */
export function comentarioResultado(resultado, participantes) {
  const r = Object.values(resultado.porJogador);
  const acertos = r.filter((x) => x.acertou).length;
  const n = participantes;
  if (n <= 1) return acertos ? null : fala('ninguemAcertou');
  if (acertos === 0) return fala('ninguemAcertou');
  if (acertos === n) return fala('todosAcertaram');
  if (acertos === 1) return fala('soUm');
  return acertos / n >= 0.5 ? fala('maioria') : fala('poucos');
}

/** Todas as falas (para o script que gera os áudios). */
export function todasAsFalas() {
  return Object.entries(FALAS).flatMap(([g, lista]) => lista.map((texto, i) => ({ chave: `f/${g}-${i + 1}`, texto })));
}
