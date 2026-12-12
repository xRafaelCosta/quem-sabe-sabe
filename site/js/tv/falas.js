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
    'Rodada das três pistas, no duelo! Dois de cada vez: a primeira pista é de um. Errou, a próxima vai para o outro!',
    'Três pistas, mano a mano! Cada pista é de um só, com uma chance. Acertou cedo, leva mais ponto!',
  ],
  dueloErrou: [
    'Errou! A próxima pista é do adversário.',
    'Não é isso! Passa a vez.',
    'Nada disso! Vai para o outro lado.',
  ],
  bomba: [
    'Balão-Bomba! O balão passa de mão em mão: acerta o número em cheio e passa adiante. Se estourar na sua mão, perde ponto!',
    'Cuidado com o balão! Chuta o número, eu digo se é mais ou menos. Acertou, passa. Estourou com você, já era!',
  ],
  balaoNovo: [
    'Balão novo na roda! Ninguém sabe quando ele estoura.',
    'Enchendo mais um! Passa rápido!',
    'Olha o balão! Boa sorte para quem começa.',
  ],
  balaoPassou: [
    'Acertou! Passa o balão!',
    'Na mosca! Balão para o próximo!',
    'Exato! Passa adiante, rápido!',
  ],
  balaoEstourou: [
    'Estourou! Aí não tem jeito, perdeu ponto!',
    'Pum! Estourou na mão! Que azar!',
    'Bum! O balão não esperou ninguém!',
  ],
  balaoRecolhido: [
    'Esse balão eu guardei. Ninguém perde ponto!',
  ],
  dueloAcertou: [
    'Matou a charada! Ponto para quem acertou!',
    'Na mosca! O duelo tem vencedor!',
    'Acertou! E quanto antes, mais vale.',
  ],
  dueloNinguem: [
    'Três pistas e ninguém matou! Essa estava difícil.',
    'Ninguém acertou! O duelo terminou empatado.',
  ],
  dueloTempo: [
    'Acabou o tempo! Passa a vez.',
    'O relógio não perdoa! A próxima pista é do outro.',
  ],
  raciocinio: [
    'Rodada de raciocínio! Agora é cabeça: ordem, memória, conta e lógica.',
    'Hora de esquentar os neurônios! Vem aí conta, memória, lógica e muito mais.',
  ],
  vf: [
    'Verdadeiro ou falso relâmpago! Cinco segundos por frase, e acerto seguido multiplica os pontos!',
    'Relâmpago! Verdadeiro ou falso, cinco segundinhos cada. Acertou em sequência, o ponto cresce!',
  ],
  pensou: [
    'Rodada Pensou Igual! Eu dou o tema e cada um escreve a primeira coisa que vier à cabeça. Ganha ponto quem pensar igual à turma!',
    'Pensou Igual! Aqui não tem resposta certa: quanto mais gente escrever o mesmo que você, mais ponto. Pense como a maioria!',
  ],
  aposta: [
    'Rodada da Aposta! Antes de cada pergunta, você vê o tema e escolhe quanto arrisca. Acertou, ganha o dobro. Errou, perde o que apostou!',
    'Aposta na área! Quem confia no que sabe arrisca alto. Acertou, leva o dobro. Errou, a aposta fica comigo!',
  ],
  berlinda: [
    'Rodada Na Berlinda! A cada pergunta eu sorteio uma pessoa para responder. Os outros apostam: vai acertar ou vai errar?',
    'Na Berlinda! Uma pessoa responde e o resto aposta. Quem adivinhar o resultado leva ponto, e quem está na berlinda só ganha se acertar!',
  ],
  facaApostas: [
    'Façam suas apostas! Olhem o tema e escolham quanto querem arriscar.',
    'Hora de apostar! Quanto você confia nesse tema?',
  ],
  apostemBerlinda: [
    'Olha quem está na berlinda! E aí, vai acertar ou vai errar? Apostem!',
    'Holofote na berlinda! Botem fé ou duvidem: apostem no celular!',
  ],
  berlindaAcertou: [
    'Acertou! Quem botou fé se deu bem!',
    'Na mosca! Ponto para quem acreditou!',
  ],
  berlindaErrou: [
    'Errou! Quem duvidou levou a melhor!',
    'Não foi dessa vez! Ponto para quem duvidou!',
  ],
  pensouTodos: [
    'Todo mundo pensou igual! Que turma sintonizada!',
  ],
  pensouNinguem: [
    'Ninguém pensou igual! Cada cabeça, uma sentença.',
    'Cada um pensou uma coisa! Essa turma não combina em nada!',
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
  // na última rodada não tem "próxima": vem o pódio (ou o desempate)
  fimUltimaRodada: [
    'Acabou a última rodada! Hora de conhecer o campeão.',
    'Fim das rodadas! Agora é a hora da verdade.',
  ],
  podio: [
    'Fim de jogo! Aplausos para o campeão lá no topo do pódio!',
    'Temos um campeão! Quem sabe, sabe... e quem não sabe pede revanche!',
  ],
  campainha: [
    'Mão na Campainha! Leu a pergunta e sabe a resposta? Aperta primeiro! Mas cuidado: errou, perde ponto.',
    'Campainha na mão! Só responde quem apertar primeiro. Acertou, leva oitocentos. Errou, perde trezentos!',
  ],
  campainhaAbriu: [
    'Valendo! Quem sabe, aperta!',
    'Campainha liberada!',
  ],
  campainhaErrou: [
    'Errou! Perdeu ponto, e a vez passa!',
    'Não é essa! Quem será o próximo?',
    'Errou! A campainha está livre de novo!',
  ],
  campainhaAcertou: [
    'Apertou e acertou! Mão rápida e cabeça boa!',
    'Na mosca! Valeu a pressa!',
  ],
  campainhaNinguem: [
    'Ninguém acertou essa! A campainha ficou com vergonha.',
    'Sem acerto nenhum! Essa ficou para a plateia.',
  ],
  antesdepois: [
    'Antes ou Depois! Duas coisas na tela: toque na que veio primeiro. É rapidinho, e acerto seguido multiplica os pontos!',
    'Antes ou Depois, valendo! O que nasceu primeiro? Poucos segundos para cada uma, e a sequência multiplica!',
  ],
  antesDepoisLeitura: [
    'O que veio primeiro?',
    'Qual veio antes?',
  ],
  ultimo: [
    'Último de Pé! Errou, está fora da rodada. Quem ficar de pé até o fim leva mil pontos de bônus!',
    'Rodada Último de Pé! As perguntas vão ficando difíceis. Errou, caiu. Sobreviva!',
  ],
  ultimoCaiu: [
    'Quem errou, caiu fora!',
    'Opa! Teve gente caindo!',
  ],
  ultimoTodosErraram: [
    'Todo mundo errou! Então ninguém cai: todos de pé!',
    'Erro geral! Ninguém sai dessa vez.',
  ],
  ultimoVencedor: [
    'Temos o último de pé! Mil pontos de bônus!',
    'Sobreviveu a tudo! O bônus é seu!',
  ],
  ultimoVarios: [
    'Acabaram as perguntas e ainda tem gente de pé! Todo mundo que sobrou leva o bônus!',
  ],
  ladrao: [
    'Ladrão de Pontos! Quem acertar mais rápido escolhe de quem roubar trezentos pontos!',
    'Cuidado com o bolso! Acertou primeiro, rouba de quem quiser!',
  ],
  rouboEscolha: [
    'Quem acertou mais rápido, escolha: de quem você vai roubar?',
    'Hora do assalto! Escolha a vítima no celular!',
  ],
  rouboFeito: [
    'Roubado! Os pontos mudaram de dono!',
    'Lá se foram os pontinhos! Que maldade!',
  ],
  rouboSozinho: [
    'Demorou para escolher? Então eu escolho: roubo de quem tem mais!',
  ],
  pausa: ['Intervalo! Já voltamos.'],
  // dicas do Balão-Bomba: frases fixas para terem voz gravada (o Fire TV não tem voz do sistema)
  dicaMais: ['Mais!'],
  dicaMenos: ['Menos!'],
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
