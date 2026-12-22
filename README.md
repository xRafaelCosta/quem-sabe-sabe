# Quem Sabe, Sabe!

Jogo de perguntas de auditório para jogar na TV, com o celular de cada jogador como
controle (QR code). Roda no navegador: Firestick, smart TV ou notebook ligado na TV.

**Jogar:** https://xrafaelcosta.github.io/quem-sabe-sabe/

## Como jogar

1. Na TV, abra o endereço e aperte **Abrir o jogo nesta TV**.
2. Cada jogador lê o QR code com o celular (ou digita o código de 4 letras), põe o nome e
   escolhe um personagem ou monta o seu. O primeiro celular a entrar é o **diretor**: escolhe o pacote de
   rodadas e começa a partida.
3. A pergunta aparece na TV; cada um responde no seu celular. Até 16 jogadores.

Quadros: Múltipla Escolha, Três Pistas (duelo de dois), Raciocínio (ordenar, memória,
conta, estimativa, lógica), Verdadeiro ou Falso, Pensou Igual, Aposta, Na Berlinda,
Balão-Bomba, Mão na Campainha, Antes ou Depois, Último de Pé, Ladrão de Pontos, Emojinário,
Fuja da Maioria, Complete o Ditado, Quem é Mais Provável?, Lorota, Onde Fica? e Rabisco.
A última rodada vale dobro e tem placar secreto (os pontos só aparecem no pódio); empate no
topo vai para o Desempate por estimativa.

## Na TV (Fire TV, smart TV)

- **Testar o som**, na tela inicial, toca um efeito e uma fala gravada do apresentador:
  mostra se os efeitos e a narração gravada estão funcionando. A narração é gravada em
  arquivo, então funciona até no Fire TV, cujo navegador não tem leitor de voz.
- Se a TV segurar o som, o lobby avisa; qualquer tecla do controle destrava.
- O jogo tenta manter a tela acordada: Wake Lock e um vídeo mudo do tamanho da tela, por trás
  do palco, conferidos a cada 10 s. Para ver se está valendo, abra a TV com `?diag=1`. Se a
  proteção de tela ainda aparecer, desligue no aparelho. No Fire TV: Configurações › Tela e sons ›
  Protetor de tela › tempo para iniciar: Nunca (o nome muda um pouco conforme a versão).
- Para não digitar o endereço toda vez, salve nos favoritos do navegador da TV.

## Endereços úteis

- `?leve=1` — modo leve para TV fraca: tira o movimento contínuo do cenário e dos
  personagens, mantém vinhetas, câmera e revelações.
- `?diag=1` — mostra num canto da TV se a trava de tela e o vídeo anti-descanso estão valendo.
- `teste.html` — teste de conexão TV ↔ celular, som e voz, para conferir um aparelho novo.

## Para quem mexe no projeto

Site estático, sem build: `site/` é publicado pelo GitHub Pages a cada push na `main`.

    node --test testes/partida.test.js testes/*.test.js   # testes do motor
    node ferramentas/validar-banco.mjs                     # confere o banco de perguntas
    node ferramentas/indexar-banco.mjs                     # refaz site/dados/indice.json
    python ferramentas/gerar-voz-edge.py --contar          # voz do apresentador (Microsoft, grátis)

- Especificação: [docs/ESPECIFICACAO.md](docs/ESPECIFICACAO.md)
- Formato do banco: [docs/BANCO-DE-PERGUNTAS.md](docs/BANCO-DE-PERGUNTAS.md)
- Voz: `ferramentas/gerar-voz-edge.py` (precisa de `pip install edge-tts` e ffmpeg) grava
  o que falta em `site/audio/` e atualiza `site/audio/manifesto.json`; rodar de novo depois
  de mudar falas ou o banco grava só o que é novo. `ferramentas/gerar-voz.mjs` é a
  alternativa no Gemini TTS (chave em `GEMINI_API_KEY`, nunca no repositório).

Bibliotecas de terceiros em `site/vendor/`: Preact + htm (MIT), PeerJS (MIT) e
qrcode-generator de Kazuhiko Arase (MIT).

Mapas do Onde Fica? (`site/js/comum/mapas.js`, gerado por `ferramentas/gerar-mapas.mjs`):
malha das UFs do IBGE e países do Natural Earth (domínio público).
