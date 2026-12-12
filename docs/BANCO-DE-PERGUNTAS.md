# Banco de perguntas — formato e regras

Arquivos em `site/dados/perguntas/<tipo>-<categoria>.json`, cada um um **array JSON** de
perguntas do mesmo tipo e categoria (ex.: `multipla-brasil.json`). Tipos, categorias e
limites de tamanho: `site/js/core/conteudo.js`. Conferência:

    node ferramentas/validar-banco.mjs

## Campos comuns

| campo | regra |
|---|---|
| `id` | `<prefixo>-<categoria>-<nnn>` (prefixos: mc, vf, tp, or, es, lg, pi, bb), único, sequencial por arquivo |
| `tipo` | o tipo do arquivo |
| `categoria` | a categoria do arquivo |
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

## Regras de qualidade

1. **Fato certo e verificável.** Na dúvida, não escreva a pergunta.
2. **Atemporal.** Nada que mude com o tempo: cargo atual, campeão mais recente, recorde,
   "o maior/mais rico hoje", preços, população exata. Fatos datados ("em 2002...") valem.
3. **Uma única resposta certa**, sem pegadinha de interpretação. Alternativas erradas
   plausíveis, do mesmo tipo da certa, com tamanho parecido; nunca "todas as anteriores".
4. **Português do Brasil**, frases curtas, pensadas para serem **lidas em voz alta**:
   sem siglas obscuras, sem parênteses, sem fórmulas. Números por extenso só se curtos.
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

## Metas por arquivo (banco completo, ~2.850)

| tipo | por arquivo |
|---|---|
| multipla | 125 em cada uma das 11 categorias |
| vf | 60 em cada uma das 11 categorias |
| pistas | comida 50, ciencia 50, mundo 45, cultura-pop 55, brasil 40, esportes 30, musica 30, tecnologia 20, curiosidades 20, gerais 10 |
| ordenar | mundo 30, brasil 30, ciencia 30, cultura-pop 15, esportes 15, tecnologia 15, curiosidades 15 |
| estimativa | brasil 25, mundo 30, ciencia 35, curiosidades 30, esportes 15, comida 15 |
| logica | gerais 300, portugues 35, curiosidades 35 |
| temas novos (dez/2026) | nerd, jogos, biblia e fitness: multipla 100, vf 50, pistas 30, ordenar 15, estimativa 10 cada |
| pensou | gerais 150 |
| bomba | gerais 150 |

Na **Bíblia**, só o que o texto diz: nada de doutrina, nada que divida católicos e
evangélicos (total de livros, livros que só uma tradição aceita). No **Fitness**, nada de
conselho de saúde ou dieta, nem fato discutido pela ciência.

Cuidado redobrado em **cultura pop, música e esportes**: só fatos consagrados e datados
(ex.: "Quem venceu a Copa de 2002?"), nunca "atual", "último" ou "mais recente".
