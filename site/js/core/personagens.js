// Personagens escolhíveis (só visuais). Imagens em site/img/personagens/<id>.webp.
// Todos originais: nada de personagem de desenho, novela ou marca.

export const PERSONAGENS = [
  { id: 'vovo-roqueira', nome: 'Vovó Roqueira', cor: '#e63946' },
  { id: 'capivara', nome: 'Dona Capivara', cor: '#a0522d' },
  { id: 'pao-de-queijo', nome: 'Pão de Queijo', cor: '#f4a261' },
  { id: 'nerdao', nome: 'Nerdão', cor: '#457b9d' },
  { id: 'marombeiro', nome: 'Marombeiro', cor: '#2a9d8f' },
  { id: 'diva-karaoke', nome: 'Diva do Karaokê', cor: '#e76f51' },
  { id: 'gato-preguica', nome: 'Gato Preguiça', cor: '#6d597a' },
  { id: 'papagaio', nome: 'Papagaio Fofoqueiro', cor: '#52b788' },
  { id: 'controle-remoto', nome: 'Controle Remoto', cor: '#495057' },
  { id: 'coxinha', nome: 'Coxinha', cor: '#d4a373' },
  { id: 'tia-do-zap', nome: 'Tia do Zap', cor: '#ff70a6' },
  { id: 'tiozao-churrasco', nome: 'Tiozão do Churrasco', cor: '#9c6644' },
  { id: 'astronauta', nome: 'Astronauta', cor: '#4cc9f0' },
  { id: 'caramelo', nome: 'Vira-lata Caramelo', cor: '#c68b59' },
  { id: 'robozinho', nome: 'Robozinho', cor: '#8d99ae' },
  { id: 'bruxinha', nome: 'Bruxinha', cor: '#7b2cbf' },
  { id: 'pirata', nome: 'Pirata Desmemoriado', cor: '#1d3557' },
  { id: 'abacaxi-surfista', nome: 'Abacaxi Surfista', cor: '#e9c46a' },
  { id: 'galinha-caipira', nome: 'Galinha Caipira', cor: '#f77f00' },
  { id: 'peao-rodeio', nome: 'Peão de Rodeio', cor: '#bc6c25' },
  { id: 'vovo-domino', nome: 'Vovô do Dominó', cor: '#6a994e' },
  { id: 'bola-futebol', nome: 'Bola de Futebol', cor: '#38b000' },
  { id: 'acai', nome: 'Açaí na Tigela', cor: '#ff8fab' },
  { id: 'coruja-dj', nome: 'Coruja DJ', cor: '#3a86ff' },
];

export const IDS_PERSONAGENS = PERSONAGENS.map((p) => p.id);

export function personagem(id) {
  return PERSONAGENS.find((p) => p.id === id) ?? lerCriado(id);
}

// ------------------------------------------------------------ personagem criado pelo jogador

// O personagem montado no celular viaja como um id de texto só, "meu:<peças>:<nome>", no mesmo
// campo dos prontos: TV, celulares e espelho do computador desenham a partir dele, sem arquivo
// de imagem. As peças vão pela posição em cada lista: acrescentar opções SEMPRE NO FIM, senão
// os personagens já guardados nos aparelhos mudam de cara.
const PELES = ['#fbd9bd', '#f2bd92', '#d99a6c', '#b87446', '#8a5230', '#5c3420', '#8fd16f', '#6fc3ee', '#c39bea',
  '#ffe9da', '#c98a5e', '#3f2417', '#ff9a9a', '#ffdc5e', '#a9b1c2'];
const CORES_CABELO = ['#2b1d1a', '#5b3a24', '#a0622d', '#e6b450', '#d9502e', '#c9ccd6', '#ff70a6', '#3a86ff', '#38b26a',
  '#8b5a3c', '#f7e3a1', '#f4f1ea', '#8b3fd1', '#1fc7c1', '#e01e37', '#7a1f3d', '#ff9f1c'];
const CORES_OLHOS = ['#2b1d1a', '#7a4a21', '#c98a1b', '#2f9e44', '#1c7ed6', '#22b8cf', '#8b3fd1', '#e03131', '#868e96', '#ff5fa2'];
const CORES_ROUPA = ['#e63946', '#f77f00', '#ffd23f', '#2a9d5f', '#1fb6d1', '#3a56d4', '#8b3fd1', '#ff5fa2', '#f4f1ea', '#33303f',
  '#7a1f3d', '#a3e635', '#5eead4', '#1d3557', '#c4b5fd', '#a0622d', '#9aa3b5'];
const CORES_FUNDO = ['#7b2cbf', '#e63946', '#f77f00', '#e9c46a', '#38b000', '#2a9d8f', '#4cc9f0', '#3a86ff', '#ff70a6', '#495057',
  '#1d3557', '#a3e635', '#c4b5fd', '#ffd23f', '#7a1f3d', '#f4f1ea', '#1d1a26'];

const CORES_MAQUIAGEM = ['#e0245e', '#ff5fa2', '#b5179e', '#7b2cbf', '#3a56d4', '#1fc7c1', '#38b000', '#ffb703', '#f4623a', '#8c1238', '#1d1a26', '#c9ccd6'];

/** O que dá para montar, na ordem em que vai no id (peça nova também só no fim). `cor`: a lista
    é de cores; cor null é "a cor original do desenho". */
export const PECAS = [
  { id: 'pele', nome: 'Pele', cor: true, opcoes: PELES },
  { id: 'olhos', nome: 'Olhos', opcoes: ['Abertos', 'Com cílios', 'Sonolentos', 'Piscando', 'Bravos', 'Felizes', 'Arregalados', 'De lado', 'De gato', 'Coração', 'Estrela', 'Tontos', 'Brilhantes', 'Chorando', 'Cansados', 'Cifrão', 'Ciclope', 'Hipnose', 'Desconfiados'] },
  { id: 'boca', nome: 'Boca', opcoes: ['Sorrisão', 'Sorriso leve', 'Dentuço', 'Língua', 'Batom', 'Surpresa', 'Banguela', 'Aparelho', 'Vampiro', 'De ladinho', 'Biquinho', 'Séria', 'Pirulito', 'Chupeta', 'Apito', 'Gritando', 'Nervosa', 'Linguão', 'Dente de ouro', 'Triste', 'Chiclete', 'Rosa'] },
  { id: 'detalhe', nome: 'Marcas', opcoes: ['Nenhum', 'Sardas', 'Bochechas', 'Curativo', 'Cicatriz', 'Pinta', 'Guerreiro', 'Torcida', 'Coraçãozinho', 'Raio', 'Estrelinhas', 'Rugas'] },
  { id: 'barba', nome: 'Barba', opcoes: ['Nenhuma', 'Bigode', 'Cavanhaque', 'Barba cheia', 'Por fazer', 'Bigodão', 'Costeletas', 'Barba longa', 'Bigode fino', 'Mosca'] },
  { id: 'cabelo', nome: 'Cabelo', opcoes: ['Careca', 'Curto', 'Topete', 'Black power', 'Longo', 'Franja', 'Coque', 'Chiquinhas', 'Moicano',
    'Raspado', 'Cacheado', 'Espetado', 'Tigela', 'Dreads', 'Tranças', 'Rabo de cavalo', 'Ondulado', 'Calvo', 'De lado', 'Dois coques', 'Mullet', 'Samurai', 'Emo', 'Trança', 'Surfista'] },
  { id: 'corCabelo', nome: 'Cor do cabelo', cor: true, opcoes: CORES_CABELO },
  { id: 'oculos', nome: 'Óculos', opcoes: ['Nenhum', 'Redondo', 'Quadrado', 'Escuro', 'Estrela', 'Coração', 'Gatinho', 'Aviador', 'Tapa-olho', 'Monóculo', 'Mergulho', 'Cinema 3D', 'Pixel', 'Máscara'] },
  { id: 'chapeu', nome: 'Na cabeça', opcoes: ['Nada', 'Boné', 'Coroa', 'Festa', 'Cartola', 'Fone', 'Gatinho', 'Coelho', 'Antenas', 'Flor',
    'Gorro', 'Papai Noel', 'Caubói', 'Palha', 'Chef', 'Pirata', 'Viking', 'Mago', 'Formatura', 'Capacete', 'Bandana', 'Laço', 'Ursinho', 'Chifrinhos', 'Auréola', 'Unicórnio', 'Tiara de flores', 'Hélice',
    'Plumas', 'Boina', 'Headset', 'Viseira', 'Turbante', 'Tiara', 'Cogumelo', 'Astronauta'] },
  { id: 'roupa', nome: 'Roupa', opcoes: ['Camiseta', 'Listrada', 'Social', 'Moletom', 'Regata', 'Super-herói',
    'Time', 'Terno', 'Jaqueta', 'Macacão', 'Xadrez', 'Bolinhas', 'Coração', 'Raio', 'Gola alta', 'Quimono', 'Havaiana', 'Alcinha',
    'Seleção', 'Time listrado', 'Time faixa', 'Carnaval', 'Festa junina', 'Jaleco', 'Astronauta', 'Armadura', 'Roqueiro', 'Esqueleto'] },
  { id: 'corRoupa', nome: 'Cor da roupa', cor: true, opcoes: CORES_ROUPA },
  { id: 'fundo', nome: 'Cor do fundo', cor: true, opcoes: CORES_FUNDO },
  { id: 'corOlhos', nome: 'Cor dos olhos', cor: true, opcoes: CORES_OLHOS },
  { id: 'sobrancelha', nome: 'Sobrancelha', opcoes: ['Normal', 'Grossa', 'Fina', 'Desconfiada', 'Reta', 'Monocelha', 'Com risquinho', 'Sem'] },
  { id: 'nariz', nome: 'Nariz', opcoes: ['Normal', 'Bolinha', 'Grande', 'Pontudo', 'Palhaço', 'Porquinho', 'Gatinho', 'Piercing'] },
  { id: 'brinco', nome: 'Brinco', opcoes: ['Nenhum', 'Argola', 'Pérola', 'Brilhante', 'Estrela', 'Coração', 'Raio', 'Pena'] },
  { id: 'corChapeu', nome: 'Cor do chapéu', cor: true, opcoes: [null, ...CORES_ROUPA] },
  { id: 'pescoco', nome: 'Pescoço', opcoes: ['Nada', 'Corrente', 'Borboleta', 'Pérolas', 'Cachecol', 'Medalha', 'Lenço', 'Havaiano', 'Gargantilha', 'Gola de palhaço', 'Gola de pele', 'Gravata', 'Crachá', 'Estetoscópio'] },
  { id: 'mao', nome: 'Na mão', opcoes: ['Nada', 'Microfone', 'Pipoca', 'Balão', 'Troféu', 'Coração', 'Brasil', 'Sorvete', 'Celular', 'Varinha', 'Café', 'Bola', 'Presente', 'Espada', 'Flor', 'Pizza', 'Coxinha', 'Pandeiro', 'Leque', 'Controle', 'Placa', 'Taça'] },
  { id: 'estampa', nome: 'Estampa', opcoes: ['Liso', 'Degradê', 'Listras', 'Diagonal', 'Bolinhas', 'Xadrez', 'Alvo', 'Brilho', 'Arco-íris', 'Pôr do sol', 'Brasil', 'Galáxia', 'Mar', 'Fogo', 'Algodão-doce', 'Festa', 'Tabuleiro'] },
  { id: 'corBatom', nome: 'Cor do batom', cor: true, opcoes: [null, ...CORES_MAQUIAGEM] },
  { id: 'maquiagem', nome: 'Maquiagem', opcoes: ['Nada', 'Sombra', 'Delineado', 'Blush', 'Completa', 'Brilho', 'Gótica', 'Boneca'] },
  { id: 'corMaquiagem', nome: 'Cor da maquiagem', cor: true, opcoes: CORES_MAQUIAGEM },
  { id: 'pintura', nome: 'Pintura', opcoes: ['Nada', 'Metade', 'Bandeira', 'Faixas', 'Tigre', 'Borboleta', 'Caveira', 'Palhaço', 'Estrela', 'Tribal', 'Flor', 'Âncora', 'Aranha', 'Verde e amarelo'] },
  { id: 'corPintura', nome: 'Cor da pintura', cor: true, opcoes: [null, ...CORES_ROUPA] },
  { id: 'mascara', nome: 'Máscara', opcoes: ['Nada', 'Cirúrgica', 'Ninja', 'Bandido', 'Carnaval', 'Hóquei', 'Dentes', 'Gás'] },
  { id: 'corMascara', nome: 'Cor da máscara', cor: true, opcoes: [null, ...CORES_ROUPA] },
  { id: 'capa', nome: 'Costas', opcoes: ['Nada', 'Capa', 'Gola de vampiro', 'Asas de anjo', 'Asas de morcego', 'Asas de borboleta', 'Asas de fada', 'Mochila', 'Plumas', 'Foguete'] },
  { id: 'corCapa', nome: 'Cor das costas', cor: true, opcoes: [null, ...CORES_ROUPA] },
  { id: 'moldura', nome: 'Moldura', opcoes: ['Nenhuma', 'Ouro', 'Prata', 'Bronze', 'Neon rosa', 'Neon azul', 'Neon verde', 'Fogo', 'Dupla', 'Sombra'] },
  { id: 'efeito', nome: 'Efeito', opcoes: ['Nada', 'Estrelas', 'Corações', 'Música', 'Raios', 'Confete', 'Bolhas', 'Chamas', 'Neve', 'Flores', 'Brilhos', 'Dinheiro'] },
];
// os primeiros personagens criados iam só até o fundo: continuam valendo, com o resto no padrão
const PECAS_MINIMAS = 12;

/** O disco atrás do personagem, em CSS (vai no `background` do avatar). */
const ESTAMPAS = {
  Liso: (c) => c,
  'Degradê': (c) => `linear-gradient(rgba(255,255,255,.45), rgba(0,0,0,.4)), ${c}`,
  Listras: (c) => `repeating-linear-gradient(90deg, rgba(255,255,255,.28) 0 10%, transparent 10% 20%), ${c}`,
  Diagonal: (c) => `repeating-linear-gradient(45deg, rgba(0,0,0,.22) 0 8%, transparent 8% 16%), ${c}`,
  Bolinhas: (c) => `radial-gradient(circle, rgba(255,255,255,.5) 28%, transparent 32%) 0 0 / 20% 20%, ${c}`,
  Xadrez: (c) => `linear-gradient(90deg, rgba(255,255,255,.28) 50%, transparent 50%) 0 0 / 25% 25%, linear-gradient(rgba(0,0,0,.22) 50%, transparent 50%) 0 0 / 25% 25%, ${c}`,
  Alvo: (c) => `repeating-radial-gradient(circle, rgba(255,255,255,.3) 0 10%, transparent 10% 20%), ${c}`,
  Brilho: (c) => `radial-gradient(circle, rgba(255,255,255,.75), transparent 68%), ${c}`,
  'Arco-íris': () => 'linear-gradient(#e63946 0 17%, #f77f00 17% 34%, #ffd23f 34% 50%, #38b000 50% 67%, #3a86ff 67% 84%, #7b2cbf 84%)',
  'Pôr do sol': () => 'linear-gradient(#5a23a8, #ff3d7f 50%, #ffb238)',
  Brasil: () => 'radial-gradient(circle, #1d4ed8 34%, #ffd23f 35% 52%, #15a34a 53%)',
  'Galáxia': () => 'radial-gradient(circle, #fff 7%, transparent 11%) 0 0 / 23% 29%, radial-gradient(circle, #ffd6ff 5%, transparent 9%) 6px 9px / 31% 19%, linear-gradient(135deg, #0b0630, #6a1fb0 55%, #d6337c)',
  Mar: () => 'linear-gradient(#8fe3ff 45%, #1c9ed6 45% 60%, #1479b8 60% 78%, #0d5a94 78%)',
  Fogo: () => 'radial-gradient(circle at 50% 100%, #fff3a3, #ffb703 28%, #f4511e 58%, #7a1010)',
  'Algodão-doce': () => 'linear-gradient(135deg, #ffb3d9, #d5b8ff 50%, #9fe5ff)',
  Festa: (c) => `radial-gradient(circle, #ffd23f 22%, transparent 26%) 0 0 / 25% 25%, radial-gradient(circle, #4cc9f0 18%, transparent 22%) 7px 5px / 33% 20%, radial-gradient(circle, #ff5fa2 18%, transparent 22%) 3px 11px / 20% 33%, ${c}`,
  Tabuleiro: () => 'linear-gradient(45deg, #1d1a26 25%, transparent 25% 75%, #1d1a26 75%) 0 0 / 25% 25%, linear-gradient(45deg, #1d1a26 25%, #f4f1ea 25% 75%, #1d1a26 75%) 16.67% 16.67% / 25% 25%',
};
const anel = (dentro, fora) => `radial-gradient(circle closest-side, transparent 84%, ${dentro} 86%, ${fora} 100%), `;
const MOLDURAS = {
  Nenhuma: '',
  Ouro: anel('#fff0a8', '#d99a00'),
  Prata: anel('#ffffff', '#8b93a5'),
  Bronze: anel('#f0b27a', '#8a4b1f'),
  'Neon rosa': `radial-gradient(circle closest-side, transparent 66%, rgba(255,61,167,.55) 86%, #ff8fd0 90%, #ff1f9c 100%), `,
  'Neon azul': `radial-gradient(circle closest-side, transparent 66%, rgba(0,191,255,.55) 86%, #a5ecff 90%, #00a8ff 100%), `,
  'Neon verde': `radial-gradient(circle closest-side, transparent 66%, rgba(57,255,20,.5) 86%, #c4ffb3 90%, #22d30c 100%), `,
  Fogo: `radial-gradient(circle closest-side, transparent 62%, rgba(255,183,3,.75) 80%, #ff6a00 90%, #d00000 100%), `,
  Dupla: 'radial-gradient(circle closest-side, transparent 78%, #fff 79% 83%, transparent 84% 89%, #fff 90% 95%, transparent 96%), ',
  Sombra: 'radial-gradient(circle closest-side, transparent 45%, rgba(0,0,0,.65)), ',
};

/** Fantasias prontas: o visual completo, cada uma com as suas cores (opção pelo nome, cor pela
    posição); peça que não aparece fica na primeira opção. */
export const FANTASIAS = [
  ['Seleção', { pele: 3, cabelo: 'Curto', corCabelo: 0, roupa: 'Seleção', corRoupa: 2, pintura: 'Verde e amarelo', mao: 'Brasil', estampa: 'Brasil' }],
  ['Camisa 10', { pele: 4, cabelo: 'Raspado', corCabelo: 0, roupa: 'Time', corRoupa: 0, mao: 'Bola', estampa: 'Listras', fundo: 4 }],
  ['Tricolor', { pele: 1, cabelo: 'Topete', corCabelo: 1, roupa: 'Time listrado', corRoupa: 10, pintura: 'Faixas', corPintura: 4, boca: 'Gritando', mao: 'Taça', estampa: 'Diagonal', fundo: 5 }],
  ['Carnaval', { pele: 4, olhos: 'Com cílios', corOlhos: 2, cabelo: 'Cacheado', corCabelo: 0, roupa: 'Carnaval', corRoupa: 7, chapeu: 'Plumas', capa: 'Plumas', maquiagem: 'Brilho', corMaquiagem: 5, corBatom: 2, brinco: 'Argola', efeito: 'Confete', estampa: 'Degradê', fundo: 0 }],
  ['Baile de máscaras', { pele: 0, corOlhos: 3, cabelo: 'Ondulado', corCabelo: 15, roupa: 'Terno', corRoupa: 9, mascara: 'Carnaval', corMascara: 7, corBatom: 1, brinco: 'Pérola', efeito: 'Brilhos', moldura: 'Ouro', estampa: 'Liso', fundo: 14 }],
  ['Sambista', { pele: 5, cabelo: 'Curto', corCabelo: 0, barba: 'Bigode fino', roupa: 'Listrada', corRoupa: 0, chapeu: 'Palha', mao: 'Pandeiro', efeito: 'Música', estampa: 'Alvo', fundo: 6 }],
  ['Festa junina', { pele: 1, cabelo: 'Tranças', corCabelo: 2, roupa: 'Festa junina', corRoupa: 0, chapeu: 'Palha', detalhe: 'Sardas', boca: 'Banguela', maquiagem: 'Blush', corMaquiagem: 0, efeito: 'Chamas', estampa: 'Liso', fundo: 10 }],
  ['Pirata', { pele: 2, cabelo: 'Dreads', corCabelo: 1, barba: 'Cavanhaque', roupa: 'Listrada', corRoupa: 0, chapeu: 'Pirata', oculos: 'Tapa-olho', boca: 'Dente de ouro', brinco: 'Argola', mao: 'Espada', estampa: 'Mar' }],
  ['Realeza', { pele: 3, cabelo: 'Longo', corCabelo: 0, roupa: 'Terno', corRoupa: 6, chapeu: 'Coroa', capa: 'Capa', corCapa: 1, pescoco: 'Gola de pele', moldura: 'Ouro', estampa: 'Brilho', fundo: 0 }],
  ['Super-herói', { pele: 1, corOlhos: 4, cabelo: 'Topete', corCabelo: 0, roupa: 'Super-herói', corRoupa: 5, oculos: 'Máscara', capa: 'Capa', corCapa: 1, efeito: 'Raios', estampa: 'Brilho', fundo: 6 }],
  ['Vampiro', { pele: 9, corOlhos: 7, cabelo: 'Topete', corCabelo: 0, roupa: 'Terno', corRoupa: 9, capa: 'Gola de vampiro', boca: 'Vampiro', maquiagem: 'Sombra', corMaquiagem: 3, estampa: 'Degradê', fundo: 9 }],
  ['Anjo', { pele: 4, corOlhos: 2, cabelo: 'Cacheado', corCabelo: 3, roupa: 'Gola alta', corRoupa: 8, chapeu: 'Auréola', capa: 'Asas de anjo', efeito: 'Brilhos', estampa: 'Degradê', fundo: 6 }],
  ['Diabinho', { pele: 0, corOlhos: 7, cabelo: 'Curto', corCabelo: 0, roupa: 'Gola alta', corRoupa: 0, chapeu: 'Chifrinhos', capa: 'Asas de morcego', corCapa: 10, olhos: 'Bravos', boca: 'De ladinho', barba: 'Cavanhaque', estampa: 'Fogo' }],
  ['Fada', { pele: 1, olhos: 'Brilhantes', corOlhos: 3, cabelo: 'Ondulado', corCabelo: 6, roupa: 'Alcinha', corRoupa: 3, chapeu: 'Tiara de flores', capa: 'Asas de fada', maquiagem: 'Blush', corMaquiagem: 1, corBatom: 2, mao: 'Varinha', estampa: 'Algodão-doce' }],
  ['Mago', { pele: 1, corOlhos: 4, cabelo: 'Longo', corCabelo: 11, barba: 'Barba longa', roupa: 'Quimono', corRoupa: 5, chapeu: 'Mago', corChapeu: 6, mao: 'Varinha', efeito: 'Estrelas', estampa: 'Galáxia' }],
  ['Astronauta', { pele: 2, cabelo: 'Curto', corCabelo: 1, roupa: 'Astronauta', corRoupa: 8, chapeu: 'Astronauta', capa: 'Foguete', estampa: 'Galáxia' }],
  ['Ninja', { pele: 1, cabelo: 'Curto', corCabelo: 0, roupa: 'Quimono', corRoupa: 9, mascara: 'Ninja', chapeu: 'Bandana', corChapeu: 1, olhos: 'Bravos', mao: 'Espada', estampa: 'Brilho', fundo: 9 }],
  ['Palhaço', { pele: 9, cabelo: 'Black power', corCabelo: 14, roupa: 'Bolinhas', corRoupa: 2, pintura: 'Palhaço', nariz: 'Palhaço', pescoco: 'Gola de palhaço', mao: 'Balão', estampa: 'Bolinhas', fundo: 7 }],
  ['Rock', { pele: 0, cabelo: 'Moicano', corCabelo: 14, roupa: 'Roqueiro', corRoupa: 9, pintura: 'Estrela', olhos: 'Bravos', boca: 'Linguão', brinco: 'Argola', mao: 'Microfone', efeito: 'Raios', moldura: 'Fogo', estampa: 'Liso', fundo: 16 }],
  ['Caveira', { pele: 1, cabelo: 'Dois coques', corCabelo: 0, roupa: 'Esqueleto', corRoupa: 9, chapeu: 'Tiara de flores', corChapeu: 1, pintura: 'Caveira', estampa: 'Degradê', fundo: 2 }],
  ['Cavaleiro', { pele: 1, corOlhos: 4, cabelo: 'Longo', corCabelo: 4, barba: 'Barba cheia', roupa: 'Armadura', corRoupa: 16, chapeu: 'Viking', capa: 'Capa', corCapa: 1, mao: 'Espada', moldura: 'Prata', estampa: 'Liso', fundo: 10 }],
  ['Médico', { pele: 4, cabelo: 'Coque', corCabelo: 0, roupa: 'Jaleco', corRoupa: 5, mascara: 'Cirúrgica', pescoco: 'Estetoscópio', estampa: 'Degradê', fundo: 5 }],
  ['Gamer', { pele: 1, corOlhos: 3, cabelo: 'Emo', corCabelo: 7, roupa: 'Moletom', corRoupa: 6, chapeu: 'Headset', mao: 'Controle', moldura: 'Neon verde', estampa: 'Liso', fundo: 16 }],
  ['Papai Noel', { pele: 0, corOlhos: 4, cabelo: 'Longo', corCabelo: 11, barba: 'Barba longa', roupa: 'Gola alta', corRoupa: 0, chapeu: 'Papai Noel', maquiagem: 'Blush', corMaquiagem: 0, oculos: 'Redondo', mao: 'Presente', efeito: 'Neve', estampa: 'Degradê', fundo: 10 }],
].map(([nome, pecas]) => ({
  nome,
  pecas: Object.fromEntries(PECAS.map(({ id, opcoes }) => {
    const v = pecas[id] ?? 0;
    return [id, typeof v === 'number' ? v : opcoes.indexOf(v)];
  })),
}));

const PELES_NATURAIS = [0, 1, 2, 3, 4, 5, 9, 10, 11];
/** Veste a fantasia. O tom de pele natural da pessoa é mantido; pele de cor (verde, azul...)
    dá lugar à da fantasia, senão o Papai Noel sai verde. */
export function vestirFantasia(aparencia, fantasia) {
  return PELES_NATURAIS.includes(aparencia.pele) ? { ...fantasia.pecas, pele: aparencia.pele } : { ...fantasia.pecas };
}

export const TAMANHO_NOME_PERSONAGEM = 18;
const NOME_PADRAO = 'Meu personagem';
const PREFIXO_CRIADO = 'meu:';

function limparNomePersonagem(nome) {
  const limpo = String(nome ?? '').replace(/[\p{Cc}<>]/gu, ' ').replace(/\s+/g, ' ').trim();
  return [...limpo].slice(0, TAMANHO_NOME_PERSONAGEM).join('').trim() || NOME_PADRAO;
}

/** { pele: 0, olhos: 2, ... } + nome → id. Peça que falta ou não existe vira a primeira opção. */
export function idDoCriado(aparencia, nome) {
  const pecas = PECAS.map((p) => (p.opcoes[aparencia?.[p.id]] ? aparencia[p.id] : 0));
  return `${PREFIXO_CRIADO}${pecas.join('.')}:${limparNomePersonagem(nome)}`;
}

function fundoDoCriado(a) {
  const estampa = PECAS.find((p) => p.id === 'estampa').opcoes[a.estampa];
  const moldura = PECAS.find((p) => p.id === 'moldura').opcoes[a.moldura];
  return MOLDURAS[moldura] + ESTAMPAS[estampa](CORES_FUNDO[a.fundo]);
}

/** Lê o id de um personagem criado; null se não for um, ou se vier com peça que não existe. */
export function lerCriado(id) {
  const m = typeof id === 'string' && id.length <= 200 ? /^meu:(\d{1,2}(?:\.\d{1,2})*):(.*)$/su.exec(id) : null;
  if (!m) return null;
  const n = m[1].split('.').map(Number);
  if (n.length < PECAS_MINIMAS || n.length > PECAS.length || !n.every((x, i) => x < PECAS[i].opcoes.length)) return null;
  const aparencia = Object.fromEntries(PECAS.map((p, i) => [p.id, n[i] ?? 0]));
  const nome = limparNomePersonagem(m[2]);
  return { id: idDoCriado(aparencia, nome), nome, cor: fundoDoCriado(aparencia), aparencia };
}

/** Aparência sorteada; os enfeites do rosto saem menos, para não vir tudo de uma vez. */
export function sortearAparencia(rng = Math.random) {
  const raros = ['detalhe', 'barba', 'oculos', 'sobrancelha', 'nariz', 'brinco', 'corChapeu', 'pescoco', 'mao',
    'corBatom', 'maquiagem', 'corMaquiagem', 'pintura', 'corPintura', 'mascara', 'corMascara', 'capa', 'corCapa', 'moldura', 'efeito'];
  return Object.fromEntries(PECAS.map((p) => [p.id, raros.includes(p.id) && rng() < 0.7 ? 0 : Math.floor(rng() * p.opcoes.length)]));
}
