// Banco do Jogo do Impostor: cada tema tem palavras que toda família conhece.
// Quem NÃO é o impostor recebe a palavra; o impostor recebe só o tema (o nome do grupo).
// Nada adulto; filmes e desenhos com o nome da dublagem brasileira.
// Para acrescentar: ponha a palavra na lista do tema (ou crie um tema novo) e rode `npm test`.

export const BANCO_IMPOSTOR = {
  'Fruta': ['Banana', 'Morango', 'Melancia', 'Abacaxi', 'Manga', 'Uva', 'Laranja', 'Maçã', 'Limão', 'Coco', 'Mamão', 'Abacate', 'Goiaba'],
  'Comida': ['Pizza', 'Hambúrguer', 'Feijoada', 'Pastel', 'Coxinha', 'Lasanha', 'Pipoca', 'Pão de queijo', 'Tapioca', 'Macarrão', 'Churrasco', 'Panqueca', 'Omelete', 'Cuscuz'],
  'Doce ou sobremesa': ['Brigadeiro', 'Sorvete', 'Chocolate', 'Pirulito', 'Pudim', 'Bolo', 'Algodão-doce', 'Paçoca', 'Cocada', 'Beijinho', 'Goiabada'],
  'Bebida': ['Guaraná', 'Suco de laranja', 'Café', 'Vitamina', 'Leite', 'Água de coco', 'Limonada', 'Chá'],
  'Animal': ['Cachorro', 'Gato', 'Elefante', 'Girafa', 'Leão', 'Macaco', 'Cavalo', 'Pinguim', 'Coruja', 'Tartaruga', 'Jacaré', 'Golfinho', 'Coelho', 'Tubarão', 'Papagaio', 'Canguru', 'Zebra'],
  'Inseto ou bichinho pequeno': ['Formiga', 'Abelha', 'Joaninha', 'Aranha', 'Minhoca', 'Borboleta', 'Mosquito', 'Grilo'],
  'Profissão': ['Médico', 'Professor', 'Bombeiro', 'Padeiro', 'Cozinheiro', 'Piloto', 'Cantor', 'Jardineiro', 'Motorista', 'Dentista', 'Cabeleireiro', 'Astronauta', 'Carteiro', 'Pedreiro'],
  'Lugar': ['Praia', 'Escola', 'Hospital', 'Mercado', 'Cinema', 'Aeroporto', 'Biblioteca', 'Zoológico', 'Parque', 'Igreja', 'Padaria', 'Circo', 'Fazenda', 'Rodoviária'],
  'Objeto da casa': ['Geladeira', 'Sofá', 'Travesseiro', 'Chuveiro', 'Espelho', 'Escova de dentes', 'Cadeira', 'Ventilador', 'Televisão', 'Vassoura', 'Tapete', 'Guarda-chuva', 'Abajur', 'Cortina'],
  'Utensílio de cozinha': ['Colher', 'Garfo', 'Faca', 'Prato', 'Copo', 'Liquidificador', 'Fogão', 'Micro-ondas', 'Panela', 'Peneira', 'Chaleira'],
  'Brinquedo ou jogo': ['Bola', 'Boneca', 'Pipa', 'Quebra-cabeça', 'Bicicleta', 'Carrinho', 'Ioiô', 'Dominó', 'Baralho', 'Bambolê', 'Pula-corda', 'Pega-pega'],
  'Esporte': ['Futebol', 'Vôlei', 'Natação', 'Basquete', 'Surfe', 'Judô', 'Skate', 'Ginástica', 'Tênis', 'Corrida'],
  'Meio de transporte': ['Ônibus', 'Avião', 'Barco', 'Trem', 'Helicóptero', 'Moto', 'Metrô', 'Foguete', 'Caminhão', 'Balsa'],
  'Filme ou desenho': ['Frozen', 'Rei Leão', 'Toy Story', 'Procurando Nemo', 'Shrek', 'Os Incríveis', 'Moana', 'Divertida Mente', 'Carros', 'Aladdin', 'Pequena Sereia', 'Cinderela', 'Branca de Neve', 'Bob Esponja', 'Peppa Pig', 'Patrulha Canina', 'Madagascar', 'Kung Fu Panda', 'Enrolados', 'Monstros S.A.', 'Ratatouille', 'Zootopia', 'Encanto', 'Pinóquio', 'Dumbo', 'Peter Pan', 'Harry Potter', 'Os Vingadores'],
  'Personagem': ['Mickey Mouse', 'Homem-Aranha', 'Batman', 'Pikachu', 'Mario', 'Sonic', 'Super-Homem', 'Mônica', 'Cebolinha', 'Cascão', 'Scooby-Doo', 'Pateta', 'Pato Donald', 'Chapeuzinho Vermelho', 'Capitão América'],
  'Fenômeno ou lugar da natureza': ['Vulcão', 'Arco-íris', 'Cachoeira', 'Deserto', 'Floresta', 'Montanha', 'Rio', 'Tempestade', 'Caverna', 'Ilha'],
  'Instrumento musical': ['Violão', 'Piano', 'Bateria', 'Flauta', 'Sanfona', 'Violino', 'Tambor', 'Pandeiro', 'Berimbau', 'Trombeta'],
  'Roupa ou acessório': ['Chinelo', 'Boné', 'Camiseta', 'Óculos', 'Meia', 'Jaqueta', 'Cachecol', 'Mochila', 'Relógio', 'Pijama'],
  'Material escolar': ['Lápis', 'Borracha', 'Caderno', 'Régua', 'Tesoura', 'Cola', 'Apontador', 'Giz', 'Estojo'],
  'Festa ou data especial': ['Natal', 'Carnaval', 'Aniversário', 'Festa junina', 'Páscoa', 'Casamento', 'Ano-novo', 'Dia das Mães'],
  'Parte do corpo': ['Coração', 'Cérebro', 'Dente', 'Mão', 'Olho', 'Joelho', 'Cotovelo', 'Língua'],
  'Ferramenta': ['Martelo', 'Chave de fenda', 'Serrote', 'Furadeira', 'Alicate', 'Escada', 'Trena'],
  'Aparelho eletrônico': ['Celular', 'Computador', 'Videogame', 'Controle remoto', 'Fone de ouvido', 'Carregador', 'Câmera', 'Relógio digital'],
  'Astro ou céu': ['Sol', 'Lua', 'Estrela', 'Nuvem', 'Planeta', 'Cometa', 'Eclipse'],
  'Folclore brasileiro': ['Saci', 'Curupira', 'Iara', 'Boitatá', 'Boto cor-de-rosa', 'Lobisomem'],
  'Cidade ou lugar do Brasil': ['Rio de Janeiro', 'Salvador', 'Amazônia', 'Pantanal', 'Cataratas do Iguaçu', 'Brasília', 'Fernando de Noronha', 'Pão de Açúcar'],
};

/** Lista plana de pares [tema, palavra]. */
export const PARES_IMPOSTOR = Object.entries(BANCO_IMPOSTOR).flatMap(([tema, palavras]) => palavras.map((p) => [tema, p]));
