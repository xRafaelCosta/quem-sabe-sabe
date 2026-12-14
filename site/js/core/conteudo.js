// Catálogo do conteúdo: tipos de pergunta, categorias e limites de texto.
// Módulo puro (sem DOM): usado pelo jogo no navegador e pelos scripts/testes no Node.

/** Tipos de pergunta guardados no banco (arquivos em site/dados/perguntas/). */
export const TIPOS_BANCO = [
  'multipla', 'vf', 'pistas', 'ordenar', 'estimativa', 'logica', 'pensou', 'bomba',
  'emoji', 'maioria', 'ditado', 'provavel', 'lorota', 'local', 'rabisco', 'foto',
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
};

export const CATEGORIAS = {
  'gerais': 'Conhecimentos gerais',
  'brasil': 'Brasil',
  'mundo': 'Mundo',
  'cultura-pop': 'Cultura pop e TV',
  'musica': 'Música',
  'esportes': 'Esportes',
  'comida': 'Comida e dia a dia',
  'ciencia': 'Ciência e natureza',
  'tecnologia': 'Tecnologia',
  'portugues': 'Língua portuguesa',
  'curiosidades': 'Curiosidades',
  'nerd': 'Mundo nerd',
  'jogos': 'Videogames e jogos',
  'biblia': 'Bíblia',
  'fitness': 'Fitness',
  'infantil': 'Desenhos e infância',
  'historia': 'História',
  'animais': 'Animais',
  'folclore': 'Folclore e festas',
  'corpo': 'Corpo humano',
};

export const DIFICULDADES = ['facil', 'media', 'dificil'];

/** Temas da rodada Três pistas (mostrados na TV antes da 1ª pista). */
export const TEMAS_PISTAS = [
  'Pessoa', 'Personagem', 'Lugar', 'Animal', 'Comida', 'Objeto',
  'Filme ou série', 'Música ou banda', 'Esporte', 'Profissão', 'Marca', 'Coisa', 'Jogo',
];

/** Emojinário: o que a charada é (aparece como dica depois de alguns segundos). */
export const TEMAS_EMOJI = [
  'Filme', 'Série', 'Desenho', 'Novela', 'Música', 'Ditado', 'Expressão',
  'Lugar', 'Personagem', 'Jogo', 'Livro', 'Comida',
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
  emoji: 'em', maioria: 'fm', ditado: 'cd', provavel: 'qp', lorota: 'lo', local: 'of', rabisco: 'rb', foto: 'fo',
};
