# Quem Sabe, Sabe! — Especificação

Fechada em 10/12/2026. Jogo de perguntas de auditório para jogar em casa com família e
visitas, na TV, com o celular de cada um como controle.

Inspiração: programas de perguntas da TV (múltipla escolha com dificuldade, três pistas,
desafios de raciocínio) e o jeito Kahoot de jogar. **Nada de nome, bordão, música,
cenário ou apresentador real**: tudo é original.

## 1. Plataforma

- **Site estático** no GitHub Pages, repositório **público** `xRafaelCosta/quem-sabe-sabe`
  (nada pessoal no repositório). Publicar só com o ok do Rafael na hora.
- **TV** (Firestick, smart TV, notebook no HDMI) abre o site no navegador = tela do jogo.
- **Celulares** entram pelo **QR code** ou pelo **código da sala** mostrado na TV.
- Conexão **direta TV ↔ celular** (WebRTC via PeerJS). A TV é a dona do estado do jogo;
  os celulares só mandam toques e recebem o que exibir.
- Todos na **mesma sala**; ninguém joga à distância.
- Até **16 jogadores**.
- O **1º celular a entrar é o diretor**: configura, inicia, pausa e pula. Se ele cair, o
  próximo assume.
- Quem chega no meio entra **entre rodadas**, com zero pontos.

## 2. Jeito de jogar (Kahoot)

- Pergunta e alternativas aparecem **só na TV**; o celular mostra **botões grandes de cor
  e forma**.
- **Jogar de longe (11/12/2026):** quem não está vendo a TV marca **"Estou longe"** no celular
  (ou entra pelo botão **"Convidar quem está longe"**, que manda o link com `&longe=1`). Aí o
  celular mostra o que a TV mostra: pergunta, alternativas no próprio botão, sequência da
  memória, pistas do duelo, resposta certa com a curiosidade, placar e pódio. Dá para trocar
  a qualquer hora pelo botão 📺/📱 no topo. A conexão passa pela internet (PeerJS, com
  servidor de retransmissão quando a rede bloqueia a ligação direta).
- Ponto = acerto + **velocidade**. O cronômetro começa **depois que o apresentador termina
  de ler**.
- Na revelação, a TV mostra **o que cada jogador respondeu** ao lado da resposta certa.
- **Placar ao vivo** no alto da tela durante as perguntas, em ordem de pontos (ouro, prata e
  bronze para os três primeiros); muda de lugar quando a resposta aparece. O **ranking
  completo** aparece só no **fim de cada rodada**; **pódio** dos 3 primeiros no fim.
- Celular mostra o próprio personagem, pontos e posição depois de cada pergunta.

## 3. Estrutura da partida

- **Rodada = bloco de perguntas de um tipo**, com abertura do apresentador e placar no fim.
- Configuração no celular do diretor:
  - **Pacotes**: Rápida (~10 min), Normal (~20 min, ~30 perguntas), Longa (~40 min).
  - **Personalizar**: número de rodadas, tipos e ordem, perguntas por rodada, tempo por
    pergunta, categorias.
- **Dificuldade misturada** (fácil, média e difícil sorteadas); **todas valem igual**.
- Pergunta **não se repete** entre partidas até esgotar o banco (histórico guardado no
  navegador da TV, gravado assim que as perguntas são sorteadas, não só no pódio). Esgotou
  um tipo, volta primeiro o quarto das perguntas **usadas há mais tempo**, nunca as recentes.

## 4. Tipos de rodada

| Rodada | Mecânica |
|---|---|
| **Múltipla escolha** | 4 alternativas; todos respondem ao mesmo tempo. |
| **Três pistas** | **Duelo de dois** por pergunta, como no programa: a 1ª pista vai para um jogador, que tem **uma chance** de digitar a resposta (20 s); errou, a 2ª pista vai para o outro; errou de novo, a 3ª volta para o primeiro; se ele errar também, o adversário tem **uma última chance** com as três pistas na mesa (vale o mesmo que a 3ª). Acertar com menos pistas vale mais. As duplas giram para cada um começar o mesmo número de vezes e enfrentar todos (pelo menos 4 duelos; "N por pessoa" na configuração). Quem não está no duelo assiste. Aceita erro de acento/digitação e sinônimos cadastrados. |
| **Raciocínio** | Desafios variados, com **lógica e estimativa aparecendo o dobro**: **ordenar** 4 itens tocando na sequência; **memória** (a TV mostra algo por alguns segundos, some, vem a pergunta); **conta** digitando o número exato (gerada na hora: contas de várias operações, porcentagem, quadrados e **charadas de número**, como "pensei num número..."); **estimativa** (mais perto ganha mais); **lógica e sequência** (sequências, intruso, dedução, charadas, pegadinhas). |
| **Verdadeiro ou Falso** | Relâmpago: afirmações em sequência, **5 s** cada, todos respondem; acertos seguidos **multiplicam** os pontos. |
| **Pensou Igual** | A TV mostra um tema ("algo que se leva à praia") e cada um digita uma palavra. Respostas parecidas se juntam; quanto mais gente escreveu igual a você, mais pontos. |
| **Aposta** | Antes de cada pergunta (múltipla escolha) o jogador vê o tema e escolhe quanto apostar: acertou, ganha o dobro; errou, perde a aposta (nunca abaixo de zero). |
| **Na Berlinda** | Um jogador por vez responde sozinho; os outros apostam se ele vai acertar ou errar. Quem adivinhar ganha 500; ele ganha 1000 se acertar. Cada um vai à berlinda o mesmo número de vezes. |
| **Balão-Bomba** | O balão passa de mão em mão. Quem está com ele recebe uma pergunta de **número exato** e chuta até acertar; a cada chute o jogo diz **mais** ou **menos**. Acertou em cheio: +300 e o balão vai para o próximo, com pergunta nova. O balão estoura numa hora **secreta** (35 a 90 s): quem estiver com ele perde 600 (nunca abaixo de zero). Cada rodada tem 1 a 6 balões; o próximo balão começa com quem vem depois de quem estourou. Se o diretor pular, ninguém perde. Na TV, o personagem de quem está com o balão aparece grande segurando o barbante; o balão cresce com o tempo, fica vermelho e apavorado, e o personagem treme; no estouro, explosão com pedaços de borracha e a tela chacoalha. |
| **Mão na Campainha** | Múltipla escolha em que o celular vira uma **campainha**. Quem apertar primeiro responde sozinho (8 s): acertou, +800; errou ou demorou, −300 (nunca abaixo de zero) e a vez passa a quem apertou em seguida (a fila). Sem fila, a campainha reabre por 8 s; quem já tentou não aperta de novo. A pergunta acaba no primeiro acerto, quando todos tentaram ou quando ninguém aperta (15 s). |
| **Antes ou Depois** | Relâmpago com duas coisas na tela: toque na que **veio primeiro** (6 s cada). Os pares saem das perguntas de Ordenar que são linha do tempo, com pelo menos 5 anos de diferença; na revelação aparecem os anos. Acertos seguidos multiplicam, como no Verdadeiro ou Falso. |
| **Último de Pé** | Múltipla escolha que fica mais difícil a cada pergunta. Cada acerto vale 200; **quem erra (ou não responde) sai da rodada**, mas se todos errarem ninguém sai. A rodada acaba quando sobra um (ou nas perguntas configuradas) e quem ficou de pé leva +1000. Quem saiu assiste com o personagem apagado na faixa. |
| **Ladrão de Pontos** | Múltipla escolha normal; quem **acertou mais rápido** escolhe no celular de quem roubar 300 pontos (12 s; o roubo nunca passa do que a vítima tem). Demorou, o jogo rouba de quem tem mais. Ninguém é roubado duas vezes seguidas, se houver outra opção. Sem acerto ou sem ninguém com pontos, não tem roubo. |
| **Emojinário** | A TV mostra de 2 a 6 emojis que contam um filme, uma música, um ditado, um lugar... Todos digitam o que é (30 s), com **3 chances** cada; o chute errado aparece riscado no celular. Aos 10 s aparece a **dica** (o tipo da charada) e o Zé fala. Acertou antes da dica: de 1000 a 700; depois: de 500 a 200. Aceita erro de acento/digitação e nomes alternativos cadastrados. A voz não lê os emojis: só a dica e a resposta. |
| **Fuja da Maioria** | Pergunta de **opinião**, sem resposta certa, com 2 a 4 opções (12 s). Ganha quem ficou na opção **menos escolhida**: +600, ou +1000 se ficou sozinho nela. Se as opções escolhidas empatam, ou todos vão na mesma, ninguém ganha. Precisa de 3 jogadores ou mais. |
| **Complete o Ditado** | O Zé lê o começo de um ditado popular e cada um escolhe o final entre 4 (o certo e 3 inventados, engraçados). Pontua como a múltipla escolha; na revelação o Zé fala o ditado inteiro e a TV mostra o que ele quer dizer. |
| **Quem é Mais Provável?** | "Quem é mais provável de...": cada um vota em alguém da sala, inclusive em si mesmo (15 s). Quem votou no **mais votado** ganha +500; empate no topo vale para os dois lados; se ninguém recebeu mais de um voto, ninguém pontua. Quem recebe os votos não perde nada. A TV mostra os nomes e os votos; o Zé não fala nomes. Precisa de 3 jogadores ou mais. |
| **Lorota** | A TV mostra uma palavra rara. Cada um **inventa um significado** no celular (50 s; escrever a verdadeira não vale). Depois todos votam em qual é a **verdadeira**, entre ela e as inventadas (25 s; não dá para votar na própria). Acertou: +500. Cada um que caiu na sua mentira: +300 para você. Mentiras iguais viram uma só, dos dois autores. Com pouca mentira entram as "lorotas da casa" do banco. Precisa de 3 jogadores ou mais. |
| **Onde Fica?** | "Onde fica...?": cada um toca no mapa do celular (Brasil ou mundo, dá para aproximar) e confirma (25 s); quem marcou o pino e não confirmou a tempo responde com o pino marcado. Pontos pela distância: em cheio 1000, caindo com a distância; o mais perto de todos leva +200. Na revelação a TV aproxima o mapa, a estrela cai no lugar certo e aparece o pino de cada um, com os quilômetros. |
| **Onde Fica Isso?** | Uma **foto** (rua, paisagem, monumento ou comida típica, do Brasil ou do mundo) e **quatro lugares** para escolher, como na múltipla escolha (25 s; acertou pela velocidade, como a múltipla). As erradas vêm de outras fotos do mesmo mapa (Brasil com Brasil, mundo com mundo): uma das mais próximas do lugar certo e duas sorteadas, sem repetir cidade; a posição da certa é sorteada. A foto aparece primeiro; os lugares, só depois que o Zé chama. Na revelação aparece o nome do lugar e o Zé diz onde fica. Quem joga de longe vê a foto no celular. |
| **Rabisco** | Cada um desenha uma vez (a rodada tem uma vez por pessoa). Quem desenha vê a palavra no celular e desenha com o dedo (cores, espessuras, desfazer, limpar; pode trocar a palavra uma vez). Os outros chutam no celular quantas vezes quiserem (70 s); o chute errado passa na TV. Na metade do tempo aparece a primeira letra. Acertar vale de 1000 a 300, conforme a rapidez; quem desenhou ganha +250 por acerto. Quem joga longe da TV vê o desenho no celular. Precisa de 2 jogadores ou mais. |

**Partidas prontas** (Rápida, Normal, Festa, Longa) fixam só o número de rodadas; os quadros
são sorteados, sem repetir, a cada escolha. Com menos de 3 jogadores, Fuja da Maioria, Quem
é Mais Provável? e Lorota são trocados por outros quadros ao começar. A Partida Rápida não
sorteia Lorota nem Rabisco, que são mais demorados.

**Partida "Onde Fica Isso?"** (botão 📷 na escolha da partida): três rodadas de Onde Fica
Isso? com 6 fotos cada (a última vale dobro), fixas, para qualquer número de jogadores. A
rodada também entra no sorteio das outras partidas prontas e no Personalizar.

**Fotos**: só imagens livres do Wikimedia Commons (domínio público, CC0, CC BY, CC BY-SA ou
Arte Livre), escolhidas por `ferramentas/buscar-fotos.mjs` a partir de
`ferramentas/fotos-lugares.json` (a imagem principal do lugar na Wikidata, ou a do artigo da
Wikipédia em inglês; trocas à mão com o campo `arquivo`) e conferidas a olho. Ficam
**junto com o site** (`site/img/fotos/`, baixadas e reduzidas por `ferramentas/baixar-fotos.py`):
WebP em Full HD (até 1920×1080, ou o tamanho original se for menor) para a TV e de 480 px para o celular de quem joga longe, então a partida
não depende do Commons. A TV já pede as próximas fotos antes de mostrar. Cada foto aparece com o
crédito "Foto: autor · licença · Wikimedia Commons"; a lista completa fica em
`docs/CREDITOS-FOTOS.md`. Se uma foto não carregar, a TV avisa e a pergunta segue.

## 5. Pontuação

- Acerto vale pontos, com bônus por velocidade (até 1000 por pergunta).
- **Erro não tira ponto**, com exceções combinadas: na **Aposta** quem erra perde o que
  apostou; no **Balão-Bomba** quem está com o balão quando ele estoura perde 600; na **Mão na
  Campainha** quem aperta e erra perde 300; no **Ladrão de Pontos** a vítima perde o que foi
  roubado. Em nenhum caso o placar fica negativo.
- **Bônus por sequência** de acertos em todas as rodadas (no Verdadeiro ou Falso é o multiplicador).
- **Última rodada vale o dobro.**
- **Desempate súbito**: empate no 1º lugar no fim → uma pergunta de estimativa; quem chegar
  mais perto vence.

## 6. Conteúdo

- **Banco pronto** com ~**3.000 perguntas**, público **adulto**, pt-BR, conferidas
  (conferência cruzada das respostas). Cresce em lotes quando o Rafael pedir.
- Temas **variados**: conhecimentos gerais e Brasil, cultura pop e TV, esportes, comida e
  dia a dia, e outros (música, geografia, natureza, tecnologia, ciência...). Temas de
  nicho: mundo nerd, videogames, Bíblia, fitness, desenhos e infância (mais fácil, para
  jogar com criança), história, animais, folclore e festas, corpo humano.
- Cada pergunta tem tipo, categoria, dificuldade, resposta e, quando cabe, sinônimos.

## 7. Apresentador — Zé Holofote

- Showman cartoon de terno brilhante, vaidoso, apaixonado pelos próprios holofotes.
- Tom **zoeiro leve**: zoa erro, último lugar, sequência de erros e chute; **sem palavrão
  nem ofensa**.
- **Voz lendo**: perguntas, pistas e comentários. Áudio **gerado antes** (arquivo por fala),
  para soar igual em qualquer TV. Desde 13/12/2026 o Zé **não lê as alternativas**: elas
  ficam só na tela (lidas em voz alta, atrasavam a resposta); na revelação ele diz a letra e
  o texto da certa. Desde 14/12/2026, **enquanto o Zé lê, só a pergunta aparece**: as
  alternativas (e os itens do Ordenar) ficam invisíveis guardando o lugar e surgem no próprio
  lugar quando abre a resposta; o celular também só mostra a pergunta na leitura. Assim
  nenhum botão muda de posição na hora de responder.
- **Voz gravada (11/12/2026): voz neural da Microsoft "Antonio"** (a do "ler em voz alta"
  do Edge), sem custo, gravada com `ferramentas/gerar-voz-edge.py`: falas do Zé e todos os
  trechos das perguntas do banco. Motivo: o navegador do Fire TV **não tem voz do sistema**,
  então lá só a voz gravada narra; e a cota grátis do Gemini (voz "Sadachbia", escolhida em
  10/12) levaria cerca de um mês para gravar tudo. Onde há mp3, ele toca em qualquer
  aparelho; o resto (perguntas geradas na hora, temas, nomes do Pensou Igual) sai na voz do
  sistema, se o aparelho tiver, ou só no balão.
- **Não fala o nome dos jogadores**: diz "olha quem errou de novo..." e a TV mostra o nome.

## 8. Personagens

- Uns **20**, mistura de pessoas, bichos e objetos com cara (ex.: vovó roqueira, capivara,
  pão de queijo). **Só visuais**: cor própria, animação de acerto/erro, bordão.
- Cada jogador digita o nome e escolhe um personagem livre.

### Palco vivo

- **Jeito de mexer**: cada personagem tem um dos 10 movimentos (quica, flutua, voa torto,
  abana, pulinho, robô, requebra, surfa, rock, preguiça) no lobby e na faixa da pergunta.
- **Emotes e frases**: o rodapé do celular tem 8 emojis e 8 frases prontas (sem texto livre).
  O emoji sobe do personagem na TV; a frase aparece num balão por 3 s (no máximo 3 na tela).
  Limite de 1 emote a cada 1,5 s por pessoa. Some quando o teclado está aberto e para quem
  desenha no Rabisco.
- **Combo da plateia**: 3 ou mais pessoas com o mesmo emoji em 3 s viram uma chuva desse
  emoji na tela inteira, com "COMBO x4" e palmas.
- **Suspense**: quem não respondeu mostra um balão "..."; nos últimos 5 s treme e sua, e o Zé
  faz cara de suspense (sem dizer nomes). Não vale no relâmpago.
- **Pegando fogo**: 3, 5 e 7 acertos seguidos acendem (e aumentam) uma chama de desenho
  atrás do personagem (três camadas: vermelha, laranja e amarela; brasas a partir de 5), com
  aro laranja no disco e o selo "🔥N" com a sequência; quando erra, apaga com fumaça. O Zé
  comenta sem dizer quem.
- **Coroa do líder**: o primeiro do placar usa coroa; quando a liderança muda ela voa do antigo
  para o novo, com som de virada. No empate fica com quem chegou primeiro.
- **Close da revelação**: quem acertou sozinho ("Só Bia!") ou foi bem mais rápido que o segundo
  (1,5 s ou mais) aparece grande, com holofote, confete e carimbo.
- **Dancinha**: no placar os personagens balançam de leve dentro do disco; o celular mostra
  "Dançar!" e o toque faz o personagem dançar por ~2 s (rebolado ou vira-vira, alternando),
  com o aro piscando em cores de pista, notas musicais subindo e uma luz de boate passando
  pela linha. O disco não sai do lugar; tocar de novo no meio estica a dança.
- **Placar secreto** (13/12/2026): na última rodada (partida com mais de uma) ninguém vê
  pontos, posições nem quem lidera, nem no desempate. A TV troca o placar ao vivo por "🔒
  Placar secreto até o pódio", os ganhos viram ✓/✗, a coroa some, o placar do fim da rodada
  lista todos na ordem de chegada com cadeado, e o celular esconde pontos e colocação. O Zé
  avisa na abertura da rodada. No Ladrão de Pontos o roubo automático sorteia a vítima (o
  "de quem tem mais" entregaria o líder). Tudo aparece no pódio. A Aposta na última rodada
  (só em partida personalizada) ainda mostra os valores de aposta no celular.
- No **modo leve** os movimentos contínuos param. Liga sozinho em Fire TV / Android TV (ou
  aparelho com até 2 GB) e quando a tela engasga nos primeiros segundos (média acima de
  30 ms por quadro); `?leve=1` força e `?leve=0` desliga.
- Desempenho (14/12/2026): na hora de responder a TV redesenha só quando muda o segundo do
  relógio (antes eram 10 vezes por segundo); a barra do relógio anda sozinha por animação
  de `transform`; o placar ao vivo só mede o layout quando a ordem ou os pontos mudam.
- Ritmo (14/12/2026): as pausas depois da revelação foram encurtadas (curiosidade na tela
  2 a 5 s, sem curiosidade 1,4 s) para o jogo não ficar parado entre uma pergunta e outra.

## 9. Visual e som

- Ilustração **cartoon** num estilo único, gerada no Nano Banana (skill `gerar-imagem`, sem
  custo; se a cota do dia acabar, continua no outro dia): Zé com expressões (feliz,
  suspense, surpresa, zoando), personagens, palco de TV.
- Música e efeitos **originais**, nada de tema de programa real.
- Precisa rodar leve no **Firestick** (navegador Silk).

## 10. Entrega

- **Tudo de uma vez** (todas as rodadas, personagens e banco).
- Antes de construir: **teste de conexão no Firestick** com uma página mínima e
  **amostras de voz** para o Rafael escolher.
- Execução no modelo coordenador + agentes: banco de perguntas por categoria em paralelo,
  código, áudio; imagens em sequência no Nano Banana.
- Regras do jogo com testes automáticos, como nos outros jogos.
