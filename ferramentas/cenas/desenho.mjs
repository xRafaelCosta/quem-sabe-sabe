// Jogo da Memória: a "prancheta" que monta cada imagem. Uma cena é uma lista de desenhos em SVG
// (1600 × 900) e, ao mesmo tempo, o registro do que foi desenhado: é dele que saem as perguntas,
// então a resposta certa vem sempre do que está de verdade na imagem.
//
// Os objetos vêm do Fluent Emoji (Microsoft, licença MIT); os fundos e tudo o que muda de cor
// (sofá, carro, balão, camiseta…) são desenhados aqui.

export const LARGURA = 1600;
export const ALTURA = 900;

const embaralharCom = (l, rng) => {
  const r = [...l];
  for (let i = r.length - 1; i > 0; i -= 1) { const k = Math.floor(rng() * (i + 1)); [r[i], r[k]] = [r[k], r[i]]; }
  return r;
};
function comSemente(semente) {
  let a = 0;
  for (const ch of String(semente)) a = (Math.imul(a, 31) + ch.charCodeAt(0)) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Sorteio da cena: a mesma versão sai sempre igual. O que é desenhado (um, varios, inteiro) anda
 * uma casa a cada versão, para as versões de uma cena não saírem parecidas entre si.
 */
export function criarSorteio(cena, versao) {
  const rng = comSemente(`memoria-${cena}-${versao}`);
  let vez = 0;
  const girar = (l, passo) => {
    vez += 1;
    const base = embaralharCom(l, comSemente(`${vez * 7919}-${cena}`));
    const k = ((versao - 1) * passo) % base.length;
    return [...base.slice(k), ...base.slice(0, k)];
  };
  return {
    embaralhar: (l) => embaralharCom(l, rng),
    qualquer: (l) => l[Math.floor(rng() * l.length)],
    um: (l) => girar(l, 1)[0],
    varios: (l, n) => girar(l, Math.max(1, Math.floor(l.length / 3))).slice(0, n),
    inteiro: (de, ate) => girar(Array.from({ length: ate - de + 1 }, (_, i) => de + i), 1)[0],
  };
}

/** [clara, principal, escura] de cada cor. O nome é o que aparece nas alternativas. */
export const CORES = {
  Vermelho: ['#ff8080', '#e5262b', '#9d1218'],
  Azul: ['#7cb8ff', '#1f6fe5', '#103f8f'],
  Verde: ['#7fe08d', '#1fa045', '#0e6329'],
  Amarelo: ['#fff0a0', '#ffce1f', '#c98f00'],
  Roxo: ['#c79bff', '#7b35d8', '#48188a'],
  Laranja: ['#ffc078', '#ff7b14', '#b84c00'],
  Rosa: ['#ffc4e1', '#ff62ae', '#c22877'],
  Branco: ['#ffffff', '#f1f3f8', '#b9c0d0'],
  Preto: ['#6a6f7c', '#2b2e38', '#0e1016'],
  Marrom: ['#c99668', '#8a5528', '#552f10'],
};
/** "peixes amarelos", "balões rosa". */
export const COR_PLURAL = { Vermelho: 'vermelhos', Azul: 'azuis', Verde: 'verdes', Amarelo: 'amarelos', Roxo: 'roxos', Laranja: 'laranja', Rosa: 'rosa' };
export const CORES_VIVAS = ['Vermelho', 'Azul', 'Verde', 'Amarelo', 'Roxo', 'Laranja', 'Rosa'];

/** Nome de cada objeto do Fluent Emoji nas perguntas: [um, vários, gênero]. */
export const NOMES = {
  'red-apple': ['maçã', 'maçãs', 'f'], banana: ['banana', 'bananas', 'f'], tangerine: ['laranja', 'laranjas', 'f'],
  grapes: ['uva', 'cachos de uva', 'f'], watermelon: ['melancia', 'melancias', 'f'], pineapple: ['abacaxi', 'abacaxis', 'm'],
  strawberry: ['morango', 'morangos', 'm'], pear: ['pera', 'peras', 'f'], lemon: ['limão', 'limões', 'm'], cherries: ['cereja', 'cerejas', 'f'],
  coconut: ['coco', 'cocos', 'm'], avocado: ['abacate', 'abacates', 'm'], peach: ['pêssego', 'pêssegos', 'm'],
  carrot: ['cenoura', 'cenouras', 'f'], tomato: ['tomate', 'tomates', 'm'], broccoli: ['brócolis', 'brócolis', 'm'],
  'ear-of-corn': ['milho', 'espigas de milho', 'm'], eggplant: ['berinjela', 'berinjelas', 'f'], potato: ['batata', 'batatas', 'f'], onion: ['cebola', 'cebolas', 'f'],
  cat: ['gato', 'gatos', 'm'], 'black-cat': ['gato preto', 'gatos pretos', 'm'], dog: ['cachorro', 'cachorros', 'm'], rabbit: ['coelho', 'coelhos', 'm'],
  parrot: ['papagaio', 'papagaios', 'm'], turtle: ['tartaruga', 'tartarugas', 'f'], hedgehog: ['ouriço', 'ouriços', 'm'], hamster: ['hamster', 'hamsters', 'm'],
  duck: ['pato', 'patos', 'm'], rooster: ['galo', 'galos', 'm'], chicken: ['galinha', 'galinhas', 'f'], 'front-facing-baby-chick': ['pintinho', 'pintinhos', 'm'], 'baby-chick': ['pintinho', 'pintinhos', 'm'],
  cow: ['vaca', 'vacas', 'f'], pig: ['porco', 'porcos', 'm'], ewe: ['ovelha', 'ovelhas', 'f'], goat: ['cabra', 'cabras', 'f'], horse: ['cavalo', 'cavalos', 'm'], donkey: ['burro', 'burros', 'm'], turkey: ['peru', 'perus', 'm'],
  owl: ['coruja', 'corujas', 'f'], fox: ['raposa', 'raposas', 'f'], bear: ['urso', 'ursos', 'm'], raccoon: ['guaxinim', 'guaxinins', 'm'], deer: ['cervo', 'cervos', 'm'], skunk: ['gambá', 'gambás', 'm'], squirrel: ['esquilo', 'esquilos', 'm'], chipmunk: ['esquilo', 'esquilos', 'm'], frog: ['sapo', 'sapos', 'm'], snail: ['caracol', 'caracóis', 'm'],
  crab: ['caranguejo', 'caranguejos', 'm'], dolphin: ['golfinho', 'golfinhos', 'm'], shark: ['tubarão', 'tubarões', 'm'], 'spouting-whale': ['baleia', 'baleias', 'f'], whale: ['baleia', 'baleias', 'f'],
  octopus: ['polvo', 'polvos', 'm'], squid: ['lula', 'lulas', 'f'], jellyfish: ['água-viva', 'águas-vivas', 'f'], seal: ['foca', 'focas', 'f'], lobster: ['lagosta', 'lagostas', 'f'], 'tropical-fish': ['peixe amarelo', 'peixes amarelos', 'm'], fish: ['peixe azul', 'peixes azuis', 'm'], blowfish: ['baiacu', 'baiacus', 'm'], shrimp: ['camarão', 'camarões', 'm'], 'spiral-shell': ['concha', 'conchas', 'f'],
  butterfly: ['borboleta', 'borboletas', 'f'], honeybee: ['abelha', 'abelhas', 'f'], 'lady-beetle': ['joaninha', 'joaninhas', 'f'], bird: ['passarinho', 'passarinhos', 'm'], eagle: ['águia', 'águias', 'f'], flamingo: ['flamingo', 'flamingos', 'm'], bat: ['morcego', 'morcegos', 'm'],
  guitar: ['guitarra', 'guitarras', 'f'], drum: ['tambor', 'tambores', 'm'], trumpet: ['trompete', 'trompetes', 'm'], violin: ['violino', 'violinos', 'm'], saxophone: ['saxofone', 'saxofones', 'm'], accordion: ['sanfona', 'sanfonas', 'f'], microphone: ['microfone', 'microfones', 'm'],
  radio: ['rádio', 'rádios', 'm'], telephone: ['telefone', 'telefones', 'm'], teapot: ['bule', 'bules', 'm'], 'potted-plant': ['vaso de planta', 'vasos de planta', 'm'], cactus: ['cacto', 'cactos', 'm'], bouquet: ['buquê de flores', 'buquês', 'm'], 'teddy-bear': ['urso de pelúcia', 'ursos de pelúcia', 'm'],
  basket: ['cesta', 'cestas', 'f'], bread: ['pão', 'pães', 'm'], 'baguette-bread': ['baguete', 'baguetes', 'f'], croissant: ['croissant', 'croissants', 'm'], 'cheese-wedge': ['queijo', 'queijos', 'm'], egg: ['ovo', 'ovos', 'm'], pizza: ['pizza', 'pizzas', 'f'], hamburger: ['hambúrguer', 'hambúrgueres', 'm'], 'hot-dog': ['cachorro-quente', 'cachorros-quentes', 'm'], popcorn: ['pipoca', 'pipocas', 'f'], cupcake: ['cupcake', 'cupcakes', 'm'], doughnut: ['rosquinha', 'rosquinhas', 'f'], cookie: ['biscoito', 'biscoitos', 'm'], pie: ['torta', 'tortas', 'f'], 'french-fries': ['batata frita', 'batatas fritas', 'f'], 'ice-cream': ['taça de sorvete', 'taças de sorvete', 'f'], 'soft-ice-cream': ['casquinha de sorvete', 'casquinhas de sorvete', 'f'], lollipop: ['pirulito', 'pirulitos', 'm'], candy: ['bala', 'balas', 'f'], 'honey-pot': ['pote de mel', 'potes de mel', 'm'], 'cup-with-straw': ['copo com canudo', 'copos com canudo', 'm'], 'tropical-drink': ['suco com canudo', 'sucos com canudo', 'm'], 'glass-of-milk': ['copo de leite', 'copos de leite', 'm'], sandwich: ['sanduíche', 'sanduíches', 'm'],
  'soccer-ball': ['bola de futebol', 'bolas de futebol', 'f'], basketball: ['bola de basquete', 'bolas de basquete', 'f'], volleyball: ['bola de vôlei', 'bolas de vôlei', 'f'], 'american-football': ['bola de futebol americano', 'bolas de futebol americano', 'f'], tennis: ['raquete de tênis', 'raquetes de tênis', 'f'], 'ping-pong': ['raquete de pingue-pongue', 'raquetes de pingue-pongue', 'f'], skateboard: ['skate', 'skates', 'm'], 'roller-skate': ['patins', 'patins', 'm'], 'yo-yo': ['ioiô', 'ioiôs', 'm'], 'puzzle-piece': ['peça de quebra-cabeça', 'peças de quebra-cabeça', 'f'], 'game-die': ['dado', 'dados', 'm'], robot: ['robô', 'robôs', 'm'], 'video-game': ['controle de videogame', 'controles de videogame', 'm'], joystick: ['joystick', 'joysticks', 'm'], 'nesting-dolls': ['boneca russa', 'bonecas russas', 'f'], locomotive: ['trenzinho', 'trenzinhos', 'm'], 'racing-car': ['carrinho de corrida', 'carrinhos de corrida', 'm'], sauropod: ['dinossauro', 'dinossauros', 'm'], 't-rex': ['tiranossauro', 'tiranossauros', 'm'], unicorn: ['unicórnio', 'unicórnios', 'm'],
  books: ['pilha de livros', 'pilhas de livros', 'f'], newspaper: ['jornal', 'jornais', 'm'], glasses: ['óculos', 'óculos', 'm'], sunglasses: ['óculos de sol', 'óculos de sol', 'm'], 'top-hat': ['cartola', 'cartolas', 'f'], 'billed-cap': ['boné', 'bonés', 'm'], 'womans-hat': ['chapéu de palha', 'chapéus de palha', 'm'], crown: ['coroa', 'coroas', 'f'], 'thong-sandal': ['chinelo', 'chinelos', 'm'], backpack: ['mochila', 'mochilas', 'f'], umbrella: ['guarda-chuva', 'guarda-chuvas', 'm'], key: ['chave', 'chaves', 'f'], 'old-key': ['chave antiga', 'chaves antigas', 'f'], scissors: ['tesoura', 'tesouras', 'f'], pencil: ['lápis', 'lápis', 'm'], camera: ['câmera', 'câmeras', 'f'], calculator: ['calculadora', 'calculadoras', 'f'], headphone: ['fone de ouvido', 'fones de ouvido', 'm'], trophy: ['troféu', 'troféus', 'm'], 'globe-showing-americas': ['globo terrestre', 'globos', 'm'], magnet: ['ímã', 'ímãs', 'm'], candle: ['vela', 'velas', 'f'], 'crystal-ball': ['bola de cristal', 'bolas de cristal', 'f'], 'money-bag': ['saco de dinheiro', 'sacos de dinheiro', 'm'], 'gem-stone': ['diamante', 'diamantes', 'm'], bell: ['sino', 'sinos', 'm'], 'magnifying-glass-tilted-left': ['lupa', 'lupas', 'f'], hammer: ['martelo', 'martelos', 'm'], broom: ['vassoura', 'vassouras', 'f'], bucket: ['balde', 'baldes', 'm'], ladder: ['escada', 'escadas', 'f'], lantern: ['lampião', 'lampiões', 'm'], axe: ['machado', 'machados', 'm'], compass: ['bússola', 'bússolas', 'f'], telescope: ['telescópio', 'telescópios', 'm'], 'world-map': ['mapa', 'mapas', 'm'], 'fishing-pole': ['vara de pesca', 'varas de pesca', 'f'], canoe: ['canoa', 'canoas', 'f'],
  sailboat: ['veleiro', 'veleiros', 'm'], 'passenger-ship': ['navio', 'navios', 'm'], speedboat: ['lancha', 'lanchas', 'f'], airplane: ['avião', 'aviões', 'm'], helicopter: ['helicóptero', 'helicópteros', 'm'], parachute: ['paraquedas', 'paraquedas', 'm'], bicycle: ['bicicleta', 'bicicletas', 'f'], motorcycle: ['moto', 'motos', 'f'], 'motor-scooter': ['lambreta', 'lambretas', 'f'], bus: ['ônibus', 'ônibus', 'm'], taxi: ['táxi', 'táxis', 'm'], ambulance: ['ambulância', 'ambulâncias', 'f'], 'fire-engine': ['caminhão de bombeiros', 'caminhões de bombeiros', 'm'], 'police-car': ['carro de polícia', 'carros de polícia', 'm'], tractor: ['trator', 'tratores', 'm'], 'delivery-truck': ['caminhão de entrega', 'caminhões de entrega', 'm'], 'kick-scooter': ['patinete', 'patinetes', 'm'],
  castle: ['castelo', 'castelos', 'm'], star: ['estrela', 'estrelas', 'f'], rocket: ['foguete', 'foguetes', 'm'], 'flying-saucer': ['disco voador', 'discos voadores', 'm'], satellite: ['satélite', 'satélites', 'm'], astronaut: ['astronauta', 'astronautas', 'm'], alien: ['extraterrestre', 'extraterrestres', 'm'], 'alien-monster': ['monstrinho roxo', 'monstrinhos roxos', 'm'], 'ringed-planet': ['planeta com anéis', 'planetas com anéis', 'm'], comet: ['cometa', 'cometas', 'm'],
  sunflower: ['girassol', 'girassóis', 'm'], tulip: ['tulipa', 'tulipas', 'f'], rose: ['rosa', 'rosas', 'f'], hibiscus: ['hibisco', 'hibiscos', 'm'], mushroom: ['cogumelo', 'cogumelos', 'm'],
  monkey: ['macaco', 'macacos', 'm'],
  'santa-claus': ['Papai Noel', 'Papais Noéis', 'm'], snowman: ['boneco de neve', 'bonecos de neve', 'm'], sled: ['trenó', 'trenós', 'm'],
  'jack-o-lantern': ['abóbora de Halloween', 'abóboras', 'f'], fire: ['fogueira', 'fogueiras', 'f'], anchor: ['âncora', 'âncoras', 'f'], 'fox-face': ['raposa', 'raposas', 'f'], kite: ['pipa', 'pipas', 'f'], balloon: ['balão', 'balões', 'm'], 'party-popper': ['lança-confete', 'lança-confetes', 'm'], 'performing-arts': ['máscaras de teatro', 'máscaras de teatro', 'f'], 'balance-scale': ['balança', 'balanças', 'f'], 'money-with-wings': ['dinheiro com asas', '', 'm'], 'artist-palette': ['paleta de tintas', 'paletas de tintas', 'f'], 'magic-wand': ['varinha mágica', 'varinhas mágicas', 'f'], 'hiking-boot': ['bota', 'botas', 'f'], 'running-shoe': ['tênis', 'tênis', 'm'], 'purse': ['bolsinha', 'bolsinhas', 'f'], handbag: ['bolsa', 'bolsas', 'f'], 'desert-island': ['ilha', 'ilhas', 'f'], volcano: ['vulcão', 'vulcões', 'm'],
  notebook: ['caderno', 'cadernos', 'm'], 'triangular-ruler': ['esquadro', 'esquadros', 'm'], microscope: ['microscópio', 'microscópios', 'm'], 'test-tube': ['tubo de ensaio', 'tubos de ensaio', 'm'], abacus: ['ábaco', 'ábacos', 'm'],
  wrench: ['chave inglesa', 'chaves inglesas', 'f'], screwdriver: ['chave de fenda', 'chaves de fenda', 'f'], toolbox: ['caixa de ferramentas', 'caixas de ferramentas', 'f'], 'carpentry-saw': ['serrote', 'serrotes', 'm'], 'fire-extinguisher': ['extintor', 'extintores', 'm'],
  flashlight: ['lanterna', 'lanternas', 'f'], battery: ['pilha', 'pilhas', 'f'], 'light-bulb': ['lâmpada', 'lâmpadas', 'f'], 'fuel-pump': ['bomba de gasolina', 'bombas de gasolina', 'f'],
  elephant: ['elefante', 'elefantes', 'm'], lion: ['leão', 'leões', 'm'], tiger: ['tigre', 'tigres', 'm'], giraffe: ['girafa', 'girafas', 'f'], zebra: ['zebra', 'zebras', 'f'], gorilla: ['gorila', 'gorilas', 'm'], hippopotamus: ['hipopótamo', 'hipopótamos', 'm'], rhinoceros: ['rinoceronte', 'rinocerontes', 'm'],
  crocodile: ['jacaré', 'jacarés', 'm'], snake: ['cobra', 'cobras', 'f'], sloth: ['preguiça', 'preguiças', 'f'], peacock: ['pavão', 'pavões', 'm'], lizard: ['lagarto', 'lagartos', 'm'], swan: ['cisne', 'cisnes', 'm'],
  'clown-face': ['palhaço', 'palhaços', 'm'], 'admission-tickets': ['ingresso', 'ingressos', 'm'], loudspeaker: ['alto-falante', 'alto-falantes', 'm'], 'clapper-board': ['claquete', 'claquetes', 'f'],
  'musical-keyboard': ['teclado', 'teclados', 'm'], banjo: ['banjo', 'banjos', 'm'], maracas: ['chocalho', 'chocalhos', 'm'], flute: ['flauta', 'flautas', 'f'], 'long-drum': ['atabaque', 'atabaques', 'm'],
  luggage: ['mala de rodinhas', 'malas de rodinhas', 'f'], briefcase: ['maleta', 'maletas', 'f'], laptop: ['notebook', 'notebooks', 'm'], watch: ['relógio de pulso', 'relógios de pulso', 'm'],
};

export const maiuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const nomeDe = (ic) => {
  if (!NOMES[ic]) throw new Error(`sem nome: ${ic}`);
  return maiuscula(NOMES[ic][0]);
};
const n1 = (v) => Math.round(v * 10) / 10;

export class Cena {
  constructor(id, sorteio, icones) {
    this.id = id;
    this.s = sorteio;
    this.icones = icones;
    this.partes = [];
    this.defs = [];
    this.k = 0;
    this.perguntas = [];
    this.presentes = new Map(); // nome → caixas (tudo o que tem nome na imagem)
    this.zonas = []; // caixas que não podem se cobrir
  }

  // ---------------------------------------------------------------- desenho

  svg(s) { this.partes.push(s); return this; }

  grad(cores, { x2 = 0, y2 = 1, radial = false } = {}) {
    const id = `g${this.id.replace(/\W/g, '')}${this.k += 1}`;
    const paradas = cores.map((c, i) => `<stop offset="${n1((i / (cores.length - 1)) * 100)}%" stop-color="${c}"/>`).join('');
    this.defs.push(radial ? `<radialGradient id="${id}" cx=".35" cy=".3" r=".8">${paradas}</radialGradient>`
      : `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${paradas}</linearGradient>`);
    return `url(#${id})`;
  }

  /** Degradê com as três tonalidades de uma cor. */
  tinta(cor, op) { const [a, b, c] = CORES[cor]; return this.grad([a, b, b, c], op); }

  ret(x, y, w, h, fill, r = 0, extra = '') { return this.svg(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`); }
  elipse(x, y, rx, ry, fill, extra = '') { return this.svg(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`); }
  forma(d, fill, extra = '') { return this.svg(`<path d="${d}" fill="${fill}" ${extra}/>`); }
  linha(d, cor, w, extra = '') { return this.svg(`<path d="${d}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`); }
  sombra(x, y, rx, ry = rx * 0.18, op = 0.22) { return this.elipse(x, y, rx, ry, '#000', `opacity="${op}"`); }
  texto(x, y, t, tam, cor = '#222', extra = '') {
    return this.svg(`<text x="${x}" y="${y}" font-size="${tam}" fill="${cor}" text-anchor="middle" font-family="Arial, 'Liberation Sans', sans-serif" font-weight="900" ${extra}>${t}</text>`);
  }

  /** Um objeto do Fluent Emoji: x é o meio, y é a base, t é o tamanho. Devolve a caixa. */
  icone(nome, x, y, t, { vira = false, gira = 0, sombra = true, opaco = 1, solto = false } = {}) {
    const ic = this.icones.icons[nome];
    if (!ic) throw new Error(`ícone não existe: ${nome}`);
    const p = `i${this.k += 1}_`;
    const corpo = ic.body.replace(/id="([^"]+)"/g, `id="${p}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`).replace(/href="#([^"]+)"/g, `href="#${p}$1"`);
    const w = ic.width ?? this.icones.width ?? 32;
    if (sombra && !solto) this.sombra(x, y - t * 0.05, t * 0.36);
    const cx = x;
    const cy = y - t / 2;
    const tr = [`translate(${n1(cx)} ${n1(cy)})`, gira ? `rotate(${gira})` : '', vira ? 'scale(-1 1)' : '', `scale(${(t / w).toFixed(4)})`, `translate(${-w / 2} ${-w / 2})`].filter(Boolean).join(' ');
    this.svg(`<g transform="${tr}" ${opaco < 1 ? `opacity="${opaco}"` : ''}>${corpo}</g>`);
    return [x - t / 2, y - t, t, t];
  }

  // ---------------------------------------------------------------- registro

  /** Anota que algo com este nome está na imagem (o "não aparecia" nunca usa um nome anotado). */
  anota(nome, caixa, { zona = true } = {}) {
    const n = maiuscula(nome);
    if (!this.presentes.has(n)) this.presentes.set(n, []);
    this.presentes.get(n).push(caixa);
    if (zona) this.zonas.push({ nome: n, caixa });
    return caixa;
  }

  /** Desenha um objeto do Fluent Emoji e já anota o nome dele. */
  poe(nome, x, y, t, op = {}) { return this.anota(NOMES[nome]?.[0] ?? (() => { throw new Error(`sem nome: ${nome}`); })(), this.icone(nome, x, y, t, op)); }

  tem(nome) { return this.presentes.has(maiuscula(nome)); }

  // ---------------------------------------------------------------- perguntas

  marcas(caixas) {
    return caixas.map(([x, y, w, h]) => {
      const [x0, y0] = [Math.max(0, x), Math.max(0, y)];
      return [n1((x0 / LARGURA) * 100), n1((y0 / ALTURA) * 100), n1(((Math.min(LARGURA, x + w) - x0) / LARGURA) * 100), n1(((Math.min(ALTURA, y + h) - y0) / ALTURA) * 100)];
    });
  }

  /** Pergunta de escolher: a certa e três erradas (as primeiras da lista que servirem). */
  qual(pergunta, certa, erradas, caixas = [], dificuldade = 'media') {
    const ops = [];
    for (const e of erradas.map(maiuscula)) if (e !== maiuscula(certa) && !ops.includes(e) && ops.length < 3) ops.push(e);
    if (ops.length < 3) throw new Error(`${this.id}: faltam erradas em "${pergunta}"`);
    this.perguntas.push({ pergunta, certa: maiuscula(certa), erradas: ops, marcas: this.marcas(caixas), dificuldade });
  }

  cor(oQue, certa, caixas, dificuldade = 'facil', paleta = CORES_VIVAS) {
    // as cores que aparecem em outras coisas confundem mais: quem chama pode pôr na frente
    this.qual(`Qual era a cor ${oQue}?`, certa, this.s.embaralhar(paleta), caixas, dificuldade);
  }

  /** Pergunta de contar: quatro números seguidos, com a certa em qualquer posição. */
  quantos(pergunta, n, caixas, dificuldade = 'media') {
    this.perguntas.push({ pergunta, numero: n, marcas: this.marcas(caixas), dificuldade });
  }

  /** "Qual destas coisas aparecia na imagem?": uma que está e três que não estão. */
  aparecia(certa, ausentes, caixas = null, dificuldade = 'facil') {
    const fora = this.s.embaralhar(ausentes.map(nomeDe)).filter((n) => !this.presentes.has(n));
    const c = maiuscula(certa);
    if (!this.presentes.has(c)) throw new Error(`${this.id}: "${c}" não está na imagem`);
    this.qual('Qual destas coisas aparecia na imagem?', c, fora, caixas ?? this.presentes.get(c), dificuldade);
  }

  /** "Qual destas coisas NÃO aparecia?": uma que não está e três que estão. */
  naoAparecia(ausentes, presentes, dificuldade = 'media') {
    const fora = this.s.embaralhar(ausentes.map(nomeDe)).find((n) => !this.presentes.has(n));
    const dentro = this.s.embaralhar(presentes.map(maiuscula));
    for (const d of dentro) if (!this.presentes.has(d)) throw new Error(`${this.id}: "${d}" não está na imagem`);
    this.qual('Qual destas coisas NÃO aparecia na imagem?', fora, dentro, dentro.slice(0, 3).flatMap((d) => this.presentes.get(d).slice(0, 1)), dificuldade);
  }

  montar() {
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="100%" height="100%" viewBox="0 0 ${LARGURA} ${ALTURA}"><defs>${this.defs.join('')}</defs>${this.partes.join('')}</svg>`;
  }
}
