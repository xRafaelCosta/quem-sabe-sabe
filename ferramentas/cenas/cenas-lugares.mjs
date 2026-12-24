// Jogo da Memória: mais cenas (escola, oficina, circo, selva, aeroporto e show). Seguem as mesmas
// regras de cenas.mjs: a pergunta usa o que acabou de ser desenhado, nunca um valor digitado à parte.
import { CORES, CORES_VIVAS, COR_PLURAL, nomeDe } from './desenho.mjs';
import * as o from './objetos.mjs';

const nomes = (lista) => lista.map(nomeDe);

/** Mochila de costas, na cor pedida: x é o meio, y é a base. */
function mochila(c, x, y, t, cor) {
  c.sombra(x, y, t * 0.42, 10);
  c.svg(`<path d="M${x - t * 0.16} ${y - t * 0.92} q${t * 0.16} ${-t * 0.24} ${t * 0.32} 0" fill="none" stroke="${CORES[cor][2]}" stroke-width="${t * 0.07}"/>`);
  c.ret(x - t * 0.4, y - t * 0.94, t * 0.8, t * 0.94, c.tinta(cor), t * 0.26);
  c.ret(x - t * 0.29, y - t * 0.46, t * 0.58, t * 0.38, CORES[cor][0], t * 0.1);
  c.linha(`M${x - t * 0.2} ${y - t * 0.34} H${x + t * 0.2}`, CORES[cor][2], t * 0.05);
  return [x - t * 0.42, y - t * 1.08, t * 0.84, t * 1.1];
}

/** Mala de viagem com alça: x é o meio, y é a base. */
function mala(c, x, y, w, h, cor) {
  c.sombra(x, y, w * 0.52, 10);
  c.svg(`<path d="M${x - w * 0.16} ${y - h} v${-h * 0.14} h${w * 0.32} v${h * 0.14}" fill="none" stroke="#3b4252" stroke-width="10" stroke-linejoin="round"/>`);
  c.ret(x - w / 2, y - h, w, h - 8, c.tinta(cor), 18);
  for (const k of [0.2, 0.8]) { c.ret(x - w / 2 + w * k - 8, y - h, 16, h - 8, CORES[cor][2], 4, 'opacity=".55"'); c.elipse(x - w / 2 + w * k, y - 5, 9, 9, '#1b1d25'); }
  return [x - w / 2, y - h * 1.16, w, h * 1.16];
}

/** Pneu deitado (para empilhar): x é o meio, y é a base. */
function pneu(c, x, y, w) {
  c.ret(x - w / 2, y - 40, w, 40, c.grad(['#4a4e5a', '#1c1e26']), 18);
  for (let i = 0; i < 9; i += 1) c.linha(`M${x - w / 2 + 16 + i * ((w - 32) / 8)} ${y - 33} v26`, '#0e1016', 5);
  return [x - w / 2, y - 40, w, 40];
}

/** Caixa de som de palco: x é o meio, y é a base. */
function caixaDeSom(c, x, y, w, h) {
  c.ret(x - w / 2, y - h, w, h, c.grad(['#3a3e4b', '#16181f']), 10);
  for (const [b, r] of [[0.26, 0.24], [0.68, 0.34]]) { c.elipse(x, y - h * (1 - b), w * r, w * r, '#5b6070'); c.elipse(x, y - h * (1 - b), w * r * 0.78, w * r * 0.78, '#1b1d25'); c.elipse(x, y - h * (1 - b), w * r * 0.3, w * r * 0.3, '#7b8496'); }
  return [x - w / 2, y - h, w, h];
}

// ------------------------------------------------------------------ escola
function escola(c, s, v) {
  c.ret(0, 0, 1600, 650, c.grad([['#fff3d0', '#ffe2a1'], ['#d9f2ff', '#aedcf7'], ['#e6f7dc', '#c3e6ae']][v - 1]));
  c.ret(0, 640, 1600, 260, c.grad(['#d7a672', '#a87440'])); c.ret(0, 628, 1600, 18, '#ffffff');
  for (let y = 700; y < 900; y += 60) c.linha(`M0 ${y} H1600`, '#8f5f30', 3, 'opacity=".35"');
  const [cM1, cM2, cM3, cCart] = s.varios(CORES_VIVAS, 4);
  // lousa: a conta e o dia da semana
  c.ret(486, 66, 640, 354, c.grad(['#b57a42', '#7a4f26']), 12); c.ret(504, 84, 604, 318, c.grad(['#2f6b4f', '#1e4b38']), 6);
  const [a, b] = [s.inteiro(4, 9), s.um([3, 5, 6, 8])];
  c.texto(806, 268, `${a} + ${b} = ?`, 118, '#f7fbf5');
  const dias = ['SEGUNDA-FEIRA', 'TERÇA-FEIRA', 'QUARTA-FEIRA', 'QUINTA-FEIRA', 'SEXTA-FEIRA'];
  const dia = s.um(dias);
  c.texto(806, 148, dia, 46, '#ffe89a');
  c.ret(560, 398, 480, 14, '#8a5a2b', 4); c.ret(600, 388, 60, 10, '#ffffff', 4); c.ret(690, 388, 46, 10, '#ffd1e4', 4);
  const giz = s.um(['star', 'red-apple', 'butterfly', 'soccer-ball']);
  const cxGiz = c.icone(giz, 1040, 386, 84, { sombra: false });
  const hora = s.inteiro(7, 11);
  const rel = o.relogio(c, 1240, 150, 74, hora, v === 1);
  const jan = o.janela(c, 1376, 80, 170, 210, ['sol', 'chuva', 'arco'][v - 1]);
  // estante do canto
  c.ret(50, 150, 350, 486, c.grad(['#b57a42', '#7a4f26']), 10); c.ret(68, 168, 314, 450, '#5a3514', 4);
  for (const y of [310, 456, 602]) c.ret(68, y, 314, 16, '#c58a50');
  const coisas = ['microscope', 'globe-showing-americas', 'abacus', 'telescope', 'magnet', 'test-tube', 'trophy', 'books'];
  const est = s.varios(coisas, 5);
  const cxTopo = c.poe(est[0], 150, 312, 122, { solto: true });
  c.poe(est[1], 300, 312, 122, { solto: true });
  c.poe(est[2], 150, 458, 118, { solto: true }); c.poe(est[3], 300, 458, 118, { solto: true });
  const nLiv = s.inteiro(4, 7);
  const livros = Array.from({ length: nLiv }, (_, i) => o.livro(c, 92 + i * 34, 602, 30, 92 + ((i * 13) % 26), CORES_VIVAS[(i * 3 + v) % 7]));
  // mesa da professora
  c.sombra(806, 706, 260, 18);
  c.ret(560, 520, 492, 184, c.grad(['#e0a868', '#a56c34']), 8); c.ret(540, 500, 532, 30, c.grad(['#f3c78e', '#c08748']), 8);
  const mesa = s.varios(['red-apple', 'potted-plant', 'camera', 'teddy-bear', 'telephone', 'radio'], 4);
  const cxMesaE = c.poe(mesa[0], 640, 508, 112, { solto: true });
  const cxMesaD = c.poe(mesa[1], 970, 508, 112, { solto: true });
  // pote de lápis
  const nLap = s.inteiro(2, 5); const cLap = s.varios(CORES_VIVAS, 5);
  const lapis = Array.from({ length: nLap }, (_, i) => { const x = 806 + (i - (nLap - 1) / 2) * 21; c.ret(x - 7, 392 + (i % 2) * 8, 14, 90, CORES[cLap[i]][1], 2); c.forma(`M${x - 7} ${392 + (i % 2) * 8} L${x} ${370 + (i % 2) * 8} L${x + 7} ${392 + (i % 2) * 8} Z`, '#f6d3a6'); return [x - 9, 368, 18, 110]; });
  c.ret(748, 440, 116, 68, c.grad(['#9fb6d8', '#56709b']), 8);
  // carteiras com as mochilas
  const cads = [[240, cM1], [806, cM2], [1370, cM3]];
  const mochs = cads.map(([x, cor]) => {
    c.sombra(x, 884, 190, 16);
    c.ret(x - 170, 790, 18, 92, '#6f7788', 4); c.ret(x + 152, 790, 18, 92, '#6f7788', 4);
    const cx = mochila(c, x - 70, 778, 134, cor);
    c.ret(x - 190, 772, 380, 26, c.tinta(cCart), 8);
    return cx;
  });
  const material = s.varios(['scissors', 'triangular-ruler', 'notebook', 'artist-palette', 'sunglasses', 'soccer-ball'], 5);
  const cxMat = [0, 1, 2].map((i) => c.poe(material[i], cads[i][0] + 90, 778, 100, { solto: true }));

  c.qual('Que conta estava escrita na lousa?', `${a} + ${b}`, [`${a} + ${b + 1}`, `${b + 1} + ${b}`, `${a - 1} + ${b}`, `${a + 1} + ${b + 2}`], [[590, 160, 430, 130]], 'media');
  c.qual('Que dia da semana estava na lousa?', dia.charAt(0) + dia.slice(1).toLowerCase(), s.embaralhar(dias).map((d) => d.charAt(0) + d.slice(1).toLowerCase()), [[600, 100, 412, 62]], 'media');
  c.qual('O que estava desenhado no canto da lousa?', nomeDe(giz), nomes(['star', 'red-apple', 'butterfly', 'soccer-ball']), [cxGiz], 'dificil');
  c.qual('Que horas o relógio da sala marcava?', o.horaPorExtenso(hora, v === 1), s.embaralhar([7, 8, 9, 10, 11, 12]).map((h) => o.horaPorExtenso(h, v === 1)), [rel], 'dificil');
  c.qual('O que dava para ver pela janela da sala?', o.TEMPOS_JANELA[['sol', 'chuva', 'arco'][v - 1]], s.embaralhar(Object.values(o.TEMPOS_JANELA)), [jan], 'facil');
  c.qual('O que estava na mesa da professora, à esquerda?', nomeDe(mesa[0]), nomes([mesa[1], mesa[2], mesa[3]]), [cxMesaE]);
  c.qual('O que estava na mesa da professora, à direita?', nomeDe(mesa[1]), nomes([mesa[0], mesa[3], mesa[2]]), [cxMesaD]);
  c.quantos('Quantos lápis estavam no pote?', nLap, lapis);
  c.quantos('Quantos livros estavam em pé na estante?', nLiv, livros, 'dificil');
  c.cor('da mochila do meio', cM2, [mochs[1]]);
  c.cor('da mochila da esquerda', cM1, [mochs[0]], 'media');
  c.cor('das carteiras dos alunos', cCart, cads.map(([x]) => [x - 190, 772, 380, 26]), 'dificil');
  c.qual('O que estava no alto da estante, do lado esquerdo?', nomeDe(est[0]), nomes([est[1], est[2], est[3]]), [cxTopo], 'dificil');
  c.qual('O que estava ao lado da mochila da direita?', nomeDe(material[2]), nomes([material[0], material[1], material[3]]), [cxMat[2]], 'dificil');
  c.naoAparecia([est[4], material[3], material[4]], [est[0], est[1], est[2], material[0], material[1]].map(nomeDe));
}

// ------------------------------------------------------------------ oficina
function oficina(c, s, v) {
  c.ret(0, 0, 1600, 660, c.grad([['#dfe6ee', '#b9c4d2'], ['#f4e3c8', '#dcc196'], ['#d8ecdf', '#aacdb6']][v - 1]));
  for (let y = 40; y < 640; y += 60) for (let x = ((y / 60) % 2 | 0) * 60 - 60; x < 1600; x += 120) c.svg(`<rect x="${x}" y="${y}" width="120" height="60" fill="none" stroke="#ffffff" stroke-width="4" opacity=".45"/>`);
  c.ret(0, 650, 1600, 250, c.grad(['#8b919e', '#5d636f']));
  for (const [x, y, r] of [[300, 850, 90], [1180, 868, 70]]) c.elipse(x, y, r, r * 0.2, '#2b2e38', 'opacity=".45"');
  const [cCar, cPorta, cBal] = s.varios(CORES_VIVAS, 3);
  const donos = ['OFICINA DO BETO', 'OFICINA DA LU', 'OFICINA DO TONHO', 'OFICINA DA CIDA'];
  const dono = s.um(donos);
  const cxPlaca = o.placa(c, 800, 34, 620, 92, dono, { tam: 54, fundo: '#28324a', fundo2: '#161d2e', cor: '#ffe14d' });
  // painel com as ferramentas penduradas, da esquerda para a direita
  c.ret(70, 170, 620, 250, c.grad(['#c98f55', '#8a5a2b']), 12); c.ret(86, 186, 588, 218, '#e7c79c', 6);
  for (let x = 106; x < 670; x += 34) for (let y = 206; y < 400; y += 34) c.elipse(x, y, 3, 3, '#a8763f');
  const todas = ['hammer', 'wrench', 'screwdriver', 'carpentry-saw', 'axe', 'flashlight'];
  const fer = s.varios(todas, 4);
  const cxFer = fer.map((ic, i) => c.poe(ic, 160 + i * 146, 366, 132, { solto: true }));
  const hora = s.inteiro(1, 11);
  const rel = o.relogio(c, 800, 270, 76, hora, v === 2);
  // porta de rolo
  c.ret(930, 160, 440, 494, c.tinta(cPorta), 8); for (let y = 200; y < 640; y += 46) c.linha(`M930 ${y} H1370`, CORES[cPorta][2], 5, 'opacity=".6"');
  const aberto = v !== 2;
  const cxAberto = o.placa(c, 1150, 250, 240, 74, aberto ? 'ABERTO' : 'FECHADO', { tam: 42, fundo: '#ffffff', fundo2: '#dfe3ee', cor: aberto ? '#1b7a33' : '#c21f25' });
  // calendário com o número do dia
  const dia = s.inteiro(3, 28);
  c.ret(1430, 190, 124, 140, '#ffffff', 8, 'stroke="#c9ced9" stroke-width="4"'); c.ret(1430, 190, 124, 36, '#e5262b', 8); c.texto(1492, 300, dia, 66, '#2b2e38');
  // bancada
  c.ret(70, 520, 620, 24, c.grad(['#d9a066', '#97612e']), 6); c.ret(92, 544, 24, 126, '#7a4f26'); c.ret(644, 544, 24, 126, '#7a4f26');
  const sobre = s.varios(['radio', 'toolbox', 'battery', 'light-bulb', 'telephone'], 4);
  const cxSobre = [0, 1].map((i) => c.poe(sobre[i], 200 + i * 320, 526, 118, { solto: true }));
  // pilha de pneus
  const nPn = s.inteiro(3, 6);
  c.sombra(1480, 720, 100, 14);
  const pneus = Array.from({ length: nPn }, (_, i) => pneu(c, 1480 + (i % 2) * 6, 720 - i * 42, 176));
  const bicho = s.varios(['cat', 'dog', 'parrot', 'duck', 'rooster'], 4);
  // carro no meio, com a placa
  const car = o.carro(c, 800, 858, 620, cCar);
  const placas = ['ZEQ 1234', 'BOL 2580', 'SOL 7070', 'LUA 3690', 'GOL 1010', 'MAR 5432'];
  const placa = s.varios(placas, 4);
  c.ret(716, 772, 170, 46, '#ffffff', 6, 'stroke="#2b2e38" stroke-width="4"'); c.texto(801, 807, placa[0], 31, '#1b1d25');
  const cxBicho = c.poe(bicho[0], 1230, 850, 150);
  const roda = s.varios(['motor-scooter', 'bicycle', 'tractor', 'motorcycle'], 4);
  const cxRoda = c.poe(roda[0], 240, 850, 230);
  // baldes de tinta
  const nBal = s.inteiro(1, 3);
  const baldes = Array.from({ length: nBal }, (_, i) => { const x = 1370 + i * 84; c.sombra(x, 878, 40, 8); c.svg(`<path d="M${x - 32} 812 q32 -62 64 0" fill="none" stroke="#e8ebf2" stroke-width="6"/>`); c.ret(x - 34, 806, 68, 72, c.grad(['#eef0f5', '#a9b1c0'], { x2: 1, y2: 0 }), 6); c.ret(x - 34, 828, 68, 32, CORES[cBal][1]); c.elipse(x, 808, 34, 11, '#8a92a3'); c.elipse(x, 808, 28, 8, CORES[cBal][1]); return [x - 38, 776, 76, 104]; });

  c.cor('do carro que estava na oficina', cCar, [car]);
  c.cor('do portão da oficina', cPorta, [[930, 160, 440, 494]], 'media');
  c.cor(nBal > 1 ? 'dos baldes de tinta' : 'do balde de tinta', cBal, baldes, 'dificil');
  c.qual('Qual era o nome da oficina?', dono.replace('OFICINA ', '').replace(/^D(.) (.)(.*)$/, (_, g, i, r) => `Oficina d${g.toLowerCase()} ${i}${r.toLowerCase()}`), donos.map((d) => d.replace('OFICINA ', '').replace(/^D(.) (.)(.*)$/, (_, g, i, r) => `Oficina d${g.toLowerCase()} ${i}${r.toLowerCase()}`)), [cxPlaca], 'facil');
  c.quantos('Quantos pneus estavam empilhados?', nPn, pneus);
  c.qual('O que estava pendurado na ponta esquerda do painel?', nomeDe(fer[0]), nomes([fer[1], fer[2], fer[3]]), [cxFer[0]]);
  c.qual('O que estava pendurado na ponta direita do painel?', nomeDe(fer[3]), nomes([fer[2], fer[1], fer[0]]), [cxFer[3]], 'dificil');
  c.qual('Qual destas coisas NÃO estava pendurada no painel?', nomeDe(todas.find((x) => !fer.includes(x))), nomes(s.embaralhar(fer)), cxFer);
  c.qual('O que estava escrito na placa do portão?', aberto ? 'Aberto' : 'Fechado', ['Aberto', 'Fechado', 'Volto já', 'Vende-se', 'Cuidado'], [cxAberto], 'facil');
  c.qual('Qual era a placa do carro?', placa[0], placa.slice(1), [[716, 772, 170, 46]], 'dificil');
  c.qual('Que bicho estava na oficina?', nomeDe(bicho[0]), nomes(bicho.slice(1)), [cxBicho], 'facil');
  c.qual('O que estava estacionado ao lado do carro?', nomeDe(roda[0]), nomes(roda.slice(1)), [cxRoda], 'facil');
  c.qual('O que estava em cima da bancada, à esquerda?', nomeDe(sobre[0]), nomes([sobre[1], sobre[2], sobre[3]]), [cxSobre[0]], 'dificil');
  c.qual('Que dia o calendário da parede marcava?', `Dia ${dia}`, s.embaralhar([dia - 2, dia + 3, dia + 10, dia - 1, dia - 9].filter((d) => d >= 1 && d <= 31)).map((d) => `Dia ${d}`), [[1430, 190, 124, 140]], 'dificil');
  c.qual('Que horas o relógio da oficina marcava?', o.horaPorExtenso(hora, v === 2), s.embaralhar([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).map((h) => o.horaPorExtenso(h, v === 2)), [rel], 'dificil');
}

// ------------------------------------------------------------------ circo
function circo(c, s, v) {
  const [cLona, cTap, cCort, cBol, cPe] = s.varios(CORES_VIVAS, 5);
  c.ret(0, 0, 1600, 900, c.grad(['#2a1140', '#6a2a7a']));
  // a lona por dentro: gomos que saem do alto
  for (let i = 0; i < 12; i += 1) { const x0 = -300 + i * 184; c.forma(`M800 -60 L${x0} 420 H${x0 + 184} Z`, i % 2 ? '#fff3df' : CORES[cLona][1]); }
  for (let i = 0; i < 20; i += 1) c.forma(`M${i * 80} 418 h80 l-40 52 z`, i % 2 ? CORES[cLona][1] : '#fff3df');
  // cortina do fundo
  c.ret(540, 300, 520, 390, c.tinta(cCort)); for (let x = 575; x < 1050; x += 52) c.linha(`M${x} 306 V684`, CORES[cCort][2], 6, 'opacity=".5"');
  const nome = s.um(['CIRCO ALEGRIA', 'CIRCO ESTRELA', 'CIRCO PIPOCA', 'CIRCO TROVÃO']);
  const cxNome = o.placa(c, 800, 232, 520, 92, nome, { tam: 56, fundo: '#ffe14d', fundo2: '#ff9f1c', cor: '#7a1022' });
  // arquibancada e picadeiro
  c.ret(0, 640, 1600, 260, c.grad(['#d79a4d', '#a36a28']));
  c.elipse(800, 800, 690, 128, CORES[cTap][2]); c.elipse(800, 790, 690, 122, CORES[cTap][1]); c.elipse(800, 790, 610, 98, '#f1cd8a');
  // malabares: bolas em arco sobre o palhaço
  const nBol = s.inteiro(3, 7);
  const cx = c.poe('clown-face', 800, 660, 170, { solto: true });
  c.forma('M720 838 Q730 650 800 650 Q870 650 880 838 Z', c.tinta(cPe)); for (const y of [700, 742, 784]) c.elipse(800, y, 11, 11, '#ffffff');
  c.linha('M742 716 Q650 690 640 606 M858 716 Q950 690 960 606', CORES[cPe][1], 34); c.elipse(640, 596, 22, 22, '#fff'); c.elipse(960, 596, 22, 22, '#fff');
  const bolas = Array.from({ length: nBol }, (_, i) => { const a = Math.PI * (1 - (i + 0.5) / nBol); const x = 800 + Math.cos(a) * 205; const y = 566 - Math.sin(a) * 150; c.elipse(x, y, 29, 29, c.grad([CORES[cBol][0], CORES[cBol][1], CORES[cBol][2]], { radial: true })); return [x - 31, y - 31, 62, 62]; });
  c.zonas.pop(); c.zonas.push({ nome: 'Palhaço', caixa: cx });
  // mágica à esquerda
  c.sombra(300, 800, 120, 14); c.ret(200, 660, 200, 140, c.grad(['#4a2a86', '#271250']), 8); c.icone('star', 300, 772, 84, { sombra: false });
  const sai = s.varios(['rabbit', 'duck', 'frog', 'cat', 'parrot'], 4);
  // sai de dentro da cartola, então os dois se cobrem de propósito
  const cxSai = c.anota(nomeDe(sai[0]), c.icone(sai[0], 300, 572, 112, { solto: true }), { zona: false });
  c.poe('top-hat', 300, 668, 146, { solto: true, gira: 180 });
  // peso do forte à direita
  const kg = s.um([50, 100, 200, 500]);
  c.sombra(1280, 806, 170, 14); c.ret(1150, 726, 260, 22, '#9aa3b5', 8);
  for (const x of [1160, 1400]) { c.elipse(x, 737, 68, 68, c.grad(['#5b6070', '#1b1d25'], { radial: true })); c.texto(x, 752, kg, 42, '#ffffff'); }
  // lanche, ingressos e plateia
  const lan = s.varios(['popcorn', 'hot-dog', 'ice-cream', 'doughnut', 'pizza', 'hamburger'], 4);
  const cxLan = c.poe(lan[0], 120, 880, 140);
  const coisa = s.varios(['drum', 'trumpet', 'accordion', 'magic-wand', 'crystal-ball'], 4);
  const cxCoisa = c.poe(coisa[0], 1480, 880, 150);
  const nEst = s.inteiro(2, 5);
  const est = [[90, 560], [1510, 560], [430, 590], [1170, 540], [190, 520]].slice(0, nEst).map(([x, y]) => c.poe('star', x, y, 76, { solto: true }));
  const nBal = s.inteiro(1, 4);
  const [cB] = s.varios(CORES_VIVAS.filter((k) => k !== cLona && k !== cBol), 1);
  const bal = [[470, 726], [1120, 640], [1260, 610], [1400, 620]].slice(0, nBal).map(([x, y]) => o.balao(c, x, y - 20, 86, cB, y + 80));

  c.quantos('Quantas bolas o palhaço jogava para o alto?', nBol, bolas);
  c.cor('das bolas do palhaço', cBol, bolas);
  c.cor('da roupa do palhaço', cPe, [[640, 600, 320, 240]], 'media');
  c.qual('Além do branco, qual era a cor da lona do circo?', cLona, s.embaralhar(CORES_VIVAS), [[0, 0, 1600, 230]], 'media');
  c.cor('da cortina do fundo', cCort, [[540, 330, 520, 340]], 'media');
  c.cor('da borda do picadeiro', cTap, [[110, 668, 1380, 254]], 'dificil');
  c.qual('Qual era o nome do circo?', `Circo ${nome.slice(6).charAt(0)}${nome.slice(7).toLowerCase()}`, ['Circo Alegria', 'Circo Estrela', 'Circo Pipoca', 'Circo Trovão'], [cxNome], 'facil');
  c.qual('Que bicho saía da cartola do mágico?', nomeDe(sai[0]), nomes(sai.slice(1)), [cxSai], 'facil');
  c.qual('Que número estava escrito no peso?', String(kg), ['50', '100', '200', '500'], [[1092, 669, 376, 136]], 'media');
  c.qual('Que lanche estava no canto esquerdo?', nomeDe(lan[0]), nomes(lan.slice(1)), [cxLan], 'media');
  c.qual('O que estava no canto direito do picadeiro?', nomeDe(coisa[0]), nomes(coisa.slice(1)), [cxCoisa], 'dificil');
  c.quantos(nBal > 1 ? `Quantos balões ${COR_PLURAL[cB]} apareciam no circo?` : 'Quantos balões de gás apareciam no circo?', nBal, bal, 'media');
  c.quantos('Quantas estrelas enfeitavam o fundo, sem contar a da mesa?', nEst, est, 'dificil');
}

// ------------------------------------------------------------------ selva
function selva(c, s, v) {
  c.ret(0, 0, 1600, 560, c.grad([['#7fd3ff', '#e4f8d8'], ['#ff9a5a', '#ffe7a8'], ['#141b4d', '#3f5fa0']][v - 1]));
  if (v === 3) { for (let i = 0; i < 26; i += 1) c.elipse((i * 227) % 1600, 20 + ((i * 89) % 260), 3, 3, '#fff'); }
  c.elipse(1240, 130, 66, 66, v === 3 ? '#fff3b0' : '#ffdc3a'); c.elipse(1240, 130, 96, 96, '#fff3b0', 'opacity=".25"');
  for (const [x, y, r] of [[120, 520, 260], [520, 560, 300], [1010, 540, 280], [1480, 530, 270]]) c.elipse(x, y, r, 200, ['#5fae57', '#7a9a3f', '#254f4a'][v - 1]);
  c.ret(0, 540, 1600, 360, c.grad([['#79c653', '#3f8f3a'], ['#a8b84a', '#6c8a30'], ['#2f6b4f', '#1b4436']][v - 1]));
  // rio
  c.forma('M0 730 Q300 690 620 736 T1230 730 T1600 700 V850 Q1300 880 980 850 T400 860 T0 850 Z', c.grad(['#4cc3e8', '#1a7db8'])); c.linha('M90 780 q30 -12 60 0 q30 12 60 0 M700 800 q30 -12 60 0 q30 12 60 0 M1290 770 q30 -12 60 0 q30 12 60 0', '#ffffff', 5, 'opacity=".55"');
  // árvore grande com o galho
  c.forma('M70 640 Q120 420 96 60 H250 Q230 420 300 640 Z', c.grad(['#8a5a2b', '#5a3716'], { x2: 1, y2: 0 }));
  c.forma('M226 270 Q420 230 640 262 Q650 280 640 292 Q430 270 226 320 Z', '#7a4c22');
  for (const [x, y, r] of [[60, 60, 170], [250, 40, 180], [430, 60, 130]]) c.elipse(x, y, r, r * 0.55, c.grad(['#66c04f', '#1f7a35'], { radial: true }));
  const noGalho = s.varios(['parrot', 'sloth', 'owl', 'snake', 'monkey'], 4);
  const cxGalho = c.poe(noGalho[0], 500, 272, 150, { solto: true });
  // palmeiras
  const nPal = s.inteiro(2, 4);
  const palm = [[1500, 610], [1340, 590], [960, 580], [760, 575]].slice(0, nPal).map(([x, y], i) => c.icone('palm-tree', x, y, 270 - i * 14));
  // os bichos do capim
  const [gd1, gd2, gd3, ...fora] = s.varios(['elephant', 'lion', 'tiger', 'giraffe', 'zebra', 'gorilla', 'rhinoceros'], 7);
  const cxG1 = c.poe(gd1, 420, 706, 220);
  const cxG2 = c.poe(gd2, 860, 720, 210);
  const cxG3 = c.poe(gd3, 1210, 716, 210);
  const agua = s.varios(['crocodile', 'hippopotamus', 'duck', 'swan', 'turtle'], 4);
  const cxAgua = c.poe(agua[0], 560, 838, 158, { solto: true });
  const nBorb = s.inteiro(2, 5);
  const borb = [[330, 420], [640, 450], [1080, 420], [900, 330], [1420, 300]].slice(0, nBorb).map(([x, y]) => c.poe('butterfly', x, y, 68, { solto: true }));
  const nCog = s.inteiro(1, 4);
  const cog = [[90, 896], [200, 890], [310, 898], [1130, 898]].slice(0, nCog).map(([x, y]) => c.poe('mushroom', x, y, 72));
  // acampamento do explorador e a canoa
  const [cBar, cCan] = s.varios(CORES_VIVAS.filter((k) => k !== 'Verde'), 2);
  const cxBar = o.barraca(c, 1480, 716, 200, cBar);
  c.forma('M900 790 Q1050 880 1210 790 Q1190 852 1130 858 H980 Q920 852 900 790 Z', c.tinta(cCan)); c.linha('M960 812 H1150', CORES[cCan][2], 6);
  const canoa = [900, 780, 310, 84];
  const nCanoa = s.varios(['camera', 'backpack', 'basket', 'guitar', 'teddy-bear'], 4);
  const cxNaCanoa = c.poe(nCanoa[0], 1056, 816, 96, { solto: true });
  const chao = s.varios(['frog', 'hedgehog', 'peacock', 'lizard', 'rabbit'], 4);
  const cxChao = c.poe(chao[0], 1440, 890, 116);

  c.qual('Que bicho estava no galho da árvore?', nomeDe(noGalho[0]), nomes(noGalho.slice(1)), [cxGalho], 'facil');
  c.qual('Que bicho estava dentro do rio?', nomeDe(agua[0]), nomes(agua.slice(1)), [cxAgua], 'facil');
  c.qual('Que bicho grande estava mais à esquerda?', nomeDe(gd1), nomes([gd2, gd3, fora[0]]), [cxG1]);
  c.qual('Que bicho grande estava no meio?', nomeDe(gd2), nomes([gd3, gd1, fora[1]]), [cxG2]);
  c.qual('Que bicho grande estava mais perto da barraca?', nomeDe(gd3), nomes([gd1, gd2, fora[2]]), [cxG3], 'dificil');
  c.qual('Qual destes bichos NÃO estava na selva?', nomeDe(fora[3]), nomes([gd1, gd2, gd3]), [cxG1, cxG2, cxG3]);
  c.quantos('Quantas borboletas voavam na selva?', nBorb, borb);
  c.quantos('Quantas palmeiras apareciam?', nPal, palm, 'dificil');
  c.quantos('Quantos cogumelos apareciam no chão?', nCog, cog, 'dificil');
  c.cor('da barraca do explorador', cBar, [cxBar]);
  c.cor('da canoa', cCan, [canoa]);
  c.qual('O que estava dentro da canoa?', nomeDe(nCanoa[0]), nomes(nCanoa.slice(1)), [cxNaCanoa]);
  c.qual('Que bichinho estava no canto de baixo, à direita?', nomeDe(chao[0]), nomes(chao.slice(1)), [cxChao], 'dificil');
  c.qual('Como estava o céu na selva?', ['Azul, com sol', 'Laranja, de fim de tarde', 'Escuro, com lua'][v - 1], ['Azul, com sol', 'Laranja, de fim de tarde', 'Escuro, com lua', 'Cinza, com chuva'], [[1144, 34, 192, 192]], 'facil');
}

// ------------------------------------------------------------------ aeroporto
function aeroporto(c, s, v) {
  const [cAv, cM1, cM2, cM3, cM4, cCad] = s.varios(CORES_VIVAS, 6);
  c.ret(0, 0, 1600, 620, c.grad(['#eef2f8', '#cdd6e4']));
  c.ret(0, 610, 1600, 290, c.grad(['#aeb8c9', '#7f8aa0'])); for (let x = -200; x < 1700; x += 200) c.linha(`M${x + 120} 610 L${x} 900`, '#ffffff', 4, 'opacity=".25"');
  // vidro com a pista
  const tempo = [['#5fc0ff', '#d3f0ff'], ['#ff9f6b', '#ffe3b0'], ['#0c1440', '#34468f']][v - 1];
  c.ret(640, 60, 910, 380, '#ffffff', 12); c.ret(656, 76, 878, 348, c.grad(tempo), 4); c.ret(656, 350, 878, 74, v === 3 ? '#2b3550' : '#7b8496'); for (let x = 680; x < 1520; x += 110) c.ret(x, 384, 62, 9, '#fff3b0');
  if (v === 3) for (let i = 0; i < 16; i += 1) c.elipse(670 + ((i * 157) % 850), 90 + ((i * 61) % 150), 3, 3, '#fff');
  else { o.nuvem(c, 780, 140, 150); o.nuvem(c, 1400, 130, 170); }
  // avião de lado: o que muda é a cor da cauda e da faixa
  c.forma('M800 268 Q800 236 850 234 H1330 Q1420 240 1440 286 Q1420 322 1330 322 H880 Q820 318 800 268 Z', c.grad(['#ffffff', '#cfd6e2'])); c.forma('M806 256 L770 138 H838 L910 236 Z', c.tinta(cAv)); c.ret(822, 284, 600, 13, CORES[cAv][1], 4);
  for (let x = 900; x < 1330; x += 36) c.ret(x, 252, 18, 20, '#5a7bb0', 7); c.forma('M1364 250 h38 q18 10 24 22 h-62 Z', '#5a7bb0');
  c.forma('M1080 298 L980 368 H1050 L1190 298 Z', '#aeb8c9'); for (const x of [940, 1130, 1160, 1350]) { c.ret(x - 3, 320, 6, 26, '#4a4e5a'); c.elipse(x, 352, 13, 13, '#1c1e26'); }
  const cxAv = [766, 134, 678, 234];
  for (const x of [872, 1090, 1310]) c.ret(x, 76, 10, 348, '#ffffff', 0, 'opacity=".8"');
  // painel dos voos
  const cidades = s.varios(['RECIFE', 'MANAUS', 'NATAL', 'BELÉM', 'LISBOA', 'PARIS', 'MIAMI', 'CURITIBA'], 6);
  const horas = s.varios(['07:15', '08:40', '10:30', '12:05', '14:20', '16:45', '18:10', '21:55'], 4);
  c.ret(50, 60, 540, 300, c.grad(['#2b3040', '#12151e']), 14); c.texto(320, 112, 'PARTIDAS', 40, '#ffe14d');
  const linhas = [0, 1, 2].map((i) => { const y = 176 + i * 74; c.ret(70, y - 44, 500, 62, '#ffffff', 6, 'opacity=".08"'); c.texto(205, y, cidades[i], 42, '#ffffff'); c.texto(480, y, horas[i], 42, '#7cf5c3'); return [70, y - 44, 500, 62]; });
  const portao = s.inteiro(2, 9);
  const cxPor = o.placa(c, 320, 388, 330, 84, `PORTÃO ${portao}`, { tam: 48, fundo: '#ffce1f', fundo2: '#f0a800', cor: '#1b1d25' });
  // cadeiras com coisas esquecidas
  const nCad = s.inteiro(3, 5);
  const cads = Array.from({ length: nCad }, (_, i) => { const x = 96 + i * 104; c.ret(x, 506, 90, 88, c.tinta(cCad), 12); c.ret(x, 586, 90, 26, CORES[cCad][2], 8); c.ret(x + 12, 612, 8, 50, '#4a4e5a'); c.ret(x + 70, 612, 8, 50, '#4a4e5a'); return [x, 506, 90, 110]; });
  const esq = s.varios(['teddy-bear', 'billed-cap', 'headphone', 'sunglasses', 'camera', 'umbrella', 'books'], 5);
  const cxEsq = c.poe(esq[0], 141, 594, 82, { solto: true });
  c.poe(esq[1], 141 + 104 * 2, 594, 82, { solto: true });
  // balcão com planta e telefone
  const balcao = s.varios(['potted-plant', 'laptop', 'telephone', 'cactus', 'bouquet'], 4);
  c.ret(1230, 540, 320, 120, c.grad(['#4d6fae', '#2a4378']), 10); c.ret(1214, 522, 352, 26, '#ffffff', 8);
  const cxBal = c.poe(balcao[0], 1390, 530, 124, { solto: true });
  // esteira com as malas em ordem
  c.ret(120, 806, 1400, 74, c.grad(['#4a4e5a', '#1c1e26']), 36); for (let x = 170; x < 1500; x += 74) c.linha(`M${x} 818 v50`, '#6a6f7c', 5);
  const malas = [[260, 180, 128, cM1], [560, 220, 168, cM2], [880, 180, 132, cM3], [1180, 200, 150, cM4]].map(([x, w, h, cor]) => mala(c, x, 822, w, h, cor));
  const bicho = s.varios(['cat', 'parrot', 'dog', 'turtle', 'rabbit'], 4);
  const cxBicho = c.poe(bicho[0], 1400, 820, 130, { solto: true });

  c.cor('da cauda do avião', cAv, [cxAv]);
  c.qual('Qual era o número do portão?', `Portão ${portao}`, s.embaralhar([2, 3, 4, 5, 6, 7, 8, 9]).map((n) => `Portão ${n}`), [cxPor], 'facil');
  const nomeCidade = (t) => t.charAt(0) + t.slice(1).toLowerCase();
  c.qual('Qual era a primeira cidade do painel?', nomeCidade(cidades[0]), [cidades[1], cidades[2], cidades[3]].map(nomeCidade), [linhas[0]], 'media');
  c.qual('Que cidade NÃO estava no painel de partidas?', nomeCidade(cidades[4]), [cidades[0], cidades[1], cidades[2]].map(nomeCidade), linhas, 'media');
  c.qual(`A que horas saía o voo para ${nomeCidade(cidades[1])}?`, horas[1], [horas[0], horas[2], horas[3]], [linhas[1]], 'dificil');
  c.cor('da primeira mala da esteira, à esquerda', cM1, [malas[0]], 'media');
  c.cor('da maior mala da esteira', cM2, [malas[1]], 'media');
  c.cor('das cadeiras da espera', cCad, cads, 'media');
  c.quantos('Quantas cadeiras apareciam na espera?', nCad, cads, 'dificil');
  c.qual('Que bicho passeava na esteira das malas?', nomeDe(bicho[0]), nomes(bicho.slice(1)), [cxBicho], 'facil');
  c.qual('O que esqueceram na primeira cadeira?', nomeDe(esq[0]), nomes([esq[1], esq[2], esq[3]]), [cxEsq], 'dificil');
  c.qual('O que estava em cima do balcão azul?', nomeDe(balcao[0]), nomes(balcao.slice(1)), [cxBal]);
  c.qual('Como estava o céu lá fora, na pista?', ['Azul, de dia', 'Laranja, de fim de tarde', 'Escuro, de noite'][v - 1], ['Azul, de dia', 'Laranja, de fim de tarde', 'Escuro, de noite', 'Branco, com neve'], [[656, 76, 878, 160]], 'facil');
  c.naoAparecia([esq[2], esq[3], esq[4], balcao[1]], [esq[0], esq[1], balcao[0], bicho[0]].map(nomeDe));
}

// ------------------------------------------------------------------ show
function show(c, s, v) {
  const [cCort, cLuz, cPal, cBat, cTel] = s.varios(CORES_VIVAS, 5);
  c.ret(0, 0, 1600, 900, c.grad(['#0f0b24', '#2a1a4a']));
  // telão com o nome da banda
  c.ret(430, 110, 740, 260, '#3b4252', 14); c.ret(446, 126, 708, 228, c.tinta(cTel), 8);
  const bandas = ['Banda Luar', 'Trio Caju', 'Os Trovões', 'Som da Vila'];
  const banda = s.um(bandas);
  c.texto(800, 262, banda.toUpperCase(), 92, '#ffffff', 'stroke="#1b1d25" stroke-width="6" paint-order="stroke"');
  c.ret(0, 640, 1600, 150, c.tinta(cPal)); c.ret(0, 780, 1600, 120, '#0b0817'); c.ret(0, 774, 1600, 14, '#ffffff', 0, 'opacity=".5"');
  // refletores e os fachos
  const nRef = s.inteiro(3, 6);
  c.ret(330, 34, 940, 18, '#6f7788', 6);
  const refs = Array.from({ length: nRef }, (_, i) => { const x = 380 + i * (840 / (nRef - 1)); c.forma(`M${x - 20} 92 L${x - 120} 640 H${x + 120} L${x + 20} 92 Z`, CORES[cLuz][0], 'opacity=".16"'); c.ret(x - 24, 48, 48, 46, '#1b1d25', 8); c.elipse(x, 94, 24, 9, CORES[cLuz][0]); return [x - 28, 44, 56, 62]; });
  // cortinas dos lados
  for (const [a, b] of [[0, 1], [1600, -1]]) { c.forma(`M${a} 0 H${a + b * 280} Q${a + b * 250} 330 ${a + b * 130} 640 H${a} Z`, c.tinta(cCort)); for (const k of [60, 120, 180]) c.linha(`M${a + b * k} 0 Q${a + b * k * 0.95} 330 ${a + b * k * 0.55} 636`, CORES[cCort][2], 6, 'opacity=".5"'); }
  // caixas de som
  const nCx = s.um([2, 4]);
  const caixas = [[110, 0], [1490, 0], [110, 1], [1490, 1]].slice(0, nCx).map(([x, k]) => caixaDeSom(c, x, 700 - k * 156, 140, 152));
  // bateria no meio, com o símbolo
  const simb = s.varios(['star', 'butterfly', 'sunflower', 'rocket', 'cherries'], 4);
  for (const x of [660, 940]) { c.linha(`M${x} 500 V700`, '#c9ced9', 6); c.elipse(x, 500, 66, 12, '#ffd34d'); }
  c.elipse(720, 560, 52, 40, c.tinta(cBat)); c.elipse(880, 560, 52, 40, c.tinta(cBat)); c.elipse(720, 542, 52, 15, '#f7f7fb'); c.elipse(880, 542, 52, 15, '#f7f7fb');
  c.sombra(800, 742, 130, 14); c.elipse(800, 636, 104, 104, c.tinta(cBat)); c.elipse(800, 636, 84, 84, '#fdfdff'); const cxSimb = c.icone(simb[0], 800, 686, 104, { sombra: false });
  const bateria = [594, 490, 412, 252];
  // instrumentos dos dois lados
  const ins = s.varios(['guitar', 'accordion', 'violin', 'saxophone', 'trumpet', 'musical-keyboard', 'banjo'], 6);
  const cxI1 = c.poe(ins[0], 330, 748, 190);
  const cxI2 = c.poe(ins[1], 520, 752, 160);
  const cxI3 = c.poe(ins[2], 1120, 752, 170);
  const mas = s.varios(['parrot', 'cat', 'dog', 'monkey', 'owl', 'frog'], 4);
  const cxMas = c.poe(mas[0], 1310, 750, 160);
  // plateia de costas, com placas de coração
  const pub = s.varios(CORES_VIVAS, 7);
  for (let i = 0; i < 14; i += 1) { const x = 60 + i * 114; c.elipse(x, 880, 42, 44, ['#5a3a24', '#2b1a10', '#8a5a2b', '#d9a566', '#1c1210'][i % 5]); c.ret(x - 50, 896, 100, 40, CORES[pub[i % 7]][1], 20); }
  const nEst = s.inteiro(2, 5);
  const bas = [[250, 830], [520, 836], [800, 830], [1090, 836], [1380, 830]].slice(0, nEst).map(([x, y]) => { c.linha(`M${x} ${y + 50} V${y - 26}`, '#ffffff', 5); c.icone('red-heart', x, y, 76, { sombra: false }); return [x - 40, y - 78, 80, 84]; });
  const preco = s.um([10, 20, 30, 50]);
  const cxPreco = o.placa(c, 800, 392, 330, 62, `INGRESSO: R$ ${preco}`, { tam: 32, fundo: '#ffe14d', fundo2: '#ffb703', cor: '#1b1d25' });

  c.qual('Qual era o nome da banda no telão?', banda, bandas, [[446, 126, 708, 228]], 'facil');
  c.cor('do telão atrás da banda', cTel, [[446, 126, 708, 228]], 'media');
  c.cor('das cortinas do palco', cCort, [[0, 0, 280, 640], [1320, 0, 280, 640]]);
  c.cor('da bateria', cBat, [bateria], 'media');
  c.cor('do chão do palco', cPal, [[0, 640, 1600, 140]], 'dificil');
  c.qual('O que estava desenhado no bumbo da bateria?', nomeDe(simb[0]), nomes(simb.slice(1)), [cxSimb], 'media');
  c.qual('Que instrumento estava mais à esquerda no palco?', nomeDe(ins[0]), nomes([ins[1], ins[2], ins[3]]), [cxI1], 'media');
  c.qual('Que instrumento estava à direita da bateria?', nomeDe(ins[2]), nomes([ins[1], ins[0], ins[4]]), [cxI3], 'dificil');
  c.qual('Que instrumento NÃO estava no palco?', nomeDe(ins[5]), nomes([ins[0], ins[1], ins[2]]), [cxI1, cxI2, cxI3], 'media');
  c.qual('Que bicho estava em cima do palco?', nomeDe(mas[0]), nomes(mas.slice(1)), [cxMas], 'facil');
  c.quantos('Quantos refletores iluminavam o palco?', nRef, refs, 'dificil');
  c.quantos('Quantos corações o público levantava?', nEst, bas);
  c.qual('Quanto custava o ingresso?', `${preco} reais`, ['10 reais', '20 reais', '30 reais', '50 reais'], [cxPreco], 'dificil');
  c.qual('Quantas caixas de som apareciam ao todo?', String(nCx), ['2', '3', '4', '6'], caixas, 'dificil');
}

export const CENAS_LUGARES = [
  { id: 'escola', versoes: 3, montar: escola },
  { id: 'oficina', versoes: 3, montar: oficina },
  { id: 'circo', versoes: 3, montar: circo },
  { id: 'selva', versoes: 3, montar: selva },
  { id: 'aeroporto', versoes: 3, montar: aeroporto },
  { id: 'show', versoes: 3, montar: show },
];
