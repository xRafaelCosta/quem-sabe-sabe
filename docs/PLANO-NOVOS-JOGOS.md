# Plano: jogos novos (decidido em 20/12/2026)

Tudo será publicado **junto**, numa versão só (com a nota de Novidades). Ordem de construção:
1. Mini-games relâmpago entre as rodadas
2. Genius (rodada)
3. Jogo do Impostor (rodada)
4. Quem Escreveu? (rodada)
5. Cassino (rodada)

Já pronto e esperando a mesma publicação: Aposta mostra o tema; faixa dos mini-games no fluxo;
pergunta e alternativas no celular de todos; voz do Zé no celular de quem está longe; dançar
longe da TV (ver ESPECIFICACAO.md, "Celular: pergunta escrita, voz e dança").

Regras gerais de todos: o celular de todos mostra tudo o que a TV mostra (desde 23/12/2026 não há mais a opção "Estou longe"); falas novas do
Zé entram em `falas.js` e ganham voz (`gerar-voz-edge.py`); testes em `testes/`; nada de mexer
nas regras das rodadas que já existem.

## 1. Mini-games relâmpago entre as rodadas

Uns 20 segundos, entre uma rodada e a seguinte (nunca antes da primeira nem depois da última),
de vez em quando (não em toda troca). Vale **250** para quem ganhar (empate: todos os empatados
levam). Desliga junto com os mini-games na configuração. Aprovados:

- **Dedo Nervoso**: quem tocar mais vezes na tela do celular em 10 segundos.
- **Sinal Verde**: a TV fica vermelha; quando ficar verde, toque. Mais rápido ganha; quem tocar
  antes do verde queima a vez.
- **Segura o Tempo** (antes Segura 5 Segundos): a cada vez sai um tempo de 3 a 9 s (mostrado na TV e no
  celular, e dito pelo Zé); segure o dedo e solte quando achar que passou, sem relógio. Mais perto ganha.
- **Quantas Bolinhas?**: a TV mostra bolinhas por 2 s e some; chute o número. Mais perto ganha.
- **Cor da Tinta**: a TV escreve o nome de uma cor pintado de outra; toque na cor da TINTA.
  Mais rápido acertando ganha.
- **Genius Relâmpago**: a TV acende uma sequência de cores; repita no celular. Sequência mais
  longa ganha.

Reprovados: Jokenpô contra o Zé, Cara ou Coroa.

## 2. Genius (rodada)

Todos ao mesmo tempo: a TV mostra a sequência de cores, todos repetem no celular. Errou, sai;
a sequência cresce uma cor por volta. Cada volta sobrevivida rende um pouco; o último de pé
ganha um bônus maior (se todos errarem na mesma volta, empatam).

## 3. Jogo do Impostor (rodada)

Mínimo de 4 jogadores. Todos recebem no celular a mesma **palavra secreta**; um **impostor**
sorteado (anunciado só no celular dele) recebe apenas o **tema** que contextualiza a palavra.

1. Primeira volta: cada um escreve uma palavra (não pode ser a palavra secreta).
2. As palavras aparecem na TV para todos analisarem.
3. Segunda volta de palavras.
4. Todos votam em quem é o impostor.

Pontos: impostor não descoberto (não é o mais votado) ganha **1000**; quem votou certo ganha
**500**. **Pegou, perdeu**: descoberto, o impostor não ganha nada (sem chance de chutar a
palavra). Precisa de um banco de palavras com tema.

## 4. Quem Escreveu? (rodada)

A TV faz uma pergunta pessoal ("o que você faria com 1 milhão?"). Todos respondem escondido; as
respostas aparecem embaralhadas e a turma tenta adivinhar quem escreveu cada uma. Vale
escrever imitando outra pessoa. Pontos por adivinhar o autor e por enganar quem chutou outro.
Precisa de um banco de perguntas pessoais.

## 5. Cassino (rodada)

Valores de aposta nas duas fases: **50, 100, 250 ou 500**. Quem abre reveza a cada pergunta.

1. **Fase do tema** (só o tema aparece): quem abre escolhe a aposta mínima; os demais decidem
   **ir** (põem o mesmo valor no pote) ou **não ir** (ficam fora desta pergunta, sem perder).
2. **Fase da pergunta** (a pergunta aparece, sem as alternativas): quem foi escolhe quanto
   apostar; a **maior aposta** vira o valor da mesa, e os demais decidem **pagar** (completam até
   esse valor) ou **correr** (perdem o que puseram na fase do tema).
3. Se todos correrem e só sobrar quem apostou mais, ele **ganha o pote sozinho** (sem pergunta).
4. Quem ficou responde; quem acertar **divide o pote**; quem errar perde o que pôs.
5. Quem ganha leva o **pote inteiro**, sem descontar o que apostou (correção pedida pelo Rafa em 26/12/2026: antes a
   própria aposta era descontada do prêmio).

Regra adotada: se ninguém acertar, o pote some.

## 6. Time contra Time (rodada)

Aprovada pelo Rafa e publicada em 23/12/2026.

1. Sorteio dos times Azul e Laranja (4 a 16 jogadores), com "Sortear de novo" para quem dirige.
2. 5 perguntas de múltipla escolha (3 a 10), com os pontos normais de cada um.
3. Vence o time com a maior porcentagem de acertos: **+500** para cada jogador (dobra na última
   rodada). Empate paga os dois; ninguém acertou, ninguém leva.

Regras do código: `site/js/core/times.js` e `partida.js` (iniciarTimes até revelarTimes).

## 7. Jogo da Memória (rodada)

Pedido pelo Rafa, aprovado e publicado em 23/12/2026: primeiro com os desenhos e, no mesmo dia, com as fotos reais.

Pedido: mostrar uma imagem por 5 s, depois fazer uma pergunta sobre ela com alternativas; a mesma
imagem pode voltar com perguntas diferentes.

Regras: 6 perguntas por rodada (2 a 15), 15 s para responder, pontos
da múltipla escolha; a cada 6 perguntas são 4 imagens, e 2 delas voltam com uma pergunta mais difícil, nunca
em seguida; a imagem volta na revelação com a resposta marcada; entra no sorteio das partidas prontas.

**Fotos reais** (escolha do Rafa em 23/12/2026: "Desenhos e fotos juntos"; fotos, perguntas e mistura aprovadas por ele no mesmo dia):
23 fotos livres que o jogo já tinha no Onde Fica Isso? e 186 perguntas, escritas e conferidas olhando cada foto.
O crédito aparece na TV e no celular. Em cada rodada, metade das imagens é desenho e metade
é foto, alternadas. O nome do lugar não aparece, porque a mesma foto pode sair no Onde Fica Isso?.

Código: `site/js/core/cenas.js`, `partida.js` (mostrarImagem, esconderImagem), `estilos/jogo-da-memoria.css`.
Desenhos: `ferramentas/gerar-cenas.mjs` (rodar com `npm i --no-save @iconify-json/fluent-emoji`).
Fotos: `ferramentas/cenas/fotos.json` (escolha, recorte e perguntas) e `ferramentas/gerar-fotos-memoria.py`.

## 8. Quem caiu sai da partida

Pedido pelo Rafa em 23/12/2026: gente que caía ou saía continuava na partida e atrapalhava. As regras (5 s para
parar de esperar, 30 s para sair, 15 s com o jogo fora da tela) foram propostas por nós e aprovadas por ele no mesmo dia.
Tudo em `docs/ESPECIFICACAO.md`, "Quem cai ou sai". Código: `partida.js` (retirar, tirarQuemCaiu, esperados),
`rede/sala.js`, `celular/jogadores.js`. Testes: `testes/sair-da-partida.test.js`.

## 9. A partida volta se a TV reiniciar

Pedido pelo Rafa em 23/12/2026: a TV recarregou a página e a partida inteira se perdeu. As regras (esperar 20 s, relógio
com pelo menos 8 s, recomeçar Genius, relâmpago e imagem de decorar, oferecer por 12 h) foram propostas por nós e aprovadas por ele no mesmo dia.
Tudo em `docs/ESPECIFICACAO.md`, "Se a TV recarregar ou desligar no meio". Feito em cima do item 8.
Código: `core/guardar.js` (salvar e refazer), `tv/guardada.js` (onde fica guardada), `core/partida.js` (prepararVolta,
continuarVolta), `rede/sala.js` (mesmo código), `tv/app.js` (EsperaVolta). Testes: `testes/volta-da-tv.test.js`.
Ao criar uma rodada nova: o que ela guarda em `Partida` volta sozinho; se ela mostra algo para decorar ou medir reação,
colocar em `recomecarEtapa`.

## 10. Mais perguntas para os jogos que tinham poucas

Pedido pelo Rafa em 23/12/2026: "veja mais perguntas para os jogos que estão com poucas". Feito e aprovado por ele
em 24/12/2026. Foram 1.318 perguntas novas em 10 jogos. A conta abaixo é de quantas rodadas seguidas do
mesmo jogo, com 6 pessoas na mesma TV, saem antes de alguma pergunta voltar.

| jogo | perguntas | rodadas sem repetir |
|---|---|---|
| Antes ou Depois (linhas do tempo) | 116 para 262 | 2 para 27 |
| Balão-Bomba | 250 para 433 | 39 para 68 |
| Complete o Ditado | 200 para 304 | 41 para 61 |
| Pensou Igual | 250 para 348 | 51 para 70 |
| Emojinário | 250 para 403 | 51 para 81 |
| Fuja da Maioria | 250 para 360 | 51 para 73 |
| Quem é Mais Provável? | 250 para 360 | 51 para 73 |
| Onde Fica? | 250 para 378 | 51 para 76 |
| Rabisco | 300 para 467 | 51 para 78 |
| Quem Escreveu? | 136 para 255 | 69 para 128 |

Os outros jogos já aguentavam bem mais que isso. O Jogo da Memória tem muitas perguntas (701), mas só 65 imagens:
quem jogar muito vê a mesma imagem de novo com outra pergunta. Se repetir demais, o caminho é criar mais imagens.

Mudança de sorteio (escolha nossa, avisada ao Rafa): o Antes ou Depois usa todas as linhas do tempo antes de voltar a
uma delas; antes, os mesmos quatro itens podiam voltar já na rodada seguinte. Código: `escolherAntesDepois` em `core/selecao.js`.

## 11. Os jogos em cartazes na TV

Pedido pelo Rafa em 23/12/2026: na sala de espera a TV só mostrava o nome dos jogos. Agora cada rodada é um cartaz com o ícone
e as cores do quadro, igual à carta do menu do celular; um por vez vai para a frente, e a legenda mostra o slogan dele.
Até 6 jogos ficam numa fileira, com mais ficam em duas. Os jogadores ficam embaixo, ao lado do Zé.
Código: `tv/cartazes.js`, `tv/app.js` (Lobby), `core/menu.js` (fileirasDeCartazes), `estilos/cartazes.css`.
Jogo novo aparece sozinho, com o ícone, as cores e o slogan de `comum/quadros.js`; conferir se o nome cabe no cartaz.

## 12. O celular como palco

Pedido pelo Rafa em 23/12/2026: difícil ver algumas respostas no celular, imersão bem menor que a da TV, não dava para saber
se acertou no Quem Escreveu? nem quem caiu nos jogos de enganar. Nenhuma regra ou pontuação mudou e não há fala nova do Zé.
Tudo em `docs/ESPECIFICACAO.md`, "Palco no celular". Feito em cima das correções dos mini-games.

Em 24/12 o Rafa gostou das telas, menos do resultado do Impostor (os dois quadros). Refeito como lista de
suspeitos, com quem votou em cada um (`Suspeitos` em `tv/enganar-tv.js`, `SuspeitosCel` em
`celular/enganar.js`). Ele escolheu, por cartão, a versão com os votos e as palavras de cada suspeito, e
aprovou tudo para sair junto com os itens 10 e 11 e com as correções dos mini-games.
Ao criar uma rodada nova: dar a ela um formato em `quadroDaRevelacao` (core/vista.js) para a resposta acender no lugar.

## 13. Mais perguntas em todos os jogos e sete temas novos

Pedido pelo Rafa em 24/12/2026: "adicionar mais perguntas a todos os jogos" e "novos temas que não estão na lista".
Aprovado por ele e publicado em 24/12/2026, às 15h14. O banco foi de 15.860 para 18.055 perguntas; com o Quem Escreveu? e o
Impostor são 2.575 itens novos. A última coluna é de quantas rodadas seguidas do mesmo jogo, com 6 pessoas na mesma TV,
saem antes de alguma pergunta voltar.

| jogo | quantidade | rodadas sem repetir |
|---|---|---|
| Múltipla escolha (e X1, Cassino, Escada, Time contra Time) | 5.986 para 6.515 | mais de 900 |
| Verdadeiro ou Falso | 3.375 para 3.654 | 338 para 366 |
| Quem ou o Que Sou Eu? (pistas) | 780 para 908 | 131 para 152 |
| Raciocínio (lógica, ordenar e estimativa) | 1.189 para 1.356 | 215 para 242 |
| Antes ou Depois (linhas do tempo) | 262 para 300 | 27 para 31 |
| Balão-Bomba | 433 para 527 | 68 para 85 |
| Complete o Ditado | 304 para 356 | 61 para 72 |
| Pensou Igual | 348 para 413 | 70 para 83 |
| Emojinário | 403 para 500 | 81 para 101 |
| Fuja da Maioria | 360 para 458 | 73 para 92 |
| Quem é Mais Provável? | 360 para 460 | 73 para 93 |
| Lorota | 300 para 357 | 76 para 90 |
| Onde Fica? | 378 para 492 | 76 para 99 |
| Rabisco | 467 para 627 | 78 para 105 |
| Quem Escreveu? | 255 para 320 | 128 para 161 |
| Impostor | 290 para 605 palavras | 145 para 302 |
| Jogo da Memória | 701 para 956 perguntas, 65 para 83 imagens | igual (12) para as fotos; os desenhos demoram mais |

Temas novos (escolha nossa, avisada ao Rafa): Novelas e TV brasileira, Festas e tradições, Carros e motos, Marcas e
empresas, Anos 80, 90 e 2000, Livros e arte, Mitologia. Com 18 temas, os Ajustes ganharam o botão "Desmarcar todos".

- Desenhos novos: escola, oficina, circo, selva, aeroporto e show (`ferramentas/cenas/cenas-lugares.mjs`), 3 versões cada.
- "Onde Fica Isso?" (fotos) não cresceu: o ambiente da nuvem não alcança o Wikimedia, de onde vêm as fotos livres.
- Fontes e programas de montagem ficam na pasta do projeto (`mais-perguntas-2`). Depois de gravar a voz, a ordem não muda.

## 14. Votação no Três Pistas

Pedido pelo Rafa em 24/12/2026: "quem estiver fora do duelo pode votar em quem vai ganhar e ganhar 250, assim como no jogo
do Vem pro X1". Aprovado por ele e publicado em 24/12/2026, às 16h22. Regra completa em `docs/ESPECIFICACAO.md`, "Votação nos
duelos".

- Iguais ao X1: 10 s para votar, 250 pontos (500 na rodada que vale dobro), sem vencedor ninguém recebe.
- Definido por nós, avisar o Rafa: a votação acontece antes de cada duelo, já com o tema e com quem começa à vista (as
  pistas não); fecha antes se todos votaram; com duas pessoas não há votação; o Zé explica só no 1º duelo da rodada e nos
  outros faz uma chamada curta.
- Um código só para os dois jogos (`votosDuelo` em `core/partida.js`; fases `x1Votando` e `pistasVotando`, em
  `FASES_VOTO_DUELO`). Um duelo novo com votação entra por ali.
- Falas novas do Zé: `dueloVotar` (2) e `dueloVotarDeNovo` (3).
- Consertado na tela de votação da TV, que também valia para o X1 já publicado: os personagens não apareciam enquanto o
  voto estava aberto, e o relógio ficava em cima do título (também no Ladrão de Pontos, no Coringa e no desafio do X1).

## 15. Presente de Grego (rodada)

Desenhado pelo Rafa em 24/12/2026, depois de recusar as outras ideias de galera; regras aprovadas por ele às 15h54.
Telas e nota aprovadas às 16h46 e publicado em seguida (PR 33). Regra completa em `docs/ESPECIFICACAO.md`, "Presente de Grego".

- Aprovado por ele: a 1ª pessoa vê o que tem dentro e é obrigada a passar; a 2ª fica ou passa, e pode devolver; a 3ª é
  obrigada a ficar. Vale sempre 500, metade é bomba, um presente por pessoa, mínimo 3 jogadores, 15 s para escolher.
- Definido por nós, avisado ao Rafa: o Escudo segura a bomba; quem cai antes de escolher conta como tempo esgotado; se quem
  está escolhendo sai da partida, vem o próximo presente; com menos de 3 pessoas a rodada acaba.
- Ele recusou: presente rodando entre várias pessoas e valor que cresce.
- 25 falas novas do Zé, com voz gravada.

## 16. Modo Equipes (partida inteira)

Pedido pelo Rafa em 24/12/2026, por voz: não é uma rodada, é um **modo** para a partida inteira, ao lado do modo de sempre.
Mesmos jogos e mesma escolha de rodadas; os pontos de cada um vão para a equipe, e vence a equipe que somar mais. Às 17h31 ele
liberou publicar assim que terminasse. Regra completa em `docs/ESPECIFICACAO.md`, "Modo Equipes".

- Decidido por ele: os nomes "Individual" e "Equipes"; um líder sorteado em cada equipe só para escrever o nome dela, que
  aparece na tela; só com número **par** de pessoas; ninguém joga contra o próprio aliado; nos duelos ninguém vota, quem está
  de fora só torce.
- Seis jogos mudam dentro do modo, para ninguém atacar o aliado (lista enviada a ele em 24/12): Impostor, Quem Escreveu?,
  Lorota, Rabisco, Presente de Grego e Cassino.
- Definido por nós, avisado ao Rafa: mínimo de 4 pessoas; 30 s para o nome (sem nome, fica "Equipe Azul" ou "Equipe
  Laranja"), até 16 letras e diferente do da rival; quem dirige pode sortear de novo; o Time contra Time e o Derruba o Líder
  ficam de fora; o Ladrão rouba direto da equipe rival; o Coringa vai para alguém da equipe que está atrás; quem chega no meio
  completa a equipe menor ou espera mais uma pessoa; se alguém cair, o jogo segue; empate no fim vai para uma pergunta de
  desempate, e se ninguém responder as duas são campeãs; o impostor reveza de equipe a cada jogo.
- Falas novas do Zé: 44, com voz gravada. O nome escolhido pela equipe não tem voz (é livre): o Zé fala a cor.
- Ajustados junto, no Individual também: Code BOOM na TV (o relógio cobria o título e os chutes não cabiam com muita gente) e
  a mensagem do Cassino no celular de quem abriu quando ninguém topa.
- Pedido por ele em 26/12/2026: no final, mostrar quanto cada um somou para a equipe. Definido por nós: a lista vai do maior para
  o menor, perda aparece com sinal de menos e o que a rival roubou fica separado, sem descontar de ninguém.
- **Jogo novo daqui para a frente**: ponto só entra por `somar` e se consulta por `saldo`; quem pode ser alvo sai de `contra`.

## 17. Mais de 2.000 perguntas da Bíblia e reforço em sete temas

Pedido pelo Rafa em 26/12/2026: "Coloca mais perguntas umas 2000" (Bíblia, além das 511 que já havia) e "Veja outros temas
com poucas perguntas e aumente também". No mesmo dia: "Verifique filmes e séries e equilibre os temas internos pra não ficar
muita pergunta de anime por exemplo". O banco foi de 18.055 para 22.348 perguntas, com 4.293 novas. Aprovado por ele em 26/12 às 13h40 (cartão).

| tema | quantidade |
|---|---|
| Bíblia | 511 para 2.593 |
| Mitologia | 146 para 411 |
| Novelas e TV brasileira | 164 para 441 |
| Carros e motos | 151 para 414 |
| Marcas e empresas | 136 para 371 |
| Livros e arte | 133 para 364 |
| Anos 80, 90 e 2000 | 145 para 374 |
| Festas e tradições | 128 para 346 |

Rodadas seguidas do mesmo jogo, com 6 pessoas na mesma TV, antes de alguma pergunta voltar: Três Pistas 152 para 197,
Balão-Bomba 85 para 96, Pensou Igual 83 para 89, Emojinário 101 para 120, Rabisco 105 para 123, Antes ou Depois 31 para 36.

- Decidido por ele (cartão de 26/12): com todos os temas ligados, a Bíblia continua saindo em cerca de uma a cada 25. Para
  isso o sorteio passou a dividir por igual entre os assuntos (`sortearPorAssunto`, ver `docs/ESPECIFICACAO.md`, "Conteúdo").
- "Filmes, séries, desenhos e animes": cada pergunta ganhou o assunto certo. Eram 616 de desenho, 525 de anime, 411 de filme,
  366 de heróis e ficção e 179 de série. Entraram 284 de série e 157 de filme (463 e 568), mais 32 Emojinários de anime
  e 20 de herói, e 214 que eram de outros temas (novelas, livros, jogos) foram para o tema certo.
- Decidido por ele em 26/12, por escrito (vale sobre o cartão, em que tinha marcado "Metade dos outros"): "Na verdade é pra
  sair igual, o que não quero é que fique muitas perguntas de um tipo só". Os assuntos se revezam: em cada 10 perguntas do
  tema saem 2 de filme, 2 de série, 2 de desenho, 2 de herói e 2 de anime. Antes, o anime era quase uma em cada quatro.
- Definido por nós, avisado ao Rafa: em Esportes, fitness fica com um terço (sem isso, seria metade do tema).
- Definido por nós, avisado ao Rafa: a quantidade nos sete temas (cerca de 200 ou mais em cada um).
- Cada pergunta da Bíblia foi conferida com a passagem em três traduções. Na múltipla escolha, a passagem aparece na tela
  depois da resposta ("Está em Gênesis 24.").
- Voz: "1 Samuel" se fala "Primeiro Samuel", "1 Coríntios" se fala "Primeira Coríntios" e "João 3:16" se fala "João 3, 16"
  (`textoFalado` em `core/leitura.js`, vale para a gravação e para a voz do sistema). Na tela, continua como se escreve.
- Fontes e programas de montagem ficam na pasta do projeto (`mais-perguntas-3`). Depois de gravar a voz, a ordem não muda.
