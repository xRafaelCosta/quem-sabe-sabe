// Banco do Jogo do Impostor: cada tema tem palavras que toda família conhece.
// Quem NÃO é o impostor recebe a palavra; o impostor recebe só o tema (o nome do grupo).
// Nada adulto; filmes e desenhos com o nome da dublagem brasileira.
// Para acrescentar: ponha a palavra na lista do tema (ou crie um tema novo) e rode `npm test`.

export const BANCO_IMPOSTOR = {
  'Fruta': ['Banana', 'Morango', 'Melancia', 'Abacaxi', 'Manga', 'Uva', 'Laranja', 'Maçã', 'Limão', 'Coco', 'Mamão', 'Abacate', 'Goiaba', 'Pera', 'Pêssego', 'Kiwi', 'Caju', 'Maracujá', 'Melão', 'Cereja', 'Tangerina', 'Jabuticaba', 'Acerola'],
  'Comida': ['Pizza', 'Hambúrguer', 'Feijoada', 'Pastel', 'Coxinha', 'Lasanha', 'Pipoca', 'Pão de queijo', 'Tapioca', 'Macarrão', 'Churrasco', 'Panqueca', 'Omelete', 'Cuscuz', 'Sushi', 'Cachorro-quente', 'Strogonoff', 'Arroz com feijão', 'Batata frita', 'Sopa', 'Pamonha', 'Acarajé', 'Nhoque', 'Farofa'],
  'Doce ou sobremesa': ['Brigadeiro', 'Sorvete', 'Chocolate', 'Pirulito', 'Pudim', 'Bolo', 'Algodão-doce', 'Paçoca', 'Cocada', 'Beijinho', 'Goiabada', 'Gelatina', 'Pé de moleque', 'Panetone', 'Açaí', 'Chiclete', 'Bala', 'Mousse', 'Arroz-doce', 'Quindim', 'Torta de limão'],
  'Bebida': ['Guaraná', 'Suco de laranja', 'Café', 'Vitamina', 'Leite', 'Água de coco', 'Limonada', 'Chá', 'Água', 'Milk-shake', 'Chocolate quente', 'Caldo de cana', 'Café com leite', 'Chimarrão', 'Água com gás', 'Suco de uva'],
  'Animal': ['Cachorro', 'Gato', 'Elefante', 'Girafa', 'Leão', 'Macaco', 'Cavalo', 'Pinguim', 'Coruja', 'Tartaruga', 'Jacaré', 'Golfinho', 'Coelho', 'Tubarão', 'Papagaio', 'Canguru', 'Zebra', 'Vaca', 'Porco', 'Urso', 'Tigre', 'Sapo', 'Cobra', 'Baleia', 'Galinha', 'Rato', 'Ovelha', 'Avestruz', 'Capivara', 'Panda', 'Camelo'],
  'Inseto ou bichinho pequeno': ['Formiga', 'Abelha', 'Joaninha', 'Aranha', 'Minhoca', 'Borboleta', 'Mosquito', 'Grilo', 'Barata', 'Lagarta', 'Vaga-lume', 'Libélula', 'Caracol', 'Mosca', 'Cigarra', 'Escorpião'],
  'Profissão': ['Médico', 'Professor', 'Bombeiro', 'Padeiro', 'Cozinheiro', 'Piloto', 'Cantor', 'Jardineiro', 'Motorista', 'Dentista', 'Cabeleireiro', 'Astronauta', 'Carteiro', 'Pedreiro', 'Policial', 'Enfermeiro', 'Juiz', 'Garçom', 'Veterinário', 'Mecânico', 'Palhaço', 'Fotógrafo', 'Costureira', 'Agricultor', 'Barbeiro'],
  'Lugar': ['Praia', 'Escola', 'Hospital', 'Mercado', 'Cinema', 'Aeroporto', 'Biblioteca', 'Zoológico', 'Parque', 'Igreja', 'Padaria', 'Circo', 'Fazenda', 'Rodoviária', 'Museu', 'Estádio', 'Hotel', 'Farmácia', 'Academia', 'Restaurante', 'Shopping', 'Cemitério', 'Teatro', 'Posto de gasolina', 'Prisão'],
  'Objeto da casa': ['Geladeira', 'Sofá', 'Travesseiro', 'Chuveiro', 'Espelho', 'Escova de dentes', 'Cadeira', 'Ventilador', 'Televisão', 'Vassoura', 'Tapete', 'Guarda-chuva', 'Abajur', 'Cortina', 'Cama', 'Mesa', 'Relógio de parede', 'Ferro de passar', 'Tomada', 'Balde', 'Cobertor', 'Quadro', 'Lixeira', 'Torneira'],
  'Utensílio de cozinha': ['Colher', 'Garfo', 'Faca', 'Prato', 'Copo', 'Liquidificador', 'Fogão', 'Micro-ondas', 'Panela', 'Peneira', 'Chaleira', 'Batedeira', 'Ralador', 'Escorredor', 'Tábua de carne', 'Abridor de garrafa', 'Frigideira', 'Concha', 'Forma de bolo'],
  'Brinquedo ou jogo': ['Bola', 'Boneca', 'Pipa', 'Quebra-cabeça', 'Bicicleta', 'Carrinho', 'Ioiô', 'Dominó', 'Baralho', 'Bambolê', 'Pula-corda', 'Pega-pega', 'Urso de pelúcia', 'Esconde-esconde', 'Escorregador', 'Balanço', 'Jogo da memória', 'Pião', 'Massinha', 'Xadrez', 'Amarelinha', 'Patinete'],
  'Esporte': ['Futebol', 'Vôlei', 'Natação', 'Basquete', 'Surfe', 'Judô', 'Skate', 'Ginástica', 'Tênis', 'Corrida', 'Boxe', 'Handebol', 'Ciclismo', 'Futsal', 'Golfe', 'Esgrima', 'Capoeira', 'Tênis de mesa', 'Vôlei de praia', 'Automobilismo'],
  'Meio de transporte': ['Ônibus', 'Avião', 'Barco', 'Trem', 'Helicóptero', 'Moto', 'Metrô', 'Foguete', 'Caminhão', 'Balsa', 'Carro', 'Táxi', 'Navio', 'Submarino', 'Patinete elétrico', 'Balão', 'Ambulância', 'Trator'],
  'Filme ou desenho': ['Frozen', 'Rei Leão', 'Toy Story', 'Procurando Nemo', 'Shrek', 'Os Incríveis', 'Moana', 'Divertida Mente', 'Carros', 'Aladdin', 'Pequena Sereia', 'Cinderela', 'Branca de Neve', 'Bob Esponja', 'Peppa Pig', 'Patrulha Canina', 'Madagascar', 'Kung Fu Panda', 'Enrolados', 'Monstros S.A.', 'Ratatouille', 'Zootopia', 'Encanto', 'Pinóquio', 'Dumbo', 'Peter Pan', 'Harry Potter', 'Os Vingadores'],
  'Personagem': ['Mickey Mouse', 'Homem-Aranha', 'Batman', 'Pikachu', 'Mario', 'Sonic', 'Super-Homem', 'Mônica', 'Cebolinha', 'Cascão', 'Scooby-Doo', 'Pateta', 'Pato Donald', 'Chapeuzinho Vermelho', 'Capitão América', 'Chaves', 'Chapolin', 'Mulher-Maravilha', 'Papai Noel', 'Magali', 'Minion', 'Hulk', 'Popeye', 'Emília'],
  'Fenômeno ou lugar da natureza': ['Vulcão', 'Arco-íris', 'Cachoeira', 'Deserto', 'Floresta', 'Montanha', 'Rio', 'Tempestade', 'Caverna', 'Ilha', 'Neve', 'Terremoto', 'Lago', 'Raio', 'Geleira', 'Vento', 'Onda do mar'],
  'Instrumento musical': ['Violão', 'Piano', 'Bateria', 'Flauta', 'Sanfona', 'Violino', 'Tambor', 'Pandeiro', 'Berimbau', 'Trombeta', 'Guitarra', 'Teclado', 'Cavaquinho', 'Saxofone', 'Harpa', 'Triângulo', 'Gaita', 'Chocalho'],
  'Roupa ou acessório': ['Chinelo', 'Boné', 'Camiseta', 'Óculos', 'Meia', 'Jaqueta', 'Cachecol', 'Mochila', 'Relógio', 'Pijama', 'Vestido', 'Bermuda', 'Cinto', 'Gravata', 'Luva', 'Bota', 'Brinco', 'Chapéu', 'Casaco', 'Biquíni'],
  'Material escolar': ['Lápis', 'Borracha', 'Caderno', 'Régua', 'Tesoura', 'Cola', 'Apontador', 'Giz', 'Estojo', 'Livro', 'Caneta', 'Lápis de cor', 'Tinta guache', 'Compasso', 'Grampeador', 'Massa de modelar'],
  'Festa ou data especial': ['Natal', 'Carnaval', 'Aniversário', 'Festa junina', 'Páscoa', 'Casamento', 'Ano-novo', 'Dia das Mães', 'Halloween', 'Dia dos Namorados', 'Dia das Crianças', 'Formatura', 'Chá de bebê', 'Dia dos Pais', 'Batizado', 'Festa à fantasia'],
  'Parte do corpo': ['Coração', 'Cérebro', 'Dente', 'Mão', 'Olho', 'Joelho', 'Cotovelo', 'Língua', 'Nariz', 'Orelha', 'Pé', 'Umbigo', 'Cabelo', 'Barriga', 'Dedo', 'Pescoço'],
  'Ferramenta': ['Martelo', 'Chave de fenda', 'Serrote', 'Furadeira', 'Alicate', 'Escada', 'Trena', 'Pá', 'Machado', 'Prego', 'Parafuso', 'Enxada', 'Lixa', 'Chave inglesa'],
  'Aparelho eletrônico': ['Celular', 'Computador', 'Videogame', 'Controle remoto', 'Fone de ouvido', 'Carregador', 'Câmera', 'Relógio digital', 'Tablet', 'Impressora', 'Caixa de som', 'Drone', 'Rádio', 'Notebook', 'Robô aspirador'],
  'Astro ou céu': ['Sol', 'Lua', 'Estrela', 'Nuvem', 'Planeta', 'Cometa', 'Eclipse', 'Meteoro', 'Saturno', 'Marte', 'Estrela cadente'],
  'Folclore brasileiro': ['Saci', 'Curupira', 'Iara', 'Boitatá', 'Boto cor-de-rosa', 'Lobisomem', 'Mula sem cabeça', 'Cuca', 'Caipora', 'Bumba meu boi'],
  'Cidade ou lugar do Brasil': ['Rio de Janeiro', 'Salvador', 'Amazônia', 'Pantanal', 'Cataratas do Iguaçu', 'Brasília', 'Fernando de Noronha', 'Pão de Açúcar', 'São Paulo', 'Recife', 'Gramado', 'Ouro Preto', 'Lençóis Maranhenses', 'Manaus', 'Curitiba', 'Olinda', 'Bonito'],
  'Novela ou programa de TV': ['Avenida Brasil', 'O Clone', 'Big Brother', 'Show do Milhão', 'Castelo Rá-Tim-Bum', 'A Praça é Nossa', 'Malhação', 'Jornal Nacional', 'A Grande Família'],
  'Peça ou parte do carro': ['Pneu', 'Volante', 'Buzina', 'Freio', 'Porta-malas', 'Retrovisor', 'Farol', 'Cinto de segurança', 'Banco', 'Para-brisa'],
  'Marca famosa': ['Coca-Cola', 'Nike', 'Havaianas', 'Lego', "McDonald's", 'Bombril', 'Nestlé', 'Adidas', 'Google', 'Netflix', 'Faber-Castell'],
  'Coisa dos anos 80, 90 e 2000': ['Fita cassete', 'Tamagotchi', 'Orkut', 'Disquete', 'Orelhão', 'Cubo mágico', 'Fita VHS', 'Máquina de escrever', 'Disco de vinil', 'Walkman', 'Lan house'],
  'Coisa de arte ou de livro': ['Pincel', 'Estátua', 'Gibi', 'Poema', 'Mona Lisa', 'Aquarela', 'Dicionário', 'Conto de fadas', 'Teatro de fantoches'],
  'Ser ou herói das lendas': ['Zeus', 'Medusa', 'Sereia', 'Unicórnio', 'Dragão', 'Thor', 'Hércules', 'Vampiro', 'Minotauro', 'Fênix', 'Gigante', 'Fada'],
  'Coisa de festa': ['Bexiga', 'Convite', 'Confete', 'Vela', 'Fantasia', 'Brinde', 'Presente', 'Pista de dança', 'Fogos de artifício', 'DJ'],
  'Coisa de viagem': ['Bagagem de mão', 'Mala', 'Passaporte', 'Mapa', 'Protetor solar', 'Barraca', 'Passagem', 'Lembrancinha'],
  'Coisa de hospital ou farmácia': ['Injeção', 'Termômetro', 'Curativo', 'Muletas', 'Estetoscópio', 'Remédio', 'Gesso', 'Raio-X', 'Máscara', 'Balança'],
  'Sentimento ou jeito de ser': ['Saudade', 'Medo', 'Alegria', 'Ciúme', 'Preguiça', 'Vergonha', 'Raiva', 'Curiosidade', 'Teimosia'],
};

/** Lista plana de pares [tema, palavra]. */
export const PARES_IMPOSTOR = Object.entries(BANCO_IMPOSTOR).flatMap(([tema, palavras]) => palavras.map((p) => [tema, p]));
