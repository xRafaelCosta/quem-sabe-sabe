// Desenho do personagem montado pelo jogador: um SVG no traço dos prontos (busto, contorno
// escuro, 320x320), com as mesmas três artes: normal, acertou e errou.
import { PECAS } from '../core/personagens.js';

const TRACO = '#2a1813';
const OURO = '#ffd23f';
const lista = Object.fromEntries(PECAS.map((p) => [p.id, p.opcoes]));

/** Clareia (f > 0) ou escurece (f < 0) uma cor #rrggbb. */
function tom(hex, f) {
  const alvo = f > 0 ? 255 : 0;
  return `#${[1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(c + (alvo - c) * Math.abs(f)).toString(16).padStart(2, '0');
  }).join('')}`;
}
/** Tom mais escuro da pele: o vermelho cai menos, para a sombra não ficar cinza. */
function corada(hex, f) {
  return `#${[0.62, 1.08, 1.12].map((k, i) => Math.round(parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) * (1 - f * k)).toString(16).padStart(2, '0')).join('')}`;
}
/** A cor da luz batendo: cor escura brilha arroxeada, como o topete do Zé; clara, só clareia. */
function brilho(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  if (r * 0.3 + g * 0.59 + b * 0.11 > 48) return tom(hex, 0.34);
  return `#${[[r, 128], [g, 112], [b, 176]].map(([c, alvo]) => Math.round(c + (alvo - c) * 0.6).toString(16).padStart(2, '0')).join('')}`;
}

// Como no desenho do Zé, toda forma ganha volume sozinha: um fio de luz em cima, à esquerda, e uma
// sombra embaixo, à direita, recortados dentro dela mesma. `ids`: nomes dos recortes no desenho.
let ids = 0;
const SOMBRA = '#2d0b3a';
const medidas = new Map();
/** Lado menor da caixa de um traçado (conta só os comandos absolutos: dá e sobra para dosar a sombra). */
function porte(d) {
  let m = medidas.get(d);
  if (m === undefined) {
    const xs = [];
    const ys = [];
    for (const [, c, resto] of d.matchAll(/([A-Z])([^A-Za-z]*)/g)) {
      const n = resto.match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
      if (c === 'H') xs.push(...n);
      else if (c === 'V') ys.push(...n);
      else if (c === 'A') { xs.push(n[5]); ys.push(n[6]); } else n.forEach((v, i) => (i % 2 ? ys : xs).push(v));
    }
    m = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    if (medidas.size > 2000) medidas.clear();
    medidas.set(d, m);
  }
  return m;
}
/** A forma `d` com o que vai pintado dentro dela, luz, sombra e contorno. */
function volume(d, dentro, { extra = '', f = Math.min(9, Math.max(2.6, porte(d) * 0.11)), sombra = SOMBRA, forca = 0.24, luz = 0.3, lado = 1, contorno = d } = {}) {
  const id = `c${ids++}`;
  const fora = `M-200-200H520V520H-200Z${d}`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})" ${SEM}>${dentro}`
    + `<path d="${fora}" fill-rule="evenodd" fill="${sombra}" fill-opacity="${forca}" transform="translate(${-f * lado} ${-f * 0.8})"/>`
    + `<path d="${fora}" fill-rule="evenodd" fill="#fff" fill-opacity="${luz}" transform="translate(${(f * 0.35 + 1.6) * lado} ${f * 0.35 + 1.6})"/></g>`
    + `<path d="${contorno}" fill="none" ${extra}/>`;
}

const SEM = 'stroke="none"';
/** Sombra da pele: puxa para o vermelho, não para o roxo. */
const PELE_VIVA = { sombra: '#7a1220', forca: 0.2, luz: 0.26 };
const lisa = (d, cor, extra = '') => `<path d="${d}" fill="${cor}" ${extra}/>`;
/** Forma com volume; sem contorno, transparente ou miúda sai lisa. */
const forma = (d, cor, extra = '') => (cor === 'none' || /stroke="none"|opacity/.test(extra) || !(porte(d) > 24)
  ? lisa(d, cor, extra) : volume(d, lisa(d, cor), { extra }));
const linha = (d, cor = TRACO, grossura = 4) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${grossura}"/>`;
const redondo = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;
const bola = (x, y, r, cor, extra = '') => (r < 13 || /stroke="none"|opacity/.test(extra)
  ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}" ${extra}/>`
  : volume(redondo(x, y, r), `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}"/>`, { extra, f: Math.min(8, r * 0.24) }));

/** A luz e a voltinha de cada cacho. */
const voltinhas = (bolas, cor) => bolas.map(([x, y, r]) => linha(`M${x + r * 0.62} ${y - r * 0.1}C${x + r * 0.6} ${y + r * 0.5} ${x + r * 0.1} ${y + r * 0.72} ${x - r * 0.3} ${y + r * 0.55}`, tom(cor, -0.28), r * 0.17)
  + linha(`M${x - r * 0.58} ${y - r * 0.05}C${x - r * 0.56} ${y - r * 0.45} ${x - r * 0.2} ${y - r * 0.62} ${x + r * 0.05} ${y - r * 0.6}`, brilho(cor), r * 0.17)).join('');
/** Várias bolas com um contorno só, como um cacho. */
const cachos = (bolas, cor) => bolas.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}"/>`).join('')
  + bolas.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r - 1.8}" fill="${cor}" ${SEM}/>`).join('') + voltinhas(bolas.filter(([, , r]) => r >= 9), cor);

const coracao = (x, y, s) => `M${x} ${y + s}C${x - 1.7 * s} ${y - 0.1 * s} ${x - 0.9 * s} ${y - 1.2 * s} ${x} ${y - 0.35 * s}C${x + 0.9 * s} ${y - 1.2 * s} ${x + 1.7 * s} ${y - 0.1 * s} ${x} ${y + s}Z`;
const raio = (x, y, s) => `M${x + 0.3 * s} ${y - s}L${x - 0.6 * s} ${y + 0.15 * s}H${x - 0.05 * s}L${x - 0.3 * s} ${y + s}L${x + 0.6 * s} ${y - 0.2 * s}H${x + 0.05 * s}Z`;

function estrela(x, y, r) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r * 0.5 : r;
    return `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`;
  });
  return `M${pts.join('L')}Z`;
}

// ------------------------------------------------------------ cabelo: [atrás da cabeça, na frente]

const FRENTE_PRESA = 'M99 146C90 96 120 65 160 65S230 96 221 146C214 118 194 100 160 100S106 118 99 146Z';
/** Fios escuros e mechas de luz por cima do cabelo. */
const fios = (d, c, grossura = 3) => linha(d, tom(c, -0.38), grossura);
const mechas = (d, c) => lisa(d, brilho(c), SEM);
const PRESA = (c) => forma(FRENTE_PRESA, c) + mechas('M116 92C128 78 142 73 156 73C144 80 132 88 124 101ZM168 74C178 75 188 79 196 86C188 84 178 83 172 86Z', c);
const CABELOS = {
  Careca: () => ['', lisa('M122 106C126 96 134 91 144 90C146 94 136 98 130 108C126 112 121 111 122 106Z', '#fff', `${SEM} opacity=".45"`)],
  Curto: (c) => ['', forma('M98 150C88 118 90 90 112 75C126 63 150 57 168 60C176 53 188 51 198 53C193 58 192 62 194 66C214 76 232 100 222 150C220 134 215 120 206 108C200 112 192 112 185 107C176 115 160 116 149 108C140 115 126 114 118 106C108 116 101 132 98 150Z', c)
    + mechas('M112 98C118 80 138 69 164 70C146 76 132 86 126 102C122 98 117 97 112 98ZM176 72C190 74 202 82 208 94C198 88 188 84 180 85Z', c) + fios('M149 108C147 101 148 95 152 89M185 107C187 100 186 94 182 88', c)],
  Topete: (c) => ['', forma('M98 150C89 126 91 106 102 96C96 74 112 54 138 47C162 40 188 40 203 20C215 32 218 46 211 57C224 64 229 78 224 90C231 108 230 130 222 150C219 134 214 122 206 113C190 104 176 106 160 108C142 111 128 109 117 104C107 116 101 132 98 150Z', c)
    + mechas('M112 82C118 62 140 56 164 54C182 52 194 46 202 36C202 50 190 60 172 63C146 66 128 70 120 92C116 90 112 88 112 82ZM136 92C154 80 178 82 198 72C190 88 164 90 146 99Z', c) + fios('M117 104C120 84 146 76 172 74C190 72 204 66 211 57M160 108C176 100 200 100 224 90', c)],
  // o curto sem o topinho, que só aparece debaixo de chapéu
  Rente: (c) => ['', forma('M98 150C88 96 118 64 162 64C208 64 232 98 222 150C220 134 215 120 206 108C200 112 192 112 185 107C176 115 160 116 149 108C140 115 126 114 118 106C108 116 101 132 98 150Z', c)],
  'Black power': (c) => [
    cachos([[96, 152, 30], [82, 118, 32], [92, 80, 32], [124, 54, 32], [162, 46, 32], [198, 56, 32], [228, 82, 32], [238, 118, 32], [224, 152, 30]], c) + forma('M84 150L92 70H228L236 150Z', c, SEM) + voltinhas([[118, 84, 20], [146, 68, 20], [178, 68, 20], [206, 86, 20]], c),
    cachos([[110, 110, 17], [130, 97, 18], [153, 91, 18], [176, 93, 18], [196, 101, 17], [211, 114, 15]], c)],
  Longo: (c) => [forma('M92 134C80 46 240 46 228 134C230 170 246 206 246 236C240 250 232 252 226 248C218 260 202 258 196 246H124C118 258 102 260 94 248C88 252 80 250 74 236C74 206 90 170 92 134Z', c) + fios('M94 248C92 220 98 200 98 176M226 248C228 220 222 200 222 176', c),
    forma('M99 156C88 96 118 65 160 65C206 65 232 98 221 156C214 130 200 112 173 98C150 118 116 124 99 156Z', c) + mechas('M112 102C120 82 140 73 160 74C142 82 128 94 122 112C118 110 114 106 112 102ZM184 88C200 94 210 106 214 120C204 110 194 102 184 98Z', c) + fios('M173 98C166 92 162 86 160 78', c)],
  Franja: (c) => [forma('M92 134C82 48 238 48 228 134L234 204C226 218 208 216 200 204H120C112 216 94 218 86 204Z', c) + fios('M100 212C98 196 98 184 100 172M220 212C222 196 222 184 220 172', c),
    forma('M98 144C88 92 120 65 160 65S232 92 222 144C214 134 208 130 202 128L194 134L184 127L172 133L160 127L148 133L136 127L126 134L118 128C112 130 106 134 98 144Z', c) + mechas('M116 98C130 82 190 82 204 98C190 92 176 90 160 90S130 92 116 98Z', c) + fios('M136 127C136 118 138 110 142 104M160 127V108M184 127C184 118 182 110 178 104', c)],
  Coque: (c) => [bola(160, 48, 28, c) + mechas('M142 46C144 34 156 28 168 30C158 34 150 40 148 50Z', c) + fios('M178 40C176 56 164 64 148 62', c), PRESA(c)],
  Chiquinhas: (c) => [cachos([[82, 112, 24], [74, 140, 22], [84, 164, 17], [238, 112, 24], [246, 140, 22], [236, 164, 17]], c), PRESA(c) + fios('M160 66V100', c)],
  Moicano: (c) => ['', forma('M136 106C120 74 124 42 146 20C150 33 157 34 166 13C171 31 181 35 196 28C191 56 196 82 184 106C170 95 150 95 136 106Z', c)
    + mechas('M138 74C136 54 140 40 148 32C148 46 146 58 148 78ZM162 42C164 36 166 30 168 26C170 38 168 50 166 60Z', c) + fios('M154 92C150 74 152 58 157 46M170 92C171 74 175 58 182 46', c)],
  Raspado: (c) => ['', forma('M102 132C102 98 126 81 160 81S218 98 218 132C206 108 186 101 160 101S114 108 102 132Z', c, 'fill-opacity=".62" stroke="none"') + linha('M116 106C126 92 140 88 154 88', brilho(c), 3)],
  Cacheado: (c) => [cachos([[98, 140, 17], [92, 114, 18], [228, 114, 18], [222, 140, 17]], c),
    cachos([[106, 98, 18], [124, 78, 20], [150, 68, 20], [178, 69, 20], [202, 82, 19], [216, 102, 16], [130, 98, 15], [156, 92, 16], [182, 95, 15]], c)],
  Espetado: (c) => ['', forma('M99 150C90 134 84 120 82 104L102 106C96 92 92 80 92 66L122 80C120 66 121 52 125 38L149 62C154 50 161 38 170 26C174 38 179 48 184 60C194 54 203 48 214 44C212 56 211 66 210 80L236 74C230 86 226 94 222 106L240 112C234 126 228 138 221 150C218 130 210 117 198 108L182 118L166 105L148 118L132 107C112 117 104 130 99 150Z', c)
    + mechas('M108 100C106 88 104 82 102 78L124 92C126 80 128 66 130 54L142 78C130 84 122 92 118 106ZM166 62C168 54 170 48 172 44C174 54 178 64 182 74C176 72 170 68 166 62Z', c) + fios('M132 107C132 98 134 90 138 82M166 105C164 94 166 84 170 74M198 108C196 98 198 90 204 82', c)],
  Tigela: (c) => ['', forma('M90 152C80 86 116 56 160 56S240 86 230 152C224 160 214 160 210 152V136C180 128 140 128 110 136V152C106 160 96 160 90 152Z', c) + mechas('M104 108C110 82 136 70 160 70C140 78 124 90 118 112C114 108 108 106 104 108ZM178 74C196 78 208 90 212 104C202 94 190 88 180 86Z', c) + fios('M136 130C136 120 138 112 142 104M160 129V106M184 130C184 120 182 112 178 104', c)],
  Dreads: (c) => [[84, 104, 124, 196, 216, 236].map((x, i) => { const d = `M${120 + i * 16} 84C${x} 110 ${x} 150 ${x} ${[206, 226, 236, 236, 226, 206][i]}`; return linha(d, TRACO, 21) + linha(d, c, 13.5) + linha(d, brilho(c), 3).replace('/>', ' transform="translate(-3 0)" stroke-dasharray="14 9"/>'); }).join(''),
    PRESA(c) + fios('M130 82L120 106M150 74L146 100M172 74L176 100M192 82L202 106', c, 4)],
  'Tranças': (c) => [[[92, -1], [228, 1]].map(([x, l]) => cachos([[x, 150, 14], [x + 3 * l, 172, 14], [x + 5 * l, 194, 13], [x + 5 * l, 215, 12]], c) + bola(x + 5 * l, 231, 7, '#ff3d7f') + forma(`M${x + 5 * l - 7} 238L${x + 5 * l} 256L${x + 5 * l + 7} 238Z`, c)).join(''),
    PRESA(c) + fios('M160 66V100', c, 4)],
  'Rabo de cavalo': (c) => [forma('M196 66C250 38 288 82 270 138C262 172 272 192 288 200C254 212 230 192 234 156C236 122 232 104 200 96Z', c) + mechas('M226 72C250 78 262 100 256 130C250 110 240 92 224 84Z', c) + fios('M244 96C254 122 246 150 256 184', c),
    PRESA(c) + bola(212, 78, 9, '#ff3d7f')],
  Ondulado: (c) => [forma('M94 130C82 46 238 46 226 130C246 146 228 160 242 178C252 196 232 208 246 230C230 256 206 254 196 242H124C114 254 90 256 74 230C88 208 68 196 78 178C92 160 74 146 94 130Z', c) + fios('M92 148C104 164 88 182 98 198C104 212 94 224 100 236M228 148C216 164 232 182 222 198C216 212 226 224 220 236', c),
    forma('M98 156C86 96 116 63 160 63S234 96 222 156C217 130 205 118 185 113C167 109 160 99 160 90C156 105 146 111 134 113C114 118 103 130 98 156Z', c) + mechas('M110 106C114 86 130 74 150 72C138 82 130 92 130 104C122 104 116 106 110 106ZM172 74C190 78 204 90 210 106C200 102 190 100 182 100C178 92 174 84 172 74Z', c) + fios('M160 90V66', c)],
  Calvo: (c) => ['', forma('M100 158C90 140 90 116 104 104C112 116 111 136 108 152ZM220 158C230 140 230 116 216 104C208 116 209 136 212 152Z', c) + linha('M146 86C152 76 160 76 164 85M160 84C166 73 174 74 178 85', c, 4) + lisa('M122 106C126 98 132 94 140 93C140 98 134 101 130 108C126 112 121 111 122 106Z', '#fff', `${SEM} opacity=".45"`)],
  'De lado': (c) => [forma('M200 90C248 96 244 170 236 208C226 222 208 218 204 202Z', c), forma('M99 150C88 92 118 60 162 60C216 60 238 104 228 176C216 164 214 132 204 113C172 123 126 119 114 108C104 118 101 134 99 150Z', c) + mechas('M116 90C134 72 166 68 194 82C170 82 146 88 128 102C122 100 118 96 116 90Z', c) + fios('M126 106C146 92 180 88 206 102M204 113C200 106 194 100 186 96', c)],
  'Dois coques': (c) => [bola(106, 64, 26, c) + bola(214, 64, 26, c) + mechas('M90 62C92 50 102 45 112 46C104 50 98 56 96 66ZM198 62C200 50 210 45 220 46C212 50 206 56 204 66Z', c) + fios('M122 58C120 72 110 78 98 76M230 58C228 72 218 78 206 76', c), PRESA(c) + fios('M160 66V100', c)],
  Mullet: (c) => [forma('M94 140C90 176 84 208 76 238C88 240 96 236 104 228C106 238 110 246 116 250C124 246 130 240 132 232H188C190 240 196 246 204 250C210 246 214 238 216 228C224 236 232 240 244 238C236 208 230 176 226 140Z', c) + fios('M104 228C102 208 104 192 104 178M216 228C218 208 216 192 216 178', c),
    forma('M98 150C88 94 118 62 162 62C208 62 232 96 222 150C219 132 213 119 201 109L186 121L170 107L154 121L138 107L122 119C108 121 102 134 98 150Z', c) + mechas('M112 98C120 80 140 71 164 72C146 78 132 88 126 104C120 100 116 98 112 98Z', c) + fios('M138 107C138 98 142 90 146 84M170 107C170 98 172 90 176 84', c)],
  Samurai: (c) => [forma('M146 58C130 28 148 8 162 10C178 12 190 30 176 58Z', c) + mechas('M150 44C146 30 152 20 162 18C158 28 156 36 158 50Z', c), PRESA(c) + fios('M132 78L126 104M160 66V100M188 78L194 104', c) + forma('M144 52H178V64H144Z', '#e63946', 'stroke-width="3.5"')],
  Emo: (c) => [forma('M92 134C82 48 238 48 228 134L238 210L214 200L206 212H116L106 200L82 210Z', c), forma('M97 160C86 94 116 62 162 62C212 62 234 98 223 150C217 130 210 117 199 109C187 140 150 166 114 173C119 162 119 156 117 149C111 158 105 160 97 160Z', c) + mechas('M112 102C120 82 140 72 166 72C148 80 130 98 122 122C116 118 112 110 112 102Z', c) + fios('M199 109C192 102 186 92 184 82M117 149C132 138 154 116 164 94', c)],
  'Trança': (c) => [cachos([[222, 150, 15], [230, 172, 15], [232, 196, 14], [228, 219, 13]], c) + bola(224, 236, 7, '#ffd23f') + forma('M217 242L222 264L232 243Z', c), forma('M98 154C88 94 118 65 160 65C208 65 234 98 225 158C214 132 196 113 146 99C126 109 107 124 98 154Z', c) + mechas('M114 100C124 82 140 74 160 74C184 74 202 88 210 106C190 90 166 86 144 88C132 92 124 98 120 106Z', c) + fios('M146 99C170 98 200 108 218 130', c)],
  Surfista: (c) => [forma('M92 134C80 46 240 46 228 134C242 160 228 178 242 206C226 216 208 210 200 200H120C112 210 94 216 78 206C92 178 78 160 92 134Z', c) + fios('M100 206C104 192 94 180 98 164M220 206C216 192 226 180 222 164', c), forma('M98 154C90 96 118 65 158 65C152 78 146 98 118 117C108 125 101 138 98 154ZM158 65C206 63 232 98 222 154C215 130 196 117 178 109C166 101 160 84 158 65Z', c) + mechas('M112 108C116 90 128 78 142 74C138 86 130 98 116 110ZM172 76C190 80 204 92 210 108C196 102 184 94 176 86Z', c)],
};
// chapéu que tampa o topo: o que passaria por cima dele fica preso embaixo
const COBREM = ['Boné', 'Coroa', 'Festa', 'Cartola', 'Gorro', 'Papai Noel', 'Caubói', 'Palha', 'Chef', 'Pirata', 'Viking', 'Mago', 'Formatura', 'Capacete', 'Bandana', 'Hélice', 'Boina', 'Turbante', 'Cogumelo', 'Astronauta'];
const EMBAIXO = { Curto: 'Rente', Topete: 'Rente', Moicano: 'Careca', Espetado: 'Rente' };
const SO_ATRAS = ['Coque', 'Dois coques'];
const CUPULA = 'M97 120C92 62 124 42 160 42S228 62 223 120C200 106 120 106 97 120Z';
const pelucia = (d) => forma(d, '#f4f1ea');

const florzinha = (x, y, s, cor) => cachos([[-3, -18], [17, -8], [13, 14], [-9, 16], [-19, -2]].map(([a, b]) => [x + a * s, y + b * s, 13 * s]), cor)
  + bola(x, y, 9 * s, cor === OURO ? '#f77f00' : OURO);

const CHAPEUS = {
  Nada: () => '',
  'Boné': (escolhida, _, roupa, c = escolhida ?? roupa) => forma('M97 120C92 62 124 44 160 44S228 62 223 120C200 106 120 106 97 120Z', c)
    + linha('M160 46V108', tom(c, -0.25), 4) + bola(160, 44, 6, tom(c, -0.25))
    + forma('M142 110C186 96 242 102 262 126C240 134 190 128 142 124Z', tom(c, -0.2)),
  Coroa: (c = OURO) => forma('M107 106L96 50L130 74L160 34L190 74L224 50L213 106C190 96 130 96 107 106Z', c)
    + bola(160, 80, 8, '#ff3d7f') + bola(127, 87, 6, '#06b6d4') + bola(193, 87, 6, '#06b6d4'),
  Festa: (c = '#ff3d7f') => forma('M118 98L162 12L204 98C178 86 144 86 118 98Z', c)
    + linha('M143 52C156 62 172 60 182 54M131 76C152 86 178 82 193 74', OURO, 7) + bola(162, 14, 12, '#4cc9f0'),
  Cartola: (c = '#33303f') => forma('M114 94L106 22C140 12 180 12 214 22L206 94Z', c)
    + forma('M112 76L114 94H206L208 76C180 84 140 84 112 76Z', c === '#e63946' ? OURO : '#e63946') + forma('M80 98C100 86 220 86 240 98C224 114 96 114 80 98Z', c),
  Fone: (c = '#ff3d7f') => linha('M98 146C88 38 232 38 222 146', TRACO, 17) + linha('M98 146C88 38 232 38 222 146', '#495057', 8)
    + `<rect x="80" y="130" width="26" height="46" rx="12" fill="${c}"/><rect x="214" y="130" width="26" height="46" rx="12" fill="${c}"/>`,
  Gatinho: (escolhida, cabelo, _, c = escolhida ?? cabelo) => forma('M102 108L98 40L146 74C128 82 112 94 102 108ZM218 108L222 40L174 74C192 82 208 94 218 108Z', c)
    + forma('M110 88L108 58L130 74ZM210 88L212 58L190 74Z', '#ff9fbf', SEM),
  Coelho: (c = '#f4f1ea') => forma('M128 84C98 44 104 4 122 6C144 10 150 48 148 78ZM192 84C222 44 216 4 198 6C176 10 170 48 172 78Z', c)
    + forma('M132 68C114 44 114 20 122 20C132 24 138 48 138 66ZM188 68C206 44 206 20 198 20C188 24 182 48 182 66Z', '#ff9fbf', SEM),
  Antenas: (c = '#7dff6b') => linha('M136 78C132 56 122 44 110 36M184 78C188 56 198 44 210 36') + bola(108, 32, 13, c) + bola(212, 32, 13, c),
  Flor: (c = '#ff5fa2') => florzinha(211, 92, 1, c),
  Gorro: (c = '#3a56d4') => forma(CUPULA, c) + bola(160, 36, 15, tom(c, 0.55)) + forma('M94 106C130 92 190 92 226 106V126C190 112 130 112 94 126Z', tom(c, 0.35)) + linha('M118 101V116M146 97V112M174 97V112M202 101V116', tom(c, -0.1), 4),
  'Papai Noel': (c = '#e63946') => forma('M98 114C94 60 140 26 190 30C230 34 252 64 254 98C238 84 226 78 214 78L222 114Z', c) + bola(254, 104, 14, '#f4f1ea') + pelucia('M92 104C130 88 190 88 228 104C236 112 234 124 226 126C190 112 130 112 94 126C86 122 84 112 92 104Z'),
  'Caubói': (c = '#a0622d') => forma('M112 98C106 56 120 32 140 36C152 40 168 40 180 36C200 32 214 56 208 98Z', c) + forma('M111 80V98H209V80C180 90 140 90 111 80Z', tom(c, -0.45)) + forma('M58 84C92 104 228 104 262 84C258 118 210 122 160 122S62 118 58 84Z', c),
  Palha: (c = '#f0cf7a') => forma('M112 98C108 58 130 42 160 42S212 58 208 98Z', c) + forma('M110 82V100H210V82C180 90 140 90 110 82Z', '#e63946') + forma('M60 104C90 86 230 86 260 104C236 124 84 124 60 104Z', c) + linha('M84 106C120 98 200 98 236 106', tom(c, -0.25), 3),
  Chef: (c = '#f4f1ea') => cachos([[118, 54, 26], [160, 40, 30], [202, 54, 26]], c) + forma('M110 62H210V112C180 102 140 102 110 112Z', c) + forma('M114 58H206V72H114Z', c, SEM) + linha('M136 80V98M160 78V96M184 80V98', tom(c, -0.25), 4),
  Pirata: (c = '#33303f') => forma('M82 110C72 60 120 40 160 24C200 40 248 60 238 110C200 92 120 92 82 110Z', c) + bola(160, 62, 14, '#f4f1ea') + forma('M152 72H168V82H152Z', '#f4f1ea') + bola(155, 62, 3.5, TRACO, SEM) + bola(165, 62, 3.5, TRACO, SEM) + linha('M90 100C124 84 196 84 230 100', OURO, 4),
  Viking: (c = '#9aa3b5') => forma('M106 86C70 88 62 50 74 26C82 52 98 60 116 62ZM214 86C250 88 258 50 246 26C238 52 222 60 204 62Z', '#f4f1ea') + forma(CUPULA, c) + forma('M94 106C130 92 190 92 226 106V122C190 108 130 108 94 122ZM152 44H168V98H152Z', OURO),
  Mago: (c = '#5a23a8') => forma('M108 100L150 34C160 14 184 8 204 16C190 22 186 32 190 48L212 100Z', c) + forma('M70 104C96 86 224 86 250 104C226 124 94 124 70 104Z', c) + forma(`${estrela(150, 74, 11)}${estrela(178, 50, 8)}${estrela(184, 82, 7)}`, OURO, 'stroke-width="2.5"'),
  Formatura: (c = '#33303f') => forma('M112 70V108C140 96 180 96 208 108V70Z', c) + forma('M160 26L250 62L160 98L70 62Z', c) + linha('M160 62L232 74V104', OURO, 5) + forma('M225 102H239L242 124H222Z', OURO),
  Capacete: (c = '#ffd23f') => forma(CUPULA, c) + forma('M146 38H174V104H146Z', tom(c, 0.3)) + forma('M80 116C104 94 216 94 240 116C216 126 104 126 80 116Z', c),
  Bandana: (c = '#e63946') => forma('M214 104L252 92L240 112L256 128L216 122Z', c) + forma('M97 122C94 78 124 62 160 62S226 78 223 122C200 104 120 104 97 122Z', c) + [[126, 92], [148, 80], [172, 80], [194, 92], [160, 97]].map(([x, y]) => bola(x, y, 4.5, '#fff', SEM)).join(''),
  'Laço': (c = '#ff3d7f') => forma('M160 66C136 38 108 40 106 60C104 86 130 92 160 76C190 92 216 86 214 60C212 40 184 38 160 66Z', c) + bola(160, 70, 12, tom(c, -0.2)),
  Ursinho: (escolhida, cabelo, _, c = escolhida ?? cabelo) => bola(108, 72, 23, c) + bola(212, 72, 23, c) + bola(108, 73, 11, tom(c, 0.45), SEM) + bola(212, 73, 11, tom(c, 0.45), SEM),
  Chifrinhos: (c = '#e63946') => forma('M112 92C94 78 88 54 96 34C104 52 118 62 138 74ZM208 92C226 78 232 54 224 34C216 52 202 62 182 74Z', c),
  'Auréola': (c = OURO) => `<ellipse cx="160" cy="36" rx="48" ry="13" fill="none" stroke-width="15"/><ellipse cx="160" cy="36" rx="48" ry="13" fill="none" stroke="${c}" stroke-width="7"/>`,
  'Unicórnio': (c = '#ffd6ec') => forma('M104 100L98 56L130 78ZM216 100L222 56L190 78Z', '#f4f1ea') + forma('M142 86L162 6L180 86C168 80 154 80 142 86Z', c) + linha('M149 64L174 56M154 44L170 38', tom(c, -0.35), 4),
  'Tiara de flores': (c = '#ff5fa2') => [[104, 104, '#ffd23f'], [130, 82, c], [160, 74, '#f4f1ea'], [190, 82, c], [216, 104, '#ffd23f']].map(([x, y, cor]) => florzinha(x, y, 0.62, cor)).join(''),
  'Hélice': (c = '#3a86ff') => forma(CUPULA, c) + forma('M132 47C122 66 120 84 122 106C146 101 174 101 198 106C200 84 198 66 188 47C176 41 144 41 132 47Z', OURO) + linha('M160 42V24') + forma('M160 24C140 8 116 12 108 24C116 34 140 36 160 24ZM160 24C180 12 204 12 212 24C204 36 180 38 160 24Z', '#e63946') + bola(160, 24, 6, OURO),
  Plumas: (c = '#ff3d7f') => [[-62, OURO], [62, OURO], [-42, '#1fc7c1'], [42, '#1fc7c1'], [-21, c], [21, c], [0, OURO]].map(([a, cor]) => `<g transform="rotate(${a} 160 104)">${forma('M160 100C136 74 140 22 160 6C180 22 184 74 160 100Z', cor)}${linha('M160 90V34', tom(cor, -0.3), 3)}</g>`).join('') + forma('M100 116C120 84 200 84 220 116C196 100 124 100 100 116Z', c) + bola(160, 94, 10, '#4cc9f0'),
  Boina: (c = '#7a1f3d') => forma('M92 108C70 70 116 40 168 42C224 42 250 72 230 100C200 92 130 92 92 108Z', c) + linha('M170 42L176 28', TRACO, 8),
  Headset: (c = '#39ff14') => linha('M98 146C88 38 232 38 222 146', TRACO, 18) + linha('M98 146C88 38 232 38 222 146', '#33303f', 9) + `<rect x="78" y="126" width="30" height="50" rx="13" fill="#33303f"/><rect x="212" y="126" width="30" height="50" rx="13" fill="#33303f"/>` + linha('M88 138V164M232 138V164', c, 6) + linha('M94 176C98 204 116 210 134 204', TRACO, 8) + linha('M94 176C98 204 116 210 134 204', c, 3) + bola(138, 203, 7, '#33303f'),
  Viseira: (c = '#1fb6d1') => forma('M96 122C100 96 130 88 160 88S220 96 224 122C200 106 120 106 96 122Z', c) + forma('M96 118C120 100 200 100 224 118C250 124 256 134 250 140C210 126 110 126 70 140C64 134 70 124 96 118Z', c, 'fill-opacity=".8"'),
  Turbante: (c = '#f77f00') => forma('M94 116C76 62 118 28 162 30C208 30 246 62 226 116C200 92 120 92 94 116Z', c) + linha('M100 96C130 60 180 48 222 74M116 58C150 50 196 64 226 102M146 34C176 44 204 56 218 72', tom(c, -0.25), 4) + bola(160, 86, 10, '#4cc9f0') + forma('M160 78C148 54 156 36 166 26C176 42 174 60 160 78Z', '#f4f1ea'),
  Tiara: (c = '#c9ccd6') => forma('M108 108L116 84L132 92L142 68L160 82L178 68L188 92L204 84L212 108C190 94 130 94 108 108Z', c) + bola(160, 93, 6, '#ff5fa2', 'stroke-width="3"') + bola(134, 97, 4, '#4cc9f0', 'stroke-width="3"') + bola(186, 97, 4, '#4cc9f0', 'stroke-width="3"'),
  Cogumelo: (c = '#e63946') => forma('M72 116C62 50 116 20 160 20S258 50 248 116C220 92 100 92 72 116Z', c) + [[160, 52, 18], [106, 74, 13], [214, 74, 13], [136, 90, 7], [186, 90, 7]].map(([x, y, q]) => bola(x, y, q, '#f4f1ea', SEM)).join(''),
  Astronauta: (c = '#f4f1ea') => `<path fill-rule="evenodd" d="M160 34C234 34 252 90 250 146C248 210 214 232 160 232S72 210 70 146C68 90 86 34 160 34ZM160 82C112 82 98 110 98 146C98 190 124 214 160 214S222 190 222 146C222 110 208 82 160 82Z" fill="${c}"/>` + forma('M160 82C112 82 98 110 98 146C98 190 124 214 160 214S222 190 222 146C222 110 208 82 160 82Z', '#9fe5ff', 'fill-opacity=".22"') + linha('M114 116C122 100 134 94 146 92', '#fff', 6) + bola(72, 150, 13, '#e63946') + bola(248, 150, 13, '#e63946'),
};

// ------------------------------------------------------------ rosto

const globo = (x, rx = 13, ry = 16) => `<ellipse cx="${x}" cy="149" rx="${rx}" ry="${ry}" fill="#fff" stroke-width="3"/>` + lisa(`M${x - rx + 1} 146C${x - rx + 2} ${149 - ry} ${x + rx - 2} ${149 - ry} ${x + rx - 1} 146C${x + 6} ${156 - ry} ${x - 6} ${156 - ry} ${x - rx + 1} 146Z`, '#c9c3dc', `${SEM} opacity=".7"`)
  + linha(`M${x - rx - 1} 145C${x - rx + 1} ${146 - ry} ${x + rx - 1} ${146 - ry} ${x + rx + 1} 145`, TRACO, 4.5);
const iris = (x, y, cor, r = 8.5) => bola(x, y, r, tom(cor, -0.35), SEM) + bola(x, y + r * 0.12, r * 0.8, cor, SEM) + bola(x, y, r * 0.52, '#140c0a', SEM) + bola(x + r * 0.36, y - r * 0.42, r * 0.34, '#fff', SEM) + bola(x - r * 0.38, y + r * 0.45, r * 0.17, '#fff', SEM);
const nosDois = (f) => f(136) + f(184);
const abertos = (cor) => nosDois((x) => globo(x) + iris(x + (x < 160 ? 1.5 : -1.5), 151, cor));
/** Pálpebra caída até a altura `y`. */
const palpebras = (pele, y) => nosDois((x) => lisa(`M${x - 14} ${y}C${x - 14} 126 ${x + 14} 126 ${x + 14} ${y}Z`, corada(pele, 0.13), 'stroke-width="3"') + linha(`M${x - 14} ${y}H${x + 14}`, TRACO, 4.5));
const fechados = (cor = TRACO) => linha('M122 155C127 139 145 139 150 155M170 155C175 139 193 139 198 155', cor, 5.5) + linha('M121 151L115 148M199 151L205 148', cor, 3.5);
/** Olho fechado que cabe no buraco da máscara. */
const fechadosNaMascara = linha('M126 154C130 144 142 144 146 154M174 154C178 144 190 144 194 154', TRACO, 5);
const OLHOS = {
  Abertos: (_, cor) => abertos(cor),
  'Com cílios': (_, cor) => abertos(cor) + lisa('M122 146C118 143 114 140 110 134C118 137 123 137 126 137ZM125 139C121 134 119 131 118 125C124 130 129 132 132 133ZM198 146C202 143 206 140 210 134C202 137 197 137 194 137ZM195 139C199 134 201 131 202 125C196 130 191 132 188 133Z', TRACO, 'stroke-width="1.5"'),
  Sonolentos: (pele, cor) => abertos(cor) + palpebras(pele, 151),
  Piscando: (_, cor) => globo(136) + iris(137.5, 151, cor) + linha('M170 153C176 143 192 143 198 152M199 149L205 146', TRACO, 5),
  Bravos: (_, cor) => abertos(cor),
  Felizes: () => fechados(),
  Arregalados: (_, cor) => nosDois((x) => globo(x, 18, 20) + iris(x, 150, cor, 6.5)),
  'De lado': (_, cor) => nosDois((x) => globo(x) + iris(x + 4.5, 151, cor, 7.5)),
  'De gato': (_, cor) => nosDois((x) => `<ellipse cx="${x}" cy="149" rx="14" ry="14" fill="${cor === '#2b1d1a' ? '#b7e34b' : tom(cor, 0.35)}" stroke-width="3"/><ellipse cx="${x}" cy="149" rx="3.4" ry="11" fill="#140c0a" stroke="none"/>` + bola(x + 5, 143, 2.6, '#fff', SEM) + linha(x < 160 ? 'M148 138C140 132 126 134 120 146L113 141' : 'M172 138C180 132 194 134 200 146L207 141', TRACO, 4.5)),
  'Coração': () => nosDois((x) => forma(coracao(x, 149, 16), '#ff2e63', 'stroke-width="3.5"') + bola(x - 7, 144, 3, '#fff', SEM)),
  Estrela: () => nosDois((x) => forma(estrela(x, 150, 18), OURO, 'stroke-width="3.5"')),
  Tontos: () => linha('M126 140L146 160M146 140L126 160M174 140L194 160M194 140L174 160', TRACO, 5.5),
  Brilhantes: (_, cor) => nosDois((x) => globo(x, 16, 19) + bola(x, 151, 13, tom(cor, -0.35), SEM) + bola(x, 153, 10, cor, SEM) + bola(x, 151, 6.5, '#140c0a', SEM) + bola(x + 4.5, 145, 5, '#fff', SEM) + bola(x - 5, 157, 3, '#fff', SEM)),
  Chorando: (_, cor) => abertos(cor) + forma('M125 161C132 165 140 165 147 161V204C147 214 125 214 125 204ZM173 161C180 165 188 165 195 161V204C195 214 173 214 173 204Z', '#7fd6ff', 'fill-opacity=".88" stroke-width="3"') + linha('M131 172V198M179 172V198', '#fff', 3),
  Cansados: (pele, cor) => abertos(cor) + palpebras(pele, 152) + linha('M125 169C131 175 141 175 147 169M173 169C179 175 189 175 195 169', corada(pele, 0.42), 3.5),
  'Cifrão': () => nosDois((x) => globo(x, 16, 19) + linha(`M${x + 6} 143C${x - 2} 137 ${x - 9} 145 ${x} 150C${x + 9} 155 ${x + 2} 163 ${x - 6} 157M${x} 138V162`, '#15803d', 4)),
  Ciclope: (_, cor) => bola(160, 144, 25, '#fff', 'stroke-width="4"') + iris(160, 146, cor, 14) + linha('M134 138C140 112 180 112 186 138', TRACO, 5),
  Hipnose: () => nosDois((x) => bola(x, 150, 17, '#fff', 'stroke-width="3.5"') + linha(`M${x} 150C${x + 5} 144 ${x + 8} 154 ${x} 156C${x - 10} 156 ${x - 9} 142 ${x} 141C${x + 13} 141 ${x + 12} 159 ${x + 4} 162`, '#7b2cbf', 3)),
  Desconfiados: (pele, cor) => nosDois((x) => globo(x) + iris(x - 4, 151, cor, 7.5) + lisa(`M${x - 14} 158C${x - 12} 170 ${x + 12} 170 ${x + 14} 158Z`, corada(pele, 0.1), 'stroke-width="3"')) + palpebras(pele, 146),
};
// no erro, olho fechado, de coração ou de estrela não combina com a cara triste
const ALEGRES = ['Piscando', 'Felizes', 'Coração', 'Estrela', 'Cifrão'];

// [ponta de fora, controle, controle, ponta de dentro] do lado esquerdo; o direito é o espelho
const FORMAS_SOBRANCELHA = {
  normal: [[119, 131], [126, 121], [138, 119], [149, 126]],
  Bravos: [[117, 121], [127, 122], [140, 128], [151, 138]],
  Arregalados: [[118, 122], [126, 109], [139, 107], [149, 114]],
  Brilhantes: [[118, 122], [126, 110], [139, 108], [149, 115]],
  acertou: [[117, 125], [125, 111], [139, 110], [149, 118]],
  errou: [[115, 136], [125, 134], [139, 127], [148, 116]],
  Reta: [[119, 128], [129, 126], [139, 126], [150, 128]],
};
const GROSSURAS = { Grossa: 13, Fina: 4.5, Monocelha: 11 };
/** Sobrancelha de pincel: cheia perto do nariz, fina na ponta. */
function pincelada([a, b, c, d], g, espelho) {
  const x = (n) => (espelho ? 320 - n : n);
  return `M${x(a[0])} ${a[1]}C${x(b[0])} ${b[1] - g * 0.42} ${x(c[0])} ${c[1] - g * 0.55} ${x(d[0])} ${d[1] - g * 0.45}Q${x(d[0] + g * 0.3)} ${d[1] + g * 0.1} ${x(d[0] - g * 0.05)} ${d[1] + g * 0.5}C${x(c[0])} ${c[1] + g * 0.45} ${x(b[0])} ${b[1] + g * 0.42} ${x(a[0])} ${a[1]}Z`;
}
function sobrancelhas(tipo, olhos, humor, cor, pele) {
  if (tipo === 'Sem') return '';
  const g = GROSSURAS[tipo] ?? 8.5;
  const traco = `stroke="${cor}" stroke-width="2"`;
  if (olhos === 'Ciclope' && !humor) return lisa(`M130 116C146 ${104 - g / 2} 174 ${104 - g / 2} 190 116C174 ${104 + g / 2} 146 ${104 + g / 2} 130 116Z`, cor, traco);
  const f = FORMAS_SOBRANCELHA[humor] ?? FORMAS_SOBRANCELHA[tipo] ?? FORMAS_SOBRANCELHA[olhos] ?? FORMAS_SOBRANCELHA.normal;
  const direita = tipo === 'Desconfiada' && !humor ? FORMAS_SOBRANCELHA.Arregalados : f;
  const esquerda = tipo === 'Desconfiada' && !humor ? [[119, 132], [129, 130], [140, 131], [151, 136]] : f;
  const y = f[3][1];
  return lisa(pincelada(esquerda, g), cor, traco) + lisa(pincelada(direita, g, true), cor, traco)
    + (tipo === 'Monocelha' ? lisa(`M146 ${y - 5}C154 ${y - 2} 166 ${y - 2} 174 ${y - 5}V${y + 5}C166 ${y + 7} 154 ${y + 7} 146 ${y + 5}Z`, cor, SEM) : '') + (tipo === 'Com risquinho' ? linha('M187 112L193 134', pele, 4) : '');
}

const narizinho = (pele) => lisa('M150 170C148 163 153 158 160 158S172 163 170 170C168 177 152 177 150 170Z', '#c02020', `${SEM} opacity=".13"`) + linha('M154 156C151 162 147 165 149 171C151 175 155 175 158 173M164 175C168 176 172 173 171 168', corada(pele, 0.55), 3.2) + bola(158, 165, 2.6, '#fff', `${SEM} opacity=".5"`);
const NARIZES = {
  Normal: (pele) => narizinho(pele),
  Bolinha: (pele) => bola(160, 166, 10, corada(pele, 0.1), `stroke="${corada(pele, 0.55)}" stroke-width="3"`),
  Grande: (pele) => forma('M154 142C150 156 138 161 140 171C144 180 176 180 180 171C182 161 170 156 166 142C162 138 158 138 154 142Z', corada(pele, 0.08), `stroke="${corada(pele, 0.55)}" stroke-width="3"`),
  Pontudo: (pele) => lisa('M160 146L176 170L155 174Z', corada(pele, 0.12), SEM) + linha('M160 146C164 154 172 162 176 169C170 173 162 175 154 173', corada(pele, 0.55), 3.4),
  'Palhaço': () => bola(160, 166, 13, '#ff2e4d') + bola(156, 161, 3.5, '#ffb3bf', SEM),
  Porquinho: () => '<ellipse cx="160" cy="167" rx="16" ry="11" fill="#ff9fbf" stroke-width="4"/>' + bola(154, 167, 3, TRACO, SEM) + bola(166, 167, 3, TRACO, SEM),
  Gatinho: () => forma('M152 162H168L160 171Z', '#ff7aa8', 'stroke-width="3"') + linha('M130 168L104 163M130 174L104 177M190 168L216 163M190 174L216 177', TRACO, 3),
  Piercing: (pele) => narizinho(pele) + `<circle cx="160" cy="174" r="5.5" fill="none" stroke="${OURO}" stroke-width="3"/>`,
};
const DENTES = 'M136 180C150 185 170 185 184 180C183 187 181 191 179 192C166 195 154 195 141 192C139 191 137 187 136 180Z';
const covinhas = linha('M127 179C129 182 131 183 134 182M193 179C191 182 189 183 186 182', TRACO, 3);
const sorrisao = (labio, d = 'M131 179C149 185 171 185 189 179C191 202 177 212 160 212S129 202 131 179Z') => lisa(d, '#6d1524', labio ? `stroke="${labio}" stroke-width="6"` : 'stroke-width="3.5"')
  + lisa('M143 204C148 194 172 194 177 204C172 210 148 210 143 204Z', '#ff7285', SEM) + lisa(DENTES, '#fff', SEM) + linha('M141 192C154 195 166 195 179 192', '#cfc8dd', 1.6) + (labio ? '' : covinhas);
const GARGALHADA = 'M128 176C148 183 172 183 192 176C195 200 179 212 160 212S125 200 128 176Z';
const BOCAS = {
  'Sorrisão': (batom) => sorrisao(batom),
  'Sorriso leve': () => linha('M140 186C150 197 170 197 180 186'),
  'Dentuço': () => forma('M150 190H170V205H150Z', '#fff', 'stroke-width="3.5"') + linha('M160 191V204', TRACO, 3) + linha('M138 185C150 194 170 194 182 185'),
  'Língua': () => forma('M154 191H176V202C176 215 154 215 154 202Z', '#ff7a8a', 'stroke-width="4"') + linha('M138 185C150 195 170 195 182 185'),
  Batom: (batom = '#e0245e') => forma('M138 187C146 178 154 178 160 183C166 178 174 178 182 187C174 200 146 200 138 187Z', batom, 'stroke-width="3.5"') + linha('M142 187C152 190 168 190 178 187', tom(batom, -0.4), 3),
  Surpresa: () => '<ellipse cx="160" cy="194" rx="12" ry="15" fill="#6d1524"/>' + lisa('M151 201C154 195 166 195 169 201C166 207 154 207 151 201Z', '#ff7285', SEM),
  Banguela: (batom) => sorrisao(batom) + forma('M155 181H166V190H155Z', '#6d1524', SEM),
  Aparelho: (batom) => sorrisao(batom) + linha('M143 185H177', '#4c8dff', 3) + [148, 156, 164, 172].map((x) => bola(x, 185, 2.4, '#c9ccd6', 'stroke-width="1"')).join(''),
  Vampiro: () => linha('M136 184C150 194 170 194 184 184') + forma('M143 189L147 202L152 191ZM168 191L173 202L177 189Z', '#fff', 'stroke-width="3"'),
  'De ladinho': () => linha('M144 192C158 196 174 192 182 180M178 177L187 181'),
  Biquinho: (batom = '#f0527f') => forma('M160 184C170 180 174 188 166 191C174 194 168 202 158 199C152 196 152 187 160 184Z', batom, 'stroke-width="3.5"'),
  'Séria': () => linha('M143 191H177'),
  Pirulito: () => linha('M140 186C150 194 164 194 174 188') + linha('M168 192L200 214', '#f4f1ea', 5) + bola(206, 218, 14, '#ff3d7f') + linha('M199 218C202 210 212 212 212 219C211 225 204 224 206 219', '#fff', 3),
  Chupeta: () => forma('M136 190C136 176 184 176 184 190S136 204 136 190Z', '#4cc9f0') + bola(160, 190, 7, '#fff') + '<circle cx="160" cy="206" r="10" fill="none"/>',
  Apito: () => linha('M140 186C146 191 150 191 154 190') + forma('M152 184H196V196H184C184 212 160 212 160 196H152Z', '#ff9f1c') + bola(172, 196, 4, TRACO, SEM),
  Gritando: (batom) => forma('M138 180C150 174 170 174 182 180C188 202 176 214 160 214S132 202 138 180Z', '#6d1524', batom ? `stroke="${batom}" stroke-width="7"` : '') + forma('M144 181H176L173 188H147Z', '#fff', SEM) + forma('M146 206C152 197 168 197 174 206C168 212 152 212 146 206Z', '#ff7a8a', SEM),
  Nervosa: () => forma('M138 182H182V202H138Z', '#fff') + linha('M138 192H182M149 182V202M160 182V202M171 182V202', TRACO, 3),
  'Linguão': (batom) => sorrisao(batom) + forma('M147 194H173V222C173 240 147 240 147 222Z', '#ff6f86', 'stroke-width="4"') + linha('M160 198V222', '#d9435e', 3),
  'Dente de ouro': (batom) => sorrisao(batom) + forma('M163 181H172V190H163Z', OURO, 'stroke-width="2"'),
  Triste: () => linha('M142 200C150 188 170 188 178 200'),
  Chiclete: () => bola(162, 196, 18, '#ff8fc7') + linha('M152 190C154 185 158 183 162 183', '#fff', 4),
  Rosa: () => linha('M138 187C150 194 170 194 182 187') + linha('M134 194L196 188', '#2a9d5f', 5) + bola(204, 186, 12, '#e63946') + linha('M199 186C201 180 209 181 208 187C206 191 202 189 203 186', '#8c1238', 2.5) + forma('M176 190C178 200 188 202 190 190Z', '#2a9d5f', 'stroke-width="3"'),
};
const BOCA_ERROU = linha('M140 202C149 187 171 187 180 202', TRACO, 5) + linha('M150 211C156 208 164 208 170 211', TRACO, 3);

const DETALHES = {
  Nenhum: () => '',
  Sardas: (pele) => [[119, 170], [126, 175], [118, 179], [201, 170], [194, 175], [202, 179]].map(([x, y]) => bola(x, y, 2.6, corada(pele, 0.4), SEM)).join(''),
  Bochechas: () => bola(120, 173, 11, '#ff5f7e', `${SEM} opacity=".5"`) + bola(200, 173, 11, '#ff5f7e', `${SEM} opacity=".5"`),
  Curativo: () => '<g transform="rotate(-24 200 172)"><rect x="186" y="166" width="28" height="12" rx="6" fill="#f7d9a8" stroke-width="3"/><path d="M197 168v8M203 168v8" stroke-width="2"/></g>',
  Cicatriz: (pele) => linha('M196 126L204 178', corada(pele, 0.4), 5) + linha('M192 140L204 137M193 156L207 153M197 170L209 167', corada(pele, 0.4), 3),
  Pinta: () => bola(201, 180, 4.2, TRACO, SEM),
  Guerreiro: () => linha('M108 164L128 168M110 173L128 176M212 164L192 168M210 173L192 176', '#1d1a26', 6),
  Torcida: () => linha('M108 164L128 168M212 164L192 168', '#15a34a', 7) + linha('M110 173L128 177M210 173L192 177', OURO, 7),
  'Coraçãozinho': () => forma(coracao(200, 173, 9), '#ff2e63', SEM),
  Raio: () => forma(raio(196, 152, 34), '#ff3d3d', 'stroke="#3a86ff" stroke-width="4"'),
  Estrelinhas: () => forma(`${estrela(118, 172, 8)}${estrela(202, 172, 8)}${estrela(113, 186, 5)}${estrela(207, 186, 5)}`, OURO, 'stroke-width="1.5"'),
  Rugas: (pele) => linha('M140 108C152 104 168 104 180 108M144 117C154 114 166 114 176 117M118 164C122 168 128 169 132 168M202 164C198 168 192 169 188 168', corada(pele, 0.35), 3),
};

const BIGODE = 'M160 173C150 167 136 171 126 182C140 187 152 185 160 179C168 185 180 187 194 182C184 171 170 167 160 173Z';
const BARBAS = {
  Nenhuma: () => '',
  Bigode: () => '',
  Cavanhaque: (c) => forma('M140 204C150 212 170 212 180 204C182 226 172 236 160 236S138 226 140 204Z', c),
  'Barba cheia': (c) => forma('M101 146C101 206 126 234 160 234S219 206 219 146C212 168 200 174 186 174C172 168 148 168 134 174C120 174 108 168 101 146Z', c),
  'Por fazer': (c) => forma('M104 160C108 200 132 215 160 215S212 200 216 160C206 176 196 178 184 176C170 172 150 172 136 176C124 178 114 176 104 160Z', c, 'fill-opacity=".32" stroke="none"'),
  'Bigodão': () => '',
  Costeletas: (c) => forma('M102 140C100 168 106 188 120 198C130 190 126 174 116 166C112 158 112 148 111 140ZM218 140C220 168 214 188 200 198C190 190 194 174 204 166C208 158 208 148 209 140Z', c),
  'Barba longa': (c) => forma('M101 146C98 214 130 266 160 282C190 266 222 214 219 146C212 168 200 174 186 174C172 168 148 168 134 174C120 174 108 168 101 146Z', c) + linha('M144 224C148 240 154 250 158 258M176 224C173 238 168 246 166 250', tom(c, 0.25), 4),
  'Bigode fino': () => '',
  Mosca: (c) => forma('M153 209H167L163 222H157Z', c, 'stroke-width="3"'),
};
// por cima da boca
const BIGODES = {
  Bigode: (c) => forma(BIGODE, c, 'stroke-width="4"'),
  'Barba cheia': (c) => forma(BIGODE, c, 'stroke-width="4"'),
  'Barba longa': (c) => forma(BIGODE, c, 'stroke-width="4"'),
  'Bigodão': (c) => forma('M160 172C146 164 124 170 116 186C110 192 104 190 100 184C104 204 124 208 138 198C148 194 156 188 160 182C164 188 172 194 182 198C196 208 216 204 220 184C216 190 210 192 204 186C196 170 174 164 160 172Z', c, 'stroke-width="4"'),
  'Bigode fino': (c) => linha('M157 176C148 171 139 176 129 181C121 184 115 179 119 174M163 176C172 171 181 176 191 181C199 184 205 179 201 174', c, 5), // com as pontas viradas, igual ao do Zé
};

const lente = (d, cor, opacidade) => forma(d, cor, `fill-opacity="${opacidade}"`);
const OCULOS = {
  Nenhum: () => '',
  Redondo: () => bola(136, 151, 20, '#fff', 'fill-opacity=".18"') + bola(184, 151, 20, '#fff', 'fill-opacity=".18"') + linha('M156 149C158 146 162 146 164 149M116 149L104 145M204 149L216 145'),
  Quadrado: () => lente('M115 136H156V166H119ZM164 136H205L201 166H164Z', '#fff', 0.18) + linha('M156 146H164M115 142L104 140M205 142L216 140'),
  Escuro: () => lente('M112 138H157C157 160 150 169 136 169S113 160 112 138ZM163 138H208C207 160 198 169 184 169S163 160 163 138Z', '#1d1a26', 1)
    + linha('M154 141H166M113 141L103 139M207 141L217 139') + linha('M122 146L130 158M172 146L180 158', '#8d8aa0', 4),
  Estrela: () => lente(`${estrela(135, 152, 27)}${estrela(185, 152, 27)}`, '#ff3d7f', 0.9) + linha('M128 147L134 158M178 147L184 158', '#ffb3cc', 4),
  'Coração': () => lente(`${coracao(135, 150, 24)}${coracao(185, 150, 24)}`, '#ff2e63', 0.9) + linha('M124 145L128 155M174 145L178 155', '#ffb3cc', 4),
  Gatinho: () => lente('M106 134C120 138 146 134 155 144C154 164 144 170 134 169C120 168 114 152 106 134ZM214 134C200 138 174 134 165 144C166 164 176 170 186 169C200 168 206 152 214 134Z', '#7b2cbf', 0.45) + linha('M155 147H165'),
  Aviador: () => lente('M114 138H156C158 160 150 174 136 174S112 158 114 138ZM206 138H164C162 160 170 174 184 174S208 158 206 138Z', '#4a6b3a', 0.85) + linha('M114 138H206', OURO, 4) + linha('M124 146L130 158M174 146L180 158', '#b9d6a5', 4),
  'Tapa-olho': () => linha('M102 122L218 150') + forma('M116 136H156C158 158 148 170 136 170S114 158 116 136Z', '#1d1a26'),
  'Monóculo': () => bola(184, 151, 21, '#fff', `fill-opacity=".25" stroke="${OURO}"`) + linha('M202 162C212 182 208 204 200 222', OURO, 3),
  Mergulho: () => linha('M100 146H220', '#1d1a26', 14) + forma('M110 130H210C216 130 216 172 206 172H176L160 160L144 172H114C104 172 104 130 110 130Z', '#4cc9f0', 'fill-opacity=".55" stroke="#f77f00" stroke-width="8"') + linha('M122 142L132 156', '#fff', 4),
  'Cinema 3D': () => forma('M108 134H212V168H168L160 158L152 168H108Z', '#f4f1ea') + forma('M116 141H152V161H116Z', '#e63946', 'stroke-width="3"') + forma('M168 141H204V161H168Z', '#3a86ff', 'stroke-width="3"'),
  Pixel: () => forma('M100 138H220V148H212V158H204V166H176V158H168V148H152V158H144V166H116V158H108V148H100Z', '#1d1a26', SEM) + forma('M116 148H124V156H116ZM124 156H132V164H124ZM176 148H184V156H176ZM184 156H192V164H184Z', '#fff', SEM),
  'Máscara': () => `<path fill-rule="evenodd" d="M104 132C130 122 150 130 160 138C170 130 190 122 216 132C218 164 196 176 180 172C170 170 166 164 160 162C154 164 150 170 140 172C124 176 102 164 104 132ZM136 137A14 13 0 1 0 136 163A14 13 0 1 0 136 137ZM184 137A14 13 0 1 0 184 163A14 13 0 1 0 184 137Z" fill="#e63946"/>`,
};

const nasOrelhas = (f) => f(99) + f(221);
const BRINCOS = {
  Nenhum: () => '',
  Argola: () => nasOrelhas((x) => `<circle cx="${x}" cy="182" r="11" fill="none" stroke-width="8"/><circle cx="${x}" cy="182" r="11" fill="none" stroke="${OURO}" stroke-width="4"/>`),
  'Pérola': () => nasOrelhas((x) => bola(x, 174, 7, '#fff', 'stroke-width="3"')),
  Brilhante: () => nasOrelhas((x) => forma(`M${x} 166L${x + 8} 175L${x} 188L${x - 8} 175Z`, '#7fe3ff', 'stroke-width="3"')),
  Estrela: () => nasOrelhas((x) => forma(estrela(x, 179, 12), OURO, 'stroke-width="3"')),
  'Coração': () => nasOrelhas((x) => forma(coracao(x, 179, 9), '#ff2e63', 'stroke-width="3"')),
  Raio: () => nasOrelhas((x) => forma(raio(x, 184, 16), OURO, 'stroke-width="3"')),
  Pena: () => nasOrelhas((x) => forma(`M${x} 170C${x + 11} 184 ${x + 8} 198 ${x} 210C${x - 8} 198 ${x - 11} 184 ${x} 170Z`, '#1fc7c1', 'stroke-width="3"') + linha(`M${x} 176V204`, TRACO, 2.5)),
};

// ------------------------------------------------------------ corpo

/** Cor de enfeite que aparece sobre a cor da roupa. */
const contraste = (c) => (['#f4f1ea', OURO, '#a3e635', '#5eead4', '#c4b5fd'].includes(c) ? '#33303f' : '#f4f1ea');
// O corpo tem dois recortes: braços para baixo (TRONCO) e braços levantados (PEITO, só o tronco).
const TRONCO = 'M58 332C58 286 78 260 124 246C140 259 180 259 196 246C242 260 262 286 262 332Z';
const PEITO = 'M90 332C93 306 90 290 87 272C95 257 110 250 124 246C140 259 180 259 196 246C210 250 225 257 233 272C230 290 227 306 230 332Z';
const GOLA_REDONDA = (c) => forma('M121 246C134 270 186 270 199 246L206 249C194 282 126 282 114 249Z', tom(c, -0.22), 'stroke-width="3"');
const GOLA_V = (c) => forma('M125 244L160 276L195 244L205 250L160 292L115 250Z', c, 'stroke-width="3.5"');
const COLARINHO = (c) => forma('M126 241L160 272L142 296L112 256Z', c, 'stroke-width="3.5"') + forma('M194 241L160 272L178 296L208 256Z', c, 'stroke-width="3.5"');
const dobras = (c) => linha('M112 312C118 308 122 302 124 296M208 312C202 308 198 302 196 296', tom(c, -0.3), 3);
const quadriculado = (c) => linha('M70 240V332M100 240V332M130 240V332M190 240V332M220 240V332M250 240V332', tom(c, -0.4), 9) + linha('M40 278H280M40 306H280', tom(c, -0.4), 9) + linha('M85 240V332M115 240V332M160 240V332M205 240V332M235 240V332M40 292H280M40 320H280', contraste(c), 2.5);
// roupa: [o que vai pintado no tecido, o que vai por cima (golas, lapelas, botões)]
const ROUPAS = {
  Camiseta: (c) => [dobras(c), GOLA_REDONDA(c)],
  Listrada: (c) => [linha('M40 272C130 294 190 294 280 272M40 300C130 322 190 322 280 300', contraste(c), 13), GOLA_REDONDA(c)],
  Social: (c) => [linha('M160 280V332', tom(c, -0.3), 3) + dobras(c), COLARINHO('#ffffff') + forma('M151 274H169L173 288L167 332H153L147 288Z', tom(c, -0.45), 'stroke-width="3.5"') + linha('M150 300L170 291M150 314L170 305', tom(c, 0.25), 4)],
  Moletom: (c) => [dobras(c) + lisa('M118 332V312C118 306 202 306 202 312V332Z', tom(c, -0.14), `stroke="${tom(c, -0.4)}" stroke-width="3"`), forma('M118 244C100 246 98 262 108 270C132 288 188 288 212 270C222 262 220 246 202 244C206 262 184 268 160 268S114 262 118 244Z', tom(c, -0.16)) + linha('M143 278V304M177 278V304', TRACO, 7) + linha('M143 278V304M177 278V304', '#fff', 3.5)],
  Regata: (c, pele) => [lisa('M40 230H280V332H40Z', pele, SEM) + linha('M134 262C142 268 150 268 156 264M186 262C178 268 170 268 164 264', corada(pele, 0.35), 3), forma('M100 336C104 304 102 278 104 252L126 245C130 290 190 290 194 245L216 252C218 278 216 304 220 336Z', c)],
  'Super-herói': (c) => [dobras(c), GOLA_REDONDA(tom(c, -0.3)) + forma('M130 278H190L202 298L160 336L118 298Z', '#fff', 'stroke-width="3.5"') + forma(estrela(160, 302, 18), c === OURO ? '#e63946' : OURO, 'stroke-width="3"')],
  Time: (c) => [dobras(c), GOLA_V(contraste(c)) + linha('M141 304L149 298V328', TRACO, 11) + `<ellipse cx="173" cy="313" rx="9" ry="13" fill="none" stroke-width="11"/>` + linha('M141 304L149 298V328', contraste(c), 6.5) + `<ellipse cx="173" cy="313" rx="9" ry="13" fill="none" stroke="${contraste(c)}" stroke-width="6.5"/>`],
  // a lapela, o lenço e o brilho do paletó são os do Zé
  Terno: (c) => [[[84, 300], [100, 282], [96, 318], [226, 300], [214, 284], [120, 322], [206, 320], [236, 322]].map(([x, y], i) => lisa(estrela(x, y, i % 2 ? 2.6 : 4), brilho(c), `${SEM} opacity=".8"`)).join(''),
    forma('M130 246L160 336L190 246C178 260 142 260 130 246Z', '#fff', 'stroke-width="3.5"') + forma('M152 262H168L166 274L172 314L160 330L148 314L154 274Z', '#e63946', 'stroke-width="3.5"') + forma('M126 243L104 260L116 282L104 288L156 334C150 306 136 270 126 243ZM194 243L216 260L204 282L216 288L164 334C170 306 184 270 194 243Z', tom(c, 0.1)) + forma('M206 298L212 288L218 296L226 288L228 300Z', '#e63946', 'stroke-width="3"')],
  Jaqueta: (c) => [lisa('M40 230H280V332H40Z', '#f4f1ea', SEM) + lisa('M128 236H40V336H144L134 262ZM192 236H280V336H176L186 262Z', c) + linha('M96 308H124M196 308H224', tom(c, -0.45), 4), forma('M125 242L104 257L131 288L140 262ZM195 242L216 257L189 288L180 262Z', tom(c, -0.25))],
  'Macacão': (c) => [lisa('M40 230H280V332H40Z', '#f4f1ea', SEM) + linha('M50 272C130 290 190 290 270 272M50 296C130 312 190 312 270 296', '#e63946', 7), forma('M108 262L122 256L130 292H114ZM212 262L198 256L190 292H206Z', c, 'stroke-width="3.5"') + forma('M110 336V288C126 294 194 294 210 288V336Z', c) + bola(121, 294, 6, OURO, 'stroke-width="3"') + bola(199, 294, 6, OURO, 'stroke-width="3"') + forma('M142 306H178V336H142Z', tom(c, -0.12), 'stroke-width="3" stroke-dasharray="7 4"')],
  Xadrez: (c) => [quadriculado(c), COLARINHO(c)],
  Bolinhas: (c) => [[[72, 288], [96, 270], [126, 282], [194, 282], [224, 270], [248, 288], [78, 312], [108, 302], [142, 298], [178, 298], [212, 302], [242, 312], [160, 318], [126, 322], [194, 322]].map(([x, y]) => bola(x, y, 6.5, contraste(c), SEM)).join(''), GOLA_REDONDA(c)],
  'Coração': (c) => [dobras(c), GOLA_REDONDA(c) + forma(coracao(160, 303, 20), ['#e63946', '#ff5fa2'].includes(c) ? '#fff' : '#ff2e63', 'stroke-width="3.5"')],
  Raio: (c) => [dobras(c), GOLA_REDONDA(c) + forma(raio(160, 304, 25), c === OURO ? '#33303f' : OURO, 'stroke-width="3.5"')],
  'Gola alta': (c) => [dobras(c), forma('M130 226C146 236 174 236 190 226L199 254C178 272 142 272 121 254Z', tom(c, -0.08)) + linha('M140 240L138 260M153 243V265M167 243V265M180 240L182 260', tom(c, -0.35), 2.6)],
  Quimono: (c) => [dobras(c), forma('M196 242L106 336H142L209 254Z', contraste(c), 'stroke-width="3.5"') + forma('M124 242L196 336H160L111 254Z', contraste(c), 'stroke-width="3.5"') + forma('M80 312H240V336H80Z', '#33303f')],
  Havaiana: (c) => [[[82, 288], [116, 308], [206, 306], [238, 284], [98, 326], [228, 324]].map(([x, y], i) => florzinha(x, y, 0.62, i % 2 ? '#f4f1ea' : contraste(c))).join('') + linha('M160 284V332', tom(c, -0.35), 3.5), COLARINHO(tom(c, 0.22))],
  Alcinha: (c, pele) => [lisa('M40 230H280V332H40Z', pele, SEM) + linha('M134 260C142 266 150 266 155 262M186 260C178 266 170 266 165 262', corada(pele, 0.35), 3), linha('M112 284L122 247M208 284L198 247', TRACO, 13) + linha('M112 284L122 247M208 284L198 247', c, 6) + forma('M98 336C100 306 102 290 106 278C126 274 146 280 160 294C174 280 194 274 214 278C218 290 220 306 222 336Z', c)],
  'Seleção': (c) => [dobras(c), GOLA_V('#15a34a') + bola(202, 300, 11, '#1d4ed8', 'stroke-width="3"') + forma(estrela(202, 281, 6), '#15a34a', SEM)],
  'Time listrado': (c) => [lisa('M40 230H280V332H40Z', '#f4f1ea', SEM) + linha('M70 240V332M100 240V332M130 240V332M160 240V332M190 240V332M220 240V332M250 240V332', c, 15), GOLA_V(c)],
  'Time faixa': (c) => [lisa('M84 240L122 240L262 332H214Z', contraste(c), SEM), GOLA_V(contraste(c)) + bola(206, 282, 9, OURO, 'stroke-width="3"')],
  Carnaval: (c, pele) => [lisa('M40 230H280V332H40Z', pele, SEM), linha('M106 282L124 246M214 282L196 246', TRACO, 11) + linha('M106 282L124 246M214 282L196 246', OURO, 5) + forma('M96 336L102 284L128 270L160 294L192 270L218 284L224 336Z', c) + [[116, 296], [138, 294], [182, 294], [204, 296], [126, 316], [160, 316], [194, 316]].map(([x, y], i) => forma(estrela(x, y, 7), i % 2 ? '#fff' : OURO, SEM)).join('') + bola(160, 294, 9, '#4cc9f0', 'stroke-width="3"')],
  'Festa junina': (c) => [quadriculado(c), COLARINHO(c) + forma('M94 296L120 292L124 316L98 320Z', OURO, 'stroke-width="3" stroke-dasharray="6 4"') + forma('M200 300L224 304L220 326L196 322Z', '#38b26a', 'stroke-width="3" stroke-dasharray="6 4"')],
  Jaleco: (c) => [lisa('M40 230H280V332H40Z', '#ffffff', SEM) + dobras('#d5d9e6'), forma('M130 246L160 336L190 246C178 260 142 260 130 246Z', c, 'stroke-width="3.5"') + forma('M126 243L106 260L118 280L110 286L156 334C150 306 136 270 126 243ZM194 243L214 260L202 280L210 286L164 334C170 306 184 270 194 243Z', '#ffffff') + linha('M206 306H224M215 297V315', '#e63946', 6)],
  Astronauta: (c) => [dobras(c), forma('M116 244C134 272 186 272 204 244L213 254C192 290 128 290 107 254Z', '#9aa3b5') + forma('M122 298H198V332H122Z', '#c9ccd6', 'stroke-width="3.5"') + bola(140, 314, 6, '#e63946', 'stroke-width="3"') + bola(160, 314, 6, OURO, 'stroke-width="3"') + bola(180, 314, 6, '#38b000', 'stroke-width="3"') + forma('M96 284H114V298H96Z', '#3a86ff', 'stroke-width="3"')],
  Armadura: (c) => [linha('M160 272V332M108 306C140 320 180 320 212 306', tom(c, -0.4), 4) + [[108, 288], [212, 288], [136, 290], [184, 290]].map(([x, y]) => bola(x, y, 4, OURO, 'stroke-width="2.5"')).join(''), forma('M118 242C132 266 188 266 202 242L212 252C194 284 126 284 108 252Z', tom(c, 0.25))],
  Roqueiro: (c) => [lisa('M40 230H280V332H40Z', '#f4f1ea', SEM) + lisa('M130 236H40V336H142L130 256ZM190 236H280V336H178L190 256Z', c) + linha('M98 296L116 290M222 296L204 290', '#c9ccd6', 3), forma('M125 242L100 262L116 280L104 290L146 326L134 266ZM195 242L220 262L204 280L216 290L174 326L186 266Z', tom(c, 0.12)) + forma(raio(160, 300, 20), '#e63946', 'stroke-width="3"') + [[84, 268], [98, 260], [222, 260], [236, 268]].map(([x, y]) => lisa(`M${x - 7} ${y + 4}L${x} ${y - 13}L${x + 7} ${y + 4}Z`, '#dfe5f0', 'stroke-width="3"')).join('')],
  Esqueleto: (c) => [linha('M160 262V332M118 282C134 274 150 276 160 282C170 276 186 274 202 282M112 304C132 294 150 296 160 302C170 296 188 294 208 304M112 326C132 316 150 318 160 324C170 318 188 316 208 326', contraste(c), 7), GOLA_REDONDA(c)],
};

// ------------------------------------------------------------ braços e mãos

const NUAS = ['Regata', 'Alcinha', 'Carnaval'];
const CURTAS = ['Camiseta', 'Listrada', 'Time', 'Bolinhas', 'Coração', 'Raio', 'Havaiana', 'Seleção', 'Time listrado', 'Time faixa'];
const PUNHO_CLARO = ['Social', 'Terno'];
const LUVAS = { Astronauta: '#f4f1ea', Armadura: '#c3cad8' };
const TECIDO = { 'Macacão': '#f4f1ea', Jaleco: '#ffffff', 'Time listrado': '#f4f1ea' };
const listrasNoBraco = (cor, g) => linha('M60 200H20M66 222H20M66 244H20M58 262L40 300M80 246L74 300M100 246L92 300', cor, g);
/** Enfeite do tecido na manga, no braço levantado da esquerda. */
const MANGAS = {
  Listrada: (c) => linha('M84 240L78 300M102 240L94 300', contraste(c), 9),
  Time: (c) => linha('M72 246L64 296', contraste(c), 7),
  Bolinhas: (c) => [[82, 262], [76, 280], [96, 274]].map(([x, y]) => bola(x, y, 5.5, contraste(c), SEM)).join(''),
  Havaiana: (c) => florzinha(86, 270, 0.55, contraste(c)),
  'Seleção': () => linha('M72 246L64 296', '#15a34a', 7),
  'Time listrado': (c) => linha('M84 240L78 300M104 240L96 300', c, 10),
  'Macacão': () => listrasNoBraco('#e63946', 7),
  Xadrez: (c) => listrasNoBraco(tom(c, -0.4), 8) + linha('M52 150C46 200 46 240 54 270H110', contraste(c), 2.5),
  'Festa junina': (c) => MANGAS.Xadrez(c),
  Astronauta: () => linha('M20 236H76', '#e63946', 9),
  Armadura: (c) => linha('M20 214H76M20 236H76M66 250L48 292', tom(c, -0.4), 4),
  Esqueleto: (c) => linha('M54 168V246M66 270H100', contraste(c), 8),
  Roqueiro: () => linha('M44 176V210', '#c9ccd6', 3),
};

/** Mão fechada, com a palma para a frente. */
const maoFechada = (pele) => volume('M-20 15C-25 6 -25 -6 -21 -12C-20 -20 -12 -22 -8 -17C-6 -23 1 -23 3 -18C6 -23 13 -22 14 -16C19 -19 24 -13 23 -6C25 3 23 13 17 19C9 25 -13 25 -20 15Z', lisa('M-40 -40H40V40H-40Z', pele, SEM), PELE_VIVA)
  + linha('M-8 -17C-9 -12 -9 -8 -8 -4M3 -18C2 -13 2 -9 3 -5M14 -16C13 -12 13 -8 13 -4', TRACO, 3)
  + lisa('M-22 4C-18 -5 -8 -6 3 -4C10 -3 11 5 4 7C-3 9 -8 9 -12 14', pele, 'stroke-width="3.4"');
/** Mão segurando: os quatro dedos dão a volta no objeto e o polegar trava por cima. */
const maoQueSegura = (pele) => volume('M-15 -20C-4 -25 12 -23 18 -15C24 -5 23 9 17 18C10 25 -6 25 -14 21C-20 19 -20 12 -17 10C-23 8 -23 1 -19 -1C-23 -3 -23 -10 -18 -11C-21 -14 -20 -19 -15 -20Z', lisa('M-40 -40H40V40H-40Z', pele, SEM), PELE_VIVA)
  + linha('M-17 -10.5C-10 -12 -2 -12 4 -10M-18.5 -0.5C-10 -2 -2 -2 5 0M-16.5 10C-9 9 -2 9 4 11', TRACO, 3);

/** Braço levantado: cotovelo dobrado e antebraço para cima, até a mão na altura `y`. Fica ao lado do
    corpo, sem passar na frente do rosto. Desenhado na esquerda; `lado` -1 é o espelho. */
function bracoLevantado(roupa, c, pele, y, lado) {
  const nua = NUAS.includes(roupa);
  const curta = CURTAS.includes(roupa);
  const cor = nua ? pele : TECIDO[roupa] ?? c;
  const v = (extra) => ({ lado, ...extra });
  const p = y + 18;
  const contorno = `M102 291C90 288 78 289 64 288C44 288 30 274 29 250C28 226 34 ${p + 26} 36 ${p}H68C68 ${p + 26} 69 236 74 255C84 250 98 248 112 249`;
  const braco = `${contorno}C98 260 95 276 102 291Z`;
  const inteiro = curta || nua
    ? volume(braco, lisa(braco, pele, SEM), v({ ...PELE_VIVA, contorno }))
      + (curta ? volume('M102 291C92 288 80 289 66 288C62 276 66 262 73 251C84 248 98 247 112 249C98 260 95 276 102 291Z', lisa('M50 230H120V300H50Z', cor, SEM) + (MANGAS[roupa]?.(c) ?? ''), v({ contorno: 'M102 291C92 288 80 289 66 288C62 276 66 262 73 251C84 248 98 247 112 249' })) + linha('M112 249C98 260 95 276 102 291', tom(cor, -0.45), 3) : linha('M50 262C54 268 60 270 66 270', corada(pele, 0.4), 3))
      + (roupa === 'Carnaval' ? forma(`M34 ${p + 8}H70L69 ${p + 22}H34Z`, OURO, 'stroke-width="3.5"') : '')
    : volume(braco, lisa(braco, cor, SEM) + (MANGAS[roupa]?.(c) ?? '') + linha('M46 262C52 270 60 272 70 270M50 252C54 258 60 260 66 260', tom(cor, -0.32), 3), v({ contorno }))
      + linha('M112 249C98 260 95 276 102 291', tom(cor, -0.45), 3)
      + forma(`M33 ${p - 3}C44 ${p + 1} 60 ${p + 1} 71 ${p - 3}L70 ${p + 12}C60 ${p + 16} 44 ${p + 16} 33 ${p + 12}Z`, PUNHO_CLARO.includes(roupa) ? '#ffffff' : LUVAS[roupa] ? '#8b93a5' : roupa === 'Quimono' ? contraste(c) : tom(cor, -0.2), 'stroke-width="3.5"');
  const desenho = `<g transform="translate(52 ${y})">${maoFechada(LUVAS[roupa] ?? pele)}</g>${inteiro}`;
  return lado < 0 ? `<g transform="matrix(-1 0 0 1 320 0)">${desenho}</g>` : desenho;
}

/** Antebraço que sobe segurando o objeto, com a mão em (256, 236). */
function bracoQueSegura(roupa, c, pele) {
  const cor = TECIDO[roupa] ?? c;
  const d = 'M241 252C238 278 234 304 230 334H284C284 304 280 278 274 252Z';
  if (NUAS.includes(roupa) || CURTAS.includes(roupa)) return volume(d, lisa(d, pele, SEM), PELE_VIVA);
  return volume(d, lisa(d, cor, SEM) + (MANGAS[roupa] ? `<g transform="translate(206 84)">${MANGAS[roupa](c)}</g>` : '') + linha('M240 300C248 306 256 306 264 302', tom(cor, -0.32), 3))
    + forma('M237 254C248 258 264 258 277 254L278 269C266 274 248 274 236 269Z', PUNHO_CLARO.includes(roupa) ? '#ffffff' : LUVAS[roupa] ? '#8b93a5' : roupa === 'Quimono' ? contraste(c) : tom(cor, -0.2), 'stroke-width="3.5"');
}

/** Corpo com os braços para baixo ou, se `aberto`, só o tronco: os braços vêm por cima. */
function corpo(roupa, c, pele, aberto) {
  const [dentro, sobre] = ROUPAS[roupa](c, pele);
  const d = aberto ? PEITO : TRONCO;
  const cor = NUAS.includes(roupa) ? pele : TECIDO[roupa] ?? c;
  const curta = CURTAS.includes(roupa) && !aberto;
  return volume(d, lisa('M40 220H280V332H40Z', cor, SEM) + dentro + (curta ? lisa('M50 311L97 315V340H50ZM270 311L223 315V340H270Z', pele, 'stroke-width="3.5"') : ''), NUAS.includes(roupa) ? PELE_VIVA : {})
    + (aberto ? '' : linha('M100 288C95 302 94 318 94 332M220 288C225 302 226 318 226 332', TRACO, 3.4))
    + (roupa === 'Armadura' && !aberto ? forma('M56 306C56 266 88 248 116 252C120 276 100 300 56 306ZM264 306C264 266 232 248 204 252C200 276 220 300 264 306Z', tom(c, 0.25)) : '')
    + sobre;
}

const PESCOCOS = {
  Nada: () => '',
  Corrente: () => linha('M118 252C128 296 192 296 202 252', TRACO, 11) + linha('M118 252C128 296 192 296 202 252', OURO, 5.5) + bola(160, 292, 11, OURO),
  Borboleta: () => forma('M160 256C144 240 126 242 126 256S144 274 160 260C176 274 194 270 194 256S176 240 160 256Z', '#e63946') + bola(160, 258, 7, '#b81f30'),
  'Pérolas': () => [[120, 254], [127, 266], [138, 275], [152, 280], [168, 280], [182, 275], [193, 266], [200, 254]].map(([x, y]) => bola(x, y, 7, '#fff', 'stroke-width="3"')).join(''),
  Cachecol: () => forma('M176 262L206 258L214 318L184 322Z', '#e63946') + forma('M112 240C140 254 180 254 208 240C218 256 212 270 200 274C174 282 146 282 120 274C108 270 102 256 112 240Z', '#e63946') + linha('M130 252L126 272M152 256V276M174 255L178 275M188 288L210 285M190 304L212 301', OURO, 6),
  Medalha: () => linha('M124 250L160 292L196 250', '#3a86ff', 9) + bola(160, 300, 17, OURO) + forma(estrela(160, 300, 9), '#fff', SEM),
  'Lenço': () => forma('M116 246C142 258 178 258 204 246L160 306Z', '#e63946') + [[142, 262], [160, 268], [178, 262], [160, 286]].map(([x, y]) => bola(x, y, 4, '#fff', SEM)).join(''),
  Havaiano: () => ['#ff5fa2', '#ffd23f', '#f4f1ea', '#ff9f1c', '#f4f1ea', '#ffd23f', '#ff5fa2'].map((cor, i) => florzinha([112, 124, 140, 160, 180, 196, 208][i], [254, 272, 285, 290, 285, 272, 254][i], 0.55, cor)).join(''),
  Gargantilha: () => linha('M136 243C148 251 172 251 184 243', '#1d1a26', 9) + forma(coracao(160, 257, 8), '#ff2e63', 'stroke-width="3"'),
  'Gola de palhaço': () => [100, 122, 145, 175, 198, 220].map((x, i) => bola(x, [258, 268, 274, 274, 268, 258][i], 17, i % 2 ? '#4cc9f0' : '#f4f1ea')).join('') + forma('M108 246C130 262 190 262 212 246C206 266 114 266 108 246Z', '#f4f1ea', SEM),
  'Gola de pele': () => cachos([[96, 268, 18], [114, 254, 17], [132, 268, 18], [160, 276, 18], [188, 268, 18], [206, 254, 17], [224, 268, 18]], '#f4f1ea') + forma('M108 262l6 8M160 276l-5 8M206 262l5 8M132 274l-6 6M190 274l6 6', 'none', 'stroke="#33303f" stroke-width="4"'),
  Gravata: () => forma('M148 250H172L168 266L178 312L160 326L142 312L152 266Z', '#3a56d4') + linha('M150 288L170 276M148 304L172 290', '#ffd23f', 4),
  'Crachá': () => linha('M122 250L156 290M198 250L164 290', '#e63946', 6) + forma('M136 286H184V322H136Z', '#fff') + bola(150, 300, 6, '#4b1d8f', SEM) + linha('M162 298H176M142 313H176', '#8d99ae', 4),
  'Estetoscópio': () => linha('M118 252C118 296 150 300 160 300S202 296 202 252', TRACO, 11) + linha('M118 252C118 296 150 300 160 300S202 296 202 252', '#1fb6d1', 5) + bola(160, 306, 12, '#c9ccd6'),
};

// segurado pela mão direita do desenho, com o punho em (250, 236)
const OBJETOS = {
  Microfone: () => forma('M243 200H257L255 256H245Z', '#33303f') + bola(250, 184, 19, '#c9ccd6') + linha('M236 176L262 194M238 192L262 176', '#868e96', 3),
  Pipoca: () => cachos([[234, 180, 11], [250, 172, 13], [266, 180, 11]], '#fff3c4') + forma('M224 186H276L268 246H232Z', '#f4f1ea') + forma('M235 188H246L247 244H239ZM258 188H268L262 244H255Z', '#e63946', SEM) + forma('M224 186H276L268 246H232Z', 'none'),
  'Balão': () => linha('M250 236C262 200 252 180 262 150', TRACO, 3.5) + forma('M262 78C290 78 296 108 284 128C278 140 270 146 262 148C254 146 246 140 240 128C228 108 234 78 262 78Z', '#ff3d7f') + linha('M248 98C250 92 254 90 258 90', '#ffc2d6', 5),
  'Troféu': () => linha('M232 172C214 170 218 196 236 196M268 172C286 170 282 196 264 196', TRACO, 5) + forma('M230 164H270C270 194 264 204 255 208V226H266V240H234V226H245V208C236 204 230 194 230 164Z', OURO) + forma(estrela(250, 183, 9), '#fff', SEM),
  'Coração': () => forma(coracao(250, 192, 27), '#ff2e63') + linha('M234 184C236 178 240 176 243 177', '#ffb3cc', 5),
  Brasil: () => linha('M238 250V146', TRACO, 7) + forma('M240 148H300V188H240Z', '#15a34a') + forma('M270 152L295 168L270 184L245 168Z', OURO, SEM) + bola(270, 168, 9, '#1d4ed8', SEM),
  Sorvete: () => forma('M232 194H268L250 246Z', '#e0a458') + linha('M240 200L256 226M260 200L245 226', '#a0622d', 3) + cachos([[238, 184, 14], [262, 184, 14], [250, 166, 15]], '#ff9fbf') + bola(250, 149, 6, '#e63946', 'stroke-width="3"'),
  Celular: () => '<rect x="230" y="162" width="40" height="76" rx="8" fill="#1d1a26"/><rect x="236" y="170" width="28" height="54" fill="#4cc9f0" stroke="none"/>' + forma(coracao(250, 196, 8), '#fff', SEM),
  Varinha: () => linha('M250 250V190', TRACO, 11) + linha('M250 250V190', '#c39bea', 5) + forma(estrela(250, 176, 25), OURO),
  'Café': () => linha('M240 172C234 164 246 160 240 150M256 172C250 164 262 160 256 150', '#fff', 4) + forma('M230 184H270L265 244H235Z', '#f4f1ea') + forma('M226 178H274V190H226Z', '#a0622d') + forma('M232 204H268L266 226H234Z', '#a0622d', SEM),
  Bola: () => bola(250, 192, 29, '#fff') + forma('M250 180L262 189L257 203H243L238 189Z', '#1d1a26', SEM) + linha('M250 180V164M262 189L277 184M257 203L266 216M243 203L234 216M238 189L223 184', '#1d1a26', 3.5),
  Presente: () => forma('M226 184H274V240H226Z', '#3a86ff') + forma('M221 172H279V188H221Z', '#3a86ff') + forma('M244 172H256V240H244Z', OURO, SEM) + linha('M250 170C232 164 230 148 240 148S250 160 250 170C250 160 252 148 262 148S268 164 250 170', OURO, 5),
  Espada: () => forma('M242 210V152L250 136L258 152V210Z', '#dfe5f0') + linha('M250 154V204', '#9aa3b5', 3) + forma('M228 208H272V220H228Z', OURO) + forma('M244 220H256V256H244Z', '#7a4a21'),
  Flor: () => linha('M250 250V196', '#2a9d5f', 7) + forma('M250 224C262 212 274 214 276 220C268 232 258 230 250 224Z', '#2a9d5f', 'stroke-width="3"') + florzinha(250, 178, 1, '#ff5fa2'),
  Pizza: () => forma('M222 160C240 148 262 148 280 160L250 236Z', '#ffd166') + forma('M218 158C238 140 264 140 284 158L279 168C260 154 240 154 223 168Z', '#c98a4b') + bola(242, 178, 7, '#e63946', 'stroke-width="2.5"') + bola(261, 180, 6, '#e63946', 'stroke-width="2.5"') + bola(250, 202, 6, '#e63946', 'stroke-width="2.5"'),
  Coxinha: () => forma('M250 148C256 172 282 184 282 210C282 232 266 240 250 240S218 232 218 210C218 184 244 172 250 148Z', '#e09a45') + linha('M234 206l5 4M250 190l4 5M264 210l-5 4M246 218l5 3', '#a0622d', 4),
  Pandeiro: () => bola(250, 188, 34, '#c1752f') + bola(250, 188, 25, '#fff3dc', 'stroke-width="3"') + [[250, 158], [250, 218], [220, 188], [280, 188]].map(([x, y]) => bola(x, y, 6, OURO, 'stroke-width="2.5"')).join(''),
  Leque: () => forma('M250 236L208 172C232 144 268 144 292 172Z', '#ff3d7f') + linha('M250 232L226 158M250 232L242 152M250 232L258 152M250 232L274 158', OURO, 3.5),
  Controle: () => forma('M222 184C234 176 266 176 278 184C292 200 292 226 280 228C270 228 266 214 258 214H242C234 214 230 228 220 228C208 226 208 200 222 184Z', '#33303f') + linha('M232 190V204M225 197H239', '#fff', 5) + bola(264, 193, 4, '#ff3d7f', SEM) + bola(273, 201, 4, '#39ff14', SEM),
  Placa: () => linha('M250 250V200', TRACO, 11) + linha('M250 250V200', '#c98a4b', 5) + forma('M212 148H288V204H212Z', '#fff') + linha('M226 178L240 190L272 162', '#22c55e', 9),
  'Taça': () => forma('M228 156H272C272 186 264 198 254 202V226H266V236H234V226H246V202C236 198 228 186 228 156Z', '#dff6ff', 'fill-opacity=".8"') + forma('M231 170H269C266 188 260 196 250 198C240 196 234 188 231 170Z', '#ffb703', SEM) + bola(244, 180, 2.5, '#fff', SEM) + bola(256, 176, 2.5, '#fff', SEM),
};

// ------------------------------------------------------------ maquiagem, pintura, máscara, costas e efeitos

const ROSTO = 'M102 140C102 100 124 81 160 81S218 100 218 140C218 162 214 180 204 193C193 208 177 219 160 219S127 208 116 193C106 180 102 162 102 140Z';
/** Pinta só dentro do rosto. */
const noRosto = (dentro) => `<clipPath id="r"><path d="${ROSTO}"/></clipPath><g clip-path="url(#r)">${dentro}</g>`;

const sombra = (c) => nosDois((x) => `<ellipse cx="${x}" cy="143" rx="18" ry="14" fill="${c}" fill-opacity=".7" stroke="none"/>`);
const blush = (c) => bola(118, 173, 12, c, `${SEM} fill-opacity=".45"`) + bola(202, 173, 12, c, `${SEM} fill-opacity=".45"`);
const delineado = (c) => linha('M126 141L112 134M194 141L208 134', c, 6);
const MAQUIAGENS = { // vai por baixo dos olhos
  Nada: () => '',
  Sombra: (c) => sombra(c),
  Delineado: (c) => delineado(c),
  Blush: (c) => blush(c),
  Completa: (c) => sombra(c) + blush(c) + delineado('#1d1a26'),
  Brilho: (c) => sombra(c) + [[112, 162], [120, 170], [110, 174], [128, 176], [208, 162], [200, 170], [210, 174], [192, 176]].map(([x, y], i) => forma(estrela(x, y, i % 2 ? 4 : 6), i % 2 ? '#fff' : OURO, SEM)).join(''),
  'Gótica': (c) => nosDois((x) => bola(x, 149, 20, c, `${SEM} fill-opacity=".8"`)) + linha('M130 166L126 184M190 166L194 184', c, 4),
  Boneca: (c) => sombra(c) + bola(116, 174, 10, c, `${SEM} fill-opacity=".75"`) + bola(204, 174, 10, c, `${SEM} fill-opacity=".75"`) + linha('M130 166L127 173M138 167V175M182 167V175M190 166L193 173', TRACO, 3),
};

const PINTURAS = {
  Nada: () => '',
  Metade: (c = '#3a86ff') => noRosto(forma('M160 70H230V230H160Z', c, `${SEM} fill-opacity=".85"`)),
  Bandeira: () => '<g transform="rotate(-8 201 173)">' + forma('M187 164H215V183H187Z', '#15a34a', 'stroke="none"') + forma('M201 166L212 173.5L201 181L190 173.5Z', OURO, SEM) + bola(201, 173.5, 4, '#1d4ed8', SEM) + '</g>',
  Faixas: (c = '#e63946') => noRosto(linha('M96 160L132 164M96 184L132 180M224 160L188 164M224 184L188 180', c, 9) + linha('M96 172H132M224 172H188', '#fff', 9)),
  Tigre: (c = '#1d1a26') => noRosto(forma('M150 80L160 112L170 80ZM126 84L138 110L142 82ZM194 84L182 110L178 82ZM98 150L126 158L98 164ZM98 172L126 174L100 186ZM222 150L194 158L222 164ZM222 172L194 174L220 186Z', c, SEM)),
  Borboleta: (c = '#b5179e') => forma('M152 150C140 112 98 116 104 146C104 158 116 162 126 160C108 168 114 190 130 186C144 182 150 168 152 150ZM168 150C180 112 222 116 216 146C216 158 204 162 194 160C212 168 206 190 190 186C176 182 170 168 168 150Z', c, 'fill-opacity=".8" stroke-width="3"') + bola(114, 144, 4, '#fff', SEM) + bola(206, 144, 4, '#fff', SEM) + bola(128, 176, 3.5, '#fff', SEM) + bola(192, 176, 3.5, '#fff', SEM),
  Caveira: (c = '#f4f1ea') => noRosto(forma('M90 70H230V230H90Z', c, SEM)) + nosDois((x) => bola(x, 149, 22, '#1d1a26', SEM)) + forma('M160 160L152 174H168Z', '#1d1a26', SEM) + linha('M118 194H202M128 188V200M140 188V200M180 188V200M192 188V200', '#1d1a26', 3.5) + linha('M100 142C101 188 126 217 160 217S219 188 220 142'),
  'Palhaço': (c = '#3a86ff') => nosDois((x) => forma(`M${x} 114L${x + 15} 150L${x} 184L${x - 15} 150Z`, c, `${SEM} fill-opacity=".85"`)) + `<ellipse cx="160" cy="194" rx="36" ry="19" fill="#fff" stroke="#e63946" stroke-width="5"/>`,
  Estrela: (c = '#1d1a26') => forma(estrela(184, 151, 34), c, SEM),
  Tribal: (c = '#1d1a26') => linha('M206 112C190 122 214 130 204 142M208 160C192 164 210 174 198 186C196 176 188 178 186 186', c, 5.5),
  Flor: (c = '#ff5fa2') => florzinha(200, 172, 0.55, c),
  'Âncora': (c = '#1d3557') => linha('M202 164V186M195 170H209M192 178C193 188 211 188 212 178', c, 4) + `<circle cx="202" cy="161" r="3.5" fill="none" stroke="${c}" stroke-width="3"/>`,
  Aranha: (c = '#1d1a26') => noRosto(linha('M160 144L160 80M160 144L100 100M160 144L98 160M160 144L118 214M160 144L202 214M160 144L222 160M160 144L220 100M128 120C146 116 150 108 160 108C170 108 174 116 192 120C194 136 200 142 194 152C188 164 184 172 178 178C168 174 152 174 142 178C136 172 132 164 126 152C120 142 126 136 128 120Z', c, 3)),
  'Verde e amarelo': () => noRosto(forma('M90 150H132V166H90ZM188 150H230V166H188Z', '#15a34a', SEM) + forma('M90 166H132V182H90ZM188 166H230V182H188Z', OURO, SEM)),
};

// por cima da boca; a máscara de Carnaval fica nos olhos
const MASCARAS = {
  Nada: () => '',
  'Cirúrgica': (c = '#8fd8f0') => linha('M106 160L124 172M106 192L124 200M214 160L196 172M214 192L196 200', '#f4f1ea', 4) + forma('M118 168C140 160 180 160 202 168V200C190 216 130 216 118 200Z', c) + linha('M126 180H194M126 192H194', tom(c, -0.2), 3.5),
  Ninja: (c = '#33303f') => forma('M102 162C130 170 190 170 218 162C216 196 194 218 160 218S104 196 102 162Z', c) + linha('M120 182C146 190 174 190 200 182', tom(c, 0.25), 4),
  Bandido: (c = '#e63946') => forma('M100 160C130 170 190 170 220 160L212 196L160 248L108 196Z', c) + [[124, 180], [148, 186], [172, 186], [196, 180], [160, 206], [138, 202], [182, 202], [160, 226]].map(([x, y]) => bola(x, y, 4, '#fff', SEM)).join(''),
  Carnaval: (c = '#8b3fd1') => forma('M204 122C216 76 246 62 262 74C254 100 240 122 212 136Z', '#1fc7c1') + forma('M200 122C196 78 216 48 234 48C240 80 228 108 208 132Z', OURO) + `<path fill-rule="evenodd" d="M98 128C126 122 148 132 160 140C172 132 194 122 222 128C220 164 196 178 180 172C170 168 166 162 160 160C154 162 150 168 140 172C124 178 100 164 98 128ZM136 138A14 12 0 1 0 136 162A14 12 0 1 0 136 138ZM184 138A14 12 0 1 0 184 162A14 12 0 1 0 184 138Z" fill="${c}"/>` + [[112, 138], [160, 150], [208, 138]].map(([x, y]) => bola(x, y, 4.5, OURO, 'stroke-width="2.5"')).join(''),
  'Hóquei': (c = '#f4f1ea') => `<path fill-rule="evenodd" d="M104 126C112 92 208 92 216 126C222 176 196 216 160 216S98 176 104 126ZM136 138A13 13 0 1 0 136 164A13 13 0 1 0 136 138ZM184 138A13 13 0 1 0 184 164A13 13 0 1 0 184 138Z" fill="${c}"/>` + forma('M160 104L168 124H152ZM112 168L126 172L116 184ZM208 168L194 172L204 184Z', '#e63946', SEM) + [[146, 186], [160, 186], [174, 186], [150, 200], [170, 200]].map(([x, y]) => bola(x, y, 3.5, TRACO, SEM)).join(''),
  Dentes: (c = '#1d1a26') => forma('M106 172C130 164 190 164 214 172C212 200 192 220 160 220S108 200 106 172Z', c) + forma('M120 186L128 176L138 188L149 176L160 189L171 176L182 188L192 176L200 186L190 202L180 194L170 204L160 195L150 204L140 194L130 202Z', '#fff', 'stroke-width="3"'),
  'Gás': (c = '#4a5a3a') => forma('M106 168C126 158 194 158 214 168C214 196 192 222 160 222S106 196 106 168Z', c) + bola(160, 194, 17, tom(c, -0.35)) + linha('M150 188H170M150 194H170M150 200H170', tom(c, 0.4), 3) + bola(112, 202, 16, '#868e96') + bola(208, 202, 16, '#868e96'),
};

// atrás de tudo
const doisLados = (d, cor, extra) => forma(d, cor, extra) + `<g transform="matrix(-1 0 0 1 320 0)">${forma(d, cor, extra)}</g>`;
const COSTAS = {
  Nada: () => '',
  Capa: (c = '#e63946') => forma('M112 240C76 236 44 280 28 330H292C276 280 244 236 208 240Z', c) + linha('M66 280L52 326M254 280L268 326', tom(c, -0.3), 5),
  'Gola de vampiro': (c = '#e63946') => forma('M112 244C72 246 44 284 32 330H288C276 284 248 246 208 244Z', '#1d1a26') + doisLados('M136 262C96 250 70 216 62 168C92 176 116 200 136 226Z', c, `stroke="#1d1a26" stroke-width="9"`),
  'Asas de anjo': (c = '#ffffff') => doisLados('M120 262C84 180 34 136 8 142C6 160 14 170 24 176C12 178 10 194 28 204C18 208 20 224 40 230C34 238 44 252 62 252C62 264 90 282 120 276Z', c) + doisLados('M104 256C80 214 56 190 40 184', 'none', `stroke="${tom(c, -0.18)}"`),
  'Asas de morcego': (c = '#7a1f3d') => doisLados('M118 270C100 196 60 140 14 126C24 148 18 164 8 178C26 176 34 190 32 206C48 200 58 212 58 230C74 224 84 236 88 262Z', c) + doisLados('M112 262C92 214 56 160 20 132M100 246C80 216 60 206 34 204', 'none', `stroke="${tom(c, -0.35)}" stroke-width="4"`),
  'Asas de borboleta': (c = '#f77f00') => doisLados('M130 250C110 160 50 108 14 128C-4 150 14 212 62 222C26 230 26 284 62 298C96 306 124 280 130 250Z', c) + doisLados('M56 150m-15 0a15 15 0 1 0 30 0a15 15 0 1 0-30 0M64 262m-11 0a11 11 0 1 0 22 0a11 11 0 1 0-22 0', OURO) ,
  'Asas de fada': (c = '#9ff0ff') => doisLados('M128 252C116 172 70 106 24 108C4 128 28 204 84 226C46 230 32 262 48 290C84 304 122 284 128 252Z', c, 'fill-opacity=".75"') + doisLados('M116 238C96 190 66 150 40 128M112 262C90 262 72 268 60 280', 'none', 'stroke="#fff" stroke-width="4"'),
  Mochila: (c = '#1fb6d1') => forma('M74 326V216C74 190 94 182 160 182S246 190 246 216V326Z', c) + linha('M74 230H246', tom(c, -0.3), 5),
  Plumas: (c = '#ff3d7f') => [[-84, OURO], [84, OURO], [-66, '#1fc7c1'], [66, '#1fc7c1'], [-48, c], [48, c], [-31, OURO], [31, OURO]].map(([a, cor]) => `<g transform="rotate(${a} 160 246)">${forma('M160 240C130 190 134 110 160 84C186 110 190 190 160 240Z', cor)}${linha('M160 220V120', tom(cor, -0.3), 4)}</g>`).join(''),
  Foguete: (c = '#c9ccd6') => doisLados('M54 300V214C54 190 66 178 78 172C90 178 102 190 102 214V300Z', c) + doisLados('M56 304H100L78 330Z', '#ff7a00') + doisLados('M54 222H102V236H54Z', '#e63946'),
};

const espalhar = (f) => [[34, 92, 1], [288, 84, 1.1], [58, 40, 0.8], [262, 34, 0.75], [22, 160, 0.85], [300, 158, 0.9], [44, 222, 0.8], [282, 226, 0.8]].map(([x, y, e], i) => f(x, y, e, i)).join('');
const fino = 'stroke-width="3"';
const FESTA = ['#ff3d7f', OURO, '#4cc9f0', '#7dff6b', '#c39bea'];
const EFEITOS = {
  Nada: () => '',
  Estrelas: () => espalhar((x, y, e) => forma(estrela(x, y, 17 * e), OURO, fino)),
  'Corações': () => espalhar((x, y, e, i) => forma(coracao(x, y, 14 * e), i % 2 ? '#ff8fb8' : '#ff2e63', fino)),
  'Música': () => espalhar((x, y, e, i) => `<g transform="translate(${x} ${y}) scale(${e})">${linha('M-6 12V-14L12 -18V8', TRACO, 9)}${linha('M-6 12V-14L12 -18V8', FESTA[i % 5], 4)}${bola(-11, 12, 7, FESTA[i % 5], fino)}${bola(7, 8, 7, FESTA[i % 5], fino)}</g>`),
  Raios: () => espalhar((x, y, e) => forma(raio(x, y, 24 * e), OURO, fino)),
  Confete: () => espalhar((x, y, e, i) => [[0, 0], [16, 18], [-12, 22], [10, -20]].map(([a, b], k) => `<rect x="${x + a - 5}" y="${y + b - 3}" width="11" height="7" fill="${FESTA[(i + k) % 5]}" stroke="none" transform="rotate(${(i * 47 + k * 60) % 180} ${x + a} ${y + b})"/>`).join('')),
  Bolhas: () => espalhar((x, y, e) => bola(x, y, 15 * e, '#dff6ff', 'fill-opacity=".45" stroke="#fff" stroke-width="3"') + bola(x - 5 * e, y - 5 * e, 3.5 * e, '#fff', SEM)),
  Chamas: () => doisLados('M4 326C-2 270 24 256 18 216C44 232 44 252 42 262C56 246 56 226 50 206C84 236 92 290 84 326Z', '#ff6a00', fino) + doisLados('M22 326C20 292 38 284 40 262C62 282 66 306 62 326Z', OURO, SEM),
  Neve: () => espalhar((x, y, e) => `<g transform="translate(${x} ${y}) scale(${e})">${linha('M0 -15V15M-13 -7.5L13 7.5M-13 7.5L13 -7.5', '#fff', 5)}</g>`),
  Flores: () => espalhar((x, y, e, i) => florzinha(x, y, 0.62 * e, ['#ff5fa2', '#f4f1ea', OURO, '#c39bea'][i % 4])),
  Brilhos: () => espalhar((x, y, e) => forma(`M${x} ${y - 20 * e}Q${x + 3} ${y - 3} ${x + 15 * e} ${y}Q${x + 3} ${y + 3} ${x} ${y + 20 * e}Q${x - 3} ${y + 3} ${x - 15 * e} ${y}Q${x - 3} ${y - 3} ${x} ${y - 20 * e}Z`, '#fffbe0', SEM)),
  Dinheiro: () => espalhar((x, y, e, i) => `<g transform="translate(${x} ${y}) rotate(${i * 40 - 60}) scale(${e})">${forma('M-20 -11H20V11H-20Z', '#7ddf8a', fino)}${bola(0, 0, 6, '#2a9d5f', SEM)}</g>`),
};

// cabeça um pouco maior que o corpo, como nos prontos; inclina de leve conforme o humor
const cabeca = (humor) => `<g transform="${{ acertou: 'rotate(-3 160 240) ', errou: 'rotate(3 160 240) translate(0 4) ' }[humor] ?? ''}translate(-16 -2.7) scale(1.1)">`;
const orelha = (pele) => volume('M112 140C98 130 86 138 87 154C88 170 98 178 112 172Z', lisa('M80 120H120V190H80Z', pele, SEM), { ...PELE_VIVA, f: 3 }) + linha('M104 150C97 145 93 150 95 157C96 162 100 164 104 162', corada(pele, 0.5), 3);

function desenhar(a, humor) {
  ids = 0;
  const de = (peca) => lista[peca][a[peca]];
  const pele = de('pele');
  const corCabelo = de('corCabelo');
  const corRoupa = de('corRoupa');
  const roupa = de('roupa');
  const chapeu = de('chapeu');
  let cabelo = de('cabelo');
  if (COBREM.includes(chapeu)) cabelo = EMBAIXO[cabelo] ?? cabelo;
  let [atras, frente] = CABELOS[cabelo](corCabelo);
  if (SO_ATRAS.includes(cabelo) && COBREM.includes(chapeu)) atras = '';
  const feliz = humor === 'acertou';
  const triste = humor === 'errou';
  const olhos = de('olhos');
  const opcional = (peca) => de(peca) ?? undefined;
  const batom = opcional('corBatom');
  const mascara = de('mascara');
  const objeto = OBJETOS[de('mao')]?.();
  const barba = de('barba');
  const corSobrancelha = cabelo === 'Careca' ? TRACO : tom(corCabelo, -0.3);
  const mao = LUVAS[roupa] ?? pele;

  // com objeto, a mão da direita levanta menos, para ele caber inteiro ao lado da cabeça
  const braco = (y, lado) => bracoLevantado(roupa, corRoupa, pele, y, lado);
  const maos = feliz
    ? (objeto ? `<g transform="translate(18 -60)">${objeto}</g>` : '') + braco(132, 1) + braco(objeto ? 176 : 132, -1)
      + (objeto ? `<g transform="translate(268 176)">${maoQueSegura(mao)}</g>` : '')
      + forma(`${estrela(24, 84, 14)}${estrela(46, 52, 8)}${objeto ? '' : `${estrela(296, 84, 14)}${estrela(274, 52, 8)}`}`, OURO, 'stroke-width="3"')
    : objeto ? `<g transform="translate(6 0)">${objeto}</g><g transform="translate(256 236)">${maoQueSegura(mao)}</g>` : '';

  const rosto = [
    PINTURAS[de('pintura')](opcional('corPintura')),
    MAQUIAGENS[de('maquiagem')](de('corMaquiagem')),
    DETALHES[de('detalhe')](pele),
    BARBAS[barba](corCabelo),
    triste ? BOCA_ERROU : feliz ? sorrisao(batom ?? (de('boca') === 'Batom' ? '#e0245e' : undefined), GARGALHADA) : BOCAS[de('boca')](batom),
    BIGODES[barba]?.(corCabelo) ?? '',
    de('pintura') === 'Caveira' && de('nariz') === 'Normal' ? '' : NARIZES[de('nariz')](pele), // a caveira já tem o dela
    feliz ? de('oculos') === 'Máscara' || ['Carnaval', 'Hóquei'].includes(mascara) ? fechadosNaMascara : fechados(de('pintura') === 'Caveira' || de('maquiagem') === 'Gótica' ? '#fff' : TRACO) : OLHOS[triste && ALEGRES.includes(olhos) ? 'Abertos' : olhos](pele, de('corOlhos')),
  ].join('');
  // como em desenho animado, a sobrancelha aparece por cima da franja (menos na que tampa o olho e na máscara inteira)
  const testa = sobrancelhas(de('sobrancelha'), olhos, humor, corSobrancelha, pele);
  const porBaixo = cabelo === 'Emo' || mascara === 'Hóquei';
  const suor = triste ? forma('M238 84C250 100 253 109 246 117S229 119 228 108C228 100 234 93 238 84Z', '#7fd6ff', 'stroke-width="3"') + bola(236, 109, 2.6, '#fff', SEM) : '';
  const CABECA = cabeca(humor);
  const face = volume(ROSTO, lisa(ROSTO, pele, SEM) + bola(121, 175, 13, '#ff4d5e', `${SEM} opacity=".16"`) + bola(199, 175, 13, '#ff4d5e', `${SEM} opacity=".16"`), { ...PELE_VIVA, f: 7.5 });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><g stroke="${TRACO}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">`
    + `${EFEITOS[de('efeito')]()}${COSTAS[de('capa')](opcional('corCapa'))}${CABECA}${atras}</g>`
    + `${volume('M137 200H183V250C173 266 147 266 137 250Z', lisa('M130 190H190V270H130Z', pele, SEM) + lisa('M130 190H190V236C176 252 150 252 130 238Z', corada(pele, 0.26), SEM), PELE_VIVA)}${corpo(roupa, corRoupa, pele, feliz)}${barba === 'Barba longa' ? '' : PESCOCOS[de('pescoco')]()}`
    + `${CABECA}${orelha(pele)}<g transform="matrix(-1 0 0 1 320 0)">${orelha(pele)}</g>${face}`
    + `${rosto}${porBaixo ? testa : ''}${MASCARAS[mascara](opcional('corMascara'))}${frente}${porBaixo ? '' : testa}${BRINCOS[de('brinco')]()}${OCULOS[de('oculos')]()}${CHAPEUS[chapeu](opcional('corChapeu'), cabelo === 'Careca' ? pele : corCabelo, corRoupa)}${suor}</g>`
    + `${!feliz && objeto ? bracoQueSegura(roupa, corRoupa, pele) : ''}${maos}</g></svg>`;
}

const prontos = new Map();
/** O desenho como endereço de imagem, para usar em <img> e no mapa. `humor`: null, 'acertou' ou 'errou'. */
export function srcDesenho(aparencia, humor = null) {
  const chave = `${PECAS.map((p) => aparencia[p.id]).join('.')}|${humor ?? ''}`;
  let src = prontos.get(chave);
  if (!src) {
    if (prontos.size > 600) prontos.clear(); // quem monta experimenta muita combinação
    // só o que não pode ir solto num endereço: codificar tudo quase dobrava o tamanho
    src = `data:image/svg+xml,${desenhar(aparencia, humor).replace(/"/g, "'").replace(/[%#<>]/g, encodeURIComponent)}`;
    prontos.set(chave, src);
  }
  return src;
}
