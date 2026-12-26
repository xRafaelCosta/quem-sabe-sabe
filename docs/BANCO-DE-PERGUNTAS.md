# Banco de perguntas — formato e regras

Arquivos em `site/dados/perguntas/<tipo>-<categoria>.json`, cada um um **array JSON** de
perguntas do mesmo tipo e categoria (ex.: `multipla-brasil.json`). Tipos, categorias e
limites de tamanho: `site/js/core/conteudo.js`. Conferência:

    node ferramentas/validar-banco.mjs

## Campos comuns

| campo | regra |
|---|---|
| `id` | `<prefixo>-<categoria>-<nnn>` (prefixos: mc, vf, tp, or, es, lg, pi, bb, em, fm, cd, qp), único, sequencial por arquivo |
| `tipo` | o tipo do arquivo |
| `categoria` | a categoria do arquivo |
| `assunto` | só quando a pergunta não é do assunto do arquivo. Sem o campo, `cultura-pop` é filme, `infantil` é desenho e `nerd` é herói ou ficção. Valores: `filmes`, `series`, `desenhos`, `herois` ou outra categoria (ex.: novela em `cultura-pop` leva `"assunto":"novelas"`) |
| `dificuldade` | `facil`, `media` ou `dificil` |

## Tipos

**multipla** — `pergunta`, `alternativas` (exatamente 4, sem repetir), `correta` (0–3),
`curiosidade` (opcional, 1 frase que o apresentador pode falar depois da resposta).

```json
{"id":"mc-brasil-001","tipo":"multipla","categoria":"brasil","dificuldade":"facil",
 "pergunta":"Qual é a capital do Brasil?","alternativas":["Rio de Janeiro","Brasília","Salvador","São Paulo"],
 "correta":1,"curiosidade":"Brasília foi inaugurada em 1960."}
```

**vf** — `afirmacao`, `verdadeiro` (true/false), `explicacao` (1 frase curta, obrigatória
quando for falso: diz o certo).

**pistas** — `tema` (um de TEMAS_PISTAS), `pistas` (exatamente 3, da mais vaga para a mais
entregadora; cada uma 1 a 4 palavras), `resposta`, `aceitas` (variações que também valem:
sinônimos, nome curto, grafias comuns; sem repetir a `resposta`).

```json
{"id":"tp-comida-001","tipo":"pistas","categoria":"comida","dificuldade":"media","tema":"Comida",
 "pistas":["Minas Gerais","Queijo","Assado no forno"],"resposta":"Pão de queijo","aceitas":["pao de queijo"]}
```

**ordenar** — `enunciado` (diz o critério e o sentido, ex.: "Do mais antigo para o mais
recente"), `itens` (exatamente 4, **já na ordem certa**), `valores` (4 textos curtos que
justificam a ordem, mostrados na revelação, ex.: anos).

**estimativa** — `enunciado`, `resposta` (número), `unidade` (texto curto, ex.: "km",
"anos", "" se não houver). Só números consolidados que não mudam com o tempo.

**logica** — sequência, intruso do grupo, dedução, raciocínio com números, charada ou
pegadinha, em múltipla escolha: `enunciado`, `alternativas` (4), `correta` (0–3),
`explicacao` (1 frase). Nível de quem gosta de desafio: no máximo ~10% fácil; conta de
uma operação só ("12 + 89") não serve. As contas fáceis de cabeça já são geradas pelo jogo.

**pensou** (Pensou Igual) — `tema` (ex.: "Algo que se leva à praia") e `grupos`: de 4 a 12
grupos de respostas que contam como iguais, cada um com o texto mostrado primeiro e as
variações depois (`[["Protetor solar","protetor","filtro solar"],["Toalha"],...]`).
Variações só da **mesma** coisa; o jogo junta sozinho o que não estiver cadastrado.

**bomba** (Balão-Bomba) — `enunciado`, `resposta` (inteiro **exato** e indiscutível),
`min` e `max` (inteiros, a faixa mostrada "Entre MIN e MAX", largura de 20 a 300, a
resposta longe das pontas e em posições variadas), `unidade` ("" para anos). Ao contrário
da estimativa, aqui vale ano e número que se sabe de cor: quem não sabe chega lá pelo
"mais/menos". Uma em cada três perguntas do balão é conta ou charada gerada na hora.

```json
{"id":"bb-gerais-001","tipo":"bomba","categoria":"gerais","dificuldade":"media",
 "enunciado":"Quantas teclas tem um piano comum?","resposta":88,"min":50,"max":150,"unidade":"teclas"}
```

**emoji** (Emojinário) — `emojis` (de 2 a 6 emojis colados, sem letras, números nem
espaços), `dica` (um de TEMAS_EMOJI: o que a charada é, mostrado depois de alguns
segundos), `resposta` e `aceitas` (como nas pistas). Só emojis comuns e antigos, que
qualquer celular ou TV mostra: nada de bandeira, tom de pele ou emoji "colado" (família,
profissões com gênero). A voz não lê os emojis: lê a dica e, no fim, a resposta.
"Personagem" só quando a resposta é o nome de alguém; cena da Bíblia ("O batismo de Jesus") é "História bíblica".

```json
{"id":"em-cultura-pop-001","tipo":"emoji","categoria":"cultura-pop","dificuldade":"facil",
 "emojis":"🦁👑","dica":"Filme","resposta":"O Rei Leão","aceitas":["rei leao"]}
```

**maioria** (Fuja da Maioria) — `pergunta` de opinião, sem resposta certa, e `opcoes`
(de 2 a 4, curtas). Ganha quem fica na opção que menos gente escolheu, então as opções
precisam dividir a sala: nada em que quase todo mundo escolhe a mesma.

```json
{"id":"fm-gerais-001","tipo":"maioria","categoria":"gerais","dificuldade":"facil",
 "pergunta":"Férias de verdade são na praia ou na montanha?","opcoes":["Praia","Montanha"]}
```

**ditado** (Complete o Ditado) — `inicio` (o começo, como o apresentador lê),
`alternativas` (4 finais: o verdadeiro e 3 inventados, engraçados e do mesmo tamanho),
`correta` (0–3, distribuída por igual), `completo` (o ditado inteiro = início + final
certo) e `significado` (opcional, 1 frase). O jogo não embaralha as alternativas: a
revelação gravada diz a letra da certa ("é a B") na ordem do arquivo.

```json
{"id":"cd-portugues-001","tipo":"ditado","categoria":"portugues","dificuldade":"facil",
 "inicio":"Quem não tem cão","alternativas":["late sozinho","caça com gato","compra um peixe","dorme cedo"],
 "correta":1,"completo":"Quem não tem cão caça com gato","significado":"Quem não tem o ideal se vira com o que tem."}
```

**provavel** (Quem é Mais Provável?) — só `pergunta`, sempre começando com "Quem é mais
provável de " e terminando com "?". A turma vota em alguém da sala: só situações leves
e engraçadas, que ninguém se ofenda de ser o mais votado.

```json
{"id":"qp-gerais-001","tipo":"provavel","categoria":"gerais","dificuldade":"facil",
 "pergunta":"Quem é mais provável de esquecer o aniversário de alguém?"}
```

**lorota** (Lorota) — `palavra` rara mas real (até 24 caracteres), `definicao` verdadeira
(até 80, curta e com ponto final) e `falsas`: 2 definições inventadas, no mesmo estilo e
tamanho da verdadeira, plausíveis. As falsas só entram na votação quando a turma inventou
pouco. A palavra não pode ser conhecida demais (senão ninguém cai na mentira).

```json
{"id":"lo-portugues-001","tipo":"lorota","categoria":"portugues","dificuldade":"media",
 "palavra":"Bilboquê","definicao":"Brinquedo com uma bola presa a uma haste, que se tenta encaixar.",
 "falsas":["Pequena sineta de metal que se agita para chamar criados.","Boneca de pano que fica em pé mesmo quando é derrubada."]}
```

**local** (Onde Fica?) — `lugar` (até 40), `onde` (estado ou país, lido na revelação),
`mapa` (`brasil` ou `mundo`; a categoria `brasil` usa sempre o mapa do Brasil), `lat` e
`lon` em graus decimais, dentro do mapa. Lugares conhecidos e com um ponto só (cidade,
monumento, parque); nada que se espalhe por centenas de quilômetros.

```json
{"id":"of-brasil-001","tipo":"local","categoria":"brasil","dificuldade":"media",
 "lugar":"Diamantina","onde":"Minas Gerais","mapa":"brasil","lat":-18.24,"lon":-43.6}
```

**rabisco** (Rabisco) — `palavra` que dá para desenhar em um minuto (objeto, bicho,
comida, lugar, ação) e `aceitas` com outros nomes da mesma coisa. Fácil = um traço
resolve; difícil = precisa de cena.

```json
{"id":"rb-gerais-002","tipo":"rabisco","categoria":"gerais","dificuldade":"facil",
 "palavra":"Chapéu","aceitas":[]}
```

**cena** (Jogo da Memória) — `cena` (nome da imagem em `site/img/memoria/`), `pergunta`,
`alternativas` (4) e `correta` como na múltipla, e `marcas`: os retângulos (`[x, y, largura, altura]`,
em % da imagem) que recebem o anel na revelação. Cada imagem tem pelo menos 8 perguntas. **Não se escreve à
mão**: os desenhos (`cena-gerais.json`) saem de `ferramentas/gerar-cenas.mjs` junto com a imagem, para a resposta
sempre bater com o desenho; as fotos (`cena-brasil.json` e `cena-mundo.json`) saem de `ferramentas/cenas/fotos.json`
por `ferramentas/gerar-fotos-memoria.py` e levam também `foto`: `{autor, licenca}`, o crédito que aparece na tela.

```json
{"id":"me-gerais-001","tipo":"cena","categoria":"gerais","dificuldade":"facil","cena":"sala-1",
 "pergunta":"Qual era a cor do sofá?","alternativas":["Vermelho","Roxo","Azul","Verde"],
 "correta":1,"marcas":[[32.5,46.7,35,33.3]]}
```

## Regras de qualidade

1. **Fato certo e verificável.** Na dúvida, não escreva a pergunta.
2. **Atemporal.** Nada que mude com o tempo: cargo atual, campeão mais recente, recorde,
   "o maior/mais rico hoje", preços, população exata. Fatos datados ("em 2002...") valem.
3. **Uma única resposta certa**, sem pegadinha de interpretação. Alternativas erradas
   plausíveis, do mesmo tipo da certa, com tamanho parecido; nunca "todas as anteriores".
4. **Português do Brasil**, frases curtas, pensadas para serem **lidas em voz alta**:
   sem siglas obscuras, sem parênteses, sem fórmulas. Números por extenso só se curtos.
   Livro da Bíblia com número se escreve "1 Samuel": a voz já fala "Primeiro Samuel" (`textoFalado`).
   Não comece com "Segundo 2 Reis...": use "De acordo com 2 Reis...".
5. **Público adulto**, temas leves: nada de violência pesada, tragédias, política
   partidária, religião polêmica ou conteúdo sexual.
6. **Sem letra de música** (nem trecho para completar) e sem citações longas.
7. **Dificuldade**: fácil = quase todo adulto sabe; média = metade acerta; difícil =
   quem gosta do assunto acerta. Mistura alvo por arquivo: ~35% fácil, 40% média, 25% difícil.
8. **Sem repetição**: não repetir o mesmo fato em perguntas diferentes do arquivo nem a
   mesma resposta certa em pistas.
9. Respeitar os limites de tamanho de `LIMITES` em `conteudo.js`.
10. **V ou F sem negação** na afirmação ("X não é Y" confunde quem responde em 5 s).
    Metade verdadeiras, metade falsas; as falsas soam plausíveis.
11. **Estimativa é chute, não saber de cor**: grandezas que quase ninguém sabe exato e em
    que chegar perto já é bom (distâncias, alturas, durações, quantidades, recordes
    históricos fechados). **Nada de ano** (isso é múltipla ou ordenar), nada de número que
    se sabe de cor (estados do Brasil, dias do ano) e resposta sempre **maior que 20**.
12. **Pistas — `aceitas`** só com outras formas de dizer a **mesma** resposta (sinônimo,
    apelido, sem acento, plural). Nunca uma coisa vizinha (padeiro ≠ padaria).

## Metas por arquivo (banco completo; cresceu em 14/12 e duas vezes em 24/12/2026)

| tipo | por arquivo |
|---|---|
| multipla | de 254 a 347 nas categorias grandes; animais, folclore e historia 229; temas de 24/12 na linha própria |
| vf | de 128 a 195 em cada categoria antiga |
| pistas | cultura-pop 70, ciencia 50, comida 50, brasil 50, musica 50, mundo 45, esportes 45, tecnologia 40, curiosidades 40, gerais 40, as outras antigas 30 |
| ordenar | brasil 51, mundo 44, ciencia 40, cultura-pop 31, musica 31, esportes 30, historia 30, infantil 30, tecnologia 28, jogos 25, nerd 24, comida 22, gerais 21, curiosidades 19, animais 18, corpo 16, as outras antigas 15 (as que têm ano ou data em ordem alimentam o Antes ou Depois) |
| estimativa | brasil 50, ciencia 48, mundo 48, gerais 41, curiosidades 39, comida 33, esportes 29, tecnologia 29, cultura-pop 23, animais 19, corpo 13, historia 12, as outras antigas 10 (folclore tem só 3: o tema quase não tem número estável que valha chute) |
| temas de 24/12/2026 | novelas, carros, marcas, nostalgia, artes, mitologia e festas: multipla 62 a 83, vf 35 a 45, pistas 12 a 23, ordenar 3 a 8, emoji até 6 |
| logica | gerais 345 |
| pensou | gerais 413 |
| bomba | gerais 527 |
| emoji | cultura-pop 171, portugues 93, comida 53, mundo 49, jogos 45, musica 43, biblia 23, temas novos 23 |
| maioria | gerais 458 |
| ditado | portugues 356 |
| provavel | gerais 460 |
| lorota | portugues 357 |
| local | brasil 248 (todos os estados), mundo 244 |
| cena | gerais 770 (60 desenhos), brasil 58 e mundo 128 (23 fotos) |
| rabisco | gerais 284, ciencia 120, comida 91, esportes 53, tecnologia 32, musica 27, biblia 20 (até 16 letras) |
| Quem Escreveu? (`dados/quemescreveu.js`) | 320 |
| Impostor (`dados/impostor.js`) | 605 palavras em 36 temas (até 20 letras, sem repetir palavra) |

Nos temas de 24/12 há pouco conteúdo ainda para uma noite inteira de um tema só: o sorteio completa com outros temas
quando faltar (Emojinário, Antes ou Depois e Raciocínio, principalmente). Em **marcas** e **carros**, nada de opinião nem
de "o melhor"; em **mitologia**, só as versões mais conhecidas; em **novelas**, papel e ator consagrados.

Em **Desenhos e infância** a mistura é mais fácil (~50% fácil), porque criança joga junto.
No **Corpo humano**, nada de conselho de saúde, remédio ou doença grave.

Na **Bíblia**, só o que o texto diz: nada de doutrina, nada que divida católicos e
evangélicos (total de livros, livros que só uma tradição aceita). No **Fitness**, nada de
conselho de saúde ou dieta, nem fato discutido pela ciência.

Cuidado redobrado em **cultura pop, música e esportes**: só fatos consagrados e datados
(ex.: "Quem venceu a Copa de 2002?"), nunca "atual", "último" ou "mais recente".
