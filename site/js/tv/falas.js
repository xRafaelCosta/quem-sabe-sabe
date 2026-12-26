// Falas do Zé Holofote. Tom: animador de auditório, zoeira leve, sem palavrão
// e sem dizer nome de jogador (a TV mostra os nomes). Cada fala tem chave
// `f/<grupo>-<n>` para o áudio gravado.

export const FALAS = {
  boasVindas: [
    'Boa noite, meu povo! Aqui é o Zé Holofote. Pega o celular, aponta pro código e vem pro palco!',
    'Alô, alô, plateia! Celular na mão e câmera no código, que o holofote já está ligado!',
    'Chegou a hora! Escaneia o código aí na tela e escolhe o seu personagem.',
  ],
  // a página da TV recarregou no meio do jogo e os celulares já voltaram
  partidaVoltou: [
    'Voltamos! O jogo continua!',
    'A TV voltou! Vamos continuar!',
  ],
  inicio: [
    'Valendo! O show vai começar!',
    'Atenção, plateia: luzes, câmera... e perguntas!',
    'Pode apertar o cinto, que hoje o holofote não perdoa!',
  ],
  multipla: [
    'Rodada de múltipla escolha! Quatro alternativas, uma certa. E quanto mais rápido, mais ponto!',
    'Múltipla escolha na área! Pergunta e alternativas no seu celular: é ler e responder, rapidinho!',
  ],
  pistas: [
    'Rodada das três pistas, no duelo! Dois de cada vez: a primeira pista é de um. Errou, a próxima vai para o outro!',
    'Três pistas, mano a mano! Cada pista é de um só, com uma chance. Acertou cedo, leva mais ponto!',
  ],
  // Três Pistas: quem está fora do duelo vota (a explicação só no primeiro duelo da rodada)
  dueloVotar: [
    'Quem está de fora, vote no celular! Quem vai matar a charada? Acertou o vencedor, ganha pontos!',
    'Hora do palpite! Quem leva este duelo das pistas? Quem votar no vencedor ganha pontos!',
  ],
  dueloVotarDeNovo: [
    'Dupla nova! Em quem você vota?',
    'E neste duelo, quem leva? Vote!',
    'Mais um duelo! Quem vai matar essa?',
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
  // Três Pistas: o da 3ª pista errou; o outro tem a última tentativa, com as três pistas
  dueloUltimaChance: [
    'Errou! Última chance para o adversário, com as três pistas na mesa!',
    'Não foi! Agora o outro tem uma última tentativa.',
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
    'Verdadeiro ou Falso! Cinco segundos por frase, e acerto seguido multiplica os pontos!',
    'É Verdadeiro ou Falso, cinco segundinhos cada! Acertou em sequência, o ponto cresce!',
  ],
  pensou: [
    'Rodada Pensou Igual! Eu dou o tema e cada um escreve a primeira coisa que vier à cabeça. Ganha ponto quem pensar igual à turma!',
    'Pensou Igual! Aqui não tem resposta certa: quanto mais gente escrever o mesmo que você, mais ponto. Pense como a maioria!',
  ],
  aposta: [
    'Rodada da Aposta! Antes de cada pergunta eu conto o tema, e você escolhe quanto arrisca. Acertou, ganha o que apostou. Errou, perde!',
    'Aposta na área! Quem confia no que sabe arrisca alto. Acertou, leva o que apostou. Errou, a aposta fica comigo!',
  ],
  berlinda: [
    'Rodada Na Berlinda! A cada pergunta eu sorteio uma pessoa para responder. Os outros apostam: vai acertar ou vai errar?',
    'Na Berlinda! Uma pessoa responde e o resto aposta. Quem adivinhar o resultado leva ponto, e quem está na berlinda só ganha se acertar!',
  ],
  facaApostas: [
    'Façam suas apostas! Olhem o tema: quanto vocês querem arriscar?',
    'Hora de apostar! Quanto você confia no que sabe?',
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
  // última rodada: os pontos somem da tela até o pódio
  placarSecreto: [
    'E tem mais: daqui pra frente o placar fica secreto! Quem ganhou, só no pódio.',
    'Segredo total: nesta rodada ninguém vê os pontos. O campeão só aparece no pódio!',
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
  fogo: [
    'Tá pegando fogo! Que sequência!',
    'Alguém chama os bombeiros, que tem gente embalada!',
    'Não erra uma! O fogo tá alto!',
    'Sequência quente! Quem vai apagar esse fogo?',
  ],
  fogoApagou: [
    'Ihhh, apagou o fogo!',
    'Acabou a sequência! Água fria no embalo!',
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
    'Campainha na mão! Só responde quem apertar primeiro. Acertou, leva quinhentos. Errou, perde duzentos e cinquenta e fica sem apertar na próxima!',
  ],
  // mini-game dentro da múltipla: o primeiro acerto encerra a pergunta e leva tudo
  primeiroLeva: [
    'Atenção, mini-game! Nesta pergunta, quem acertar primeiro leva quinhentos pontos, e mais ninguém!',
    'Surpresa! Quem acertar primeiro leva tudo! Rapidez e certeza!',
  ],
  primeiroLevaGanhou: [
    'Mais rápido que todo mundo! Levou os quinhentos pontos sozinho!',
    'Acertou primeiro e levou tudo!',
  ],
  primeiroLevaNinguem: [
    'Ninguém acertou! Os quinhentos pontos ficaram comigo.',
  ],
  campainhaAbriu: [
    'Valendo! Quem sabe, aperta!',
    'Campainha liberada!',
  ],
  campainhaErrou: [
    'Errou! Apertou primeiro, mas a campainha cobrou caro!',
    'Não é essa! Perdeu ponto!',
  ],
  campainhaAcertou: [
    'Apertou e acertou! Mão rápida e cabeça boa!',
    'Na mosca! Valeu a pressa!',
  ],
  campainhaNinguem: [
    'Ninguém acertou essa! A campainha ficou com vergonha.',
    'Sem acerto nenhum! Essa ficou para a plateia.',
    'Ninguém teve coragem de apertar? Essa passou!',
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
    'Último de Pé! Errou, está fora da rodada. Quem ficar de pé até o fim leva quinhentos pontos de bônus!',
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
    'Temos o último de pé! Quinhentos pontos de bônus!',
    'Sobreviveu a tudo! O bônus é seu!',
  ],
  ultimoVarios: [
    'Acabaram as perguntas e ainda tem gente de pé! Todo mundo que sobrou leva o bônus!',
  ],
  ladrao: [
    'Ladrão de Pontos! Quem acertar mais rápido escolhe de quem roubar duzentos e cinquenta pontos!',
    'Cuidado com o bolso! Acertou primeiro, rouba de quem quiser!',
  ],
  // ------------------------------------------------------------ mini-games
  miniSumindo: [
    'Mini-game! Alternativas Sumindo! A cada quatro segundos some uma errada. Respondeu cedo, vale quinhentos. Esperou, vale menos!',
  ],
  miniRelampago: [
    'Relâmpago! Só cinco segundos para responder, valendo quinhentos!',
    'Pergunta relâmpago! Dedo rápido, cinco segundos!',
  ],
  miniCegas: [
    'Mini-game Às Cegas! Primeiro as respostas, sem a pergunta. Decore bem, porque depois elas somem!',
  ],
  miniEquipes: [
    'Todos ou Ninguém! As equipes estão na tela. Se a equipe inteira acertar, cada um leva duzentos e cinquenta!',
    'Hora do trabalho em equipe! Equipe que acertar inteira leva duzentos e cinquenta pra cada um!',
  ],
  miniEquipesOk: [
    'Equipe afinada! Bônus no bolso!',
  ],
  miniEquipesNao: [
    'Ih, alguém da equipe vacilou! Nada de bônus!',
  ],
  miniDerruba: [
    'Derruba o Líder! Se quem está na frente errar, todo mundo que acertar leva duzentos e cinquenta!',
  ],
  miniDerrubaSegurou: [
    'O líder segurou a coroa! Mais duzentos e cinquenta pra ele!',
  ],
  miniDerrubaCaiu: [
    'O líder tropeçou! Bônus pra quem acertou!',
  ],
  miniEscudo: [
    'Vale escudo! Quem acertar primeiro fica protegido na próxima vez que ia perder pontos!',
  ],
  miniEscudoGanhou: [
    'Escudo garantido! Pode ficar tranquilo na próxima perda!',
  ],
  miniDuelo: [
    'Duelo Surpresa! Só esses dois respondem. O resto, palpite no celular em quem ganha!',
  ],
  miniDueloVenceu: [
    'Temos um vencedor no duelo! E quem apostou nele também leva!',
  ],
  miniDueloNinguem: [
    'Nenhum dos dois acertou! Ninguém leva nada!',
  ],
  miniCoringa: [
    'Coringa! Quem está em último escolhe o tema da próxima pergunta!',
    'Hora do coringa! O lanterna escolhe o tema agora!',
  ],
  miniOuro: [
    'Frase de ouro! Acertou essa, leva quinhentos pontos!',
  ],
  miniEmoji: [
    'Emoji relâmpago! O primeiro que acertar a charada leva quinhentos sozinho!',
  ],
  codeboom: [
    'Code BOOM! Cada um esconde um código de dois números. Em cada turno, cada jogador vira alvo e todo mundo chuta o código dele ao mesmo tempo. Verde, acertou o número. Vermelho, errou. Descobriu o código inteiro? BOOM! Duzentos e cinquenta pontos. E quem sobrar com o código inteiro leva setecentos e cinquenta!',
    'Hora do Code BOOM! Esconda bem seus dois números. Quem descobrir o código de alguém destrói esse jogador e leva duzentos e cinquenta pontos. Sobreviveu até o fim? Setecentos e cinquenta!',
  ],
  boomEscolha: [
    'Escondam seus códigos! Dois números de zero a nove, no celular. Ninguém pode ver!',
    'Pode escolher! Dois números, e não conta pra ninguém!',
  ],
  boomAlvo: [
    'Atenção! Todo mundo mira no próximo alvo. Olhe os chutes que já deram e mande o seu!',
    'Próximo alvo na mira! Veja o que já foi chutado e capriche!',
  ],
  boomTurno: [
    'Turno novo! Todo mundo vira alvo de novo!',
    'Mais um turno! Os códigos continuam na mira!',
  ],
  boomUltimoTurno: [
    'Último turno! Quem sobreviver leva setecentos e cinquenta pontos!',
  ],
  boomProximo: [
    'Próximo alvo!',
    'Mira no próximo!',
    'Agora é esse!',
  ],
  boomDestruiu: [
    'BOOM! Código descoberto! Mais um que foi pelos ares!',
    'Kabum! Esse código não resistiu!',
  ],
  boomQuase: [
    'Quase! Tem número verde aí, hein!',
    'Passou perto! Um dos números já caiu!',
  ],
  boomNinguem: [
    'Código intacto! Por enquanto...',
    'Ninguém acertou! Esse cofre segurou!',
  ],
  boomSobreviveu: [
    'Fim do Code BOOM! Sobreviveu com o código inteiro e leva setecentos e cinquenta pontos!',
  ],
  boomVarios: [
    'Acabaram os turnos e ainda tem código de pé! Cada sobrevivente leva setecentos e cinquenta pontos!',
  ],
  boomNinguemSobrou: [
    'Fim do Code BOOM! Todo mundo foi pelos ares!',
  ],
  // Time contra Time: dois times sorteados; o bônus é do time com o maior aproveitamento
  times: [
    'Time contra Time! Vou sortear dois times, o Azul e o Laranja. Cada um responde por si, e o time que acertar mais, em porcentagem, leva quinhentos pontos para cada jogador!',
    'Hora do Time contra Time! Azul de um lado, Laranja do outro. Responda no seu celular e ajude o seu time: quem tiver a maior porcentagem de acertos leva quinhentos para cada um!',
  ],
  timesSorteio: [
    'Times sorteados! Olha aí na tela quem está do seu lado!',
    'Estão formados os times! Confere no celular qual é a sua cor!',
  ],
  timesDeNovo: [
    'Embaralhei tudo! Olha os times novos!',
    'Novo sorteio! Confere a sua cor de novo!',
  ],
  timesAzulFrente: [
    'O time Azul passa na frente!',
    'Azul na frente! Reage, Laranja!',
  ],
  timesLaranjaFrente: [
    'O time Laranja passa na frente!',
    'Laranja na frente! Reage, Azul!',
  ],
  timesIguais: [
    'Tudo igual entre os times!',
    'Azul e Laranja empatados! Que disputa!',
  ],
  timesFinal: [
    'Acabaram as perguntas! E o time vencedor é...',
    'Fim da disputa! Quem levou essa foi...',
  ],
  timesAzulVenceu: [
    'O time Azul! Bônus para todo mundo do time!',
    'Deu Azul! Pode comemorar, que o bônus é de cada um!',
  ],
  timesLaranjaVenceu: [
    'O time Laranja! Bônus para todo mundo do time!',
    'Deu Laranja! Pode comemorar, que o bônus é de cada um!',
  ],
  timesEmpate: [
    'Empate! Os dois times levam o bônus!',
    'Ninguém ficou para trás! Deu empate, e o bônus é de todo mundo!',
  ],
  timesZero: [
    'Ninguém! Os dois times passaram em branco, e o bônus ficou comigo!',
  ],
  timesVazio: [
    'Um dos times ficou sem ninguém na sala! A disputa acaba aqui, sem bônus.',
  ],
  // ------------------------------------------------------------ modo Equipes (a partida inteira)
  equipesSorteio: [
    'Modo Equipes! Já sorteei os dois lados. Olha na tela quem está com você: os pontos de cada um vão para a equipe toda!',
    'Hoje é equipe contra equipe! Confere na tela quem está do seu lado. Você acerta, a sua equipe inteira ganha!',
  ],
  equipesDeNovo: [
    'Embaralhei tudo! Olha as equipes novas!',
    'Novo sorteio! Confere de que lado você ficou!',
  ],
  equipesNome: [
    'Toda equipe precisa de um nome! Sorteei um líder de cada lado para escrever no celular. A equipe pode dar palpite!',
    'Agora, o batismo! Cada equipe tem um líder sorteado, e ele escreve o nome dela no celular!',
  ],
  equipesProntas: [
    'Olha só esses nomes! Está formado o confronto!',
    'Nomes na tela! Que comece a disputa!',
  ],
  equipeVirou: [
    'Virada no placar! Tem outra equipe na frente!',
    'Mudou tudo! A outra equipe tomou a ponta!',
  ],
  equipesEmpate: [
    'Tudo igual entre as equipes! Está quente essa disputa!',
  ],
  ladraoEquipes: [
    'Ladrão de Pontos! Quem acertar mais rápido rouba duzentos e cinquenta pontos da equipe rival!',
    'Cuidado com o cofre da equipe! Quem acertar primeiro leva pontos da equipe rival!',
  ],
  rouboEquipe: [
    'Acertou mais rápido, e vai roubar da equipe rival!',
    'Hora do assalto! Equipe rival, segura o cofre!',
  ],
  berlindaEquipes: [
    'Rodada Na Berlinda! A cada pergunta eu sorteio uma pessoa para responder, e a equipe rival aposta: vai acertar ou vai errar?',
  ],
  apostemBerlindaEquipes: [
    'Olha quem está na berlinda! Equipe rival, e aí: vai acertar ou vai errar? Apostem!',
  ],
  x1Equipes: [
    'X1 entre as equipes! Cada um chama alguém da equipe rival para um duelo. Quem acertar primeiro marca, e quem marcar dois leva quinhentos pontos para a equipe!',
  ],
  codeboomEquipes: [
    'Code BOOM, equipe contra equipe! Cada um esconde um código de dois números, e só a equipe rival tenta descobrir. Verde, acertou o número. Vermelho, errou. Descobriu o código inteiro? BOOM! Duzentos e cinquenta pontos. E quem sobreviver até o fim leva setecentos e cinquenta!',
  ],
  boomAlvoEquipes: [
    'Atenção! A equipe rival mira no próximo alvo. Olhem os chutes que já deram e mandem o seu!',
  ],
  miniDueloEquipes: [
    'Duelo Surpresa, um de cada equipe! Só esses dois respondem. O resto, torce!',
  ],
  miniDueloVenceuEquipes: [
    'Temos um vencedor no duelo! E os pontos vão para a equipe!',
  ],
  // jogos em que um atacaria o aliado: em equipes é sempre contra a rival
  impostorEquipes: [
    'Jogo do Impostor! No celular, todo mundo recebe a mesma palavra secreta, menos um: o impostor, que só descobre o tema. Cada um escreve uma palavra que combine, duas vezes. Depois eu conto de qual equipe é o impostor, e só a equipe rival vota. Se ele escapar, leva mil pontos para a equipe. E quem votar nele leva quinhentos!',
  ],
  impostorVotemAzul: [
    'O impostor é da equipe azul! Equipe laranja, quem é ele? Votem no celular!',
  ],
  impostorVotemLaranja: [
    'O impostor é da equipe laranja! Equipe azul, quem é ele? Votem no celular!',
  ],
  quemescreveuEquipes: [
    'Quem Escreveu? Eu faço uma pergunta pessoal e todo mundo responde escondido no celular. Depois as respostas aparecem sem nome, e a equipe rival tenta adivinhar quem escreveu cada uma. Acertou o autor, leva duzentos e cinquenta! E vale imitar o jeito de um aliado!',
  ],
  quemescreveuVotemAzul: [
    'Respostas na mesa! A primeira é de alguém da equipe azul. Equipe laranja, quem escreveu?',
  ],
  quemescreveuVotemLaranja: [
    'Respostas na mesa! A primeira é de alguém da equipe laranja. Equipe azul, quem escreveu?',
  ],
  quemescreveuProximaAzul: [
    'Esta é da equipe azul! Equipe laranja, quem escreveu?',
  ],
  quemescreveuProximaLaranja: [
    'Esta é da equipe laranja! Equipe azul, quem escreveu?',
  ],
  lorotaEquipes: [
    'Rodada Lorota! Eu mostro uma palavra difícil e vocês inventam o significado. Depois, todo mundo tenta achar a verdadeira. Quem enganar alguém da equipe rival ganha pontos. Enganar aliado não vale nada!',
  ],
  rabiscoEquipes: [
    'Rodada Rabisco! Um desenha a palavra secreta, e só a própria equipe adivinha, no celular. A equipe rival assiste e espera a vez. Valendo!',
  ],
  rabiscoAzul: [
    'Vez da equipe azul! Quem desenha já sabe a palavra. Equipe azul, chutem no celular!',
  ],
  rabiscoLaranja: [
    'Vez da equipe laranja! Quem desenha já sabe a palavra. Equipe laranja, chutem no celular!',
  ],
  presenteEquipes: [
    'Presente de Grego! Um de vocês recebe um presente e só essa pessoa vê o que tem dentro: quinhentos pontos ou uma bomba. Ela é obrigada a passar para alguém da equipe rival. Quem receber escolhe: fica, ou passa de volta para a outra equipe? Se passar, quem pegar é obrigado a ficar!',
  ],
  cassinoSoUmaEquipe: [
    'Só uma equipe quis ir! Sem rival na mesa não tem aposta. Quem pôs, recupera!',
  ],
  cassinoRivalCorreu: [
    'A equipe rival correu! O pote fica com quem sobrou na mesa, sem nem precisar responder!',
  ],
  coringaEquipes: [
    'Coringa! Alguém da equipe que está atrás escolhe o tema da próxima pergunta!',
  ],
  desempateEquipes: [
    'Empate entre as equipes! Vamos para o desempate: vence a equipe de quem chegar mais perto do número!',
  ],
  fimUltimaRodadaEquipes: [
    'Acabou a última rodada! Hora de conhecer a equipe campeã.',
    'Fim das rodadas! Qual equipe levou essa? Vamos descobrir!',
  ],
  podioEquipes: [
    'Fim de jogo! Aplausos para a equipe campeã!',
    'Temos a equipe campeã! E a outra equipe já pode pedir revanche!',
  ],
  podioEmpate: [
    'Fim de jogo, e deu empate! As duas equipes saem campeãs!',
  ],
  genius: [
    'Genius! Eu acendo uma sequência de cores e todo mundo repete no celular, ao mesmo tempo. A cada volta entra uma cor nova. Errou, está fora! Cada volta que você sobrevive vale cinquenta pontos, e o último de pé leva setecentos e cinquenta!',
    'Hora do Genius! Memorizem a sequência e repitam no celular. Uma cor nova a cada volta, e quem errar sai! Sobreviveu a uma volta, cinquenta pontos. O último de pé leva setecentos e cinquenta!',
  ],
  geniusInicio: [
    'Olho nas cores! Primeira sequência!',
    'Atenção na tela! Lá vai a primeira sequência!',
  ],
  geniusVolta: [
    'Mais uma cor! Atenção!',
    'A sequência cresceu! Olho nas cores!',
    'Próxima volta! Segurem a memória!',
  ],
  geniusUltima: [
    'Última volta! Quem chegar até aqui está de parabéns!',
  ],
  geniusCaiu: [
    'Alguém errou e está fora!',
    'Ih, tem gente que se perdeu nas cores!',
    'Errou, saiu! Os outros seguem!',
  ],
  geniusTodos: [
    'Ninguém errou! Vamos de novo, com mais uma cor!',
    'Todo mundo passou! A coisa vai esquentar!',
  ],
  geniusVenceu: [
    'Sobrou um! O último de pé leva setecentos e cinquenta pontos!',
    'Temos o último de pé! Setecentos e cinquenta pontos de bônus!',
  ],
  geniusEmpate: [
    'Todo mundo que sobrou errou junto! É empate, e todos levam o bônus de setecentos e cinquenta!',
    'Empate nas cores! Cada um dos últimos de pé leva setecentos e cinquenta pontos!',
  ],
  geniusSozinho: [
    'Fim do Genius! Foi uma boa sequência!',
  ],
  impostor: [
    'Jogo do Impostor! No celular, todo mundo recebe a mesma palavra secreta, menos um: o impostor, que só descobre o tema. Cada um escreve uma palavra que combine, duas vezes, e depois todos votam. Se o impostor escapar, leva mil pontos. Pegou, perdeu! E quem votar nele leva quinhentos.',
    'Hora do Impostor! Tem um enganador entre vocês. Todos têm a palavra secreta, menos ele, que só sabe o tema. Escrevam palavras que combinem, sem entregar demais, e depois votem em quem é o impostor!',
  ],
  impostorInicio: [
    'Olhem o celular, sem mostrar para ninguém! Se aparecer uma palavra, é a sua. Se aparecer só o tema, o impostor é você!',
    'Segredo no celular! Escondam a tela. Quem receber só o tema é o impostor, e ninguém pode saber!',
  ],
  impostorOutro: [
    'Novo jogo, novo segredo! Olhem o celular, e escondam a tela!',
    'Mais um impostor sorteado! Confiram o celular, sem dar bandeira!',
  ],
  impostorVolta2: [
    'Segunda volta! Mais uma palavra, agora com as dicas da primeira volta na mesa.',
    'Mais uma palavrinha! Cuidado para não entregar o jogo.',
  ],
  impostorPalavras1: [
    'Olhem as palavras! Será que alguém está disfarçando?',
    'Primeira volta na tela! Algumas palavras estão estranhas, não estão?',
  ],
  impostorPalavras2: [
    'Todas as palavras na mesa! Hora de analisar e desconfiar de todo mundo.',
    'Duas voltas de palavras! Quem estava fingindo que sabia?',
  ],
  impostorVotem: [
    'Chegou a hora! Quem é o impostor? Votem no celular!',
    'Voto secreto! Quem vocês acham que é o impostor?',
  ],
  impostorApuracao: [
    'Vamos ver o que a turma decidiu...',
    'Votos na urna! Vamos contar...',
  ],
  impostorPego: [
    'Pegaram o impostor! Pegou, perdeu: ele não leva nada. Quem votou certo leva quinhentos!',
    'Impostor desmascarado! Quem votou nele leva quinhentos pontos!',
  ],
  impostorEscapou: [
    'O impostor escapou! São mil pontos para ele, e quem votou certo ainda leva quinhentos!',
    'Enganou todo mundo! O impostor leva mil pontos!',
  ],
  impostorEnganou: [
    'Enganou todo mundo! Ninguém votou no impostor, e ele leva mil pontos!',
    'Que disfarce! A turma votou em outros, e o impostor leva mil pontos!',
  ],
  impostorEmpate: [
    'Empate na votação! Sem um mais votado, o impostor escapa e leva mil pontos!',
    'A turma ficou dividida e o impostor escapou! Mil pontos para ele!',
  ],
  impostorSemVoto: [
    'Ninguém votou e o impostor escapou! Mil pontos para ele!',
  ],
  presente: [
    'Presente de Grego! Um de vocês recebe um presente e só essa pessoa vê o que tem dentro: quinhentos pontos ou uma bomba. Ela é obrigada a passar para alguém. Quem receber escolhe: fica ou passa? Se passar, a terceira pessoa é obrigada a ficar!',
    'Chegou o Presente de Grego! Pode ter quinhentos pontos, pode ter uma bomba, e só a primeira pessoa sabe. Ela passa para alguém, que decide: ficar ou passar? Quem pegar depois não tem escolha: o presente abre na mão!',
  ],
  presenteInicio: [
    'Chegou o primeiro presente! Quem recebeu, olhe o celular sem mostrar para ninguém e escolha para quem vai!',
  ],
  presenteOutro: [
    'Mais um presente! Para quem será que vai?',
    'Olha o presente novo chegando! Quem recebeu, escolha para quem vai!',
    'Outro presente! Será que é bomba?',
  ],
  presenteSorteio: [
    'Demorou! Então eu escolho para quem vai!',
  ],
  presenteDecide: [
    'E agora? Vai ficar com o presente ou vai passar adiante?',
    'Ficar ou passar? Pensa bem, que pode ser bomba!',
    'Confia ou não confia? Ficar ou passar!',
  ],
  presenteFicou: [
    'Ficou com o presente! Que coragem!',
    'Vai ficar! Agora é torcer!',
  ],
  presenteDemorou: [
    'O tempo acabou! Vai ter que ficar com o presente!',
  ],
  presentePassou: [
    'Passou adiante! E quem recebeu agora é obrigado a ficar!',
    'Não quis saber, e passou! Agora não tem mais escolha!',
  ],
  presenteDevolveu: [
    'Devolveu! Quem mandou vai ter que ficar com o presente!',
    'Voltou para quem mandou! E agora não dá para escapar!',
  ],
  presenteBomba: [
    'Bum! Era uma bomba!',
    'Era bomba! Isso é que é presente de grego!',
    'Explodiu! Esse presente ninguém queria!',
  ],
  // a 2ª pessoa devolveu e era bomba
  presenteVoltou: [
    'O feitiço virou contra o feiticeiro! A bomba explodiu na mão de quem mandou!',
  ],
  presenteEscudo: [
    'Era bomba, mas o escudo segurou! Não perdeu nada!',
  ],
  presentePontos: [
    'Eram pontos! Que presentão!',
    'Nada de bomba: o presente era bom!',
    'Olha só, tinha pontos! Quem ficou, ganhou!',
  ],
  quemescreveu: [
    'Quem Escreveu? Eu faço uma pergunta pessoal e todo mundo responde escondido no celular. Depois as respostas aparecem sem nome, e a turma tenta adivinhar quem escreveu cada uma. Acertou o autor, leva duzentos e cinquenta! E vale imitar o jeito dos outros!',
    'Hora do Quem Escreveu! Respondam a pergunta no celular, sem ninguém ver. As respostas vão aparecer sem nome, e vocês chutam quem escreveu. Quem enganar a turma também leva pontos!',
  ],
  quemescreveuInicio: [
    'Olhem a pergunta na tela e respondam no celular! Pode ser sincero, ou imitar outra pessoa para enganar a turma!',
    'Pergunta pessoal na tela! Respondam no celular, bem escondido. Vale escrever como outra pessoa escreveria!',
  ],
  quemescreveuOutra: [
    'Outra pergunta pessoal! Respondam no celular.',
    'Vamos de pergunta nova! Escondam a resposta.',
  ],
  quemescreveuVotem: [
    'Chegou a hora de adivinhar! Quem escreveu esta resposta? Votem no celular!',
    'Respostas na mesa! Olhem a primeira e chutem quem escreveu, no celular!',
  ],
  quemescreveuProxima: [
    'Próxima resposta! Quem escreveu?',
    'Mais uma! Quem será o autor?',
    'Olha essa! De quem é?',
  ],
  quemescreveuApuracao: [
    'Vamos ver quem acertou...',
    'Será que alguém descobriu?',
  ],
  quemescreveuTodos: [
    'Todo mundo acertou! Esse autor é um livro aberto!',
    'Foi fácil! A turma toda descobriu quem escreveu.',
  ],
  quemescreveuNinguem: [
    'Ninguém acertou! Que disfarce! O autor enganou a turma toda!',
    'Foi um mistério total! Todo mundo chutou errado, e o autor leva os pontos!',
  ],
  quemescreveuMisto: [
    'Uns acertaram, outros caíram! O autor leva pontos pelos enganados!',
    'A turma ficou dividida! Quem acertou leva pontos, e quem enganou também!',
  ],
  quemescreveuSemVoto: [
    'Ninguém votou nessa! Fica para a próxima.',
  ],
  quemescreveuVazio: [
    'Quase ninguém respondeu! Sem respostas suficientes, não dá para adivinhar. Vamos em frente!',
  ],
  cassino: [
    'Cassino! A cada pergunta, um de vocês abre a mesa. Primeiro só o tema: quem abre escolhe a aposta mínima, e os outros vão ou ficam de fora. Depois vem a pergunta, sem as alternativas: a maior aposta vira a mesa, e quem apostou menos paga ou corre. Quem acertar divide o pote!',
    'Bem-vindos ao Cassino! Eu mostro o tema, vocês apostam. Depois mostro a pergunta, sem as respostas, e vocês apostam de novo. Quem correr perde o que pôs, e quem acertar divide o pote!',
  ],
  cassinoMinima: [
    'Mão nova! Olhem o tema. Quem abre a mesa escolhe a aposta mínima!',
    'Valendo! Só o tema na tela. Quem abre, escolha a aposta mínima!',
    'Mesa aberta! Quem abre escolhe quanto custa entrar. Olhem o tema!',
  ],
  cassinoIr: [
    'E vocês? Vão ou não vão? Quem for, põe o mesmo valor no pote. Quem não for, fica de fora sem perder nada!',
    'Quem topa? Vai ou fica de fora, no celular!',
  ],
  cassinoTodosForam: [
    'Todo mundo topou! Olha o tamanho desse pote!',
    'Ninguém correu da raia! Todos na mesa!',
  ],
  cassinoNinguemFoi: [
    'Ninguém quis ir! Quem abriu recupera a aposta, e vamos para a próxima mão.',
    'Mesa vazia! Ninguém topou, e quem abriu não perde nada.',
  ],
  cassinoAposta: [
    'Chegou a pergunta! Mas as alternativas eu não mostro. Quanto você aposta?',
    'Hora da pergunta! Sem as respostas, só o enunciado. Aposte no celular!',
    'Agora é de verdade! Leiam a pergunta e apostem, sem ver as alternativas!',
  ],
  cassinoMesa: [
    'Esta é a mesa! Quem apostou menos, decide: paga para completar ou corre!',
    'A maior aposta mandou! Quem ficou abaixo paga ou corre. E quem correr perde o que pôs no tema!',
  ],
  cassinoMesaIgual: [
    'Todo mundo apostou igual! Ninguém precisa pagar, e a pergunta já vem!',
    'Apostas iguais! Sem ninguém para pagar ou correr, vamos às respostas!',
  ],
  cassinoPaga: [
    'Pagar ou correr? Decidam no celular!',
    'Paga para ver ou corre? Quem correr perde o que pôs no tema!',
  ],
  cassinoCorreram: [
    'Teve gente que correu! Perdeu o que pôs no tema, e o pote engordou!',
    'Alguém amarelou! Quem correu deixa o pote para os outros.',
  ],
  cassinoTodosPagaram: [
    'Todo mundo pagou para ver! Que coragem!',
    'Ninguém correu! Agora vai!',
  ],
  cassinoSozinho: [
    'Todo mundo correu! Quem apostou mais leva o pote sozinho, sem nem precisar responder!',
    'Blefe perfeito! Os outros correram e o pote é todo de quem apostou mais!',
  ],
  cassinoAlternativas: [
    'Quem ficou, olhe as alternativas e responda!',
    'Agora sim, as alternativas! Quem está na mesa, responda no celular!',
  ],
  cassinoGanhou: [
    'Quem acertou divide o pote! Quem errou perde o que pôs.',
    'Pote dividido entre quem acertou! Quem errou fica a ver navios.',
  ],
  cassinoUmGanhou: [
    'Só um acertou e leva o pote inteiro!',
    'Sozinho na mesa! Quem acertou fica com o pote todo!',
  ],
  cassinoPoteSumiu: [
    'Ninguém acertou! O pote some, e todo mundo perde o que pôs!',
    'Que azar! Ninguém acertou, e a casa fica com o pote!',
  ],
  x1: [
    'Vem pro X1! Do líder até o último, cada um chama alguém pra um duelo. Melhor de três: quem acertar primeiro marca o ponto. Fez dois, leva quinhentos pontos!',
    'Hora do X1! Escolha seu adversário. Quem acertar primeiro marca, e quem marcar dois leva quinhentos pontos!',
  ],
  x1Escolha: [
    'Quem vai pro X1? Escolha seu adversário no celular!',
    'Pode escolher! Quem você chama pro X1?',
  ],
  x1Chamou: [
    'Desafio aceito! Que comece o duelo!',
    'Está feito o X1! Só os dois respondem, o resto torce!',
  ],
  x1Votar: [
    'Quem está de fora, vote! Quem vai levar esse X1? Acertou o vencedor, ganha pontos!',
    'Hora do palpite! Vote no celular em quem vai ganhar o duelo. Quem acertar leva pontos!',
  ],
  x1VotosFechados: [
    'Votos fechados! Agora vamos ver quem sabe!',
  ],
  x1Repescagem: [
    'Sobrou alguém sem par? Aqui ninguém fica de fora! Repescagem: escolha qual dos perdedores você quer enfrentar!',
  ],
  x1Sorteio: [
    'Demorou pra escolher? Eu escolhi por você!',
  ],
  x1Ponto: [
    'Ponto! Mais rápido no gatilho!',
    'Marcou! O placar mexeu!',
  ],
  x1NinguemPonto: [
    'Ninguém acertou! Vamos pra próxima!',
  ],
  x1Venceu: [
    'Fim de duelo! Levou o X1 e os quinhentos pontos!',
    'Vitória no X1! Levou o prêmio pra casa!',
  ],
  x1Empate: [
    'Ficou empatado! Ninguém leva o X1.',
  ],
  rouboEscolha: [
    'Quem acertou mais rápido, escolha: de quem você vai roubar?',
    'Hora do assalto! Escolha a vítima no celular!',
  ],
  rouboFeito: [
    'Roubado! Os pontos mudaram de dono!',
    'Lá se foram os pontinhos! Que maldade!',
  ],
  rouboEscudo: [
    'O escudo segurou! O ladrão saiu de mãos vazias!',
  ],
  rouboSozinho: [
    'Demorou para escolher? Então eu escolho: roubo de quem tem mais!',
  ],
  // na última rodada o placar é segredo: o Zé sorteia a vítima
  rouboSorteio: [
    'Demorou para escolher? Então vai no sorteio!',
  ],
  emoji: [
    'Emojinário! Os emojis contam uma história: filme, música, ditado... Eu digo o que é, e você digita. Três chances, e quem acertar antes da dica das letras ganha mais!',
    'Rodada Emojinário! Olha os desenhos, pensa rápido e escreve a resposta no celular. Depois de um tempinho eu mostro as primeiras letras!',
  ],
  emojiLeitura: [
    'Que charada é essa?',
    'O que esses emojis estão dizendo?',
    'E essa aqui? Decifra pra mim!',
  ],
  fuja: [
    'Fuja da Maioria! Aqui não tem resposta certa: ganha quem escolher o que pouca gente escolheu. Ficou sozinho? Quinhentos pontos!',
    'Rodada Fuja da Maioria! Pense no que a turma vai escolher... e escolha o contrário!',
  ],
  fujaVenceu: [
    'Quem fugiu da maioria se deu bem!',
    'A minoria venceu essa!',
  ],
  fujaSozinho: [
    'Teve gente sozinha numa opção! Quinhentos pontos para quem fugiu de todo mundo!',
  ],
  fujaEmpate: [
    'Empate! Ninguém conseguiu fugir da turma.',
    'Ficou tudo dividido por igual! Ninguém pontua.',
  ],
  fujaTodosIguais: [
    'Todo mundo escolheu a mesma coisa! Ninguém fugiu da maioria.',
  ],
  ditado: [
    'Complete o Ditado! Eu começo, você termina. Cuidado que tem final inventado no meio!',
    'Rodada Complete o Ditado! Quem não tem cão... você sabe o resto? Então escolhe o final certo!',
  ],
  provavel: [
    'Quem é Mais Provável? Agora a pergunta é sobre vocês! Vote em alguém da sala. Quem votar no mais votado ganha quinhentos pontos!',
    'Rodada Quem é Mais Provável! Cada um vota em alguém daqui. Vote com a maioria e ganhe pontos. E ninguém fica bravo, hein!',
  ],
  provavelRevela: [
    'A turma decidiu!',
    'Os votos foram contados!',
    'E a sala escolheu...',
  ],
  provavelEmpate: [
    'Empate! A turma ficou dividida.',
  ],
  provavelNinguem: [
    'Cada um votou num diferente! Ninguém pontua dessa vez.',
  ],
  lorota: [
    'Rodada Lorota! Eu mostro uma palavra difícil e vocês inventam o significado. Depois, todo mundo tenta achar a verdadeira. Quem enganar mais, ganha mais!',
    'Lorota! Hora de mentir com cara séria. Invente uma definição bem convincente, e não caia na mentira dos outros!',
  ],
  lorotaEscrevam: [
    'Inventem uma definição bem convincente!',
    'Escrevam uma mentira com cara de verdade!',
    'Caprichem na lorota!',
  ],
  lorotaVotem: [
    'Agora, qual delas é a verdadeira? Votem no celular!',
    'Hora de votar! Só uma dessas é verdade. Qual?',
  ],
  lorotaRevela: [
    'E a verdadeira era...',
    'O significado certo é...',
  ],
  lorotaEnganou: [
    'Teve gente caindo na lorota!',
    'Que mentira bem contada! Enganou a turma!',
  ],
  lorotaNinguem: [
    'Ninguém caiu em lorota nenhuma! Turma esperta!',
  ],
  ondefica: [
    'Onde Fica? Eu digo um lugar e vocês tocam no mapa do celular. Quem chegar mais perto leva mais pontos!',
    'Rodada Onde Fica! Prepare o dedo, que a resposta é no mapa. Quanto mais perto, melhor!',
  ],
  fotos: [
    'Onde Fica Isso? Eu mostro uma foto e vocês escolhem no celular onde ela foi tirada. Quanto mais rápido acertar, mais pontos!',
    'Rodada Onde Fica Isso! Olhem bem a foto: o clima, as casas, as plantas. Depois é só escolher o lugar!',
  ],
  fotoLeitura: [
    'Onde fica isso?',
    'E essa foto, onde foi tirada?',
    'Olhem bem! Onde fica?',
  ],
  jogodamemoria: [
    'Jogo da Memória! Eu mostro uma imagem por cinco segundos. Decorem tudo, porque depois ela some e vem uma pergunta!',
    'Hora do Jogo da Memória! Cinco segundos de olho na imagem: cores, bichos, quantidades. Depois, quero ver quem lembra!',
  ],
  imagemDecore: [
    'Olho na tela! Decore a imagem!',
    'Preparem os olhos! Lá vem a imagem!',
    'Cinco segundos! Grava tudo!',
  ],
  imagemDeNovo: [
    'Essa imagem voltou! Mas a pergunta é outra.',
    'De novo ela! Agora repare nos detalhes.',
    'Olha quem voltou! Será que sobrou algum detalhe?',
  ],
  ondeficaRevela: [
    'Vamos ver no mapa!',
    'Olha onde fica!',
  ],
  ondeficaNaMosca: [
    'Na mosca! Teve gente que acertou em cheio!',
  ],
  rabisco: [
    'Rodada Rabisco! Cada um vai desenhar uma vez. Quem desenha vê a palavra secreta no celular, e o resto chuta! Valendo!',
    'Rabisco! Solte o artista que existe em você! Um desenha, a turma adivinha no celular.',
  ],
  rabiscoLeitura: [
    'Atenção, artista: a palavra secreta está no seu celular! Pode começar!',
    'Lápis na mão! Quem desenha já sabe a palavra. O resto, chuta no celular!',
    'Vez de um novo artista! Capricha no desenho!',
  ],
  rabiscoDica: [
    'Dica: olhem a primeira letra!',
  ],
  rabiscoTodos: [
    'Todo mundo acertou! Que artista!',
  ],
  rabiscoNinguem: [
    'Ninguém acertou! Esse desenho vai para o museu do mistério.',
  ],
  // Emojinário: o tipo de cada charada, dito na leitura (frases fixas para terem voz gravada)
  dicaEmojiFilme: ['É um filme!'],
  dicaEmojiSerie: ['É uma série!'],
  dicaEmojiDesenho: ['É um desenho!'],
  dicaEmojiNovela: ['É uma novela!'],
  dicaEmojiMusica: ['É uma música!'],
  dicaEmojiDitado: ['É um ditado!'],
  dicaEmojiExpressao: ['É uma expressão!'],
  dicaEmojiLugar: ['É um lugar!'],
  dicaEmojiPersonagem: ['É um personagem!'],
  dicaEmojiJogo: ['É um jogo!'],
  dicaEmojiLivro: ['É um livro!'],
  dicaEmojiComida: ['É uma comida!'],
  dicaEmojiHistoriabiblica: ['É uma história bíblica!'],
  // Emojinário: a dica do meio do tempo são as primeiras letras
  emojiLetras: ['Dica: olhem as primeiras letras!', 'Ajudinha: aí estão as primeiras letras!'],
  pausa: ['Intervalo! Já voltamos.'],
  // Mini-games relâmpago entre as rodadas
  relampagoAviso: [
    'Mini-game relâmpago! Duzentos e cinquenta pontos para quem ganhar!',
    'Alerta, relâmpago! Rapidinho e valendo duzentos e cinquenta!',
    'Opa, um relâmpago! Quem ganhar leva duzentos e cinquenta!',
  ],
  relampagoDedo: [
    'Dedo Nervoso! Toque na tela do celular o máximo que puder em dez segundos. Quem tocar mais, ganha! Preparar... já!',
    'É o Dedo Nervoso! Dez segundos de toque, toque, toque! Mais toques vence! Preparar... já!',
  ],
  relampagoSinal: [
    'Sinal Verde! A tela fica vermelha. Quando ficar verde, toque! Quem tocar antes queima a largada. Olho na tela!',
    'Sinal Verde! Esperem o verde e toquem o mais rápido que der. Tocou no vermelho, está fora!',
  ],
  relampagoSegura: [
    'Segura o Tempo! Eu sorteio um tempo, segurem o dedo na tela e soltem quando acharem que ele passou. Sem relógio! Quem chegar mais perto, ganha!',
    'Segura o Tempo! Dedo na tela, conta de cabeça, e solta quando achar que o tempo acabou. Valendo!',
  ],
  // o tempo que saiu no sorteio (uma fala para cada, porque a voz é gravada)
  relampagoSeguraTempo3: ['O tempo sorteado é: três segundos!'],
  relampagoSeguraTempo4: ['O tempo sorteado é: quatro segundos!'],
  relampagoSeguraTempo5: ['O tempo sorteado é: cinco segundos!'],
  relampagoSeguraTempo6: ['O tempo sorteado é: seis segundos!'],
  relampagoSeguraTempo7: ['O tempo sorteado é: sete segundos!'],
  relampagoSeguraTempo8: ['O tempo sorteado é: oito segundos!'],
  relampagoSeguraTempo9: ['O tempo sorteado é: nove segundos!'],
  relampagoBolinhas: [
    'Quantas Bolinhas! Eu mostro bolinhas por dois segundos, elas somem, e vocês chutam quantas eram. Olho vivo!',
    'Quantas Bolinhas! Bolinhas na tela por dois segundinhos. Depois, é só chutar o número!',
  ],
  relampagoTinta: [
    'Cor da Tinta! Vai aparecer o nome de uma cor pintado de outra. Toquem na cor da tinta, não na que a palavra diz!',
    'Cor da Tinta! Cuidado com a palavra, que ela mente! Toquem na cor em que está pintada. Preparar!',
  ],
  relampagoGenius: [
    'Genius Relâmpago! Eu acendo uma sequência de cores e vocês repetem no celular. Quem for mais longe, ganha!',
    'Genius Relâmpago! Memorizem as cores na ordem e repitam tudinho no celular!',
  ],
  relampagoGanhou: [
    'Temos vencedor! Duzentos e cinquenta pontos na conta!',
    'Foi rápido, mas valeu! Mais duzentos e cinquenta pontos no placar!',
    'Mandou bem! Duzentos e cinquenta pontinhos para quem venceu!',
  ],
  relampagoEmpate: [
    'Empate! Todo mundo que empatou leva duzentos e cinquenta!',
    'Deu empate! Então tem vencedor de sobra e todos levam duzentos e cinquenta!',
  ],
  relampagoNinguem: [
    'Ninguém pontuou! Os duzentos e cinquenta ficam para a próxima.',
    'Essa não deu para ninguém! Sem vencedor no relâmpago.',
  ],
  // dicas do Balão-Bomba: frases fixas para terem voz gravada (o Fire TV não tem voz do sistema)
  dicaMais: ['Mais!'],
  dicaMenos: ['Menos!'],
};

/** No modo Equipes, o Zé troca estas falas: as de sempre falam de uma pessoa contra as outras. */
export const FALAS_EM_EQUIPES = {
  liderMudou: 'equipeVirou',
  empateTopo: 'equipesEmpate',
  ladrao: 'ladraoEquipes',
  rouboEscolha: 'rouboEquipe',
  berlinda: 'berlindaEquipes',
  apostemBerlinda: 'apostemBerlindaEquipes',
  x1: 'x1Equipes',
  codeboom: 'codeboomEquipes',
  boomAlvo: 'boomAlvoEquipes',
  miniCoringa: 'coringaEquipes',
  miniDuelo: 'miniDueloEquipes',
  miniDueloVenceu: 'miniDueloVenceuEquipes',
  impostor: 'impostorEquipes',
  quemescreveu: 'quemescreveuEquipes',
  lorota: 'lorotaEquipes',
  rabisco: 'rabiscoEquipes',
  presente: 'presenteEquipes',
  cassinoSozinho: 'cassinoRivalCorreu',
  desempate: 'desempateEquipes',
  fimUltimaRodada: 'fimUltimaRodadaEquipes',
  podio: 'podioEquipes',
};

/** Monta a fala sorteando uma variação. */
export function fala(grupo, rng = Math.random) {
  const lista = FALAS[grupo];
  const i = Math.floor(rng() * lista.length);
  return { chave: `f/${grupo}-${i + 1}`, texto: lista[i], bolha: true };
}

/** Emojinário: a fala da dica ("Filme" vira o grupo dicaEmojiFilme). */
export function falaDicaEmoji(dica) {
  const grupo = `dicaEmoji${String(dica ?? '').normalize('NFD').replace(/[^A-Za-z]/g, '')}`;
  return FALAS[grupo] ? fala(grupo) : null;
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
