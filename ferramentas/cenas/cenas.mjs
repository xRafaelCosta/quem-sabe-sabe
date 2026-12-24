// Jogo da Memória: as cenas. Cada uma recebe a prancheta `c` (desenha e anota), o sorteio `s` e o
// número da versão. As perguntas usam o que acabou de ser desenhado, nunca um valor digitado à parte.
import { CORES, CORES_VIVAS, COR_PLURAL, nomeDe, NOMES } from './desenho.mjs';
import * as o from './objetos.mjs';
import { CENAS_LUGARES } from './cenas-lugares.mjs';

const muitos = (ic) => NOMES[ic][1];
/** "Quantas vacas", "Quantos gatos": o gênero vem do nome. */
const quantos = (ic) => `${NOMES[ic][2] === 'f' ? 'Quantas' : 'Quantos'} ${muitos(ic)}`;
const outros = (lista, tirar) => lista.filter((x) => x !== tirar);

// ------------------------------------------------------------------ sala
function sala(c, s, v) {
  const parede = [['#ffe8c7', '#ffd59a'], ['#d6efe6', '#a9dccb'], ['#e6e0ff', '#c7bcf5']][v - 1];
  c.ret(0, 0, 1600, 640, c.grad(parede));
  for (let x = 40; x < 1600; x += 80) c.ret(x, 0, 6, 640, '#ffffff', 0, 'opacity=".25"');
  c.ret(0, 640, 1600, 260, c.grad(['#b9793f', '#8a5426']));
  for (let y = 690; y < 900; y += 52) c.linha(`M0 ${y} H1600`, '#6f4119', 3, 'opacity=".45"');
  c.ret(0, 624, 1600, 22, '#fff');
  const cores = s.varios(CORES_VIVAS, 5);
  const tempo = ['sol', 'lua', 'chuva'][v - 1];
  const jan = o.janela(c, 1120, 90, 250, 230, tempo, cores[0]);
  const hora = s.inteiro(1, 11); const meia = v === 2;
  const rel = o.relogio(c, 930, 150, 72, hora, meia);
  const assuntos = ['sailboat', 'horse', 'sunflower', 'castle', 'mushroom', 'airplane'];
  const pint = s.um(assuntos);
  const quad = o.quadro(c, 560, 70, 230, 190, pint);
  // estante com objetos em ordem
  c.ret(60, 110, 330, 530, c.grad(['#9c6534', '#6d421b']), 10); c.ret(80, 130, 290, 490, '#5a3514', 4);
  for (const y of [286, 446, 606]) c.ret(80, y, 290, 16, '#b67a42');
  const enfeites = s.varios(['trophy', 'teddy-bear', 'radio', 'globe-showing-americas', 'guitar', 'telephone', 'camera', 'robot'], 4);
  const topo = enfeites.slice(0, 2).map((ic, i) => c.poe(ic, 158 + i * 136, 288, 122, { solto: true }));
  c.poe(enfeites[2], 158, 448, 122, { solto: true });
  const nLivros = s.inteiro(3, 5); const corLivros = s.varios(['Vermelho', 'Azul', 'Verde', 'Amarelo', 'Roxo'], 3);
  for (let i = 0; i < nLivros; i += 1) o.livro(c, 236 + i * 25, 446, 23, 100 + ((i * 17) % 28), corLivros[i % 3]);
  c.poe(enfeites[3], 158, 608, 122, { solto: true });
  o.livro(c, 240, 606, 30, 118, corLivros[0]); c.icone('basket', 318, 608, 88, { solto: true });
  const tap = o.tapete(c, 830, 806, 380, 78, cores[1]);
  const sof = o.sofa(c, 520, 420, 560, 300, cores[2]);
  const bichos = ['cat', 'dog', 'rabbit', 'parrot', 'duck', 'turtle'];
  const [noSofa, noChao] = s.varios(bichos, 2);
  const cxSofa = c.poe(noSofa, s.um([690, 910]), 612, 168);
  const ab = o.abajur(c, 1190, 700, 330, cores[3]);
  // tv no canto
  c.ret(1330, 610, 240, 60, '#7a4a20', 8); c.ret(1318, 420, 262, 180, '#1b1d25', 14); c.ret(1334, 436, 230, 148, '#7fd0ff', 5); c.ret(1430, 598, 40, 16, '#1b1d25');
  const naTv = s.um(['rocket', 'soccer-ball', 'tropical-fish', 'pizza', 't-rex', 'racing-car']);
  c.icone(naTv, 1449, 576, 130, { sombra: false });
  const cxChao = c.poe(noChao, 1040, 868, 170);
  const cxPlanta = c.poe('potted-plant', 470, 730, 190);
  const nBolas = s.inteiro(2, 4);
  const novelos = Array.from({ length: nBolas }, (_, i) => c.icone('yarn', 620 + i * 86 + (i % 2) * 8, 850 + (i % 2) * 26, 74));

  c.cor('do sofá', cores[2], [sof]);
  c.cor('do tapete', cores[1], [tap]);
  c.cor('da cortina', cores[0], [jan]);
  c.cor('do abajur', cores[3], [ab], 'media');
  c.qual('Que bicho estava em cima do sofá?', nomeDe(noSofa), [nomeDe(noChao), ...s.embaralhar(bichos).map(nomeDe)], [cxSofa], 'facil');
  c.qual('Que bicho estava no chão?', nomeDe(noChao), [nomeDe(noSofa), ...s.embaralhar(bichos).map(nomeDe)], [cxChao], 'media');
  c.qual('O que estava passando na televisão?', nomeDe(naTv), s.embaralhar(['rocket', 'soccer-ball', 'tropical-fish', 'pizza', 't-rex', 'racing-car']).map(nomeDe), [[1318, 420, 262, 180]], 'media');
  c.qual('O que estava pintado no quadro da parede?', nomeDe(pint), s.embaralhar(assuntos).map(nomeDe), [quad], 'media');
  c.qual('Que horas o relógio marcava?', o.horaPorExtenso(hora, meia), s.embaralhar([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).map((h) => o.horaPorExtenso(h, meia)), [rel], 'dificil');
  c.qual('O que dava para ver pela janela?', o.TEMPOS_JANELA[tempo], s.embaralhar(Object.values(o.TEMPOS_JANELA)), [jan], 'facil');
  c.quantos('Quantos novelos de lã estavam no tapete?', nBolas, novelos, 'media');
  c.qual('O que estava no alto da estante, do lado esquerdo?', nomeDe(enfeites[0]), [nomeDe(enfeites[1]), nomeDe(enfeites[2]), nomeDe(enfeites[3])], [topo[0]], 'dificil');
  c.naoAparecia(['trophy', 'teddy-bear', 'radio', 'globe-showing-americas', 'guitar', 'telephone', 'camera', 'robot'], [...enfeites.map(nomeDe)], 'dificil');
}

// ------------------------------------------------------------------ praia
function praia(c, s, v) {
  const ceu = [['#4db8ff', '#c8efff'], ['#ff9a5a', '#ffe0a3'], ['#39a0ed', '#aee3ff']][v - 1];
  c.ret(0, 0, 1600, 420, c.grad(ceu));
  const xSol = v === 2 ? 800 : s.um([220, 1380]);
  c.elipse(xSol, v === 2 ? 330 : 120, 110, 110, '#fff6b8', 'opacity=".35"'); c.elipse(xSol, v === 2 ? 330 : 120, 74, 74, '#ffdc3a');
  if (v !== 2) { o.nuvem(c, xSol > 800 ? 380 : 1180, 110, 230); o.nuvem(c, 780, 80, 170); }
  c.ret(0, 370, 1600, 200, c.grad(['#1c86d1', '#3cc4e0']));
  for (let i = 0; i < 16; i += 1) c.linha(`M${(i * 211) % 1560} ${400 + ((i * 47) % 120)} q18 -10 36 0 q18 10 36 0`, '#ffffff', 4, 'opacity=".45"');
  c.forma('M0 560 Q200 520 400 552 T800 552 T1200 552 T1600 545 V900 H0 Z', c.grad(['#ffe9b0', '#f1c477']));
  c.linha('M0 560 Q200 520 400 552 T800 552 T1200 552 T1600 545', '#ffffff', 14, 'opacity=".9"');
  const [cS, cT, cB, cP, cP2] = s.varios(CORES_VIVAS, 5);
  const nBarcos = s.inteiro(2, 5);
  const xs = s.varios([80, 680, 1010, 1180, 1340, 1500], nBarcos);
  const barcos = xs.map((x, i) => c.poe('sailboat', x, 424 + (i % 2) * 14, 112, { solto: true }));
  const noMar = s.um(['dolphin', 'shark', 'spouting-whale']);
  const cxMar = c.poe(noMar, 830, 530, 160, { solto: true });
  const pip = v === 3 ? null : o.pipa(c, 560, 150, 130, cP, cP2);
  const voa = v === 3 ? c.poe('parachute', 560, 260, 180, { solto: true }) : null;
  if (!pip) c.anota('paraquedas', voa, { zona: false }); else c.anota('pipa', pip);
  const gs = o.guardaSol(c, 360, 800, 380, cS);
  const toa = o.toalha(c, 430, 760, 270, 84, cT);
  const objetos = ['sunglasses', 'camera', 'womans-hat', 'books', 'radio', 'running-shoe', 'headphone', 'thong-sandal'];
  const [naToalha, ...resto] = s.varios(objetos, 4);
  const cxToalha = c.poe(naToalha, 590, 826, 112);
  const nCar = s.inteiro(2, 5);
  const lugares = s.varios([[800, 740], [920, 650], [1050, 720], [1190, 655], [900, 810], [1130, 830]], nCar);
  const car = lugares.map(([x, y]) => c.poe('crab', x, y, 84));
  const cast = c.poe('castle', 1390, 770, 230);
  const bebida = s.um(['tropical-drink', 'coconut', 'soft-ice-cream', 'watermelon', 'pineapple']);
  const cxBeb = c.poe(bebida, 170, 850, 130);
  const [bola, b2, b3] = s.varios(['soccer-ball', 'volleyball', 'basketball', 'american-football'], 3);
  const cxBola = c.poe(bola, 1010, 886, 104);
  const nCon = s.inteiro(1, 3);
  const conchas = [[1240, 880], [1340, 850], [1500, 870]].slice(0, nCon).map(([x, y]) => c.poe('spiral-shell', x, y, 66));
  // boia
  c.svg(`<ellipse cx="760" cy="600" rx="66" ry="30" fill="none" stroke="${CORES[cB][1]}" stroke-width="26"/><ellipse cx="760" cy="600" rx="66" ry="30" fill="none" stroke="#fff" stroke-width="26" stroke-dasharray="34 48"/>`);
  const boia = [680, 555, 160, 90];

  c.cor('do guarda-sol', cS, [gs]);
  c.cor('da toalha', cT, [toa]);
  c.cor('da boia', cB, [boia], 'dificil');
  if (pip) c.cor('da pipa', cP, [pip], 'media');
  c.quantos('Quantos caranguejos estavam na areia?', nCar, car);
  c.quantos('Quantos veleiros estavam no mar?', nBarcos, barcos);
  c.quantos('Quantas conchas apareciam na areia?', nCon, conchas, 'dificil');
  c.qual('Que animal aparecia no mar?', nomeDe(noMar), ['dolphin', 'shark', 'spouting-whale', 'seal', 'octopus'].map(nomeDe), [cxMar], 'facil');
  c.qual('O que estava em cima da toalha?', nomeDe(naToalha), resto.map(nomeDe), [cxToalha]);
  c.qual('Que bola estava na areia?', nomeDe(bola), [b2, b3, ...['soccer-ball', 'volleyball', 'basketball', 'american-football']].map(nomeDe), [cxBola]);
  c.qual('O que estava embaixo do guarda-sol, do lado esquerdo?', nomeDe(bebida), s.embaralhar(['tropical-drink', 'coconut', 'soft-ice-cream', 'watermelon', 'pineapple']).map(nomeDe), [cxBeb], 'dificil');
  c.qual('O que estava voando no céu?', pip ? 'Uma pipa' : 'Um paraquedas', ['Um avião', 'Um balão', 'Um helicóptero', pip ? 'Um paraquedas' : 'Uma pipa'], [pip ?? voa], 'facil');
  c.qual('Onde o sol estava?', { 220: 'No canto esquerdo', 800: 'No meio, perto do mar', 1380: 'No canto direito' }[xSol], ['No canto esquerdo', 'No meio, perto do mar', 'No canto direito', 'Não tinha sol'], [[xSol - 80, v === 2 ? 250 : 40, 160, 160]], 'media');
}

// ------------------------------------------------------------------ cozinha
function cozinha(c, s, v) {
  const [cGel, cTo, cArm, cCan] = s.varios(CORES_VIVAS, 4);
  c.ret(0, 0, 1600, 660, c.grad([['#fff6dc', '#ffe9b8'], ['#e3f6f5', '#bfe6e4'], ['#fdeaf1', '#f7cfe0']][v - 1]));
  for (let x = 0; x < 1600; x += 80) for (let y = 330; y < 440; y += 55) c.ret(x + 3, y + 3, 74, 49, '#ffffff', 5, 'opacity=".55"');
  c.ret(0, 640, 1600, 260, '#e9dcc9');
  for (let i = 0; i < 20; i += 1) for (let k = 0; k < 4; k += 1) if ((i + k) % 2) c.ret(i * 80, 640 + k * 65, 80, 65, '#d2bfa3');
  const tempo = ['chuva', 'arco', 'neve'][v - 1];
  const jan = o.janela(c, 560, 70, 280, 220, tempo);
  // prateleira com canecas
  o.prateleira(c, 90, 250, 380);
  const nCan = s.inteiro(2, 5);
  const cans = Array.from({ length: nCan }, (_, i) => o.caneca(c, 135 + i * 72, 250, 54, cCan));
  // balcão, armários e fogão
  c.ret(60, 455, 1110, 250, c.tinta(cArm), 6);
  for (let x = 84; x < 760; x += 170) { c.ret(x, 490, 146, 190, '#ffffff', 8, 'opacity=".18"'); c.elipse(x + 128, 585, 8, 8, '#fff3b0'); }
  c.ret(40, 432, 1150, 30, c.grad(['#f7f7fb', '#b9bfcc']), 8);
  c.ret(860, 462, 230, 243, c.grad(['#eef0f5', '#b9bfcc']), 6); c.ret(886, 540, 178, 120, '#1d2430', 10); c.ret(886, 512, 178, 12, '#7b8496', 6);
  for (const x of [900, 940, 980, 1020]) c.elipse(x + 14, 488, 11, 11, '#2b2e38');
  const panela = c.icone('pot-of-food', 975, 440, 150, { solto: true });
  c.anota('panela', panela);
  const noBalcao = s.varios(['teapot', 'bread', 'cheese-wedge', 'honey-pot', 'cupcake', 'pie', 'radio', 'potted-plant'], 4);
  const cxs = noBalcao.slice(0, 3).map((ic, i) => c.poe(ic, 180 + i * 180, 440, 138, { solto: true }));
  // geladeira
  c.sombra(1370, 712, 150, 18);
  c.ret(1250, 200, 240, 510, c.tinta(cGel, { x2: 1, y2: 0 }), 22); c.linha('M1252 372 H1488', CORES[cGel][2], 6); c.ret(1270, 260, 12, 80, '#f4f6fb', 6); c.ret(1270, 410, 12, 130, '#f4f6fb', 6);
  const ima = s.um(['star', 'red-apple', 'butterfly', 'soccer-ball']);
  c.ret(1342, 246, 100, 104, '#ffffff', 6, 'transform="rotate(3 1392 298)"'); c.icone(ima, 1392, 338, 80, { sombra: false });
  const emCima = ['basket', 'teddy-bear', 'cactus', 'pineapple', 'black-cat', 'trophy'];
  const topo = s.um(emCima);
  const cxTopo = c.poe(topo, 1370, 206, 160, { solto: true });
  // mesa
  c.ret(330, 860, 26, 60, '#7a4f26'); c.ret(1080, 860, 26, 60, '#7a4f26');
  c.forma('M330 736 H1090 L1190 866 H230 Z', CORES[cTo][1]); c.forma('M230 866 H1190 V900 H230 Z', CORES[cTo][2]);
  for (let i = 1; i < 8; i += 1) c.linha(`M${330 + i * 95} 742 L${230 + i * 120} 866`, '#ffffff', 5, 'opacity=".35"');
  const [f1, f2] = s.varios(['red-apple', 'banana', 'pear', 'lemon', 'tangerine'], 2);
  let [n1, n2] = [s.inteiro(2, 5), s.inteiro(2, 4)];
  if (n1 === n2) n1 += 1;
  const fr1 = Array.from({ length: n1 }, (_, i) => c.poe(f1, 370 + i * 74, 798 + (i % 2) * 56, 84));
  const fr2 = Array.from({ length: n2 }, (_, i) => c.poe(f2, 850 + i * 74, 798 + (i % 2) * 56, 84));
  const bicho = s.um(['dog', 'cat', 'rabbit', 'duck']);
  const cxBicho = c.poe(bicho, 1390, 882, 180);

  c.cor('da geladeira', cGel, [[1250, 200, 240, 510]]);
  c.cor('da toalha da mesa', cTo, [[230, 742, 960, 158]]);
  c.cor('dos armários', cArm, [[60, 455, 800, 250]], 'media');
  c.cor('das canecas da prateleira', cCan, cans, 'dificil');
  c.quantos('Quantas canecas estavam na prateleira?', nCan, cans, 'dificil');
  c.quantos(`${quantos(f1)} estavam em cima da mesa?`, n1, fr1);
  c.quantos(`${quantos(f2)} estavam em cima da mesa?`, n2, fr2);
  c.qual('O que estava em cima da geladeira?', nomeDe(topo), s.embaralhar(emCima).map(nomeDe), [cxTopo], 'facil');
  c.qual('Dos três objetos em cima do balcão, qual estava no meio?', nomeDe(noBalcao[1]), [noBalcao[0], noBalcao[2], noBalcao[3]].map(nomeDe), [cxs[1]], 'dificil');
  c.qual('Que bicho estava na cozinha, no chão?', nomeDe(bicho), ['dog', 'cat', 'rabbit', 'duck'].map(nomeDe), [cxBicho], 'facil');
  c.qual('O que dava para ver pela janela?', o.TEMPOS_JANELA[tempo], s.embaralhar(Object.values(o.TEMPOS_JANELA)), [jan], 'facil');
  c.qual('Que desenho estava grudado na porta da geladeira?', nomeDe(ima), ['star', 'red-apple', 'butterfly', 'soccer-ball'].map(nomeDe), [[1342, 246, 100, 104]], 'dificil');
}

// ------------------------------------------------------------------ fazenda
function fazenda(c, s, v) {
  c.ret(0, 0, 1600, 460, c.grad([['#62c2ff', '#dff5ff'], ['#ffb36b', '#ffe9c2'], ['#7cc7f5', '#e8f8ff']][v - 1]));
  o.nuvem(c, 620, 90, 200); o.nuvem(c, 1080, 130, 170);
  c.elipse(300, 520, 620, 180, '#86cf5c'); c.elipse(1250, 530, 720, 190, '#74c14d');
  c.ret(0, 480, 1600, 420, c.grad(['#79c94f', '#4c9a30']));
  const [cCel, cTr] = s.varios(['Vermelho', 'Azul', 'Amarelo', 'Laranja', 'Roxo'], 2);
  // celeiro
  c.sombra(270, 600, 230, 18);
  c.ret(90, 330, 360, 270, c.tinta(cCel)); c.forma('M66 340 L130 220 L270 150 L410 220 L474 340 Z', CORES[cCel][2]);
  c.forma('M104 332 L152 240 L270 184 L388 240 L436 332 Z', CORES[cCel][1]);
  c.ret(190, 430, 160, 170, '#fff', 4); c.ret(200, 440, 140, 160, CORES[cCel][2]); c.linha('M200 440 L340 600 M340 440 L200 600', '#fff', 9);
  c.elipse(270, 280, 36, 36, '#fff'); c.elipse(270, 280, 26, 26, '#4a3020');
  const noTelhado = ['rooster', 'owl', 'cat', 'eagle'];
  const tel = s.um(noTelhado.slice(0, 3)); // a águia do desenho está voando: só serve de alternativa errada
  const cxTel = c.poe(tel, 270, 160, 120, { solto: true });
  // cerca
  for (let x = 500; x < 1200; x += 74) c.ret(x, 470, 18, 100, '#f7f0e2', 5);
  c.ret(490, 492, 720, 16, '#fffaf0', 5); c.ret(490, 532, 720, 16, '#fffaf0', 5);
  // macieira
  o.arvore(c, 1400, 600, 480);
  const nMac = s.inteiro(3, 7);
  const lugM = s.varios([[1300, 370], [1360, 290], [1430, 250], [1490, 320], [1400, 380], [1510, 400], [1330, 440 - 20]], nMac);
  const mac = lugM.map(([x, y]) => c.poe('red-apple', x, y, 58, { solto: true }));
  // trator
  const trat = c.poe('tractor', 700, 640, 210);
  // lago
  c.elipse(1230, 790, 310, 86, '#d7c48a'); c.elipse(1230, 788, 292, 76, c.grad(['#58c4ec', '#2a8fc9']));
  const nPat = s.inteiro(1, 4);
  const pat = [[1080, 800], [1190, 850], [1300, 806], [1420, 838]].slice(0, nPat).map(([x, y]) => c.poe('duck', x, y, 98, { solto: true }));
  const [b1, b2, b3] = s.varios(['cow', 'pig', 'ewe', 'horse', 'goat'], 3);
  const [q1, q2] = s.varios([1, 2, 3, 4], 2);
  const p1 = [[120, 752], [290, 742], [180, 882], [350, 874]].slice(0, q1).map(([x, y]) => c.poe(b1, x, y, 142));
  const p2 = [[560, 780], [720, 800], [600, 895], [790, 895]].slice(0, q2).map(([x, y]) => c.poe(b2, x, y, 128));
  const nGir = s.inteiro(1, 3);
  const gir = [[950, 640], [1030, 632], [1110, 640]].slice(0, nGir).map(([x, y]) => c.poe('sunflower', x, y, 110));

  c.cor('do celeiro', cCel, [[66, 150, 408, 450]], 'facil', ['Vermelho', 'Azul', 'Amarelo', 'Laranja', 'Roxo']);
  c.quantos(`${quantos(b1)} apareciam na imagem?`, q1, p1);
  c.quantos(`${quantos(b2)} apareciam na imagem?`, q2, p2);
  c.quantos('Quantos patos nadavam no lago?', nPat, pat);
  c.quantos('Quantas maçãs estavam na árvore?', nMac, mac, 'dificil');
  c.quantos('Quantos girassóis apareciam perto da cerca?', nGir, gir, 'dificil');
  c.qual('Que bicho estava no telhado do celeiro?', nomeDe(tel), noTelhado.map(nomeDe), [cxTel], 'facil');
  c.qual('Que animal desta lista NÃO aparecia na fazenda?', nomeDe(b3), [nomeDe(b1), nomeDe(b2), 'Pato'], [p1[0], p2[0], pat[0]]);
  c.aparecia('Trator', ['delivery-truck', 'bicycle', 'motorcycle', 'bus', 'fire-engine', 'taxi'], [trat]);
  c.qual('O que nascia na árvore?', 'Maçã', ['Laranja', 'Limão', 'Pera', 'Cereja'], mac, 'facil');
  c.qual('Destes, o que tinha mais na imagem?', muitos(q1 > q2 ? b1 : b2), [muitos(q1 > q2 ? b2 : b1), muitos(b3), nPat < Math.max(q1, q2) ? 'Patos' : 'Tratores'], q1 > q2 ? p1 : p2, 'dificil');
  c.qual('Qual era a cor da cerca?', 'Branco', ['Marrom', 'Amarelo', 'Verde'], [[490, 470, 720, 100]], 'media');
}

// ------------------------------------------------------------------ rua
function rua(c, s, v) {
  c.ret(0, 0, 1600, 660, c.grad([['#6cc6ff', '#e4f6ff'], ['#11174d', '#46408f'], ['#ff9f6b', '#ffe3bd']][v - 1]));
  if (v === 2) { c.elipse(1010, 90, 46, 46, '#fff3b0'); for (let i = 0; i < 26; i += 1) c.elipse((i * 263) % 1600, (i * 89) % 230, 3, 3, '#fff'); } else { o.nuvem(c, 390, 70, 170); o.nuvem(c, 1050, 60, 190); }
  c.ret(0, 640, 1600, 60, c.grad(['#d9d9e0', '#b4b6c2'])); c.ret(0, 700, 1600, 200, '#4a4e5c');
  for (let x = 20; x < 1600; x += 160) c.ret(x, 792, 90, 14, '#ffe27a', 4);
  const portas = s.varios(CORES_VIVAS, 4);
  const paredes = s.varios(['Amarelo', 'Rosa', 'Azul', 'Verde', 'Laranja'], 3);
  const tels = s.varios(['Vermelho', 'Roxo', 'Marrom', 'Azul'], 3);
  const nums = s.varios([7, 12, 25, 38, 41, 56, 63, 74, 89, 90], 4);
  const acesas = [s.inteiro(0, 2), s.inteiro(0, 2), s.inteiro(0, 2)];
  const casas = [0, 1, 2].map((i) => o.casa(c, 60 + i * 340, 640, 260, 300, paredes[i], tels[i], portas[i], nums[i], acesas[i]));
  const noTelhado = ['black-cat', 'owl', 'bird', 'parrot'];
  const bic = s.um(noTelhado);
  const qualCasa = s.inteiro(0, 2);
  const cxBic = c.poe(bic, 60 + qualCasa * 340 + 130, 252, 92, { solto: true });
  // loja
  const lojas = ['PADARIA', 'FARMÁCIA', 'LIVRARIA', 'PET SHOP', 'FLORICULTURA', 'PIZZARIA'];
  const loja = s.um(lojas);
  c.ret(1090, 270, 440, 370, c.grad(['#f6efe4', '#d9cbb4'])); c.ret(1080, 250, 460, 30, '#7a5a3a', 5);
  const cxLoja = o.placa(c, 1310, 290, 400, 70, loja, { tam: 44, fundo: '#3d5299', fundo2: '#22305c', cor: '#fff' });
  c.ret(1120, 440, 210, 150, '#bfe8ff', 6, 'stroke="#fff" stroke-width="9"'); c.ret(1370, 430, 130, 210, '#6b4a2b', 6); c.ret(1386, 446, 98, 110, '#bfe8ff', 4);
  for (let i = 0; i < 8; i += 1) c.forma(`M${1090 + i * 55} 376 h55 v44 q-27.5 26 -55 0 Z`, i % 2 ? '#fff' : CORES[portas[3]][1]);
  const toldo = [1090, 376, 440, 60];
  // calçada e rua
  const naCalcada = ['bicycle', 'kick-scooter', 'motor-scooter', 'skateboard'];
  const cal = s.um(naCalcada);
  const cxCal = c.poe(cal, 1060, 690, 118);
  const cCar = s.um(outros(CORES_VIVAS, portas[0]));
  const car = o.carro(c, 330, 870, 330, cCar);
  const veic = ['bus', 'taxi', 'ambulance', 'fire-engine', 'police-car', 'delivery-truck'];
  const ve = s.um(veic);
  const cxVe = c.poe(ve, 1230, 884, 236);
  const bichoRua = s.um(['dog', 'duck', 'rabbit']);
  const cxRua = c.poe(bichoRua, 760, 880, 120);
  const total = acesas.reduce((a, b) => a + b, 0);

  c.cor('do carro', cCar, [car]);
  c.cor('da porta da casa do meio', portas[1], [casas[1].porta]);
  c.cor('da porta da casa da esquerda', portas[0], [casas[0].porta], 'dificil');
  c.cor('do telhado da casa da esquerda', tels[0], [casas[0].telhado], 'dificil', ['Vermelho', 'Roxo', 'Marrom', 'Azul']);
  c.cor('da parede da casa do meio', paredes[1], [casas[1].casa], 'media');
  c.cor('do toldo da loja', portas[3], [toldo], 'media');
  c.qual('Qual era o número da casa do meio?', String(nums[1]), [nums[0], nums[2], nums[3]].map(String), [casas[1].numero], 'dificil');
  c.qual('O que estava escrito na placa da loja?', { PADARIA: 'Padaria', 'FARMÁCIA': 'Farmácia', LIVRARIA: 'Livraria', 'PET SHOP': 'Pet shop', FLORICULTURA: 'Floricultura', PIZZARIA: 'Pizzaria' }[loja], s.embaralhar(['Padaria', 'Farmácia', 'Livraria', 'Pet shop', 'Floricultura', 'Pizzaria']), [cxLoja], 'facil');
  c.qual('Que veículo estava do lado direito da rua?', nomeDe(ve), s.embaralhar(veic).map(nomeDe), [cxVe]);
  c.qual('Que bicho estava em cima de um telhado?', nomeDe(bic), noTelhado.map(nomeDe), [cxBic], 'facil');
  c.qual('Que bicho estava no meio da rua?', nomeDe(bichoRua), s.embaralhar(['dog', 'duck', 'rabbit', 'horse', 'cow']).map(nomeDe), [cxRua]);
  c.qual('O que estava parado na calçada?', nomeDe(cal), naCalcada.map(nomeDe), [cxCal]);
  c.quantos('Quantas janelas das casas estavam com a luz acesa?', total, casas.flatMap((k) => k.acesas), 'dificil');
}

// ------------------------------------------------------------------ festa
function festa(c, s, v) {
  c.ret(0, 0, 1600, 900, c.grad([['#8e5be8', '#c9a4ff'], ['#19b5b0', '#9df0df'], ['#ff7aa8', '#ffd0df']][v - 1]));
  for (let i = 0; i < 60; i += 1) c.ret((i * 197) % 1600, (i * 131) % 620, 14, 14, ['#ffe14d', '#ffffff', '#7cf5c3', '#ff9fd0'][i % 4], 3, `opacity=".5" transform="rotate(${i * 31} ${(i * 197) % 1600} ${(i * 131) % 620})"`);
  c.ret(0, 720, 1600, 180, c.grad(['#c98f55', '#8a5a2b']));
  // bandeirinhas
  const yCordao = (x) => { const [t, a, m, b] = x < 800 ? [x / 800, 40, 130, 60] : [(x - 800) / 800, 60, -10, 40]; return (1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * b; };
  for (let i = 0; i < 16; i += 1) { const x = 22 + i * 100; const meio = (yCordao(x) + yCordao(x + 56)) / 2; c.forma(`M${x} ${yCordao(x)} L${x + 56} ${yCordao(x + 56)} L${x + 28} ${meio + 62} Z`, CORES[CORES_VIVAS[i % 7]][1]); }
  c.linha('M0 40 Q400 130 800 60 T1600 40', '#fff', 5);
  const [cA, cB, cToa, cBolo, cG1, cG2] = s.varios(['Vermelho', 'Azul', 'Verde', 'Amarelo', 'Laranja', 'Rosa', 'Roxo'], 6);
  let [nA, nB] = [s.inteiro(2, 5), s.inteiro(1, 4)];
  if (nA === nB) nA += 1;
  const lugares = s.varios([[110, 250], [230, 190], [330, 290], [170, 380], [290, 420], [1270, 290], [1370, 190], [1490, 260], [1320, 420], [1450, 400]], nA + nB);
  const bal = lugares.map(([x, y], i) => o.balao(c, x, y, 104, i < nA ? cA : cB, y + 170));
  const idade = s.um([5, 6, 7, 8, 9]);
  const cxId = o.placa(c, 800, 150, 420, 96, `FELIZ ${idade} ANOS!`, { tam: 46, fundo: '#ffffff', fundo2: '#e4dcf5', cor: '#4a1366' });
  // mesa
  c.sombra(800, 868, 470, 24);
  c.ret(400, 560, 800, 300, c.tinta(cToa), 10); c.ret(380, 540, 840, 36, '#ffffff', 10);
  for (let i = 0; i < 14; i += 1) c.elipse(410 + i * 60, 578, 30, 20, '#ffffff');
  // bolo
  c.ret(680, 400, 240, 146, c.tinta(cBolo), 14); c.ret(725, 312, 150, 96, c.tinta(cBolo), 12);
  for (let i = 0; i < 8; i += 1) c.elipse(694 + i * 30, 412, 17, 15, '#fff'); for (let i = 0; i < 5; i += 1) c.elipse(740 + i * 30, 322, 17, 13, '#fff');
  c.ret(650, 540, 300, 12, '#dfe3ee', 6);
  const nVel = idade; // uma vela por ano
  for (let i = 0; i < nVel; i += 1) { const x = 800 - (nVel - 1) * 8 + i * 16; c.ret(x - 4, 268, 8, 44, '#fff', 3); c.ret(x - 4, 282, 8, 8, '#ff62ae'); c.elipse(x, 257, 6, 11, '#ffb703'); }
  const velas = [790 - nVel * 8, 240, nVel * 16 + 20, 76];
  const comidas = s.varios(['pizza', 'hamburger', 'popcorn', 'cupcake', 'doughnut', 'ice-cream', 'hot-dog', 'french-fries'], 5);
  const cxE = c.poe(comidas[0], 580, 548, 128, { solto: true });
  const cxD = c.poe(comidas[1], 1020, 548, 128, { solto: true });
  c.poe(comidas[2], 460, 548, 108, { solto: true });
  c.poe(comidas[3], 1140, 548, 108, { solto: true });
  // presentes
  const nP = s.inteiro(2, 4);
  const coresP = [cG1, cG2, cA, cB];
  const pres = [[190, 868, 190, 150], [330, 878, 120, 96], [1330, 870, 130, 110], [1460, 872, 110, 140]].slice(0, nP).map(([x, y, w, h], i) => o.presente(c, x, y, w, h, coresP[i], i % 2 ? 'Branco' : 'Amarelo' === coresP[i] ? 'Vermelho' : 'Amarelo'));
  const toca = s.varios(['guitar', 'drum', 'trumpet', 'accordion', 'violin', 'saxophone'], 4);
  const cxToca = c.poe(toca[0], 800, 892, 170);

  c.quantos(`Quantos balões ${COR_PLURAL[cA]} apareciam?`, nA, bal.slice(0, nA));
  c.quantos(`Quantos balões ${COR_PLURAL[cB]} apareciam?`, nB, bal.slice(nA));
  c.quantos('Quantos balões apareciam ao todo?', nA + nB, bal, 'dificil');
  c.quantos('Quantas velas estavam no bolo?', nVel, [velas], 'dificil');
  c.quantos('Quantos presentes estavam no chão?', nP, pres);
  c.qual('Quantos anos o aniversariante fazia?', `${idade} anos`, s.embaralhar([5, 6, 7, 8, 9]).map((n) => `${n} anos`), [cxId], 'facil');
  c.cor('da toalha da mesa', cToa, [[380, 540, 840, 320]]);
  c.cor('do bolo', cBolo, [[680, 300, 240, 250]]);
  c.cor('do presente maior', cG1, [pres[0]], 'dificil');
  c.qual('Que comida estava ao lado do bolo, à esquerda?', nomeDe(comidas[0]), [comidas[1], comidas[2], comidas[3]].map(nomeDe), [cxE], 'dificil');
  c.qual('Que comida estava ao lado do bolo, à direita?', nomeDe(comidas[1]), [comidas[0], comidas[3], comidas[2]].map(nomeDe), [cxD], 'dificil');
  c.qual('Que instrumento aparecia na festa?', nomeDe(toca[0]), toca.slice(1).map(nomeDe), [cxToca], 'facil');
  c.naoAparecia(['pizza', 'hamburger', 'popcorn', 'cupcake', 'doughnut', 'ice-cream', 'hot-dog', 'french-fries'], comidas.slice(0, 4).map(nomeDe));
}

// ------------------------------------------------------------------ quarto
function quarto(c, s, v) {
  c.ret(0, 0, 1600, 650, c.grad([['#cfe8ff', '#a9cdf5'], ['#ffe3ef', '#fbc3da'], ['#e2f5d8', '#bfe3ad']][v - 1]));
  for (let i = 0; i < 40; i += 1) c.icone('star', (i * 173) % 1600, 60 + ((i * 97) % 560), 26, { sombra: false, opaco: 0.22 });
  c.ret(0, 640, 1600, 260, c.grad(['#d9a566', '#a87436'])); c.ret(0, 628, 1600, 20, '#fff');
  const [cCob, cTap, cArm, cAb] = s.varios(CORES_VIVAS, 4);
  const tempo = ['lua', 'sol', 'neve'][v - 1];
  const jan = o.janela(c, 660, 70, 240, 220, tempo);
  const poster = ['rocket', 't-rex', 'unicorn', 'basketball', 'guitar', 'butterfly'];
  const pos = s.um(poster);
  const cxPos = o.quadro(c, 980, 80, 180, 220, pos, '#fff7d6', '#5a6b8c');
  // guarda-roupa
  c.sombra(1400, 690, 170, 18); c.ret(1240, 120, 320, 570, c.tinta(cArm, { x2: 1, y2: 0 }), 12); c.linha('M1400 134 V676', CORES[cArm][2], 6); c.elipse(1378, 420, 11, 11, '#fff'); c.elipse(1422, 420, 11, 11, '#fff');
  const topoArm = ['backpack', 'basket', 'globe-showing-americas', 'trophy'];
  const ta = s.um(topoArm);
  const cxTa = c.poe(ta, 1400, 128, 112, { solto: true });
  // prateleira de brinquedos
  o.prateleira(c, 60, 260, 520);
  const brinq = s.varios(['teddy-bear', 'robot', 'locomotive', 'sauropod', 'nesting-dolls', 'yo-yo', 'unicorn'].filter((x) => x !== pos), 6);
  const cxB = brinq.slice(0, 4).map((ic, i) => c.poe(ic, 126 + i * 128, 262, 116, { solto: true }));
  // cama
  c.sombra(400, 760, 380, 24);
  c.ret(60, 400, 40, 360, '#8a5a2b', 12); c.ret(720, 520, 34, 240, '#8a5a2b', 12); c.ret(80, 560, 660, 130, '#a8743c', 8);
  c.ret(90, 500, 640, 90, '#fff', 26); c.ret(110, 462, 170, 84, c.grad(['#ffffff', '#dfe6f5']), 34);
  c.forma('M290 494 H716 Q742 494 742 520 V690 H290 Q270 590 290 494 Z', c.tinta(cCob)); c.ret(284, 494, 60, 196, '#ffffff', 14, 'opacity=".75"');
  const naCama = ['cat', 'dog', 'rabbit', 'hamster'];
  const nc = s.um(naCama);
  const cxNc = c.poe(nc, 540, 520, 138);
  const tap = o.tapete(c, 1010, 800, 300, 70, cTap);
  const palavras = ['SOL', 'LUA', 'MAR', 'PAZ', 'BIS', 'UVA', 'REI'];
  const pal = s.um(palavras);
  [...pal].forEach((l, i) => { const x = 880 + i * 92; c.ret(x, 750, 84, 84, c.grad([['#ffd98a', '#e59f2d'], ['#9fe3ff', '#2f9bd6'], ['#ffb3c7', '#e0547d']][i]), 12, 'stroke="#ffffff" stroke-width="6"'); c.texto(x + 42, 814, l, 60, '#ffffff', 'stroke="#00000033" stroke-width="3" paint-order="stroke"'); });
  const nBo = s.inteiro(2, 5);
  const bolas = s.varios([[330, 840], [450, 884], [570, 840], [90, 850], [210, 884]], nBo).map(([x, y]) => c.poe('game-die', x, y, 74));
  const noChao = ['soccer-ball', 'skateboard', 'roller-skate', 'drum', 'video-game'];
  const ch = s.um(noChao);
  const cxCh = c.poe(ch, 1440, 860, 130);

  c.cor('do cobertor da cama', cCob, [[284, 494, 458, 196]]);
  c.cor('do tapete', cTap, [tap]);
  c.cor('do guarda-roupa', cArm, [[1240, 120, 320, 570]], 'media');
  c.qual('Que bicho estava em cima da cama?', nomeDe(nc), naCama.map(nomeDe), [cxNc], 'facil');
  c.qual('Que palavra os blocos formavam?', pal.toLowerCase(), s.embaralhar(palavras).map((x) => x.toLowerCase()), [[876, 746, 272, 92]], 'media');
  c.qual('O que aparecia no pôster da parede?', nomeDe(pos), s.embaralhar(poster).map(nomeDe), [cxPos]);
  c.qual('Qual era o primeiro brinquedo da prateleira, do lado esquerdo?', nomeDe(brinq[0]), [brinq[1], brinq[2], brinq[3]].map(nomeDe), [cxB[0]], 'dificil');
  c.qual('Qual era o último brinquedo da prateleira, do lado direito?', nomeDe(brinq[3]), [brinq[2], brinq[1], brinq[0]].map(nomeDe), [cxB[3]], 'dificil');
  c.qual('Qual destes brinquedos NÃO estava na prateleira?', nomeDe(brinq[4]), [brinq[0], brinq[1], brinq[2], brinq[3]].map(nomeDe), cxB);
  c.qual('O que estava em cima do guarda-roupa?', nomeDe(ta), topoArm.map(nomeDe), [cxTa]);
  c.quantos('Quantos dados estavam no chão?', nBo, bolas);
  c.qual('O que dava para ver pela janela?', o.TEMPOS_JANELA[tempo], s.embaralhar(Object.values(o.TEMPOS_JANELA)), [jan], 'facil');
  c.qual('O que estava no chão, do lado direito, perto do guarda-roupa?', nomeDe(ch), s.embaralhar(noChao).map(nomeDe), [cxCh], 'media');
}

// ------------------------------------------------------------------ feira
function feira(c, s, v) {
  c.ret(0, 0, 1600, 640, c.grad([['#8fd4ff', '#eafaff'], ['#ffd08a', '#fff2d6'], ['#a5e3d2', '#eefcf7']][v - 1]));
  for (const [x, w, h, cor] of [[0, 220, 330, '#c9d3e6'], [230, 180, 260, '#d9c9e6'], [1180, 200, 300, '#cfe0d3'], [1390, 220, 360, '#e6d3c9']]) { c.ret(x, 640 - h - 60, w, h + 60, cor); for (let i = 0; i < 3; i += 1) for (let k = 0; k < 3; k += 1) c.ret(x + 24 + i * (w / 3.4), 620 - h + k * 76, 30, 42, '#ffffffaa', 3); }
  c.ret(0, 620, 1600, 280, c.grad(['#c8bfae', '#a59a86'])); for (let i = 0; i < 40; i += 1) c.elipse((i * 211) % 1600, 650 + ((i * 67) % 240), 34, 11, '#00000010');
  const [c1, cSac] = s.varios(['Vermelho', 'Azul', 'Verde', 'Laranja', 'Roxo'], 2);
  c.ret(150, 180, 20, 560, '#7a4f26'); c.ret(1410, 180, 20, 560, '#7a4f26');
  c.ret(120, 520, 1340, 240, c.grad(['#b98247', '#7a4f26']), 8); c.ret(100, 500, 1380, 34, '#d8a262', 8);
  for (let i = 0; i < 14; i += 1) c.forma(`M${120 + i * 97} 110 h97 v110 q-48.5 44 -97 0 Z`, i % 2 ? '#fff' : CORES[c1][1]);
  c.ret(110, 84, 1370, 32, CORES[c1][2], 8);
  const frutas = ['red-apple', 'banana', 'tangerine', 'watermelon', 'pineapple', 'strawberry', 'carrot', 'ear-of-corn', 'eggplant', 'avocado', 'lemon'];
  const cx5 = s.varios(frutas, 8);
  const precos = s.varios([2, 3, 4, 5, 6, 7, 8, 9], 5);
  const caixas = cx5.slice(0, 5).map((ic, i) => {
    const x = 150 + i * 262;
    for (const [a, b] of [[34, 408], [100, 402], [166, 408], [62, 452], [134, 452]]) c.icone(ic, x + a + 22, b + 34, 92, { solto: true });
    c.ret(x, 470, 244, 92, c.grad(['#e0b070', '#b07b3a']), 6); for (const y of [494, 526]) c.linha(`M${x + 6} ${y} H${x + 238}`, '#8a5a2b', 4);
    c.ret(x + 62, 576, 120, 72, '#fffbe8', 8, 'stroke="#2b2e38" stroke-width="4"'); c.texto(x + 122, 628, `R$ ${precos[i]}`, 42, '#c1121f');
    return c.anota(NOMES[ic][0], [x, 372, 244, 190]);
  });
  const plaq = (i) => [150 + i * 262 + 62, 576, 120, 72];
  const bichos = ['dog', 'cat', 'hamster', 'rabbit', 'duck']; // sem papagaio: confundiria a conta dos passarinhos
  const bi = s.um(bichos);
  const cxBi = c.poe(bi, 420, 880, 170);
  const coisas = s.varios(['balance-scale', 'basket', 'umbrella', 'backpack', 'guitar'], 4);
  const cxCo = c.poe(coisas[0], 1080, 880, 170);
  // sacola
  c.sombra(760, 878, 70, 12); c.ret(696, 770, 128, 108, c.tinta(cSac), 8); c.linha('M728 770 q4 -56 32 -56 q28 0 32 56', CORES[cSac][2], 9);
  c.icone('baguette-bread', 800, 806, 100, { solto: true }); c.ret(696, 790, 128, 88, c.tinta(cSac), 8);
  const nP = s.inteiro(1, 4);
  const pass = [[180, 880], [250, 850], [1290, 860], [1400, 880]].slice(0, nP).map(([x, y]) => c.poe('bird', x, y, 78));
  const [caro] = [...precos.keys()].sort((a, b) => precos[b] - precos[a]);

  c.cor('do toldo da barraca', c1, [[110, 84, 1370, 150]], 'facil', ['Vermelho', 'Azul', 'Verde', 'Laranja', 'Roxo']);
  c.cor('da sacola no chão', cSac, [[696, 714, 128, 164]], 'media', ['Vermelho', 'Azul', 'Verde', 'Laranja', 'Roxo']);
  c.qual('O que tinha na caixa do meio?', nomeDe(cx5[2]), [cx5[1], cx5[3], cx5[0]].map(nomeDe), [caixas[2]]);
  c.qual('O que tinha na primeira caixa, do lado esquerdo?', nomeDe(cx5[0]), [cx5[1], cx5[4], cx5[2]].map(nomeDe), [caixas[0]]);
  c.qual('O que tinha na última caixa, do lado direito?', nomeDe(cx5[4]), [cx5[3], cx5[0], cx5[1]].map(nomeDe), [caixas[4]], 'dificil');
  c.qual(`Qual era o preço na caixa com ${muitos(cx5[1])}?`, `R$ ${precos[1]}`, [precos[0], precos[2], precos[3]].map((p) => `R$ ${p}`), [plaq(1)], 'dificil');
  c.qual('O que era mais caro na barraca?', nomeDe(cx5[caro]), [0, 1, 2, 3, 4].filter((i) => i !== caro).map((i) => nomeDe(cx5[i])), [plaq(caro), caixas[caro]], 'dificil');
  c.qual('O que NÃO estava à venda na barraca?', nomeDe(cx5[5]), s.embaralhar(cx5.slice(0, 5)).map(nomeDe), caixas, 'media');
  c.qual('O que estava à venda na barraca?', nomeDe(cx5[3]), cx5.slice(5).map(nomeDe), [caixas[3]], 'facil');
  c.qual('Que bicho estava na frente da barraca, do lado esquerdo?', nomeDe(bi), s.embaralhar(bichos).map(nomeDe), [cxBi], 'facil');
  c.qual('O que estava no chão, do lado direito da sacola?', nomeDe(coisas[0]), coisas.slice(1).map(nomeDe), [cxCo]);
  c.quantos('Quantos passarinhos estavam no chão?', nP, pass, 'dificil');
}

// ------------------------------------------------------------------ fundo do mar
function mar(c, s, v) {
  c.ret(0, 0, 1600, 900, c.grad([['#37b6e6', '#0b4f9c', '#062a5e'], ['#2bc4b6', '#0a6f7d', '#04363f'], ['#5a8df0', '#2a3fa8', '#141a57']][v - 1]));
  for (let i = 0; i < 6; i += 1) c.forma(`M${140 + i * 270} 0 h90 L${60 + i * 270} 760 h-170 Z`, '#ffffff', 'opacity=".06"');
  c.forma('M0 770 Q260 720 520 764 T1040 760 T1600 750 V900 H0 Z', c.grad(['#f4d999', '#c99e55']));
  for (let i = 0; i < 24; i += 1) c.svg(`<circle cx="${(i * 191) % 1600}" cy="${(i * 137) % 700}" r="${6 + (i % 4) * 4}" fill="none" stroke="#ffffff" stroke-width="3" opacity=".35"/>`);
  for (const [x, t] of [[90, 190], [560, 150], [1500, 210]]) c.icone('coral', x, 840, t, { solto: true });
  for (const x of [300, 340, 1130, 1170, 1210]) c.linha(`M${x} 800 q-30 -60 0 -110 q30 -55 0 -110`, '#2f9e6a', 17);
  const [cSub, cBau, cP1, cP2] = s.varios(['Vermelho', 'Amarelo', 'Laranja', 'Rosa', 'Verde'], 4);
  const sub = o.submarino(c, 400, 230, 330, cSub);
  let [n1, n2] = [s.inteiro(2, 6), s.inteiro(1, 4)];
  if (n1 === n2) n1 += 1;
  const lug = s.varios([[700, 200], [860, 300], [1010, 190], [740, 420], [930, 470], [600, 560], [1100, 390], [820, 620], [180, 470], [400, 510]], n1 + n2);
  const pA = lug.slice(0, n1).map(([x, y], i) => o.peixe(c, x, y - 50, 104, cP1, i % 2 === 1));
  const pB = lug.slice(n1).map(([x, y], i) => o.peixe(c, x, y - 50, 104, cP2, i % 2 === 1));
  const nAg = s.inteiro(1, 3);
  const ag = [[1250, 230], [1380, 330], [1500, 210]].slice(0, nAg).map(([x, y]) => c.poe('jellyfish', x, y, 128, { solto: true }));
  const grandes = ['octopus', 'turtle', 'seal', 'squid', 'shark'];
  const [g1, g2] = s.varios(grandes, 2);
  const cxG1 = c.poe(g1, 1360, 600, 210, { solto: true });
  const cxG2 = c.poe(g2, 160, 690, 170, { solto: true });
  // baú
  const tes = ['crown', 'gem-stone', 'old-key', 'trophy', 'ring'].filter((x) => NOMES[x]);
  const te = s.um(tes);
  c.sombra(830, 856, 130, 16); c.forma('M716 700 Q830 600 944 700 L930 730 H730 Z', c.grad(['#a8743c', '#5f3d1c'])); c.ret(730, 700, 200, 40, '#2a1a0c');
  const cxTe = c.poe(te, 830, 760, 118, { solto: true });
  c.ret(716, 744, 228, 112, c.tinta(cBau), 10); c.ret(716, 744, 228, 18, '#ffd23f'); c.ret(808, 754, 44, 46, '#ffd23f', 6); c.elipse(830, 776, 7, 9, '#3a2400');
  const nCo = s.inteiro(2, 5);
  const con = [[330, 860], [440, 880], [1030, 870], [1140, 850], [1260, 880]].slice(0, nCo).map(([x, y]) => c.poe('spiral-shell', x, y, 70));
  const fundo = ['crab', 'lobster', 'anchor'];
  const fu = s.um(fundo);
  const cxFu = c.poe(fu, 1390, 870, 120);

  c.cor('do submarino', cSub, [sub], 'facil', ['Vermelho', 'Amarelo', 'Laranja', 'Rosa', 'Verde']);
  c.cor('do baú do tesouro', cBau, [[716, 640, 228, 216]], 'media', ['Vermelho', 'Amarelo', 'Laranja', 'Rosa', 'Verde']);
  c.qual('O que tinha dentro do baú?', nomeDe(te), ['crown', 'gem-stone', 'old-key', 'trophy', 'money-bag'].map(nomeDe), [cxTe], 'facil');
  c.quantos(`Quantos peixes ${COR_PLURAL[cP1]} apareciam?`, n1, pA);
  c.quantos(`Quantos peixes ${COR_PLURAL[cP2]} apareciam?`, n2, pB);
  c.quantos('Quantas águas-vivas apareciam?', nAg, ag);
  c.quantos('Quantas conchas estavam na areia?', nCo, con, 'dificil');
  c.qual('Que animal grande aparecia do lado direito?', nomeDe(g1), [nomeDe(g2), ...s.embaralhar(grandes).map(nomeDe)], [cxG1]);
  c.qual('Que animal aparecia do lado esquerdo, perto do coral?', nomeDe(g2), [nomeDe(g1), ...s.embaralhar(grandes).map(nomeDe)], [cxG2], 'dificil');
  c.qual('O que estava na areia, do lado direito?', nomeDe(fu), [...fundo, 'snail', 'frog'].map(nomeDe), [cxFu], 'media');
  c.naoAparecia(grandes, [nomeDe(g1), nomeDe(g2), 'Água-viva', 'Concha'], 'media');
}

// ------------------------------------------------------------------ espaço
function espaco(c, s, v) {
  c.ret(0, 0, 1600, 900, c.grad([['#0a0a2e', '#2a1a5e', '#5b2a7a'], ['#04122b', '#0b2f5e', '#145a7a'], ['#1a0628', '#4a1050', '#7a2a4a']][v - 1]));
  for (let i = 0; i < 120; i += 1) c.elipse((i * 379) % 1600, (i * 211) % 660, 1.5 + (i % 3), 1.5 + (i % 3), '#fff', `opacity="${0.4 + (i % 4) * 0.15}"`);
  const pl = s.varios(['Vermelho', 'Azul', 'Verde', 'Laranja', 'Rosa', 'Roxo'], 5);
  const esfera = (x, y, r, cor, anel) => {
    if (anel) c.svg(`<ellipse cx="${x}" cy="${y}" rx="${r * 1.75}" ry="${r * 0.42}" fill="none" stroke="#ffe9b0" stroke-width="${r * 0.2}" transform="rotate(-16 ${x} ${y})" opacity=".9"/>`);
    c.elipse(x, y, r, r, c.grad([CORES[cor][0], CORES[cor][1], CORES[cor][2]], { radial: true }));
    c.elipse(x - r * 0.2, y + r * 0.3, r * 0.22, r * 0.14, CORES[cor][2], 'opacity=".45"'); c.elipse(x + r * 0.35, y - r * 0.15, r * 0.16, r * 0.11, CORES[cor][2], 'opacity=".45"');
    if (anel) c.svg(`<path d="M${x - r * 1.75} ${y} A${r * 1.75} ${r * 0.42} 0 0 0 ${x + r * 1.75} ${y}" fill="none" stroke="#ffe9b0" stroke-width="${r * 0.2}" transform="rotate(-16 ${x} ${y})"/>`);
    return anel ? [x - r * 1.8, y - r * 1.1, r * 3.6, r * 2.2] : [x - r, y - r, 2 * r, 2 * r];
  };
  const grande = esfera(290, 260, 150, pl[0], false);
  const anel = esfera(1330, 210, 84, pl[1], true);
  const pequeno = esfera(700, 120, 56, pl[2], false);
  const quarto4 = v === 2 ? esfera(1500, 560, 44, pl[4], false) : null; // uma versão tem quatro planetas
  const planetas = [grande, anel, pequeno, quarto4].filter(Boolean);
  const nDis = s.inteiro(2, 5);
  const dis = s.varios([[560, 330], [890, 260], [1060, 140], [1130, 400], [560, 500], [1500, 420]], nDis).map(([x, y]) => c.poe('flying-saucer', x, y, 118, { solto: true }));
  // lua
  c.forma('M0 700 Q400 600 800 640 T1600 660 V900 H0 Z', c.grad(['#d9dae6', '#8c8fa6']));
  for (const [x, y, r] of [[120, 780, 60], [560, 720, 46], [980, 850, 70], [1480, 760, 54], [360, 870, 50]]) { c.elipse(x, y, r, r * 0.32, '#7c7f96'); c.elipse(x + 4, y + 5, r * 0.88, r * 0.24, '#9a9db3'); }
  // bandeira
  c.ret(1200, 470, 12, 230, '#f4f6fb', 5); c.forma('M1212 474 h150 l-34 48 l34 48 h-150 Z', c.tinta(pl[3]));
  const band = [1200, 470, 165, 230];
  const cantos = ['rocket', 'telescope', 'robot', 'racing-car'];
  const canto = s.um(cantos);
  const cxCanto = c.poe(canto, 170, 700, 190);
  const astro = c.poe('astronaut', 760, 800, 210);
  const coisas = s.varios(['guitar', 'pizza', 'soccer-ball', 'teddy-bear', 'camera', 'ice-cream', 'trophy', 'umbrella'], 4);
  const cxCo = c.poe(coisas[0], 940, 800, 130);
  const nAl = s.inteiro(1, 4);
  const al = [[1080, 800], [1330, 790], [1440, 860], [1210, 860]].slice(0, nAl).map(([x, y]) => c.poe('alien-monster', x, y, 104));
  const bichos = ['cat', 'dog', 'chicken', 'cow', 'monkey'].filter((x) => NOMES[x]);
  const bi = s.um(bichos);
  const cxBi = c.poe(bi, 450, 840, 150);
  const ceu = ['satellite', 'comet', 'airplane', 'helicopter'];
  const ce = s.um(ceu);
  c.elipse(990, 482, 92, 76, '#ffffff', 'opacity=".16"'); const cxCe = c.poe(ce, 990, 546, 128, { solto: true });

  c.cor('do planeta maior', pl[0], [grande], 'facil', ['Vermelho', 'Azul', 'Verde', 'Laranja', 'Rosa', 'Roxo']);
  c.cor('do planeta com anel', pl[1], [anel], 'media', ['Vermelho', 'Azul', 'Verde', 'Laranja', 'Rosa', 'Roxo']);
  c.cor('do planeta menor', quarto4 ? pl[4] : pl[2], [quarto4 ?? pequeno], 'dificil', ['Vermelho', 'Azul', 'Verde', 'Laranja', 'Rosa', 'Roxo']);
  c.cor('da bandeira', pl[3], [band], 'media', ['Vermelho', 'Azul', 'Verde', 'Laranja', 'Rosa', 'Roxo']);
  c.quantos('Quantos discos voadores apareciam no céu?', nDis, dis);
  c.quantos('Quantos monstrinhos roxos estavam no chão?', nAl, al);
  c.qual('O que o astronauta tinha do lado dele, à direita?', nomeDe(coisas[0]), coisas.slice(1).map(nomeDe), [cxCo], 'media');
  c.qual('Que bicho estava passeando no espaço?', nomeDe(bi), s.embaralhar(bichos).map(nomeDe), [cxBi], 'facil');
  c.qual('Além dos discos voadores, o que mais voava no céu?', nomeDe(ce), ceu.map(nomeDe), [cxCe], 'dificil');
  c.qual('O que estava no canto esquerdo, embaixo do planeta maior?', nomeDe(canto), cantos.map(nomeDe), [cxCanto], 'media');
  c.quantos('Quantos planetas apareciam no céu?', planetas.length, planetas, 'media');
}

// ------------------------------------------------------------------ acampamento
function acampamento(c, s, v) {
  const noite = v !== 2;
  c.ret(0, 0, 1600, 560, c.grad([['#0b1440', '#2a3f86', '#5b6fb5'], ['#7ecbff', '#e6f8ff'], ['#2a0f45', '#7a2f6b', '#f08a5d']][v - 1]));
  if (noite) for (let i = 0; i < 50; i += 1) c.elipse((i * 331) % 1600, (i * 97) % 300, 2.4, 2.4, '#fff', 'opacity=".8"');
  const luas = { cheia: 'Lua cheia', crescente: 'Lua crescente', sol: 'Sol' };
  const astro = v === 1 ? 'crescente' : v === 2 ? 'sol' : 'cheia';
  if (astro === 'sol') { c.elipse(1330, 120, 70, 70, '#ffdc3a'); c.elipse(1330, 120, 100, 100, '#fff2a0', 'opacity=".35"'); }
  if (astro === 'cheia') { c.elipse(1330, 120, 68, 68, '#fff6d0'); c.elipse(1310, 105, 13, 10, '#e2d6a0'); c.elipse(1350, 140, 17, 12, '#e2d6a0'); }
  if (astro === 'crescente') c.forma('M1340 50 A72 72 0 1 0 1398 150 A60 60 0 1 1 1340 50 Z', '#fff6d0');
  c.forma('M0 470 L240 260 L460 450 L700 230 L960 460 L1220 280 L1600 480 V600 H0 Z', noite ? '#3a4680' : '#9cc3dd');
  c.ret(0, 540, 1600, 360, c.grad(noite ? ['#2f6b46', '#1d4a30'] : ['#7ccf5a', '#4b9a35']));
  const nPin = s.inteiro(3, 6);
  const pin = s.varios([[60, 590], [235, 566], [1010, 560], [1185, 578], [1355, 566], [1520, 590]], nPin).map(([x, y]) => { o.pinheiro(c, x, y, 300); return [x - 105, y - 300, 210, 300]; });
  const [cBar, cCan] = s.varios(['Vermelho', 'Amarelo', 'Laranja', 'Roxo', 'Rosa'], 2);
  const bar = o.barraca(c, 440, 700, 440, cBar);
  // fogueira
  c.defs.push('<filter id="brilho" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="24"/></filter>');
  c.sombra(860, 806, 110, 20, 0.35); if (noite) [[300, 150], [230, 112], [170, 82], [110, 54]].forEach(([rx, ry]) => c.elipse(860, 770, rx, ry, '#ffb347', 'opacity=".1" filter="url(#brilho)"'));
  c.linha('M790 800 L930 772 M790 772 L930 800', '#6d421b', 24); c.anota('fogueira', c.icone('fire', 860, 788, 150, { sombra: false }));
  // canoa/lago
  c.elipse(1330, 700, 250, 62, c.grad(['#58b6e6', '#2170a8']));
  c.forma('M1190 676 Q1330 760 1470 676 Q1450 728 1400 732 H1260 Q1210 728 1190 676 Z', c.tinta(cCan));
  const can = [1190, 670, 280, 66];
  const bichos = ['bear', 'fox', 'raccoon', 'deer', 'rabbit', 'owl', 'hedgehog'];
  const [b1, b2, b3, b4] = s.varios(bichos, 4);
  const cx1 = c.poe(b1, 700, 660, 150);
  const cx2 = c.poe(b2, 1080, 860, 160);
  const objetos = ['guitar', 'backpack', 'axe', 'compass', 'hiking-boot', 'camera', 'telescope'];
  const [o1, o2, o3, o4] = s.varios(objetos, 4);
  const cxO1 = c.poe(o1, 150, 860, 146);
  const cxO2 = c.poe(o2, 640, 870, 124);
  const nCog = s.inteiro(2, 5);
  const cog = s.varios([[330, 860], [430, 890], [1260, 860], [1390, 890], [1500, 840]], nCog).map(([x, y]) => c.poe('mushroom', x, y, 74));
  const num = s.varios([1, 2, 3, 4, 5, 6, 7, 8, 9], 4);
  const cxPl = o.placa(c, 930, 560, 200, 66, `TRILHA ${num[0]}`, { tam: 34, haste: 70 });

  c.cor('da barraca', cBar, [bar], 'facil', ['Vermelho', 'Amarelo', 'Laranja', 'Roxo', 'Rosa', 'Azul']);
  c.cor('da canoa', cCan, [can], 'media', ['Vermelho', 'Amarelo', 'Laranja', 'Roxo', 'Rosa']);
  c.qual('O que aparecia no céu?', luas[astro], ['Lua cheia', 'Lua crescente', 'Sol', 'Arco-íris'], [[1255, 45, 150, 150]], 'media');
  c.qual('Que bicho estava ao lado da barraca?', nomeDe(b1), [b2, b3, b4].map(nomeDe), [cx1], 'facil');
  c.qual('Que bicho estava do lado direito da fogueira?', nomeDe(b2), [b1, b3, b4].map(nomeDe), [cx2]);
  c.qual('Qual destes NÃO aparecia na imagem?', nomeDe(b3), [nomeDe(b1), nomeDe(b2), nomeDe(o1)], [cx1, cx2, cxO1], 'media');
  c.qual('O que estava no chão, no canto esquerdo?', nomeDe(o1), [o2, o3, o4].map(nomeDe), [cxO1]);
  c.qual('O que estava no chão, entre a barraca e a fogueira?', nomeDe(o2), [o1, o4, o3].map(nomeDe), [cxO2], 'dificil');
  c.quantos('Quantos cogumelos apareciam?', nCog, cog);
  c.quantos('Quantos pinheiros apareciam ao fundo?', nPin, pin, 'dificil');
  c.qual('Qual era o número da trilha na placa?', String(num[0]), num.slice(1).map(String), [cxPl], 'dificil');
}

// ------------------------------------------------------------------ natal
function natal(c, s, v) {
  c.ret(0, 0, 1600, 680, c.grad([['#8f1d2c', '#c43a47'], ['#1f5a46', '#3f8a6c'], ['#24386b', '#4a66a8']][v - 1]));
  for (let x = 30; x < 1600; x += 100) c.ret(x, 0, 5, 680, '#ffffff', 0, 'opacity=".12"');
  c.ret(0, 660, 1600, 240, c.grad(['#a86f3a', '#74471d'])); c.ret(0, 648, 1600, 20, '#f7ead2');
  const vivas = ['Vermelho', 'Azul', 'Verde', 'Amarelo', 'Roxo', 'Laranja', 'Rosa'];
  const [cM1, cM2, cP1, cP2, cTap] = s.varios(vivas, 5);
  // lareira
  c.ret(520, 330, 560, 340, c.grad(['#c96f4a', '#8a3f25'])); for (let i = 0; i < 7; i += 1) for (let k = 0; k < 6; k += 1) c.ret(524 + i * 80 + (k % 2) * 30, 336 + k * 56, Math.min(74, 552 - i * 80 - (k % 2) * 30), 50, '#ffffff', 3, 'opacity=".08"');
  c.ret(480, 300, 640, 38, c.grad(['#f2dfc0', '#c9a878']), 6); c.forma('M640 670 V500 Q800 400 960 500 V670 Z', '#1a0f0a'); c.icone('fire', 800, 664, 180, { sombra: false }); c.linha('M720 660 H880', '#5f3d1c', 22);
  const nM = s.inteiro(3, 6);
  const meias = Array.from({ length: nM }, (_, i) => o.meia(c, 800 - ((nM - 1) * 88) / 2 + i * 88 - 10, 340, 96, i % 2 ? cM2 : cM1));
  const cons = s.varios(['candle', 'bell', 'teddy-bear', 'trophy', 'nesting-dolls', 'radio', 'globe-showing-americas'], 5);
  const cxCons = cons.slice(0, 3).map((ic, i) => c.poe(ic, 600 + i * 200, 304, 120, { solto: true }));
  // árvore
  o.pinheiro(c, 270, 700, 600);
  const topos = ['glowing-star', 'ribbon', 'bell', 'red-heart'];
  const tp = s.um(topos.filter((x) => x !== 'bell' || !cons.slice(0, 3).includes('bell')));
  const nomesTopo = { 'glowing-star': 'Uma estrela', ribbon: 'Um laço', bell: 'Um sino', 'red-heart': 'Um coração' };
  for (const [x, y, k] of [[210, 560, 0], [330, 590, 1], [270, 470, 2], [170, 610, 3], [390, 540, 4], [230, 390, 5], [310, 360, 6], [260, 620, 1], [330, 470, 3]]) { c.elipse(x, y, 17, 17, c.grad(CORES[vivas[k % 7]], { radial: true })); }
  const cxTp = c.icone(tp, 270, 162, 96, { sombra: false });
  const nPr = s.inteiro(2, 5);
  const pres = [[130, 790, 150, 120, cP1], [290, 800, 110, 90, cP2], [410, 790, 90, 110, 'Branco'], [210, 890, 120, 76, 'Azul'], [350, 890, 100, 76, 'Vermelho']].slice(0, nPr).map(([x, y, w, h, cor]) => o.presente(c, x, y, w, h, cor, ['Amarelo', 'Branco'].includes(cor) ? 'Vermelho' : 'Amarelo'));
  // janela com gente lá fora
  const jan = o.janela(c, 1230, 90, 260, 250, 'neve');
  const fora = ['santa-claus', 'snowman', 'deer', 'owl'];
  const fo = s.um(fora);
  const quem = (k) => (k === 'deer' ? 'Rena' : nomeDe(k)); // no Natal, o cervo é rena
  const cxFo = c.poe(fo, 1360, 336, 150, { sombra: false });
  const tap = o.tapete(c, 860, 790, 300, 62, cTap);
  const bi = s.um(['cat', 'dog', 'hamster', 'rabbit']);
  const cxBi = c.poe(bi, 860, 810, 150);
  // mesinha
  c.ret(1240, 620, 250, 26, '#d8a262', 8); c.ret(1262, 640, 22, 200, '#5a3514'); c.ret(1446, 640, 22, 200, '#5a3514');
  const nBis = s.inteiro(1, 4);
  const doces = s.varios(['glass-of-milk', 'teapot', 'cupcake', 'pie', 'honey-pot'], 4);
  const cxDo = c.poe(doces[0], 1290, 626, 104, { solto: true });
  const bis = Array.from({ length: nBis }, (_, i) => c.poe('cookie', 1370 + (i % 2) * 62, 626 - Math.floor(i / 2) * 50, 62, { solto: true }));

  c.quantos('Quantas meias estavam penduradas na lareira?', nM, meias);
  c.qual('O que estava no alto da árvore?', nomesTopo[tp], Object.values(nomesTopo), [cxTp], 'facil');
  c.qual('Quem aparecia do lado de fora da janela?', quem(fo), fora.map(quem), [cxFo], 'facil');
  c.qual('Que bicho estava no tapete?', nomeDe(bi), ['cat', 'dog', 'hamster', 'rabbit'].map(nomeDe), [cxBi], 'facil');
  c.cor('do tapete', cTap, [tap]);
  c.cor('do presente maior', cP1, [pres[0]], 'dificil');
  c.quantos('Quantos presentes estavam embaixo da árvore?', nPr, pres);
  c.quantos('Quantos biscoitos estavam na mesinha?', nBis, bis, 'dificil');
  c.qual('O que estava na mesinha, junto com os biscoitos?', nomeDe(doces[0]), doces.slice(1).map(nomeDe), [cxDo]);
  c.qual('O que estava no meio, em cima da lareira?', nomeDe(cons[1]), [cons[0], cons[2], cons[3]].map(nomeDe), [cxCons[1]], 'dificil');
  c.qual('Qual destes NÃO estava em cima da lareira?', nomeDe(cons[3]), [cons[0], cons[1], cons[2]].map(nomeDe), cxCons);
  c.qual('Quais eram as cores das meias da lareira?', `${cM1} e ${cM2.toLowerCase()}`, [`${cM1} e ${cP1.toLowerCase()}`, `${cTap} e ${cM2.toLowerCase()}`, `${cP2} e ${cP1.toLowerCase()}`], meias, 'media');
}

// ------------------------------------------------------------------ varal
function varal(c, s, v) {
  c.ret(0, 0, 1600, 600, c.grad([['#5fc0ff', '#dff5ff'], ['#ffc27a', '#fff0d2'], ['#8ad8e8', '#f0fcff']][v - 1]));
  o.nuvem(c, 260, 90, 190); o.nuvem(c, 1260, 80, 220);
  for (let x = 0; x < 1600; x += 66) c.forma(`M${x + 4} 640 V430 L${x + 33} 396 L${x + 62} 430 V640 Z`, c.grad(['#f8e6c8', '#d3b283']));
  c.ret(0, 470, 1600, 18, '#c79f6b'); c.ret(0, 570, 1600, 18, '#c79f6b');
  c.ret(0, 620, 1600, 280, c.grad(['#86d35b', '#4d9c35']));
  c.ret(90, 130, 22, 540, '#8a5a2b', 6); c.ret(1490, 130, 22, 540, '#8a5a2b', 6); c.linha('M100 170 Q800 226 1500 170', '#ffffff', 6);
  const yFio = (x) => 170 + 28 * (1 - ((x - 800) / 700) ** 2) * 1;
  const pecas = s.embaralhar(['camiseta', 'calca', 'vestido', 'meias', 'toalha']);
  const cores = s.varios(CORES_VIVAS, 5);
  const nomes = { camiseta: 'Camiseta', calca: 'Calça', vestido: 'Vestido', meias: 'Par de meias', toalha: 'Toalha' };
  const art = { camiseta: 'da camiseta', calca: 'da calça', vestido: 'do vestido', meias: 'das meias', toalha: 'da toalha' };
  const cx = pecas.map((p, i) => {
    const x = 260 + i * 270; const y = yFio(x) + 4; const cor = cores[i];
    let k;
    if (p === 'camiseta') k = o.camiseta(c, x, y, 190, cor);
    else if (p === 'calca') k = o.calca(c, x, y, 220, cor);
    else if (p === 'vestido') k = o.vestido(c, x, y, 220, cor);
    else if (p === 'meias') { o.meia(c, x - 50, y, 120, cor); o.meia(c, x + 40, y, 120, cor); k = [x - 90, y, 200, 125]; } else { c.ret(x - 85, y, 170, 190, c.tinta(cor), 6); c.ret(x - 85, y + 140, 170, 14, '#fff'); c.ret(x - 85, y + 163, 170, 7, '#fff'); k = [x - 85, y, 170, 190]; }
    for (const d of p === 'meias' ? [-50, 40] : [-42, 42]) c.ret(x + d - 5, y - 16, 10, 32, '#b3763a', 3);
    return k;
  });
  const noFio = ['bird', 'parrot', 'owl', 'eagle'];
  const fi = s.um(noFio.slice(0, 3)); // a águia do desenho está voando: só serve de alternativa errada
  const lado = s.inteiro(0, 3);
  const cxFi = c.poe(fi, 395 + lado * 270, yFio(395 + lado * 270) + 6, 92, { solto: true });
  const nBor = s.inteiro(2, 5);
  const bor = s.varios([[160, 560], [420, 480], [700, 560], [940, 500], [1180, 570], [1420, 500]], nBor).map(([x, y]) => c.poe('butterfly', x, y, 76, { solto: true }));
  const cBal = s.um(['Vermelho', 'Azul', 'Amarelo', 'Roxo', 'Laranja'].filter((k) => k !== cores[0]));
  c.sombra(300, 856, 90, 14); c.forma('M222 740 H378 L358 856 H242 Z', c.tinta(cBal)); c.elipse(300, 740, 78, 17, '#9fe0ff'); c.svg(`<path d="M224 742 Q300 610 376 742" fill="none" stroke="#6b7280" stroke-width="7"/>`);
  const balde = [215, 660, 170, 200];
  const bi = s.varios(['dog', 'cat', 'rabbit', 'chicken', 'turtle', 'frog'], 4);
  const cxBi = c.poe(bi[0], 820, 850, 180);
  const nFl = s.inteiro(2, 6);
  const [flor, flor2, flor3, flor4] = s.varios(['tulip', 'sunflower', 'rose', 'hibiscus'], 4);
  const fl = [[1060, 850], [1140, 880], [1220, 845], [1300, 880], [1380, 850], [1460, 880]].slice(0, nFl).map(([x, y]) => c.poe(flor, x, y, 92, { solto: true }));
  const chao = s.varios(['soccer-ball', 'basket', 'broom', 'umbrella', 'skateboard'], 4);
  const cxCh = c.poe(chao[0], 540, 870, 130);

  for (const p of s.varios(pecas, 3)) c.cor(art[p], cores[pecas.indexOf(p)], [cx[pecas.indexOf(p)]], p === pecas[2] ? 'facil' : 'media');
  c.qual('Qual era a primeira peça do varal, do lado esquerdo?', nomes[pecas[0]], [1, 2, 3].map((i) => nomes[pecas[i]]), [cx[0]]);
  c.qual('Qual era a última peça do varal, do lado direito?', nomes[pecas[4]], [3, 0, 2].map((i) => nomes[pecas[i]]), [cx[4]]);
  c.qual('Que peça estava bem no meio do varal?', nomes[pecas[2]], [1, 3, 4].map((i) => nomes[pecas[i]]), [cx[2]], 'media');
  c.qual('Que bicho estava pousado no fio do varal?', nomeDe(fi), noFio.map(nomeDe), [cxFi], 'facil');
  c.qual('Que bicho estava na grama?', nomeDe(bi[0]), bi.slice(1).map(nomeDe), [cxBi], 'facil');
  c.quantos('Quantas borboletas apareciam?', nBor, bor);
  c.quantos('Quantas flores apareciam na grama?', nFl, fl, 'dificil');
  c.qual('Que flor aparecia na grama?', nomeDe(flor), [flor2, flor3, flor4].map(nomeDe), fl, 'media');
  c.cor('do balde', cBal, [balde], 'media', ['Vermelho', 'Azul', 'Amarelo', 'Roxo', 'Laranja']);
  c.qual('O que estava na grama, entre o balde e o bicho?', nomeDe(chao[0]), chao.slice(1).map(nomeDe), [cxCh], 'dificil');
}

// ------------------------------------------------------------------ escrivaninha
function mesa(c, s, v) {
  c.ret(0, 0, 1600, 600, c.grad([['#ffe9c9', '#ffd49a'], ['#d9e6ff', '#b5c9f2'], ['#dcf3e4', '#b1dcc2']][v - 1]));
  c.ret(0, 560, 1600, 340, c.grad(['#c98f55', '#8f5c2c'])); c.ret(0, 552, 1600, 18, '#e2b27a');
  const [cCan, cCad, cLum, cBil, cMoc] = s.varios(CORES_VIVAS, 5);
  const hora = s.inteiro(1, 11); const meia = v === 3;
  const rel = o.relogio(c, 180, 150, 88, hora, meia, CORES[cMoc][1]);
  // calendário
  const dia = s.varios([3, 5, 8, 12, 14, 17, 21, 23, 26, 28, 30], 4);
  c.ret(1290, 60, 210, 230, '#fff', 14, 'stroke="#c9ced9" stroke-width="4"'); c.ret(1290, 60, 210, 62, '#e5262b', 14); c.texto(1395, 104, s.um(['MAIO', 'JUNHO', 'JULHO']), 38, '#fff'); c.texto(1395, 240, dia[0], 116, '#2b2e38');
  const cal = [1290, 60, 210, 230];
  // prateleira com livros
  o.prateleira(c, 420, 290, 720);
  const nLiv = s.inteiro(4, 8);
  const pal = s.varios(CORES_VIVAS, 4);
  for (let i = 0; i < nLiv; i += 1) o.livro(c, 470 + i * 42, 290, 38, 150 + ((i * 23) % 36), pal[i % 4]);
  const livros = [470, 100, nLiv * 42, 190];
  const enf = s.varios(['trophy', 'cactus', 'globe-showing-americas', 'camera', 'robot', 'teddy-bear', 'crystal-ball'], 5);
  const cxE1 = c.poe(enf[0], 910, 294, 138, { solto: true });
  const cxE2 = c.poe(enf[1], 1060, 294, 138, { solto: true });
  // computador
  c.ret(560, 360, 460, 290, '#2b2e38', 18); c.ret(578, 378, 424, 254, c.grad(['#fff6cf', '#ffd98a']), 6);
  const telas = ['sailboat', 'rocket', 'hamburger', 'butterfly', 'soccer-ball', 'dolphin'];
  const te = s.um(telas);
  c.icone(te, 790, 604, 196, { sombra: false });
  c.forma('M520 650 H1060 L1110 712 H470 Z', c.grad(['#d5d9e4', '#9aa1b3'])); for (let i = 0; i < 3; i += 1) c.linha(`M${560 - i * 12} ${664 + i * 13} H${1020 + i * 12}`, '#5b6375', 8, 'stroke-dasharray="22 8"');
  // luminária
  c.sombra(240, 720, 90, 14); c.ret(170, 700, 140, 20, CORES[cLum][2], 9); c.linha('M240 702 L190 540 L300 420', CORES[cLum][1], 15); c.forma('M262 392 L350 356 L396 470 L250 480 Z', c.tinta(cLum));
  const lum = [160, 350, 240, 372];
  const can = o.caneca(c, 1240, 730, 126, cCan);
  // porta-lápis
  const nLa = s.inteiro(2, 6);
  for (let i = 0; i < nLa; i += 1) { const x = 1420 - nLa * 9 + i * 20; c.ret(x, 560 - (i % 3) * 14, 13, 130, CORES[CORES_VIVAS[i]][1], 2); c.forma(`M${x} ${560 - (i % 3) * 14} l6.5 -20 l6.5 20 Z`, '#f1d3a4'); }
  c.sombra(1420, 726, 70, 11); c.ret(1356, 630, 128, 98, c.grad(['#6b7280', '#374151']), 10);
  const lap = [1350, 520, 140, 210];
  // caderno, bilhete e objetos
  c.forma('M330 770 H590 L570 880 H290 Z', c.tinta(cCad)); for (let i = 0; i < 9; i += 1) c.svg(`<circle cx="${344 + i * 28}" cy="771" r="7" fill="none" stroke="#e8ebf3" stroke-width="4"/>`);
  const cad = [290, 762, 300, 118];
  const senha = s.varios(['LEITE', 'MÉDICO', 'BANCO', 'BOLO', 'PRAIA', 'DENTISTA', 'FEIRA'], 4);
  c.svg('<g transform="rotate(-5 760 815)">'); c.ret(670, 745, 190, 140, c.grad(['#fff6a3', '#ffe25c']), 4); c.texto(765, 832, senha[0], senha[0].length > 6 ? 33 : 40, '#2b2e38'); c.svg('</g>');
  const bil = [664, 738, 204, 156];
  const obj = s.varios(['glasses', 'headphone', 'scissors', 'magnifying-glass-tilted-left', 'key', 'video-game'], 4);
  const cxOb = c.poe(obj[0], 970, 870, 134);
  const com = s.varios(['red-apple', 'doughnut', 'sandwich', 'cookie', 'banana', 'pizza'], 4);
  const cxCom = c.poe(com[0], 1160, 880, 130);
  const bic = s.um(['cat', 'hamster', 'parrot', 'frog']);
  const cxBic = c.poe(bic, 130, 880, 160);
  void cBil;

  c.cor('da caneca', cCan, [can]);
  c.cor('da luminária', cLum, [lum]);
  c.cor('do caderno', cCad, [cad], 'media');
  c.qual('Que dia o calendário marcava?', `Dia ${dia[0]}`, dia.slice(1).map((d) => `Dia ${d}`), [cal], 'media');
  c.qual('Que horas o relógio marcava?', o.horaPorExtenso(hora, meia), s.embaralhar([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).map((h) => o.horaPorExtenso(h, meia)), [rel], 'dificil');
  c.qual('O que aparecia na tela do computador?', nomeDe(te), s.embaralhar(telas).map(nomeDe), [[560, 360, 460, 290]], 'facil');
  c.qual('O que estava escrito no bilhete amarelo?', senha[0].toLowerCase(), senha.slice(1).map((x) => x.toLowerCase()), [bil], 'media');
  c.quantos('Quantos lápis estavam no porta-lápis?', nLa, [lap], 'dificil');
  c.quantos('Quantos livros estavam na prateleira?', nLiv, [livros], 'dificil');
  c.qual('O que tinha para comer em cima da mesa?', nomeDe(com[0]), com.slice(1).map(nomeDe), [cxCom]);
  c.qual('Que bicho estava em cima da mesa?', nomeDe(bic), ['cat', 'hamster', 'parrot', 'frog'].map(nomeDe), [cxBic], 'facil');
  c.qual('Qual destes objetos estava em cima da mesa?', nomeDe(obj[0]), obj.slice(1).map(nomeDe), [cxOb], 'media');
  c.qual('O que estava na prateleira, logo ao lado dos livros?', nomeDe(enf[0]), [enf[1], enf[2], enf[3]].map(nomeDe), [cxE1], 'dificil');
  void cxE2;
}

export const CENAS = [
  { id: 'sala', versoes: 3, montar: sala },
  { id: 'praia', versoes: 3, montar: praia },
  { id: 'cozinha', versoes: 3, montar: cozinha },
  { id: 'fazenda', versoes: 3, montar: fazenda },
  { id: 'rua', versoes: 3, montar: rua },
  { id: 'festa', versoes: 3, montar: festa },
  { id: 'quarto', versoes: 3, montar: quarto },
  { id: 'feira', versoes: 3, montar: feira },
  { id: 'mar', versoes: 3, montar: mar },
  { id: 'espaco', versoes: 3, montar: espaco },
  { id: 'acampamento', versoes: 3, montar: acampamento },
  { id: 'natal', versoes: 3, montar: natal },
  { id: 'varal', versoes: 3, montar: varal },
  { id: 'mesa', versoes: 3, montar: mesa },
  // as novas vão sempre no fim: assim as perguntas antigas não mudam de número (nem de áudio)
  ...CENAS_LUGARES,
];
