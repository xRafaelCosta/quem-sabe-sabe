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
- **Quem cai ou sai (23/12/2026):** em **5 s** (`GRACA_MS`) o jogo para de esperar por quem caiu e em
  **30 s** (`SAIR_MS`) a pessoa **sai da partida**: some do placar, do pódio, dos sorteios e das listas.
  Os pontos ficam guardados; se voltar, joga a partir da próxima pergunta. Durante a partida, **15 s**
  com o jogo fora da tela do celular (bolso, outro app) também contam como queda.
  - Quem dirige **tira alguém** pelo botão 👥 da barra (ou "Tirar alguém" no início), com dois toques.
    O celular da pessoa mostra o aviso e o botão **"Voltar para a partida"**.
  - A TV avisa quem saiu e quem voltou, no canto de cima, sem parar o jogo.
  - Se **todos** caem juntos (internet da TV), ninguém é tirado. A pausa não conta tempo. No pódio
    ninguém é tirado.
  - Vem pro X1: quem ia desafiar caiu, a vez passa; um dos dois saiu antes do duelo, não tem duelo e quem
    ficou volta para a fila; saiu no meio, quem ficou leva. Ladrão de Pontos: o ladrão saiu, ninguém é
    roubado. Último de Pé e Genius: quem saiu não volta naquela rodada. Impostor e Quem Escreveu?: com
    menos de 3 pessoas a rodada acaba. Code BOOM: quem caiu sem esconder o código ganha um sorteado.
- **Se a TV recarregar ou desligar no meio (23/12/2026):** a partida fica guardada no navegador da TV e volta do
  mesmo ponto, com o **mesmo código de sala** e os mesmos pontos.
  - Recarregou a mesma aba: volta **sozinha** (até 30 min). Abriu o jogo de novo: a tela inicial mostra
    **"Continuar a partida"** (até **12 h**; depois disso, ou no pódio, não oferece mais).
  - A TV mostra "A partida voltou!" e espera os celulares: todos de volta, segue em 3,6 s; faltou alguém, segue
    **20 s** depois do primeiro que voltar (`ESPERA_VOLTA_MS`). O botão "Continuar agora" não espera.
  - Quem não voltou começa a contar os 30 s de "quem cai" só quando o jogo segue. Quem foi tirado continua tirado.
  - O relógio da pergunta volta com pelo menos **8 s** (`FOLGA_VOLTA_MS`), ou o tempo inteiro se for menor.
    As respostas já dadas valem.
  - O que depende de ver a tela ou reagir na hora **recomeça para todos**: decorar imagem ou texto (Às Cegas, Jogo
    da Memória), a sequência do Genius e o mini-game relâmpago que estava rolando.
  - Se estava pausada, volta pausada. Se o navegador segurar o som, a TV pede "Aperte OK no controle para ligar o som".
- Quem chega no meio entra **entre rodadas**, com zero pontos.

## 2. Jeito de jogar (Kahoot)

- **O jogo inteiro aparece no celular de todos (23/12/2026):** pergunta, alternativas no próprio
  botão, imagens, desenho do Rabisco, sequências, falas do Zé, resposta certa, placar e pódio,
  estejam ou não vendo a TV. Ninguém precisa alternar o olhar entre a TV e o celular, e não
  existe mais a escolha entre "Estou vendo a TV" e "Estou longe".
- **Jogar pelo computador (18/12/2026):** em tela grande com mouse (ou com `&pc=1` no link) o
  jogador vê **a mesma tela da TV**, espelhada (a TV manda o estado da partida e da cena), com a
  voz do Zé (botão 🔊/🔇 para quem está na sala da TV) e o painel do celular ao lado. As
  alternativas da tela respondem ao **clique**; o resto (digitar, apostar, votar) é pelo painel.
  O botão 💻/📱 no topo troca entre essa tela e a de celular; a escolha fica guardada.
- **Som no celular (23/12/2026):** quem entra pelo código da TV começa **sem som** (só a TV toca,
  senão os celulares juntos dariam eco); quem entra pelo convite começa **com som**. Cada um liga
  ou desliga no lobby ou no 🔊/🔇 do topo, e a escolha vale para aquela sala.
- **Jogar de longe (11/12/2026):** o botão **"Convidar quem está longe"** manda o link com
  `&longe=1`. A conexão passa pela internet (PeerJS, com
  servidor de retransmissão quando a rede bloqueia a ligação direta, se ele estiver ligado:
  ver `ferramentas/registro-partidas.gs`).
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
- **Dificuldade misturada**, todas valem igual. A partida começa leve (40% fácil, 45% média, 15%
  difícil) e endurece só um pouco até o fim (30/48/22). A Aposta usa 25/45/30; o Emojinário,
  45/40/15 (charada difícil cansa).
- Pergunta **não se repete** entre partidas até esgotar o banco (histórico guardado no
  navegador da TV, gravado assim que as perguntas são sorteadas, não só no pódio). Esgotou
  um tipo, volta primeiro o quarto das perguntas **usadas há mais tempo**, nunca as recentes.
  **Cada celular também guarda** as últimas 1.500 perguntas que viu (recebe a lista assim que a TV sorteia) e
  manda para a TV ao entrar: numa TV ou navegador novo, o que o grupo já viu não volta.

## 4. Tipos de rodada

| Rodada | Mecânica |
|---|---|
| **Múltipla escolha** | 4 alternativas; todos respondem ao mesmo tempo. |
| **Três pistas** | **Duelo de dois** por pergunta, como no programa: a 1ª pista vai para um jogador, que tem **uma chance** de digitar a resposta (20 s); errou, a 2ª pista vai para o outro; errou de novo, a 3ª volta para o primeiro; se ele errar também, o adversário tem **uma última chance** com as três pistas na mesa (vale o mesmo que a 3ª). Acertar com menos pistas vale mais. As duplas giram para cada um começar o mesmo número de vezes e enfrentar todos (pelo menos 4 duelos; "N por pessoa" na configuração). Antes de cada duelo, quem está de fora **vota no celular em quem vai ganhar** (10 s; ver "Votação nos duelos") e depois assiste. Aceita erro de acento/digitação e sinônimos cadastrados. |
| **Raciocínio** | Desafios variados, com **lógica e estimativa aparecendo o dobro**: **ordenar** 4 itens tocando na sequência; **memória** (a TV mostra algo por alguns segundos, some, vem a pergunta); **conta** digitando o número exato (gerada na hora: contas de várias operações, porcentagem, quadrados e **charadas de número**, como "pensei num número..."); **estimativa** (mais perto ganha mais); **lógica e sequência** (sequências, intruso, dedução, charadas, pegadinhas). |
| **Verdadeiro ou Falso** | Relâmpago: afirmações em sequência, **5 s** cada, todos respondem; acertos seguidos **multiplicam** os pontos. |
| **Pensou Igual** | A TV mostra um tema ("algo que se leva à praia") e cada um digita uma palavra. Respostas parecidas se juntam; quanto mais gente escreveu igual a você, mais pontos. |
| **Aposta** | Antes de cada pergunta (múltipla escolha), já sabendo o tema, o jogador aposta **250, 500, 750 ou 1000** (quem não escolhe aposta 250): acertou, ganha o que apostou; errou, perde a aposta (nunca abaixo de zero). Valores fixos para a aposta não explodir o placar. |
| **Na Berlinda** | Um jogador por vez responde sozinho; os outros apostam se ele vai acertar ou errar. Quem adivinhar ganha 500; ele ganha 500 se acertar. Cada um vai à berlinda o mesmo número de vezes. |
| **Balão-Bomba** | O balão passa de mão em mão. Quem está com ele recebe uma pergunta de **número exato** e chuta até acertar; a cada chute o jogo diz **mais** ou **menos**. Acertou em cheio: +250 e o balão vai para o próximo, com pergunta nova. O balão estoura numa hora **secreta** (35 a 90 s): quem estiver com ele perde 500 (nunca abaixo de zero). Cada rodada tem 1 a 6 balões; o próximo balão começa com quem vem depois de quem estourou. Se o diretor pular, ninguém perde. Na TV, o personagem de quem está com o balão aparece grande segurando o barbante; o balão cresce com o tempo, fica vermelho e apavorado, e o personagem treme; no estouro, explosão com pedaços de borracha e a tela chacoalha. |
| **Mão na Campainha** | Múltipla escolha em que o celular vira uma **campainha**. Só **quem apertar primeiro** responde (8 s); depois do primeiro aperto a campainha **trava para todos**. Quem aperta e erra (ou deixa o tempo acabar) fica **de castigo**: não pode apertar na próxima pergunta da campainha. Acertou, +500; errou ou demorou, −250 (nunca abaixo de zero). Certo ou errado, a pergunta acaba ali. Ninguém apertou em 15 s, passa sem pontos. |
| **Antes ou Depois** | Relâmpago com duas coisas na tela: toque na que **veio primeiro** (6 s cada). Os pares saem das perguntas de Ordenar que são linha do tempo, com pelo menos 5 anos de diferença; na revelação aparecem os anos. Acertos seguidos multiplicam, como no Verdadeiro ou Falso. |
| **Último de Pé** | Múltipla escolha que fica mais difícil a cada pergunta. Cada acerto vale 250; **quem erra (ou não responde) sai da rodada**, mas se todos errarem ninguém sai. A rodada acaba quando sobra um (ou nas perguntas configuradas) e quem ficou de pé leva +500. Quem saiu assiste com o personagem apagado na faixa. |
| **Ladrão de Pontos** | Múltipla escolha normal; quem **acertou mais rápido** escolhe no celular de quem roubar 250 pontos (12 s; o roubo nunca passa do que a vítima tem). Demorou, o jogo rouba de quem tem mais. Ninguém é roubado duas vezes seguidas, se houver outra opção. Sem acerto ou sem ninguém com pontos, não tem roubo. |
| **Emojinário** | A TV mostra de 2 a 6 emojis que contam um filme, uma música, um ditado, um lugar... Todos digitam o que é (30 s), com **3 chances** cada; o chute errado aparece riscado no celular. O **tipo** da charada (filme, ditado...) aparece desde o começo e o Zé fala. Aos 10 s aparece a **dica: as primeiras letras** de cada palavra ("O R__ L___"). Acertou na 1ª metade antes da dica: 500; na 2ª: 250; depois da dica: 100. Aceita erro de acento/digitação, nomes alternativos cadastrados e, em frase, as palavras principais em qualquer ordem (com 4 ou mais, pode faltar uma). Charada difícil sai pouco (15%). A voz não lê os emojis: só o tipo e a resposta. |
| **Fuja da Maioria** | Pergunta de **opinião**, sem resposta certa, com 2 a 4 opções (12 s). Ganha quem ficou na opção **menos escolhida**: +250, ou +500 se ficou sozinho nela. Se as opções escolhidas empatam, ou todos vão na mesma, ninguém ganha. Precisa de 3 jogadores ou mais. |
| **Complete o Ditado** | O Zé lê o começo de um ditado popular e cada um escolhe o final entre 4 (o certo e 3 inventados, engraçados). Pontua como a múltipla escolha; na revelação o Zé fala o ditado inteiro e a TV mostra o que ele quer dizer. |
| **Quem é Mais Provável?** | "Quem é mais provável de...": cada um vota em alguém da sala, inclusive em si mesmo (15 s). Quem votou no **mais votado** ganha +500; empate no topo vale para os dois lados; se ninguém recebeu mais de um voto, ninguém pontua. Quem recebe os votos não perde nada. A TV mostra os nomes e os votos; o Zé não fala nomes. Precisa de 3 jogadores ou mais. |
| **Lorota** | A TV mostra uma palavra rara. Cada um **inventa um significado** no celular (50 s; escrever a verdadeira não vale). Depois todos votam em qual é a **verdadeira**, entre ela e as inventadas (25 s; não dá para votar na própria). Acertou: +500. Cada um que caiu na sua mentira: +250 para você. Mentiras iguais viram uma só, dos dois autores. Com pouca mentira entram as "lorotas da casa" do banco. Precisa de 3 jogadores ou mais. |
| **Onde Fica?** | "Onde fica...?": cada um toca no mapa do celular (Brasil ou mundo, dá para aproximar) e confirma (25 s); quem marcou o pino e não confirmou a tempo responde com o pino marcado. Pontos pela distância, em faixas: 750, 500, 250 ou 100; o mais perto de todos leva +250. Na revelação a TV aproxima o mapa, a estrela cai no lugar certo e aparece o pino de cada um, com os quilômetros. |
| **Onde Fica Isso?** | Uma **foto** (rua, paisagem, monumento ou comida típica, do Brasil ou do mundo) e **quatro lugares** para escolher, como na múltipla escolha (25 s; acertou pela velocidade, como a múltipla). As erradas vêm de outras fotos do mesmo mapa (Brasil com Brasil, mundo com mundo): uma das mais próximas do lugar certo e duas sorteadas, sem repetir cidade; a posição da certa é sorteada. A foto aparece primeiro; os lugares, só depois que o Zé chama. Na revelação aparece o nome do lugar e o Zé diz onde fica. Quem joga de longe vê a foto no celular. |
| **Vem pro X1** | Duelos de dois, um de cada vez. Do **líder ao último** (placar do começo da rodada), quem ainda não duelou **escolhe no celular** quem chama, entre os que também não duelaram (12 s; demorou, o jogo sorteia). Quem já duelou não escolhe nem é chamado de novo. Só a dupla responde, em múltipla escolha: o **primeiro acerto marca o ponto** e encerra a pergunta. **Melhor de 3**: quem fizer 2 leva o X1 e **+500** (dobra na última rodada). Até 5 perguntas por duelo; se os dois **errarem 2 perguntas seguidas**, o duelo também acaba. Quando o duelo acaba assim, vence quem estiver na frente; empatado, ninguém leva. Se os dois erram, o Zé não para para ler a curiosidade e já vem a próxima. Número **ímpar**: quem sobrar não fica de fora e faz a **repescagem**, escolhendo qual dos perdedores quer enfrentar (sem perdedores, qualquer um que já duelou). Antes de cada duelo, quem está de fora **vota em quem vai ganhar** (ver "Votação nos duelos"). Funciona com 2 ou mais; nas partidas prontas só entra com 4 ou mais. |
| **Code BOOM** | Sem perguntas: cada um **esconde no celular um código de 2 números** (0 a 9, pode repetir; 30 s, quem não escolhe ganha um sorteado). Em cada **turno**, cada jogador de pé vira **alvo** uma vez e todos os outros chutam **ao mesmo tempo** o código inteiro dele (20 s). Antes de chutar, a TV e o celular mostram **todos os chutes já feitos contra aquele alvo** (de todo mundo) e o quadro de possibilidades de cada posição. Na revelação, cada número fica **verde** (certo naquela posição) ou **vermelho** (errado). Quem acertar os dois **destrói** o alvo e leva **+250** (se vários acertam juntos, todos levam). Destruído não é mais alvo, mas **continua chutando** e pontuando. Acaba quando sobra um ou no limite de turnos (configurável, 3 a 10; padrão 6): quem sobrou com o código inteiro leva **+750**. Tudo dobra na última rodada. Os códigos dos outros nunca vão para o celular (nem para o espelho do computador) antes de cair. Precisa de 2 jogadores ou mais; fica fora da partida Rápida. |
| **Genius** | Sem perguntas: a TV acende uma sequência de 4 cores (3 na 1ª volta, mais uma a cada volta) e **todos repetem ao mesmo tempo** no celular. Errou ou não respondeu, sai (continua assistindo). Cada volta sobrevivida vale **+50**; o último de pé leva **+750**, e se os que restam errarem na mesma volta **empatam e todos levam o bônus**. Limite de voltas configurável (5 a 25; padrão 12). Precisa de 2 jogadores ou mais. Detalhes na seção "Genius (rodada)" no fim. |
| **Jogo do Impostor** | Todos recebem no celular a mesma palavra secreta; um impostor sorteado (só ele sabe) recebe apenas o tema. Duas voltas: cada um escreve **uma** palavra ligada à secreta (nunca ela nem algo que a contenha); as palavras aparecem na TV com o nome de quem escreveu. Depois todos votam em quem é o impostor. Impostor **não descoberto** leva **+1000**; quem votou nele leva **+500**; descoberto não ganha nada ("pegou, perdeu"). Precisa de **4 jogadores ou mais**. Detalhes na seção "Jogo do Impostor (rodada)" no fim. |
| **Quem Escreveu?** | A TV faz uma pergunta pessoal e todos respondem escondido no celular (texto curto). As respostas aparecem **uma a uma**, embaralhadas e sem nome, e todos escolhem no celular quem escreveu (não vale votar em si; o autor não vota na dele). **Os autores só são revelados depois de todas as respostas votadas** (assim ninguém acerta as últimas por eliminação). Acertou o autor: **+250**. O autor leva **+150** por cada pessoa que chutou outra. Precisa de **3 jogadores ou mais**. Detalhes na seção "Quem Escreveu? (rodada)" no fim. |
| **Time contra Time** | O jogo **sorteia dois times**, Azul e Laranja (com número ímpar, um fica com uma pessoa a mais; quem dirige pode **sortear de novo** só antes da 1ª pergunta). Todos respondem às mesmas perguntas de múltipla escolha (5, de 3 a 10) e ganham os próprios pontos. No fim, o time com o maior **aproveitamento** (acertos ÷ respostas possíveis) leva **+500 para cada jogador conectado** (dobra na última rodada). Empate paga os dois times; se ninguém acertou nada, ninguém leva. Quem cai continua no time e as perguntas que perdeu não contam; se um time inteiro cair, a rodada acaba depois da pergunta atual, sem bônus. Sem mini-games dentro da rodada. Precisa de **4 jogadores ou mais**. |
| **Jogo da Memória** | A TV mostra uma **imagem por 5 s**, ela some e só então aparece uma pergunta sobre ela, com 4 alternativas (15 s; pontua como a múltipla escolha). São 6 perguntas (2 a 15) sobre 4 imagens: **a mesma imagem pode voltar** com outra pergunta, mais difícil, e nunca duas vezes seguidas. Na revelação a imagem volta com um **anel em volta da resposta**. A imagem aparece também no celular de cada um, pelos mesmos 5 s. A pergunta e as alternativas só vão para o celular depois que a imagem some, e pausar esconde a imagem. |
| **Presente de Grego** | Um de cada vez **recebe um presente**, vê no celular se tem **500 pontos ou uma bomba** e é **obrigado a passar** para alguém. Quem recebe não sabe o que tem dentro e escolhe: **ficar ou passar** (pode até devolver). Se passar, a terceira pessoa é **obrigada a ficar**, e o presente abre na mão dela: +500 ou −500. Cada um começa com um presente uma vez (15 s por escolha). Só com 3 ou mais jogadores. |
| **Rabisco** | Cada um desenha uma vez (a rodada tem uma vez por pessoa). Quem desenha vê a palavra no celular e desenha com o dedo (cores, espessuras, desfazer, limpar; pode trocar a palavra uma vez). Os outros chutam no celular quantas vezes quiserem (70 s); o chute errado passa na TV. Na metade do tempo aparece a primeira letra. Acertar vale 500, 250 ou 100, conforme o terço do tempo; quem desenhou ganha +250 por acerto. Quem chuta vê o desenho também no celular (cada traço novo vai sozinho, em mensagem `desenho`). Precisa de 2 jogadores ou mais. |

**Partidas prontas** (Rápida, Normal, Festa, Longa) fixam só o número de rodadas; os quadros
são sorteados, sem repetir, a cada escolha. Com menos de 3 jogadores, Fuja da Maioria, Quem
é Mais Provável? e Lorota são trocados por outros quadros ao começar. A Partida Rápida não
sorteia Lorota nem Rabisco, que são mais demorados.

**Onde Fica Isso?** não tem partida própria no menu: é uma rodada como as outras, que entra
no sorteio das partidas prontas e no Personalizar (6 fotos por padrão).

**Fotos**: só imagens livres do Wikimedia Commons (domínio público, CC0, CC BY, CC BY-SA ou
Arte Livre), escolhidas por `ferramentas/buscar-fotos.mjs` a partir de
`ferramentas/fotos-lugares.json` (a imagem principal do lugar na Wikidata, ou a do artigo da
Wikipédia em inglês; trocas à mão com o campo `arquivo`) e conferidas a olho. Ficam
**junto com o site** (`site/img/fotos/`, baixadas e reduzidas por `ferramentas/baixar-fotos.py`):
WebP em Full HD (até 1920×1080, ou o tamanho original se for menor) para a TV e de 480 px para o celular, então a partida
não depende do Commons. A TV já pede as próximas fotos antes de mostrar. Cada foto aparece com o
crédito "Foto: autor · licença · Wikimedia Commons"; a lista completa fica em
`docs/CREDITOS-FOTOS.md`. Se uma foto não carregar, a TV avisa e a pergunta segue.

### Imagens do Jogo da Memória

São 42 desenhos e 23 fotos reais. Em cada rodada elas se alternam, metade de cada, começando por um dos dois
no sorteio, e nunca saem duas versões do mesmo lugar.

**Desenhos**: 42 imagens (14 cenários, 3 versões de cada) e 515 perguntas, todas criadas para o jogo por
`ferramentas/gerar-cenas.mjs`: ele sorteia os objetos, as cores e as quantidades de cada cenário,
desenha a imagem e escreve as perguntas a partir do que desenhou, então a resposta sempre bate com a
imagem. Ficam em `site/img/memoria/` (WebP grande para a TV e pequeno para o celular). Os
desenhos prontos são do Fluent Emoji, da Microsoft (licença MIT; ver `docs/CREDITOS-IMAGENS.md`). Rodar o gerador
de novo pode mudar textos de perguntas: nesse caso, apagar os áudios `me-gerais-*` e gravar outra vez.

**Fotos reais**: 23 fotos livres do Onde Fica Isso?, recortadas em 16:9, com 186 perguntas escritas e conferidas
olhando cada foto. A lista, o recorte e as perguntas ficam em `ferramentas/cenas/fotos.json`; quem gera as imagens,
o banco (`cena-brasil.json` e `cena-mundo.json`) e os créditos é `ferramentas/gerar-fotos-memoria.py`. A opção
`--conferir pasta` grava cada foto com as respostas marcadas, para conferir a olho. O crédito (autor e licença)
aparece no canto da foto, na TV e no celular. Mudou o texto de uma pergunta, ou a ordem delas:
apagar os áudios `me-brasil-*` e `me-mundo-*` afetados e gravar outra vez.

### Mini-games (surpresas dentro das rodadas)

| Mini-game | Como funciona |
|---|---|
| **Quem acertar primeiro leva** | Uma pergunta das rodadas de **Múltipla escolha** (nunca a primeira da rodada) vira mini-game: o Zé avisa antes de ler e uma faixa aparece na TV e no celular. Cada um responde uma vez; o **primeiro acerto encerra** a pergunta para todos e só ele leva **500** (dobra na última rodada). Errar não tira ponto. Ninguém acertou, ninguém leva. Quem não tinha respondido quando a pergunta fechou mantém a sequência de acertos (24/12/2026). |
| **Alternativas Sumindo** | A cada 4 s some uma alternativa errada (sobram sempre 2). Acertar com 4 opções vale **500**, com 3 vale **250**, com 2 vale **100**. |
| **Pergunta Relâmpago** | Só **5 segundos** para responder; acerto vale **500** fixo. Só em pergunta fácil ou média e curta. |
| **Às Cegas** | As alternativas aparecem **sozinhas por 5 s**; depois somem os textos e vem a pergunta só com os botões A, B, C e D. Quem lembrar, acerta. |
| **Todos ou Ninguém** | Só com número **par e 4 ou mais** jogadores. Duas equipes são sorteadas e **anunciadas antes**; se a equipe inteira acertar, cada um leva **+250** além dos pontos normais. |
| **Derruba o Líder** | Na segunda metade da partida. Se o líder (sozinho no topo) errar, todo mundo que acertou leva **+250**; se ele acertar, ele leva **+250**. |
| **Escudo** | Quem acertar primeiro ganha um escudo: na próxima vez que ia perder pontos (Campainha, Balão, Ladrão ou Aposta), não perde. Com o placar zerado não há o que perder: o escudo não se gasta (24/12/2026). A TV e o celular mostram quando ele segura uma perda. |
| **Duelo Surpresa** | Com 4 ou mais jogadores e sem rodada Na Berlinda. Só dois sorteados respondem; quem acertar primeiro leva **500**. Os outros palpitam no celular em quem ganha: palpite certo vale **500**. |
| **Coringa do Lanterna** | Uma vez por partida, perto do meio: antes da pergunta, o **último colocado** escolhe entre 3 temas e a pergunta passa a ser desse tema. |
| **Frase de Ouro** | Em toda rodada de Verdadeiro ou Falso, uma frase (da 4ª em diante) vale **500** fixos, sem depender da sequência (era 750 até 23/12/2026). |
| **Emoji Relâmpago** | Em metade das partidas com Emojinário, uma charada vira corrida: o primeiro acerto encerra e leva **500**. |

No máximo metade das perguntas de uma rodada de Múltipla escolha tem mini-game, nunca a primeira, e só um por pergunta. Tudo dobra na última rodada (as faixas já mostram o valor em dobro). O desempate nunca tem mini-game. Na pausa, as respostas do Às Cegas somem da TV e do celular.

## 5. Pontuação

- **Placar equilibrado** (18/12/2026, revisão): valores redondos (100, 250, 500, 750) e **teto
  de 750 por pergunta** (antes da última rodada dobrar), para ninguém disparar do nada. O acerto
  vale **500**; a rapidez é só um bônus pequeno: **+100** no 1º terço do tempo, **+50** no 2º.
  Estimativa por faixas (errou até 5%: 750; 15%: 500; 30%: 250; menos da metade: 100) e +250
  para quem chegou mais perto. Pensou Igual: 250 ou 500 conforme quantos escreveram igual.
  Três Pistas: 750, 500 ou 250. Verdadeiro ou Falso e Antes ou Depois: 50, 100 e 250 com
  acertos seguidos (para no 250 e recomeça a cada rodada; mudou em 23/12/2026, antes era 250, 500 e 750). Aposta: 250, 500, 750 ou 1000; acertou ganha o que apostou.
  Prêmios únicos: Campainha 500, Berlinda 500, X1 500, Code BOOM 250 por código e 750 para
  quem sobrar, Quem acertar primeiro leva 500.
- **Votação nos duelos** (Vem pro X1 desde 23/12/2026, Três Pistas desde 24/12/2026): antes do duelo, quem está de
  fora tem 10 s para votar no celular em quem vai ganhar. Acertou o vencedor: **+250** (500 na rodada que vale dobro);
  sem vencedor, ninguém recebe. A TV só mostra os rostos de quem votou em cada um depois que a votação fecha, e ela
  fecha antes se todos já votaram. O voto não muda depois de enviado, não mexe na sequência de acertos e sai no
  placar só quando a TV mostra o resultado. Em partida de duas pessoas não há votação.
- **Erro não tira ponto**, com exceções combinadas: na **Aposta** quem erra perde o que
  apostou; no **Balão-Bomba** quem está com o balão quando ele estoura perde 500; na **Mão na
  Campainha** quem aperta e erra perde 250; no **Ladrão de Pontos** a vítima perde o que foi
  roubado; no **Presente de Grego** quem fica com a bomba perde 500. Em nenhum caso o placar fica negativo.
- **"Pegando fogo"**: do 2º acerto seguido em diante, **+100** por acerto (pequeno, de propósito;
  no Verdadeiro ou Falso a sequência é o multiplicador).
- **Última rodada vale o dobro.**
- **Desempate súbito**: empate no 1º lugar no fim → uma pergunta de estimativa; quem chegar
  mais perto vence.

## 6. Conteúdo

- **Banco pronto** com mais de **21.000 perguntas**, público **adulto**, pt-BR, conferidas
  (conferência cruzada das respostas). Cresce em lotes quando o Rafael pedir.
- **18 temas** para escolher (11 em 18/12/2026, juntando os parecidos, e mais 7 em 24/12/2026): Conhecimentos gerais;
  Brasil, mundo e história (com folclore); Filmes, séries, desenhos e animes (cultura pop,
  infantil, cultura geek e a categoria própria de animes);
  Música; Videogames e jogos de mesa (tabuleiro, cartas, dominó); Esportes (com fitness); Comida e bebida; Ciência e tecnologia (com
  corpo humano); Animais e natureza; Língua portuguesa; Bíblia. Os 7 de 24/12: Novelas e TV brasileira; Festas e
  tradições; Carros e motos; Marcas e empresas; Anos 80, 90 e 2000; Livros e arte; Mitologia. As categorias do banco
  continuam as de antes; cada uma pertence a um tema (`TEMA_DA_CATEGORIA` em `conteudo.js`).
- Nos Ajustes da partida, **Desmarcar todos** limpa os temas só na tela do celular: a partida continua com todos até o
  primeiro toque, que deixa só o tema tocado. Fechar sem tocar em nenhum não muda nada.
- Cada pergunta tem tipo, categoria, dificuldade, resposta e, quando cabe, sinônimos.
- **Sorteio por assunto** (escolha do Rafa em 26/12/2026): entre os temas ligados, o jogo sorteia primeiro o assunto (a
  categoria do banco), depois a dificuldade e então a pergunta. Os assuntos se revezam: um só volta depois que todos os
  outros ligados também saíram, na partida inteira. Assim a Bíblia, com milhares
  de perguntas, sai em cerca de uma a cada 25 quando todos os temas estão ligados, e em todas quando só ela está. Se o
  assunto sorteado não tem pergunta naquele jogo, vale uma de conhecimentos gerais; se nem essa houver, um assunto que
  tenha. Código: `sortearPorAssunto` em `core/selecao.js`. No Antes ou Depois também há revezamento,
  entre as linhas do tempo que ainda não apareceram. O Jogo da Memória tem sorteio próprio.
- **Assuntos dentro de um tema** (pedido do Rafa em 26/12/2026): "Filmes, séries, desenhos e animes" divide o sorteio entre
  filmes, séries, desenhos, heróis e ficção, e anime, todos iguais: em 10 perguntas, 2 de cada. O mesmo vale para os outros
  temas que juntam vários assuntos (Brasil, mundo e história; Ciência e tecnologia; Conhecimentos gerais). Em Esportes,
  fitness fica com um terço, porque sem isso seria metade do tema (`PESO_DO_ASSUNTO` em `core/conteudo.js`). A pergunta que não é do assunto do seu arquivo
  leva o campo `assunto`, e o nome do tema na tela segue esse campo (`nomeDoTema`).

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

## Novidades (notas de atualização)

- `site/js/comum/novidades.js` guarda as notas, a mais nova no topo (`id` = data da publicação).
- Quem abre o jogo (TV ou celular) vê o aviso "O jogo foi atualizado!" uma vez por versão; a marca fica no
  `localStorage` (`qss-novidades-vistas`). O botão **✨ Novidades** da tela inicial mostra o histórico inteiro.
- **Toda publicação para os jogadores ganha uma entrada nova**, em linguagem de jogador, dividida em
  Novidades, Melhorias e Ajustes.
- O botão "Testar o som" saiu da tela inicial (a voz gravada já foi confirmada no Fire Stick).

## Tela acordada (Fire TV)

- O vídeo `img/acordado.mp4` (trilha de áudio em silêncio) toca em loop, em tela cheia atrás do palco e **sem mudo**:
  vídeo mudo não segura a tela no Chromium/Silk nem no Fire OS. Se a TV recusar som sem toque, toca mudo e tenta
  com som de novo no próximo botão do controle. Junto, o Wake Lock quando o navegador permite. `?diag=1` mostra o estado.

## Registro de partidas (relatório de uso)

- A TV manda para uma planilha Google (Apps Script grátis) cada partida: início, fim, minutos, pacote,
  rodadas, e por jogador o nome, posição, pontos, aparelho (tipo + navegador, do "user agent") e como jogou.
- Envia no início, ao fim de cada rodada e no pódio; fechar a TV no meio manda "interrompida" (sendBeacon).
  O mesmo `id` reescreve a mesma linha. Falha de rede é ignorada: o jogo não espera nem mostra erro.
- Montagem da planilha e implantação: `ferramentas/registro-partidas.gs` (instruções no topo). O endereço
  `/exec` vai em `URL_REGISTRO` (`site/js/comum/registro.js`); vazio = registro desligado.
- A aba **Resumo** traz partidas, pessoas diferentes, horas jogadas, por pessoa e por mês.
- A coluna "Perguntas que saíram" guarda os ids de cada partida. No lobby, 2 s depois de alguém entrar, a TV
  consulta `?nomes=ana|beto` (doGet) e junta ao histórico as perguntas que esses nomes já viram em qualquer
  TV ou celular, para não repetir. Sem resposta em 6 s, segue sem.
- **Interno:** o registro não aparece nas Novidades nem em nenhum texto para jogadores (pedido do Rafael).

## Celular: pergunta escrita, voz e dança (20/12/2026)

- **Pergunta e alternativas no celular para todos**: o cartão com o tema
  e o enunciado aparece já na leitura, e os botões de resposta trazem o texto da alternativa.
  Exceções que continuam valendo: Às Cegas (texto escondido na hora certa), Sumindo e Jogo da Memória (a pergunta só chega depois que a imagem some).
- **Voz do Zé no celular com o som ligado**: a TV manda junto da vista qual fala está
  tocando (`tv.voz = {chave, texto, k}`); o celular toca o mesmo mp3 (ou a voz do sistema, se a
  fala não tiver áudio gravado). O primeiro toque na tela destrava o áudio; botão 🔊/🔇 no topo.
  No modo computador não toca (a TV-espelho já fala).
- **Dançar no celular**: o botão aparece para todos, e o próprio
  personagem dança no celular (além de dançar na TV).

## Palco no celular (24/12/2026)

Quem joga olhando só para o celular vê a mesma cena da TV (no computador, que já mostra a TV ao lado, o painel continua o de antes).

- **Cenário, Zé e personagens**: a arte do quadro no fundo, o Zé em pé com o balão quando não há nada para tocar, e a fileira
  de personagens (esperam, ganham o ✔ e reagem na revelação). Se o Zé ou o balão não couberem, a fala vai para a faixa do alto.
- **Revelação**: a pergunta e as opções ficam no lugar, a certa acende e cada opção mostra quem marcou. A TV manda isso em
  `resultado.quadro` e `resultado.todos`, só na revelação. TV aberta numa versão antiga: o celular usa o resultado antigo.
- **Jogos de enganar**: veredito grande (acertou, errou), em quem a pessoa votou e os nomes de quem caiu e de quem acertou.
  Na TV, `tv/enganar-tv.js` faz os dois quadros do Quem Escreveu?, a lista da Lorota e a do Impostor.
- **Impostor**: a mesma lista de suspeitos na TV (`Suspeitos`) e no celular (`SuspeitosCel`), com as palavras e quem votou em
  cada um. Ela já aparece no suspense, sem dizer nada; na revelação a linha do impostor acende e os votos ficam verdes
  (descobriu) ou vermelhos (caiu). Quem não recebeu voto vira uma linha só. No computador só a TV mostra a lista.
- **A tela não rola**: quem cede espaço some inteiro (fileira de personagens), nunca cortado. Exceções: telas com campo de texto
  e sala muito cheia em celular pequeno.

Código: `celular/palco.js`, `revelacao.js`, `enganar.js`, `placar.js`; `estilos/palco-celular.css` e `enganar-tv.css`.
Testes: `testes/revelacao-celular.test.js`.

## Mini-games relâmpago entre as rodadas (20/12/2026)

Jogos de uns 20 s que acontecem **na troca** de uma rodada para a seguinte (fase `relampago`,
entre `fimRodada` e `aberturaRodada`). Código: `core/relampago.js` (sorteio, dados, validação,
vencedores), fase na `Partida` (`iniciarRelampago`, `abrirRelampago`, `responderRelampago`,
`fecharRelampago`), `TelaRelampago` na TV e `RelampagoCel` no celular.

- **Quando**: nunca antes da primeira rodada nem depois da última; só em cerca de metade das
  trocas, no máximo um por troca, sem repetir o mesmo na partida enquanto houver outros. Não
  acontece com menos de 2 jogadores conectados. O sorteio é feito ao montar as rodadas
  (`rodada.relampagoDepois`) e liga/desliga junto com os demais mini-games (`config.miniGames`;
  só `false` desliga).
- **Valor**: **250** (`PONTOS.miniRelampago`) para quem ganhar; empate: todos os empatados levam;
  sem vencedor, ninguém leva. Não dobra na última rodada (nem existe depois dela).
- **Fluxo**: vinheta "Mini-game Relâmpago" → o Zé avisa e explica → o jogo → resultado (lista com
  tempos/contagens, vencedores com +250) → vinheta da rodada seguinte. O diretor pode "Pular".
- **Medição no celular**: tempos de reação e contagens são medidos no aparelho e mandados prontos
  (ação `relampago`); a TV só confere limites razoáveis (reação ≥ 90 ms e nunca
  maior que o tempo que a TV deixou o jogo aberto; ms de "segura" ≤ 15 s; etc.) e recusa o resto.
  Acerto da Cor da Tinta e acertos do Genius são conferidos pela TV, não pelo celular.

| Mini-game | Como funciona | Quem ganha |
|---|---|---|
| **Dedo Nervoso** | 10 s tocando o botão do celular (contador local). | Mais toques. |
| **Sinal Verde** | A TV e o celular ficam vermelhos; o verde acende (2 a 5,5 s, segredo da TV) e o celular mede o tempo desde que acendeu. Tocar antes queima a vez. | Menor tempo. |
| **Segura o Tempo** | Segura o dedo e solta quando achar que passou o tempo sorteado (3 a 9 s), sem relógio. Dá para começar em até 15 s; quem começa no fim ainda pode segurar o tempo todo. | Mais perto do tempo sorteado. |
| **Quantas Bolinhas?** | 12 a 40 bolinhas por 2 s na TV (e no celular); depois cada um digita o chute. Acabou o tempo com um número digitado: ele vale. | Palpite mais perto. |
| **Cor da Tinta** | A TV escreve o nome de uma cor pintado de outra; 4 botões de cor no celular, junto com a palavra pintada. | Acertou a tinta e foi o mais rápido. |
| **Genius Relâmpago** | Sequência de 7 cores acende na TV e no celular; cada um repete nos 4 botões, e a primeira cor errada encerra. | Mais cores certas seguidas. |

- **Toque sem querer** (24/12/2026): o celular ignora e deixa tentar de novo. Sinal Verde: os primeiros
  0,5 s da tela vermelha. Segura o Tempo: menos de 0,3 s. Cor da Tinta: menos de 0,12 s.
- **Pausa**: o relógio do celular (`celular/relogio.js`) para junto com o da TV e nenhum toque conta. As
  bolinhas e a palavra pintada somem. Quem estava segurando no Segura o Tempo segura de novo na volta.
- **Conexão piscando**: a jogada é reenviada até a TV confirmar (`useReenvio`), e a TV espera 5 s por quem
  acabou de cair. Vale também para a rodada Genius, as respostas e as apostas.
- **Pular** na explicação cala o Zé (na TV e nos celulares) e começa o jogo na hora.

O celular mostra tudo o que a TV mostra (bolinhas, sequência, palavra pintada,
resultado e placar; com mais de 8 jogadores, a lista traz os primeiros e você). O `retratoPartida` (espelho do computador) não leva o momento do verde nem
a quantidade de bolinhas antes do resultado.

## Genius (rodada) (20/12/2026)

Tipo de rodada `genius`, escolhível na configuração e sorteado nas partidas prontas como os demais
(mínimo 2 jogadores). Sem perguntas: a quantidade configurada é o **máximo de voltas** (5 a 25,
padrão 12; "até N voltas").

- **Regra**: todos ao mesmo tempo. A TV acende uma sequência de 4 cores (com uma nota para cada
  uma, as mesmas `genius0..3` do mini-game) e todos a repetem nos 4 botões do celular. A volta 1
  tem 3 cores; cada volta seguinte acrescenta uma (a anterior se mantém) e o passo acelera de 700
  para, no mínimo, 380 ms. Repetiu tudo, segue; errou ou não respondeu a tempo, sai da rodada
  (continua assistindo). Tempo para repetir: 4 s + 1,1 s por cor (× fator do tempo escolhido), com
  folga de 5 s para a rede.
- **Fim**: sobrou um só, ou ninguém passou na volta (os que estavam de pé **empatam como
  vencedores**), ou chegou ao máximo de voltas (os que restam empatam). Sozinho na sala (os outros
  caíram da conexão) não há "último de pé": só os pontos de volta.
- **Pontos** (`PONTOS`): cada volta sobrevivida **+50** (`geniusVolta`); o último de pé, ou cada um
  dos empatados, **+750** (`geniusUltimo`, o mesmo do sobrevivente do Code BOOM). Errar não tira
  ponto. Na última rodada da partida tudo dobra; no placar secreto o celular não mostra pontos.
- **Fases** (`Partida`): `geniusJogando` (etapas `espera` → `mostrando` → `repetindo`; o Zé fala e
  a TV chama `abrirGenius`, o relógio troca para `repetindo`) → `geniusResultado` (quem passou e
  quem caiu; se `fim`, o Zé fecha a rodada → `fimRodada`; senão vem a próxima volta).
  O diretor pode "Pular" (abre, passa a apresentação ou fecha a volta).
- **Celular**: manda a ação `genius` com os toques (`{toques:[0..3]}`); quem toca confere cada toque
  na hora (recebe a sequência só ao repetir) e envia ao errar, ao completar ou quando o tempo
  acaba; a TV confere de novo (`avaliarVoltaGenius`). A sequência acende também no
  celular (até para quem já caiu). A vista usa os mesmos nomes de campo do
  mini-game (`etapa`, `sequencia`, `passoMs`, `decorridoMs`, `restanteMs`) e o mesmo componente de
  pads (`GeniusCel`).
- **Código comum** com o Genius Relâmpago em `core/genius.js` (cores, notas, `corAcesaGenius`,
  conferência dos toques); `relampago.js` reexporta as constantes.


## Jogo do Impostor (rodada) (20/12/2026)

- **Tipo** `impostor`, 1 a 3 jogos por rodada (padrão 2). Só com **4+ jogadores**: nos sorteios das
  partidas prontas só entra com 4+; na configuração personalizada aparece desabilitado ("precisa de
  4 jogadores") e, se a sala tiver menos gente ao iniciar, a rodada sai (ou a TV a pula se for a única,
  ou se restarem menos de 3 conectados). Não existe na partida Rápida (`DEMORADAS`). Vale dobro se for a última.
- **Palavras**: `dados/impostor.js` (`BANCO_IMPOSTOR` por tema → 605 pares tema/palavra em 36 temas, família, sem
  repetir palavra). O sorteio (`escolherParesImpostor` em `core/selecao.js`) não repete palavra na
  partida, evita as já vistas (histórico `im-<palavra>`) e varia os temas.
- **Fases**: `impostorEscrevendo` (volta 1) → `impostorMostrando` → `impostorEscrevendo` (volta 2, a da
  volta 1 continua na tela) → `impostorMostrando` → `impostorVotando` → `impostorResultado` → próximo jogo
  (outro impostor, enquanto houver quem ainda não foi) ou `fimRodada`. Cada escrita/votação tem uma etapa
  `espera` (a TV explica, a fala termina) e depois abre o relógio (`abrirImpostor`): 25 s por palavra, 35 s de voto.
- **Palavra proibida**: `validarPalavraImpostor` ignora acento, maiúscula e espaço e recusa a secreta ou
  qualquer coisa que a contenha. A do impostor **não é conferida** (recusar entregaria a palavra).
- **Votação**: um voto por pessoa, nunca em si mesmo (o impostor também vota). Descoberto = o impostor é
  o **único** mais votado; empate no topo ou ninguém votar = não descoberto.
- **Pontos** (`core/pontuacao.js`): `impostorVenceu` 1000 (impostor escapou), `impostorAcerto` 500 (quem
  votou no impostor, mesmo que ele escape). Só entram em `revelarImpostor()`, chamado pela TV no momento da
  revelação (ou ao avançar), para o placar não entregar o papel antes da hora.
- **Sigilo**: `vistaCelular` dá a palavra só a quem não é impostor e o tema só ao impostor; nenhum campo
  revela o impostor antes da revelação. `retratoPartida` (espelho do PC) tira impostor, palavra, tema,
  votos e resultado individual até `revelado`.
- **Código**: `core/impostor.js` (regras puras), `core/partida.js` (`iniciarImpostor`, `responderImpostor`,
  `fecharVotacaoImpostor`, `revelarImpostor`…), `tv/roteiro.js`, `TelaImpostor` em `tv/app.js`,
  `ImpostorCel` em `celular/app.js`; falas `impostor*` em `tv/falas.js`. Testes: `testes/impostor.test.js`.

## Presente de Grego (rodada) (24/12/2026)

- **Tipo** `presente`. A rodada é uma só: um presente por pessoa da sala, em ordem sorteada. Só com **3+ jogadores**.
- **Regras** (desenhadas pelo Rafa): a 1ª pessoa vê o conteúdo e é obrigada a passar; a 2ª não vê e escolhe ficar ou
  passar (vale devolver para a 1ª); se passar, quem recebe é obrigado a ficar. O presente nunca anda mais que isso, e o
  valor não muda: 500 (1.000 na última rodada), metade das vezes é bomba (`CHANCE_BOMBA_PRESENTE`).
- **Fases**: `presenteEntregando` (a 1ª escolhe) → `presenteDecidindo` (a 2ª fica ou passa) → `presenteAbrindo` →
  próximo presente ou `fimRodada`. Dá para escolher já durante a fala do Zé; os 15 s só correm depois dela.
- **Tempo esgotado**, celular que caiu ou "pular" de quem dirige: a 1ª tem o destino sorteado; a 2ª fica com o presente.
  Se quem está escolhendo sai da partida, esse presente vai embora e vem o próximo. Com menos de 3 pessoas a rodada acaba.
- **Pontos** (`PONTOS.presente`): só entram em `revelarPresente()`, chamado pela TV quando a caixa abre. O Escudo segura
  a bomba e ninguém fica abaixo de zero. No placar secreto, a tela mostra o valor cheio e não o que a pessoa tinha.
- **Sigilo**: `vistaPresente` manda `bomba` só para a 1ª pessoa até a revelação; `retratoPartida` tira do computador.
  O cartão do segredo tem sempre a mesma cor, para quem está do lado não descobrir de longe.
- **Código**: `core/presente.js`, `core/partida.js` (estado em `grego`), `comum/presente.js` (a cena que a TV e o
  celular desenham igual), `tv/presente-tv.js`, `celular/presente.js`, `estilos/presente.css`; falas `presente*`.
  Testes: `testes/presente.test.js`.

## Modo Equipes (24/12/2026)

Quem dirige escolhe, antes de começar, **Individual** ou **Equipes** (`config.equipes`). Em equipes a partida é a mesma (jogos,
rodadas, tempo e temas); a diferença é que todo ponto vai para o total da equipe (`partida.equipes.pontos`) e o pódio é das duas.

- **Quem joga**: número par, a partir de 4. O botão de começar fica travado e diz quantas pessoas faltam.
- **Antes da 1ª rodada** (`FASES_EQUIPES`): `equipesSorteio` (quem dirige pode sortear de novo), `equipesNome` (um líder sorteado
  de cada lado tem 30 s para escrever o nome, até 16 letras e diferente do da rival; sem nome, fica a cor) e `equipesProntas`.
- **Quem chega no meio** entra na equipe menor na próxima rodada; com as equipes iguais, espera mais uma pessoa. Quem cai deixa
  os pontos na equipe e volta para ela. O jogo segue com número ímpar.
- **Fim**: empate vai para a pergunta de desempate (o melhor palpite dá a vitória à equipe); ninguém respondeu, as duas são
  campeãs. Na última rodada o placar das equipes também é secreto.
- **Quanto cada um somou** (26/12/2026): só no pódio, a TV, o computador e o celular mostram os pontos de cada pessoa, do maior
  para o menor (`pontosDeCada(lado)`, de `equipes.deCada`). Vale o que mudou de verdade no total, então perda aparece com sinal
  de menos e a soma fecha com o total. O roubo do Ladrão de Pontos é da equipe inteira: fica em `equipes.roubados` e aparece em
  separado. Quem saiu aparece apagado se deixou pontos. Não muda quem vence.
- **Pontos no código**: nada soma direto em `jogador.pontos`. Use `somar(id, pontos)` e `saldo(id)`; um teste confere isso.

**Ninguém joga contra o próprio aliado.** `contra(id, lista)` devolve quem é rival (no Individual, todos menos eu):

| jogo | em equipes |
|---|---|
| Vem pro X1, Três Pistas, Duelo Surpresa | sempre um de cada equipe; ninguém vota, quem está de fora torce |
| Ladrão de Pontos | rouba direto do total da rival, sem escolher a vítima |
| Na Berlinda | só a rival aposta |
| Code BOOM | só a rival chuta; acaba quando os códigos inteiros são de uma equipe só |
| Balão-Bomba | o balão passa sempre para a rival |
| Jogo do Impostor | na votação todos ficam sabendo de que equipe é o impostor, e só a rival vota, em alguém dessa equipe; o impostor reveza de equipe |
| Quem Escreveu? | o jogo diz de que equipe é a resposta, e só a rival vota |
| Lorota | enganar um aliado não vale ponto |
| Rabisco | só a equipe de quem desenha chuta; as equipes se revezam |
| Presente de Grego | o presente só passa para a rival (a 2ª pessoa pode devolver ou passar para outro da equipe de quem mandou) |
| Cassino | precisa das duas equipes na mesa: se só uma foi, todos recuperam; se a rival inteira correu, o pote inteiro vai para quem apostou a mesa, e os aliados que ficaram não perdem o que puseram |
| Coringa do Lanterna | alguém da equipe que está atrás escolhe o tema |
| Time contra Time, Derruba o Líder | não entram neste modo |

Os outros jogos não mudam: cada um responde por si e soma para a equipe. O computador (espelho da TV) recebe só o `lado` do
impostor e do autor, e só depois que a votação começa.

## Quem Escreveu? (rodada) (20/12/2026)

- **Tipo** `quemescreveu`, 1 a 4 perguntas por rodada (padrão 2). Só com **3+ jogadores**: fora do sorteio das
  partidas prontas e da Rápida (`DEMORADAS`); na personalizada o seletor avisa e, com pouca gente, a rodada sai
  (como o Impostor). Núcleo puro em `core/quemescreveu.js`; estado em `partida.qe`.
- **Perguntas**: `dados/quemescreveu.js` (`PERGUNTAS_QE`, 136 perguntas pessoais, família). `escolherPerguntasQE`
  (`core/selecao.js`) não repete na partida e prefere as fora do histórico das vistas (ids `qe-` + texto normalizado).
- **Fases**: `qeEscrevendo` (40 s, todos ao mesmo tempo) → `qeVotando` (uma resposta por vez, 15 s, **sem revelar
  nada entre elas**; os votos ficam em `qe.todosVotos`) → `qeRevelando` (uma resposta por vez, do começo ao fim:
  autor, acertos, enganados e pontos) → próxima pergunta ou `fimRodada`. (Até 22/12 cada resposta era revelada logo
  depois de votada; com poucos jogadores as últimas saíam por eliminação dos autores já revelados.) `qeVazio` quando saem menos de 2 respostas
  (nada a adivinhar). Cada etapa tem `espera` (a TV fala) e só depois `abrirQE` abre o relógio.
- **Votação resposta por resposta** (escolha): a TV mostra só a resposta da vez, grande, e o celular lista os
  jogadores. É mais claro que uma tela com várias associações e deixa a revelação divertida. Para não alongar,
  no máximo **6 respostas** por pergunta (`QE_MAX_RESPOSTAS`, sorteadas se a sala for maior).
- **Regras**: resposta vazia é recusada; até 60 caracteres. Quem não respondeu não tem resposta na mesa, mas vota.
  O autor não vota na dele (`erro: 'autor'`); ninguém vota em si. Quem não votou não conta nem como acerto nem como
  enganado. Os candidatos são todos da sala menos o próprio votante.
- **Pontos** (`PONTOS.quemEscreveuAcerto` 250, `quemEscreveuEnganou` 150; o dobro na última rodada). Só entram
  na revelação (`revelarQE`), para os pontos não entregarem o autor.
- **Sigilo**: a vista do celular só leva a própria resposta durante a escrita; na votação, o texto da vez (sem autor;
  só o autor recebe `souAutor`); o autor, os acertos e os enganados só depois de `revelado`. A TV mostra só
  quantos votaram (quem faltasse seria o autor). O espelho do PC esconde respostas, autores ainda não revelados e votos.
- **Falas** `quemescreveu*` (21 trechos com voz) e jingle `jingle-quemescreveu`. Testes: `testes/quemescreveu.test.js`.

## Cassino (rodada) (20/12/2026)

Rodada `cassino` (2+ jogadores; fora da partida Rápida; sem "dobro" na última, os valores já são apostas). Cada
pergunta de múltipla escolha do banco é uma **mão**; quem abre **reveza** em ordem (`quemAbreCassino`, em
`core/cassino.js`) e todos abrem o mesmo número de vezes quando a quantidade é múltipla da mesa. Quantidade
padrão = nº de jogadores (3 a 6), ajustada ao grupo nas partidas prontas (`ajustarAoGrupo`). Valores sempre 50, 100, 250 ou 500.

- **Fases** (cada uma com `etapa` `espera` → `aberta` → `resultado`; a TV abre o relógio com `abrirCassino`, tempo
  de `tempoApostaMs`): `cassinoMinima` (só o tema; quem abre escolhe a aposta mínima) → `cassinoIr` (os outros vão e
  põem o mesmo valor, ou ficam de fora sem perder) → `cassinoAposta` (enunciado **sem alternativas**; cada um que foi
  aposta; a **maior aposta é a mesa**, empate no máximo = todos dentro) → `cassinoPaga` (quem apostou menos paga a
  mesa ou corre; correr perde o que pôs no tema) → `lendo/respondendo/revelando` normais, só para quem ficou.
- **Fim sem pergunta**: só um jogador vai → quem abriu recupera (`ninguemFoi`); todos correm → quem apostou mais leva
  o pote sozinho (`sozinho`). Em ambos a revelação não mostra pergunta.
- **Pote**: soma do que cada um pôs (`posto`). Quem acertou divide em partes de 10 (`dividirPote`; a sobra vai para o
  mais rápido); quem errou ou não respondeu perde o que pôs; ninguém acertou → o pote some. Quem ganha soma a **parte inteira**, sem
  descontar o que pôs (`pontosDaMao`; até 26/12/2026 era parte − posto); quem não foi: 0. Os pontos só mudam na resolução da mão.
- **Saldo**: regra da Aposta (`resultadoAposta`): o ganho vale inteiro e a perda nunca passa dos pontos que a pessoa
  tem (`pontosDaMao`), então ninguém fica negativo. Os 4 valores sempre aparecem e entram cheios no pote; quem está
  sem pontos (a 1ª rodada começa em 0) aposta de graça e ainda pode ganhar. Tempo esgotado: abertura 50, não ir, aposta 50, correr.
- **Sigilo**: decisões do passo aberto ficam em `cassino.pendentes` (a vista só diz *que* decidiu; o espelho manda `true`);
  antes da pergunta abrir, o espelho do PC não leva alternativas nem a resposta certa.
- **Falas** `cassino*` (34 trechos com voz) e `jingle-cassino`. Sem mini-game marcado nas perguntas do Cassino.
  Testes: `testes/cassino.test.js`.
