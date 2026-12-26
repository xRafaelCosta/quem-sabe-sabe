// Catálogo do conteúdo: tipos de pergunta, categorias e limites de texto.
// Módulo puro (sem DOM): usado pelo jogo no navegador e pelos scripts/testes no Node.

/** Tipos de pergunta guardados no banco (arquivos em site/dados/perguntas/). */
export const TIPOS_BANCO = [
  'multipla', 'vf', 'pistas', 'ordenar', 'estimativa', 'logica', 'pensou', 'bomba',
  'emoji', 'maioria', 'ditado', 'provavel', 'lorota', 'local', 'rabisco', 'foto', 'cena',
];

/** Onde Fica Isso?: o que a foto mostra (para equilibrar o sorteio e conferir o banco). */
export const ESTILOS_FOTO = ['rua', 'paisagem', 'monumento', 'comida'];

/** Tipos gerados pelo código na hora (não ficam no banco). */
export const TIPOS_GERADOS = ['memoria', 'conta'];

/** Tipos de rodada que o diretor escolhe na configuração. */
export const RODADAS = {
  multipla: { nome: 'Múltipla escolha', tipos: ['multipla'] },
  pistas: { nome: 'Três pistas', tipos: ['pistas'] },
  raciocinio: { nome: 'Raciocínio', tipos: ['ordenar', 'memoria', 'conta', 'estimativa', 'logica'] },
  vf: { nome: 'Verdadeiro ou Falso', tipos: ['vf'] },
  pensou: { nome: 'Pensou Igual', tipos: ['pensou'] },
  aposta: { nome: 'Aposta', tipos: ['multipla'] },
  berlinda: { nome: 'Na Berlinda', tipos: ['multipla'] },
  bomba: { nome: 'Balão-Bomba', tipos: ['bomba'] },
  campainha: { nome: 'Mão na Campainha', tipos: ['multipla'] },
  antesdepois: { nome: 'Antes ou Depois', tipos: ['antesdepois'] },
  ultimo: { nome: 'Último de Pé', tipos: ['multipla'] },
  ladrao: { nome: 'Ladrão de Pontos', tipos: ['multipla'] },
  emoji: { nome: 'Emojinário', tipos: ['emoji'] },
  fuja: { nome: 'Fuja da Maioria', tipos: ['maioria'] },
  ditado: { nome: 'Complete o Ditado', tipos: ['ditado'] },
  provavel: { nome: 'Quem é Mais Provável?', tipos: ['provavel'] },
  lorota: { nome: 'Lorota', tipos: ['lorota'] },
  ondefica: { nome: 'Onde Fica?', tipos: ['local'] },
  rabisco: { nome: 'Rabisco', tipos: ['rabisco'] },
  // Onde Fica Isso?: o Onde Fica? com uma foto do lugar no lugar do nome
  fotos: { nome: 'Onde Fica Isso?', tipos: ['foto'] },
  // Vem pro X1: do líder ao último, cada um chama alguém para um duelo de melhor de 3
  x1: { nome: 'Vem pro X1', tipos: ['multipla'] },
  // Code BOOM: cada um esconde um código de 2 dígitos; descubra o dos outros (sem perguntas)
  codeboom: { nome: 'Code BOOM', tipos: [] },
  // Genius: todos repetem ao mesmo tempo a sequência de cores que a TV acende (sem perguntas)
  genius: { nome: 'Genius', tipos: [] },
  // Jogo do Impostor: todos têm a mesma palavra secreta, menos um (que só sabe o tema); sem perguntas
  impostor: { nome: 'Jogo do Impostor', tipos: [] },
  // Quem Escreveu?: todos respondem uma pergunta pessoal escondido; a turma adivinha quem escreveu cada resposta
  quemescreveu: { nome: 'Quem Escreveu?', tipos: [] },
  // Cassino: pote com duas rodadas de apostas (o tema, depois a pergunta sem as alternativas); usa a múltipla escolha
  cassino: { nome: 'Cassino', tipos: ['multipla'] },
  // Time contra Time: dois times sorteados; o de maior aproveitamento leva o bônus para todos os seus
  times: { nome: 'Time contra Time', tipos: ['multipla'] },
  // Presente de Grego: bomba ou pontos? A 1ª pessoa vê e passa, a 2ª fica ou passa, a 3ª fica (sem perguntas)
  presente: { nome: 'Presente de Grego', tipos: [] },
  // Jogo da Memória: uma imagem por alguns segundos e, depois que ela some, uma pergunta sobre ela
  jogodamemoria: { nome: 'Jogo da Memória', tipos: ['cena'] },
};

/**
 * Temas que o diretor escolhe e que aparecem na tela. Cada um junta categorias parecidas
 * do banco (o arquivo de cada pergunta continua com a categoria original).
 */
export const TEMAS = {
  'gerais': 'Conhecimentos gerais',
  'mundo': 'Brasil, mundo e história',
  'telas': 'Filmes, séries, desenhos e animes',
  'novelas': 'Novelas e TV brasileira',
  'musica': 'Música',
  'jogos': 'Videogames e jogos de mesa',
  'esportes': 'Esportes',
  'comida': 'Comida e bebida',
  'festas': 'Festas e tradições',
  'ciencia': 'Ciência e tecnologia',
  'natureza': 'Animais e natureza',
  'carros': 'Carros e motos',
  'marcas': 'Marcas e empresas',
  'nostalgia': 'Anos 80, 90 e 2000',
  'artes': 'Livros e arte',
  'mitologia': 'Mitologia',
  'portugues': 'Língua portuguesa',
  'biblia': 'Bíblia',
};

/** Categoria do banco → tema. */
export const TEMA_DA_CATEGORIA = {
  'gerais': 'gerais',
  'curiosidades': 'gerais',
  'brasil': 'mundo',
  'folclore': 'mundo',
  'mundo': 'mundo',
  'historia': 'mundo',
  'cultura-pop': 'telas',
  'infantil': 'telas',
  'nerd': 'telas',
  'anime': 'telas',
  'musica': 'musica',
  'jogos': 'jogos',
  'esportes': 'esportes',
  'fitness': 'esportes',
  'comida': 'comida',
  'ciencia': 'ciencia',
  'tecnologia': 'ciencia',
  'corpo': 'ciencia',
  'animais': 'natureza',
  'portugues': 'portugues',
  'biblia': 'biblia',
  'novelas': 'novelas',
  'carros': 'carros',
  'marcas': 'marcas',
  'nostalgia': 'nostalgia',
  'artes': 'artes',
  'mitologia': 'mitologia',
  'festas': 'festas',
};

/**
 * Assuntos de "Filmes, séries, desenhos e animes". As categorias antigas misturavam tudo, então
 * a pergunta que foge do padrão da categoria dela diz o assunto certo no campo `assunto`
 * (que também pode ser qualquer outra categoria: os Beatles de cultura-pop são "musica").
 */
const TEMA_DO_ASSUNTO = { filmes: 'telas', series: 'telas', desenhos: 'telas', herois: 'telas' };
const ASSUNTO_DA_CATEGORIA = { 'cultura-pop': 'filmes', infantil: 'desenhos', nerd: 'herois' };

/** Assuntos muito específicos: saem na metade das vezes dos outros. */
export const PESO_DO_ASSUNTO = { anime: 0.5, folclore: 0.5, fitness: 0.5, corpo: 0.5 };

export const temaDe = (categoria) => TEMA_DO_ASSUNTO[categoria] ?? TEMA_DA_CATEGORIA[categoria] ?? categoria;
export const assuntoDe = (q) => q.assunto ?? ASSUNTO_DA_CATEGORIA[q.categoria] ?? q.categoria;
export const ehAssunto = (a) => a in TEMA_DO_ASSUNTO || a in TEMA_DA_CATEGORIA;

/** Tema da pergunta (a chave de TEMAS) e o nome que aparece na tela. */
export const temaDaPergunta = (q) => temaDe(assuntoDe(q));
export const nomeDoTema = (q) => TEMAS[temaDaPergunta(q)] ?? null;

/** Categorias válidas no banco, com o nome do tema que aparece na tela. */
export const CATEGORIAS = Object.fromEntries(Object.entries(TEMA_DA_CATEGORIA).map(([c, t]) => [c, TEMAS[t]]));

export const DIFICULDADES = ['facil', 'media', 'dificil'];

/** Temas da rodada Três pistas (mostrados na TV antes da 1ª pista). */
export const TEMAS_PISTAS = [
  'Pessoa', 'Personagem', 'Lugar', 'Animal', 'Comida', 'Objeto',
  'Filme ou série', 'Música ou banda', 'Esporte', 'Profissão', 'Marca', 'Coisa', 'Jogo',
];

/** Emojinário: o que a charada é (aparece como dica depois de alguns segundos). */
export const FEMININOS_EMOJI = new Set(['Série', 'Novela', 'Música', 'Expressão', 'Comida', 'História bíblica']);
export const TEMAS_EMOJI = [
  'Filme', 'Série', 'Desenho', 'Novela', 'Música', 'Ditado', 'Expressão',
  'Lugar', 'Personagem', 'Jogo', 'Livro', 'Comida', 'História bíblica',
];

/** Quem é Mais Provável?: toda pergunta começa assim. */
export const INICIO_PROVAVEL = 'Quem é mais provável de ';

/** Limites de tamanho para caber na TV e não cansar a voz. */
export const LIMITES = {
  pergunta: 140,
  alternativa: 42,
  afirmacao: 130,
  pista: 32,
  resposta: 40,
  enunciado: 150,
  item: 32,
  explicacao: 200,
  temaPensou: 70,
  variante: 30,
  emojis: 24,
  inicioDitado: 100,
  palavra: 24,
  definicao: 80,
  lugar: 40,
};

/**
 * Onde Fica?: área de cada mapa (graus). O mapa é desenhado em projeção equirretangular
 * (x = longitude, y = latitude, com a largura corrigida pelo cosseno da latitude do meio).
 */
export const MAPAS = {
  brasil: { oeste: -74.3, leste: -32.2, norte: 5.6, sul: -34.0 },
  mundo: { oeste: -180, leste: 180, norte: 84, sul: -58 },
};

/** Prefixo do id por tipo: id = `${prefixo}-${categoria}-${nnn}`. */
export const PREFIXO_ID = {
  multipla: 'mc', vf: 'vf', pistas: 'tp', ordenar: 'or', estimativa: 'es', logica: 'lg', pensou: 'pi', bomba: 'bb',
  emoji: 'em', maioria: 'fm', ditado: 'cd', provavel: 'qp', lorota: 'lo', local: 'of', rabisco: 'rb', foto: 'fo', cena: 'me',
};
