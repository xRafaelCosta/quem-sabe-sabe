// Personagens escolhíveis (só visuais). Imagens em site/img/personagens/<id>.png.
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
  return PERSONAGENS.find((p) => p.id === id) ?? null;
}
