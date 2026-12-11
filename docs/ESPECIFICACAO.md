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
- Ponto = acerto + **velocidade**. O cronômetro começa **depois que o apresentador termina
  de ler**.
- **Ranking animado** depois de cada pergunta; **pódio** dos 3 primeiros no fim.
- Celular mostra o próprio personagem, pontos e posição depois de cada pergunta.

## 3. Estrutura da partida

- **Rodada = bloco de perguntas de um tipo**, com abertura do apresentador e placar no fim.
- Configuração no celular do diretor:
  - **Pacotes**: Rápida (~10 min), Normal (~20 min, ~30 perguntas), Longa (~40 min).
  - **Personalizar**: número de rodadas, tipos e ordem, perguntas por rodada, tempo por
    pergunta, categorias.
- **Dificuldade misturada** (fácil, média e difícil sorteadas); **todas valem igual**.
- Pergunta **não se repete** entre partidas até esgotar o banco (histórico guardado no
  navegador da TV).

## 4. Tipos de rodada

| Rodada | Mecânica |
|---|---|
| **Múltipla escolha** | 4 alternativas; todos respondem ao mesmo tempo. |
| **Três pistas** | O apresentador revela uma palavra-pista por vez (até 3). Cada um **digita** o palpite quando quiser, **uma chance só**; acertar com menos pistas vale mais. Aceita erro de acento/digitação e sinônimos cadastrados. |
| **Raciocínio** | Desafios variados: **ordenar** 4 itens tocando na sequência; **memória** (a TV mostra algo por alguns segundos, some, vem a pergunta); **conta rápida** ou **estimativa** digitando o número (na estimativa, mais perto ganha mais); **lógica e sequência** (próximo da sequência, intruso, charada). |
| **Verdadeiro ou falso** | Relâmpago: afirmações em sequência, **5 s** cada, todos respondem; acertos seguidos **multiplicam** os pontos. |

## 5. Pontuação

- Acerto vale pontos, com bônus por velocidade (até 1000 por pergunta).
- **Erro não tira ponto.**
- **Bônus por sequência** de acertos em todas as rodadas (no V ou F é o multiplicador).
- **Última rodada vale o dobro.**
- **Desempate súbito**: empate no 1º lugar no fim → uma pergunta de estimativa; quem chegar
  mais perto vence.

## 6. Conteúdo

- **Banco pronto** com ~**3.000 perguntas**, público **adulto**, pt-BR, conferidas
  (conferência cruzada das respostas). Cresce em lotes quando o Rafael pedir.
- Temas **variados**: conhecimentos gerais e Brasil, cultura pop e TV, esportes, comida e
  dia a dia, e outros (música, geografia, natureza, tecnologia, ciência...).
- Cada pergunta tem tipo, categoria, dificuldade, resposta e, quando cabe, sinônimos.

## 7. Apresentador — Zé Holofote

- Showman cartoon de terno brilhante, vaidoso, apaixonado pelos próprios holofotes.
- Tom **zoeiro leve**: zoa erro, último lugar, sequência de erros e chute; **sem palavrão
  nem ofensa**.
- **Voz lendo tudo**: perguntas, alternativas, pistas e comentários. Áudio **gerado antes**
  (arquivo por fala), para soar igual em qualquer TV.
- **Voz escolhida (10/12/2026): Gemini TTS, voz pronta "Sadachbia"**, com a instrução de
  estilo de apresentador de auditório brasileiro (texto em `ferramentas/voz-estilo.txt`).
  Gerada na cota grátis, em lotes de várias falas por pedido, ao longo de vários dias se
  preciso. Enquanto não houver áudio, o jogo mostra a fala em balão e segue no tempo de
  leitura.
- **Não fala o nome dos jogadores**: diz "olha quem errou de novo..." e a TV mostra o nome.

## 8. Personagens

- Uns **20**, mistura de pessoas, bichos e objetos com cara (ex.: vovó roqueira, capivara,
  pão de queijo). **Só visuais**: cor própria, animação de acerto/erro, bordão.
- Cada jogador digita o nome e escolhe um personagem livre.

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
