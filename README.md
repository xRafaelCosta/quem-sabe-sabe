# Quem Sabe, Sabe!

Jogo de perguntas de auditório para jogar na TV, com o celular de cada jogador como
controle (QR code). Roda no navegador: Firestick, smart TV ou notebook ligado na TV.

**Jogar:** https://xrafaelcosta.github.io/quem-sabe-sabe/

## Como jogar

1. Na TV, abra o endereço e aperte **Abrir o jogo nesta TV**.
2. Cada jogador lê o QR code com o celular (ou digita o código de 4 letras), põe o nome e
   escolhe um personagem. O primeiro celular a entrar é o **diretor**: escolhe o pacote de
   rodadas e começa a partida.
3. A pergunta aparece na TV; cada um responde no seu celular. Até 16 jogadores.

Quadros: Múltipla Escolha, Três Pistas, Raciocínio (ordenar, memória, conta, estimativa,
lógica) e V ou F Relâmpago. A última rodada vale dobro; empate no topo vai para o
Desempate por estimativa.

## Endereços úteis

- `?leve=1` — modo leve para TV fraca: tira o movimento contínuo do cenário e dos
  personagens, mantém vinhetas, câmera e revelações.
- `teste.html` — teste de conexão TV ↔ celular, som e voz, para conferir um aparelho novo.

## Para quem mexe no projeto

Site estático, sem build: `site/` é publicado pelo GitHub Pages a cada push na `main`.

    node --test testes/partida.test.js testes/*.test.js   # testes do motor
    node ferramentas/validar-banco.mjs                     # confere o banco de perguntas
    node ferramentas/indexar-banco.mjs                     # refaz site/dados/indice.json
    node ferramentas/gerar-voz.mjs --contar                # voz do apresentador (Gemini TTS)

- Especificação: [docs/ESPECIFICACAO.md](docs/ESPECIFICACAO.md)
- Formato do banco: [docs/BANCO-DE-PERGUNTAS.md](docs/BANCO-DE-PERGUNTAS.md)
- Voz: `ferramentas/gerar-voz.mjs` lê a chave da variável `GEMINI_API_KEY` (nunca no
  repositório), gera os MP3 em `site/audio/` e atualiza `site/audio/manifesto.json`. Sem
  áudio, o apresentador fala só pelo balão.

Bibliotecas de terceiros em `site/vendor/`: Preact + htm (MIT), PeerJS (MIT) e
qrcode-generator de Kazuhiko Arase (MIT).
