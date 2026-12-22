// Desenho do personagem montado pelo jogador: um SVG no traço dos prontos (busto, contorno
// escuro, 320x320), com as mesmas três artes: normal, acertou e errou.
import { PECAS } from '../core/personagens.js';

const TRACO = '#3b2418';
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

const forma = (d, cor, extra = '') => `<path d="${d}" fill="${cor}" ${extra}/>`;
const linha = (d, cor = TRACO, grossura = 5) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${grossura}"/>`;
const bola = (x, y, r, cor, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}" ${extra}/>`;
const SEM = 'stroke="none"';

/** Várias bolas com um contorno só, como um cacho. */
const cachos = (bolas, cor) => bolas.map(([x, y, r]) => bola(x, y, r, cor)).join('')
  + bolas.map(([x, y, r]) => bola(x, y, r - 2, cor, SEM)).join('');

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

const FRENTE_PRESA = 'M100 142C94 94 122 68 160 68S226 94 220 142C212 114 190 101 160 101S108 114 100 142Z';
const CABELOS = {
  Careca: () => ['', ''],
  Curto: (c) => ['', forma('M99 146C90 94 118 64 162 64C208 64 231 96 221 146C217 130 212 118 200 108C180 119 142 119 119 105C108 117 103 130 99 146Z', c)
    + linha('M136 80C150 74 168 74 182 80', tom(c, 0.25))],
  Topete: (c) => ['', forma('M99 146C93 110 103 92 117 86C112 58 160 34 216 54C206 59 203 65 206 72C226 86 229 114 221 146C217 128 210 117 200 110C170 117 140 113 120 104C108 116 103 130 99 146Z', c)
    + linha('M136 78C146 62 166 56 184 58', tom(c, 0.25))],
  'Black power': (c) => [
    cachos([[96, 152, 30], [82, 118, 32], [92, 80, 32], [124, 54, 32], [162, 46, 32], [198, 56, 32], [228, 82, 32], [238, 118, 32], [224, 152, 30]], c) + forma('M84 150L92 70H228L236 150Z', c, SEM),
    cachos([[110, 110, 17], [130, 97, 18], [153, 91, 18], [176, 93, 18], [196, 101, 17], [211, 114, 15]], c)],
  Longo: (c) => [forma('M92 134C82 48 238 48 228 134L240 240C224 256 204 254 196 244H124C116 254 96 256 80 240Z', c),
    forma('M99 154C90 96 118 66 160 66C206 66 230 98 221 154C214 128 200 111 173 97C150 117 116 122 99 154Z', c) + linha('M124 92C132 82 144 77 156 76', tom(c, 0.25))],
  Franja: (c) => [forma('M92 134C84 50 236 50 228 134L232 200C224 214 206 212 200 202H120C114 212 96 214 88 200Z', c),
    forma('M99 140C91 92 120 66 160 66S229 92 221 140C206 131 190 128 160 128S114 131 99 140Z', c) + linha('M132 84C148 77 172 77 188 84', tom(c, 0.25))],
  Coque: (c) => [bola(160, 50, 27, c) + linha('M148 42C154 35 166 35 172 42', tom(c, 0.25)), forma(FRENTE_PRESA, c)],
  Chiquinhas: (c) => [cachos([[82, 112, 24], [74, 140, 22], [84, 164, 17], [238, 112, 24], [246, 140, 22], [236, 164, 17]], c), forma(FRENTE_PRESA, c)],
  Moicano: (c) => ['', forma('M136 104C122 72 126 42 146 22C150 34 157 35 166 16C171 32 180 36 194 30C190 56 194 80 184 104C170 94 150 94 136 104Z', c)
    + linha('M152 80C149 66 150 54 154 46M168 80C169 66 171 56 175 50', tom(c, 0.25), 4)],
  Raspado: (c) => ['', forma('M103 128C104 98 126 82 160 82S216 98 217 128C204 108 186 102 160 102S116 108 103 128Z', c, 'fill-opacity=".55" stroke="none"')],
  Cacheado: (c) => [cachos([[98, 140, 17], [92, 114, 18], [228, 114, 18], [222, 140, 17]], c),
    cachos([[106, 98, 18], [124, 78, 20], [150, 68, 20], [178, 69, 20], [202, 82, 19], [216, 102, 16], [130, 98, 15], [156, 92, 16], [182, 95, 15]], c)],
  Espetado: (c) => ['', forma('M100 144L86 108L104 104L94 70L122 78L124 42L150 62L168 30L182 60L210 46L208 78L234 76L220 104L236 112L220 144C216 126 208 116 196 108L180 116L164 104L146 116L130 106C110 116 104 128 100 144Z', c)],
  Tigela: (c) => ['', forma('M92 150C82 88 116 58 160 58S238 88 228 150C222 156 214 156 210 150V134C180 128 140 128 110 134V150C106 156 98 156 92 150Z', c) + linha('M128 82C146 73 174 73 192 82', tom(c, 0.25))],
  Dreads: (c) => [[84, 104, 124, 196, 216, 236].map((x, i) => linha(`M${120 + i * 16} 84C${x} 110 ${x} 150 ${x} ${[206, 226, 236, 236, 226, 206][i]}`, TRACO, 21) + linha(`M${120 + i * 16} 84C${x} 110 ${x} 150 ${x} ${[206, 226, 236, 236, 226, 206][i]}`, c, 13)).join(''),
    forma(FRENTE_PRESA, c) + linha('M130 82L120 104M150 74L146 98M172 74L176 98M192 82L202 104', tom(c, -0.35), 4)],
  'Tranças': (c) => [[[92, -1], [228, 1]].map(([x, l]) => cachos([[x, 150, 14], [x + 3 * l, 172, 14], [x + 5 * l, 194, 13], [x + 5 * l, 215, 12]], c) + bola(x + 5 * l, 231, 7, '#ff3d7f') + forma(`M${x + 5 * l - 7} 238L${x + 5 * l} 254L${x + 5 * l + 7} 238Z`, c)).join(''),
    forma(FRENTE_PRESA, c) + linha('M160 70V100', tom(c, -0.35), 4)],
  'Rabo de cavalo': (c) => [forma('M196 66C250 40 284 84 268 138C262 172 270 190 282 200C252 208 232 190 234 156C236 122 232 104 200 96Z', c) + linha('M244 84C256 104 252 130 250 150', tom(c, 0.25), 4),
    forma(FRENTE_PRESA, c) + bola(212, 78, 9, '#ff3d7f')],
  Ondulado: (c) => [forma('M94 130C82 48 238 48 226 130C244 146 226 160 240 178C250 196 230 206 242 228C228 252 204 252 196 242H124C116 252 92 252 78 228C90 206 70 196 80 178C94 160 76 146 94 130Z', c),
    forma('M98 152C88 96 116 64 160 64S232 96 222 152C216 126 204 116 184 112C166 108 160 98 160 90C156 104 146 110 134 112C114 116 104 128 98 152Z', c)],
  Calvo: (c) => ['', forma('M100 156C92 140 92 118 104 106C110 116 110 134 108 150ZM220 156C228 140 228 118 216 106C210 116 210 134 212 150Z', c) + linha('M146 86C152 78 158 78 162 85M160 84C166 76 172 77 176 85', c, 4)],
  'De lado': (c) => [forma('M200 90C244 96 240 170 232 206C222 218 206 214 204 200Z', c), forma('M100 146C90 92 120 62 162 62C214 62 236 104 226 172C214 160 214 130 204 112C172 122 126 118 114 108C104 118 102 130 100 146Z', c) + linha('M126 84C152 72 186 76 204 96', tom(c, 0.25))],
  'Dois coques': (c) => [bola(106, 66, 25, c) + bola(214, 66, 25, c) + linha('M96 60C100 53 110 53 114 59M206 59C210 53 220 53 224 60', tom(c, 0.25), 4), forma(FRENTE_PRESA, c) + linha('M160 70V100', tom(c, -0.35), 4)],
  Mullet: (c) => [forma('M94 140L82 236L104 226L116 244L132 230H188L204 244L216 226L238 236L226 140Z', c), forma('M99 146C90 94 118 64 162 64C208 64 231 96 221 146C217 130 212 118 200 108L186 120L170 106L154 120L138 106L122 118C108 120 103 130 99 146Z', c) + linha('M136 80C150 74 168 74 182 80', tom(c, 0.25))],
  Samurai: (c) => [forma('M146 58C132 28 148 10 162 12C178 14 188 30 176 58Z', c), forma(FRENTE_PRESA, c) + forma('M144 52H178V64H144Z', '#e63946', 'stroke-width="4"')],
  Emo: (c) => [forma('M92 134C84 50 236 50 228 134L234 206L212 196L204 208H118L108 196L86 206Z', c), forma('M98 156C88 94 118 64 162 64C210 64 232 98 222 146C216 128 210 116 198 108C186 138 150 164 116 170C120 160 120 154 118 148C112 156 106 158 98 156Z', c) + linha('M190 86C170 116 146 134 128 144', tom(c, 0.35), 5)],
  'Trança': (c) => [cachos([[222, 150, 15], [230, 172, 15], [232, 196, 14], [228, 219, 13]], c) + bola(224, 236, 7, '#ffd23f') + forma('M217 242L222 262L232 243Z', c), forma('M99 150C90 94 118 66 160 66C206 66 232 98 224 154C214 130 196 112 146 98C126 108 108 122 99 150Z', c) + linha('M134 84C158 80 184 90 204 110', tom(c, 0.25))],
  Surfista: (c) => [forma('M92 134C82 48 238 48 228 134C240 160 226 178 238 204C224 212 208 208 200 198H120C112 208 96 212 82 204C94 178 80 160 92 134Z', c), forma('M99 150C92 96 118 66 158 66C152 78 146 98 118 116C108 124 102 134 99 150ZM158 66C204 64 230 98 221 150C214 128 196 116 178 108C166 100 160 84 158 66Z', c)],
};
// chapéu que tampa o topo: o que passaria por cima dele fica preso embaixo
const COBREM = ['Boné', 'Coroa', 'Festa', 'Cartola', 'Gorro', 'Papai Noel', 'Caubói', 'Palha', 'Chef', 'Pirata', 'Viking', 'Mago', 'Formatura', 'Capacete', 'Bandana', 'Hélice', 'Boina', 'Turbante', 'Cogumelo', 'Astronauta'];
const EMBAIXO = { Topete: 'Curto', Moicano: 'Careca', Espetado: 'Curto' };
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

const globo = (x, rx = 11, ry = 13) => `<ellipse cx="${x}" cy="150" rx="${rx}" ry="${ry}" fill="#fff" stroke-width="3.5"/>`;
const iris = (x, y, cor, r = 7) => bola(x, y, r, cor, SEM) + bola(x, y, r * 0.5, '#1d1210', SEM) + bola(x + 2.5, y - 3.5, 2.4, '#fff', SEM);
const nosDois = (f) => f(136) + f(184);
const abertos = (cor) => nosDois((x) => globo(x) + iris(x, 152, cor));
const fechados = (cor = TRACO) => linha('M125 154C130 142 143 142 148 154M172 154C177 142 190 142 195 154', cor, 5.5);
const OLHOS = {
  Abertos: (_, cor) => abertos(cor),
  'Com cílios': (_, cor) => abertos(cor) + linha('M125 144L116 138M128 138L121 130M195 144L204 138M192 138L199 130', TRACO, 4),
  Sonolentos: (pele, cor) => abertos(cor) + forma('M124 151C124 132 148 132 148 151ZM172 151C172 132 196 132 196 151Z', tom(pele, -0.12), 'stroke-width="3.5"'),
  Piscando: (_, cor) => globo(136) + iris(136, 152, cor) + linha('M173 152C178 145 190 145 195 152'),
  Bravos: (_, cor) => abertos(cor),
  Felizes: () => fechados(),
  Arregalados: (_, cor) => nosDois((x) => globo(x, 17, 18) + iris(x, 150, cor, 6)),
  'De lado': (_, cor) => nosDois((x) => globo(x) + iris(x + 4, 151, cor, 6)),
  'De gato': (_, cor) => nosDois((x) => `<ellipse cx="${x}" cy="150" rx="13" ry="12" fill="${cor === '#2b1d1a' ? '#b7e34b' : tom(cor, 0.35)}" stroke-width="3.5"/><ellipse cx="${x}" cy="150" rx="3" ry="9" fill="#1d1210" stroke="none"/>`),
  'Coração': () => nosDois((x) => forma(coracao(x, 150, 14), '#ff2e63', 'stroke-width="3.5"')),
  Estrela: () => nosDois((x) => forma(estrela(x, 151, 16), OURO, 'stroke-width="3.5"')),
  Tontos: () => linha('M127 142L145 159M145 142L127 159M175 142L193 159M193 142L175 159'),
  Brilhantes: (_, cor) => nosDois((x) => globo(x, 15, 17) + bola(x, 152, 11.5, cor, SEM) + bola(x + 4, 146, 4.5, '#fff', SEM) + bola(x - 4, 157, 2.8, '#fff', SEM)),
  Chorando: (_, cor) => abertos(cor) + forma('M126 160H146V206C146 214 126 214 126 206ZM174 160H194V206C194 214 174 214 174 206Z', '#7fd6ff', 'fill-opacity=".85" stroke-width="3"'),
  Cansados: (pele, cor) => abertos(cor) + forma('M124 152C124 132 148 132 148 152ZM172 152C172 132 196 132 196 152Z', tom(pele, -0.15), 'stroke-width="3.5"') + linha('M126 168C132 173 140 173 146 168M174 168C180 173 188 173 194 168', tom(pele, -0.4), 3.5),
  'Cifrão': () => nosDois((x) => globo(x, 15, 17) + linha(`M${x + 6} 143C${x - 2} 137 ${x - 9} 145 ${x} 150C${x + 9} 155 ${x + 2} 163 ${x - 6} 157M${x} 138V162`, '#15803d', 3.5)),
  Ciclope: (_, cor) => bola(160, 144, 24, '#fff', 'stroke-width="4"') + iris(160, 146, cor, 13),
  Hipnose: () => nosDois((x) => bola(x, 150, 16, '#fff', 'stroke-width="3.5"') + linha(`M${x} 150C${x + 5} 144 ${x + 8} 154 ${x} 156C${x - 10} 156 ${x - 9} 142 ${x} 141C${x + 13} 141 ${x + 12} 159 ${x + 4} 162`, '#7b2cbf', 3)),
  Desconfiados: (pele, cor) => nosDois((x) => globo(x) + iris(x - 4, 152, cor, 6)) + forma('M123 148C124 132 148 132 149 148ZM171 148C172 132 196 132 197 148ZM125 157H147C142 166 130 166 125 157ZM173 157H195C190 166 178 166 173 157Z', tom(pele, -0.1), 'stroke-width="3"'),
};
// no erro, olho fechado, de coração ou de estrela não combina com a cara triste
const ALEGRES = ['Piscando', 'Felizes', 'Coração', 'Estrela', 'Cifrão'];

const FORMAS_SOBRANCELHA = {
  normal: 'M123 130C129 124 141 124 147 129M173 129C179 124 191 124 197 130',
  Bravos: 'M121 126L149 137M199 126L171 137',
  Arregalados: 'M122 122C129 114 141 114 147 120M173 120C179 114 191 114 198 122',
  Brilhantes: 'M122 122C129 114 141 114 147 120M173 120C179 114 191 114 198 122',
  acertou: 'M122 126C129 118 141 118 147 124M173 124C179 118 191 118 198 126',
  errou: 'M120 136C128 134 140 128 146 122M200 136C192 134 180 128 174 122',
  Desconfiada: 'M122 134L148 135M173 122C179 113 192 114 199 123',
  Reta: 'M122 129H148M172 129H198',
};
const GROSSURAS = { Grossa: 11, Fina: 3.5, Monocelha: 9 };
function sobrancelhas(tipo, olhos, humor, cor, pele) {
  if (tipo === 'Sem') return '';
  if (olhos === 'Ciclope' && !humor) return linha('M136 114C148 104 172 104 184 114', cor, GROSSURAS[tipo] ?? 6);
  const d = FORMAS_SOBRANCELHA[humor] ?? FORMAS_SOBRANCELHA[tipo] ?? FORMAS_SOBRANCELHA[olhos] ?? FORMAS_SOBRANCELHA.normal;
  const meio = { acertou: 'M147 124H173', errou: 'M146 122H174' }[humor] ?? (olhos === 'Bravos' ? 'M149 137H171' : ['Arregalados', 'Brilhantes'].includes(olhos) ? 'M147 120H173' : 'M147 129H173');
  return linha(d, cor, GROSSURAS[tipo] ?? 6) + (tipo === 'Monocelha' ? linha(meio, cor, 9) : '') + (tipo === 'Com risquinho' ? linha('M187 118L193 134', pele, 4) : '');
}

const NARIZES = {
  Normal: (pele) => linha('M154 166C156 172 164 172 166 166', tom(pele, -0.45), 4),
  Bolinha: (pele) => bola(160, 166, 8, tom(pele, -0.12), `stroke="${tom(pele, -0.5)}" stroke-width="3.5"`),
  Grande: (pele) => forma('M154 148C150 160 144 164 146 172C150 178 170 178 174 172C176 164 170 160 166 148Z', tom(pele, -0.1), `stroke="${tom(pele, -0.5)}" stroke-width="3.5"`),
  Pontudo: (pele) => linha('M162 148L172 170L156 172', tom(pele, -0.5), 4),
  'Palhaço': () => bola(160, 166, 13, '#ff2e4d') + bola(156, 161, 3.5, '#ffb3bf', SEM),
  Porquinho: () => '<ellipse cx="160" cy="167" rx="16" ry="11" fill="#ff9fbf" stroke-width="4"/>' + bola(154, 167, 3, TRACO, SEM) + bola(166, 167, 3, TRACO, SEM),
  Gatinho: () => forma('M152 162H168L160 171Z', '#ff7aa8', 'stroke-width="3"') + linha('M130 168L104 163M130 174L104 177M190 168L216 163M190 174L216 177', TRACO, 3),
  Piercing: (pele) => linha('M154 166C156 172 164 172 166 166', tom(pele, -0.45), 4) + `<circle cx="160" cy="174" r="5.5" fill="none" stroke="${OURO}" stroke-width="3"/>`,
};
const DENTES = 'M141 181H179L177 189H143Z';
const sorrisao = (labio) => forma('M135 180C150 184 170 184 185 180C184 200 172 208 160 208S136 200 135 180Z', '#7a1f2b', labio ? `stroke="${labio}" stroke-width="7"` : '')
  + forma(DENTES, '#fff', SEM) + forma('M146 200C152 194 168 194 174 200C168 206 152 206 146 200Z', '#ff7a8a', SEM);
const BOCAS = {
  'Sorrisão': (batom) => sorrisao(batom),
  'Sorriso leve': () => linha('M140 186C150 197 170 197 180 186'),
  'Dentuço': () => forma('M150 190H170V205H150Z', '#fff', 'stroke-width="3.5"') + linha('M160 191V204', TRACO, 3) + linha('M138 185C150 194 170 194 182 185'),
  'Língua': () => forma('M154 191H176V202C176 215 154 215 154 202Z', '#ff7a8a', 'stroke-width="4"') + linha('M138 185C150 195 170 195 182 185'),
  Batom: (batom = '#e0245e') => forma('M138 187C146 178 154 178 160 183C166 178 174 178 182 187C174 200 146 200 138 187Z', batom, 'stroke-width="3.5"') + linha('M142 187C152 190 168 190 178 187', tom(batom, -0.4), 3),
  Surpresa: () => '<ellipse cx="160" cy="193" rx="11" ry="14" fill="#7a1f2b"/>',
  Banguela: (batom) => sorrisao(batom) + forma('M155 181H166V190H155Z', '#7a1f2b', SEM),
  Aparelho: (batom) => sorrisao(batom) + linha('M143 185H177', '#4c8dff', 3) + [148, 156, 164, 172].map((x) => bola(x, 185, 2.4, '#c9ccd6', 'stroke-width="1"')).join(''),
  Vampiro: () => linha('M136 184C150 194 170 194 184 184') + forma('M143 189L147 202L152 191ZM168 191L173 202L177 189Z', '#fff', 'stroke-width="3"'),
  'De ladinho': () => linha('M144 192C158 196 174 192 182 180M178 177L187 181'),
  Biquinho: (batom = '#f0527f') => forma('M160 184C170 180 174 188 166 191C174 194 168 202 158 199C152 196 152 187 160 184Z', batom, 'stroke-width="3.5"'),
  'Séria': () => linha('M143 191H177'),
  Pirulito: () => linha('M140 186C150 194 164 194 174 188') + linha('M168 192L200 214', '#f4f1ea', 5) + bola(206, 218, 14, '#ff3d7f') + linha('M199 218C202 210 212 212 212 219C211 225 204 224 206 219', '#fff', 3),
  Chupeta: () => forma('M136 190C136 176 184 176 184 190S136 204 136 190Z', '#4cc9f0') + bola(160, 190, 7, '#fff') + '<circle cx="160" cy="206" r="10" fill="none"/>',
  Apito: () => linha('M140 186C146 191 150 191 154 190') + forma('M152 184H196V196H184C184 212 160 212 160 196H152Z', '#ff9f1c') + bola(172, 196, 4, TRACO, SEM),
  Gritando: (batom) => forma('M138 180C150 174 170 174 182 180C188 202 176 214 160 214S132 202 138 180Z', '#7a1f2b', batom ? `stroke="${batom}" stroke-width="7"` : '') + forma('M144 181H176L173 188H147Z', '#fff', SEM) + forma('M146 206C152 197 168 197 174 206C168 212 152 212 146 206Z', '#ff7a8a', SEM),
  Nervosa: () => forma('M138 182H182V202H138Z', '#fff') + linha('M138 192H182M149 182V202M160 182V202M171 182V202', TRACO, 3),
  'Linguão': (batom) => sorrisao(batom) + forma('M147 194H173V222C173 240 147 240 147 222Z', '#ff6f86', 'stroke-width="4"') + linha('M160 198V222', '#d9435e', 3),
  'Dente de ouro': (batom) => sorrisao(batom) + forma('M163 181H172V190H163Z', OURO, 'stroke-width="2"'),
  Triste: () => linha('M142 200C150 188 170 188 178 200'),
  Chiclete: () => bola(162, 196, 18, '#ff8fc7') + linha('M152 190C154 185 158 183 162 183', '#fff', 4),
  Rosa: () => linha('M138 187C150 194 170 194 182 187') + linha('M134 194L196 188', '#2a9d5f', 5) + bola(204, 186, 12, '#e63946') + linha('M199 186C201 180 209 181 208 187C206 191 202 189 203 186', '#8c1238', 2.5) + forma('M176 190C178 200 188 202 190 190Z', '#2a9d5f', 'stroke-width="3"'),
};
const BOCA_ERROU = linha('M142 200C150 188 170 188 178 200');

const DETALHES = {
  Nenhum: () => '',
  Sardas: (pele) => [[119, 170], [126, 175], [118, 179], [201, 170], [194, 175], [202, 179]].map(([x, y]) => bola(x, y, 2.6, tom(pele, -0.4), SEM)).join(''),
  Bochechas: () => bola(120, 173, 11, '#ff5f7e', `${SEM} opacity=".5"`) + bola(200, 173, 11, '#ff5f7e', `${SEM} opacity=".5"`),
  Curativo: () => '<g transform="rotate(-24 200 172)"><rect x="186" y="166" width="28" height="12" rx="6" fill="#f7d9a8" stroke-width="3"/><path d="M197 168v8M203 168v8" stroke-width="2"/></g>',
  Cicatriz: (pele) => linha('M196 126L204 178', tom(pele, -0.4), 5) + linha('M192 140L204 137M193 156L207 153M197 170L209 167', tom(pele, -0.4), 3),
  Pinta: () => bola(190, 184, 4, TRACO, SEM),
  Guerreiro: () => linha('M108 164L128 168M110 173L128 176M212 164L192 168M210 173L192 176', '#1d1a26', 6),
  Torcida: () => linha('M108 164L128 168M212 164L192 168', '#15a34a', 7) + linha('M110 173L128 177M210 173L192 177', OURO, 7),
  'Coraçãozinho': () => forma(coracao(200, 173, 9), '#ff2e63', SEM),
  Raio: () => forma(raio(196, 152, 34), '#ff3d3d', 'stroke="#3a86ff" stroke-width="4"'),
  Estrelinhas: () => forma(`${estrela(118, 172, 8)}${estrela(202, 172, 8)}${estrela(130, 182, 5)}${estrela(190, 182, 5)}`, OURO, 'stroke-width="1.5"'),
  Rugas: (pele) => linha('M140 108C152 104 168 104 180 108M144 117C154 114 166 114 176 117M118 164C122 168 128 169 132 168M202 164C198 168 192 169 188 168', tom(pele, -0.35), 3),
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
  'Bigode fino': (c) => linha('M156 177C148 176 140 178 132 182M164 177C172 176 180 178 188 182', c, 5),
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
const TRONCO = 'M64 326C64 276 84 254 126 244C140 258 180 258 194 244C236 254 256 276 256 326Z';
const ROUPAS = {
  Camiseta: (c) => forma(TRONCO, c) + linha('M122 245C138 266 182 266 198 245', tom(c, -0.3)),
  Listrada: (c) => forma(TRONCO, c) + forma('M82 270C130 286 190 286 238 270L246 284C194 300 126 300 74 284ZM69 298C126 314 194 314 251 298L254 312C194 326 126 326 66 312Z', contraste(c), SEM) + forma(TRONCO, 'none'),
  Social: (c) => forma(TRONCO, c) + forma('M126 243L160 286L194 243L206 254L176 292L160 282L144 292L114 254Z', '#fff')
    + forma('M151 276H169L172 290L166 326H154L148 290Z', tom(c, -0.45)),
  Moletom: (c) => forma('M106 252C110 226 210 226 214 252C204 274 116 274 106 252Z', tom(c, -0.25)) + forma(TRONCO, c)
    + linha('M122 246C132 272 188 272 198 246', tom(c, -0.3), 7) + linha('M144 268V298M176 268V298', '#fff', 5),
  Regata: (c, pele) => forma(TRONCO, pele) + forma('M102 326C106 296 104 270 108 249L128 244C132 284 188 284 192 244L212 249C216 270 214 296 218 326Z', c),
  'Super-herói': (c) => forma('M70 326C52 288 82 242 116 244H204C238 242 268 288 250 326Z', tom(c, -0.45)) + forma('M88 326C86 280 96 256 126 246C140 260 180 260 194 246C224 256 234 280 232 326Z', c)
    + forma(estrela(160, 292, 22), c === OURO ? '#e63946' : OURO),
  Time: (c) => forma(TRONCO, c) + forma('M126 243L160 276L194 243L202 249L160 290L118 249Z', contraste(c)) + linha('M140 298L148 292V320', contraste(c), 7) + `<ellipse cx="172" cy="306" rx="9" ry="13" fill="none" stroke="${contraste(c)}" stroke-width="7"/>`,
  Terno: (c) => forma(TRONCO, c) + forma('M130 246L160 326L190 246C178 256 142 256 130 246Z', '#fff') + forma('M152 262H168L166 274L172 312L160 326L148 312L154 274Z', '#e63946', 'stroke-width="4"') + forma('M128 244L106 262L118 282L108 288L156 326L126 250ZM192 244L214 262L202 282L212 288L164 326L194 250Z', tom(c, -0.25)),
  Jaqueta: (c) => forma(TRONCO, '#f4f1ea') + forma('M126 244C84 254 64 276 64 326H142L132 250ZM194 244C236 254 256 276 256 326H178L188 250Z', c) + forma('M126 243L108 258L132 284L138 262ZM194 243L212 258L188 284L182 262Z', tom(c, -0.3)) + linha('M94 306H122M198 306H226', tom(c, -0.4), 4),
  'Macacão': (c) => forma(TRONCO, '#f4f1ea') + linha('M90 268C130 280 190 280 230 268M74 294C100 302 220 302 246 294', '#e63946', 7) + forma('M112 326V282H208V326Z', c) + linha('M118 284L108 250M202 284L212 250', TRACO, 17) + linha('M118 284L108 250M202 284L212 250', c, 9) + bola(119, 290, 6, OURO, 'stroke-width="3"') + bola(201, 290, 6, OURO, 'stroke-width="3"') + forma('M142 298H178V326H142Z', tom(c, -0.15), 'stroke-width="3.5"'),
  Xadrez: (c) => forma(TRONCO, c) + linha('M100 258V326M130 262V326M190 262V326M220 258V326', tom(c, -0.4), 9) + linha('M80 278H240M68 306H252', tom(c, -0.4), 9) + linha('M115 260V326M160 264V326M205 260V326M72 292H248', contraste(c), 2.5) + forma(TRONCO, 'none') + forma('M126 243L160 278L194 243L206 254L176 288L160 274L144 288L114 254Z', c),
  Bolinhas: (c) => forma(TRONCO, c) + [[96, 276], [126, 272], [194, 272], [224, 276], [82, 304], [112, 300], [142, 294], [178, 294], [208, 300], [238, 304], [160, 314], [128, 320], [192, 320]].map(([x, y]) => bola(x, y, 6.5, contraste(c), SEM)).join('') + linha('M122 245C138 266 182 266 198 245', tom(c, -0.3)),
  'Coração': (c) => forma(TRONCO, c) + linha('M122 245C138 266 182 266 198 245', tom(c, -0.3)) + forma(coracao(160, 294, 20), ['#e63946', '#ff5fa2'].includes(c) ? '#fff' : '#ff2e63'),
  Raio: (c) => forma(TRONCO, c) + linha('M122 245C138 266 182 266 198 245', tom(c, -0.3)) + forma(raio(160, 294, 27), c === OURO ? '#33303f' : OURO),
  'Gola alta': (c) => forma(TRONCO, c) + forma('M130 228C146 238 174 238 190 228L196 254C176 268 144 268 124 254Z', tom(c, -0.12)),
  Quimono: (c) => forma(TRONCO, c) + forma('M196 243L112 326H142L206 256Z', contraste(c)) + forma('M124 243L190 326H162L114 256Z', contraste(c)) + forma('M74 312H246L250 326H70Z', '#33303f'),
  Havaiana: (c) => forma(TRONCO, c) + [[92, 284], [122, 304], [200, 302], [228, 282]].map(([x, y], i) => florzinha(x, y, 0.6, i % 2 ? '#f4f1ea' : contraste(c))).join('') + linha('M160 280V326', tom(c, -0.35), 4) + forma('M126 243L160 280L194 243L208 256L176 294L160 280L144 294L112 256Z', tom(c, 0.3)),
  Alcinha: (c, pele) => forma(TRONCO, pele) + linha('M116 280L122 246M204 280L198 246', TRACO, 13) + linha('M116 280L122 246M204 280L198 246', c, 6) + forma('M96 326C98 300 102 284 108 274C128 272 146 278 160 290C174 278 192 272 212 274C218 284 222 300 224 326Z', c),
  'Seleção': (c) => forma(TRONCO, c) + forma('M126 243L160 276L194 243L203 250L160 291L117 250Z', '#15a34a') + linha('M70 300L82 304M250 300L238 304', '#15a34a', 7) + bola(196, 292, 10, '#1d4ed8', 'stroke-width="3"') + forma(estrela(196, 272, 6), '#15a34a', SEM),
  'Time listrado': (c) => forma(TRONCO, '#f4f1ea') + linha('M88 270V326M124 252V326M160 260V326M196 252V326M232 270V326', c, 18) + forma(TRONCO, 'none') + forma('M126 243L160 272L194 243L202 249L160 286L118 249Z', c),
  'Time faixa': (c) => forma(TRONCO, c) + forma('M92 258L118 247L238 326H198Z', contraste(c), SEM) + forma(TRONCO, 'none') + forma('M126 243L160 272L194 243L202 249L160 286L118 249Z', contraste(c)) + bola(202, 278, 9, OURO, 'stroke-width="3"'),
  Carnaval: (c, pele) => forma(TRONCO, pele) + forma('M96 326L104 280L128 268L160 292L192 268L216 280L224 326Z', c) + linha('M106 280L124 246M214 280L196 246', OURO, 7) + [[116, 292], [138, 290], [182, 290], [204, 292], [124, 312], [160, 312], [196, 312]].map(([x, y], i) => forma(estrela(x, y, 8), i % 2 ? '#fff' : OURO, SEM)).join('') + bola(160, 292, 8, '#4cc9f0', 'stroke-width="3"'),
  'Festa junina': (c) => ROUPAS.Xadrez(c) + forma('M92 288L118 284L122 308L96 312Z', '#ffd23f', 'stroke-width="3" stroke-dasharray="6 4"') + forma('M202 294L226 298L222 320L198 316Z', '#38b26a', 'stroke-width="3" stroke-dasharray="6 4"'),
  Jaleco: (c) => forma(TRONCO, c) + forma('M126 244C84 254 64 276 64 326H150L140 262ZM194 244C236 254 256 276 256 326H170L180 262Z', '#fff') + linha('M192 296H220M206 284V308', '#e63946', 6),
  Astronauta: (c) => forma(TRONCO, c) + forma('M118 246C134 270 186 270 202 246L210 256C190 286 130 286 110 256Z', '#9aa3b5') + forma('M124 292H196V322H124Z', '#c9ccd6', 'stroke-width="4"') + bola(140, 307, 6, '#e63946', 'stroke-width="3"') + bola(160, 307, 6, OURO, 'stroke-width="3"') + bola(180, 307, 6, '#38b000', 'stroke-width="3"') + forma('M80 284H100V298H80Z', '#3a86ff', 'stroke-width="3"'),
  Armadura: (c) => forma(TRONCO, c) + forma('M62 300C62 262 92 248 118 254C122 276 104 296 62 300ZM258 300C258 262 228 248 202 254C198 276 216 296 258 300Z', tom(c, 0.25)) + linha('M160 262V326M116 300C140 310 180 310 204 300', tom(c, -0.4), 5) + [[84, 280], [236, 280], [132, 280], [188, 280]].map(([x, y]) => bola(x, y, 4, OURO, 'stroke-width="2.5"')).join(''),
  Roqueiro: (c) => forma(TRONCO, '#f4f1ea') + forma('M126 244C84 254 64 276 64 326H140L128 250ZM194 244C236 254 256 276 256 326H180L192 250Z', c) + [[86, 268], [102, 258], [218, 258], [234, 268], [76, 284], [244, 284]].map(([x, y]) => forma(`M${x - 7} ${y + 4}L${x} ${y - 13}L${x + 7} ${y + 4}Z`, '#dfe5f0', 'stroke-width="3"')).join('') + forma(raio(160, 296, 22), '#e63946'),
  Esqueleto: (c) => forma(TRONCO, c) + linha('M160 262V326M126 274C140 268 150 270 160 276C170 270 180 268 194 274M120 294C138 286 150 288 160 294C170 288 182 286 200 294M118 314C138 306 150 308 160 314C170 308 182 306 202 314', contraste(c), 7),
};
const BRACOS_NUS = ['Regata', 'Alcinha', 'Carnaval'];
const MANGA_BRANCA = ['Macacão', 'Jaleco'];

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

const ROSTO = 'M102 142C102 102 124 82 160 82S218 102 218 142C218 188 194 217 160 217S102 188 102 142Z';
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

const punho = (x, y, pele) => forma(`M${x - 17} ${y - 6}C${x - 17} ${y - 24} ${x + 17} ${y - 24} ${x + 17} ${y - 6}V${y + 8}C${x + 17} ${y + 22} ${x - 17} ${y + 22} ${x - 17} ${y + 8}Z`, pele)
  + linha(`M${x - 6} ${y - 14}V${y - 2}M${x + 5} ${y - 14}V${y - 2}`, TRACO, 3.5);

// cabeça um pouco maior que o corpo, como nos prontos
const CABECA = '<g transform="translate(-16 -2.7) scale(1.1)">';

function desenhar(a, humor) {
  const de = (peca) => lista[peca][a[peca]];
  const pele = de('pele');
  const corCabelo = de('corCabelo');
  const corRoupa = de('corRoupa');
  const chapeu = de('chapeu');
  let cabelo = de('cabelo');
  if (COBREM.includes(chapeu)) cabelo = EMBAIXO[cabelo] ?? cabelo;
  let [atras, frente] = CABELOS[cabelo](corCabelo);
  if (SO_ATRAS.includes(cabelo) && COBREM.includes(chapeu)) atras = '';
  const feliz = humor === 'acertou';
  const triste = humor === 'errou';
  const olhos = de('olhos');
  const manga = BRACOS_NUS.includes(de('roupa')) ? pele : MANGA_BRANCA.includes(de('roupa')) ? '#f4f1ea' : corRoupa;
  const opcional = (peca) => de(peca) ?? undefined;
  const batom = opcional('corBatom');
  const mascara = de('mascara');
  const objeto = OBJETOS[de('mao')]?.();
  const barba = de('barba');
  const corSobrancelha = cabelo === 'Careca' ? TRACO : tom(corCabelo, -0.3);

  const rosto = [
    PINTURAS[de('pintura')](opcional('corPintura')),
    MAQUIAGENS[de('maquiagem')](de('corMaquiagem')),
    DETALHES[de('detalhe')](pele),
    BARBAS[barba](corCabelo),
    triste ? BOCA_ERROU : feliz ? sorrisao(batom ?? (de('boca') === 'Batom' ? '#e0245e' : undefined)) : BOCAS[de('boca')](batom),
    BIGODES[barba]?.(corCabelo) ?? '',
    NARIZES[de('nariz')](pele),
    feliz ? fechados(de('pintura') === 'Caveira' || de('maquiagem') === 'Gótica' ? '#fff' : TRACO) : OLHOS[triste && ALEGRES.includes(olhos) ? 'Abertos' : olhos](pele, de('corOlhos')),
    sobrancelhas(de('sobrancelha'), olhos, humor, corSobrancelha, pele),
  ].join('');

  const extras = feliz
    ? forma('M54 190C46 230 56 264 84 286L104 262C88 246 84 222 88 192ZM266 190C274 230 264 264 236 286L216 262C232 246 236 222 232 192Z', manga) + punho(70, 180, pele)
      + (objeto ? `<g transform="translate(0 -56)">${objeto}</g>` : '') + punho(250, 180, pele)
      + forma(`${estrela(34, 118, 15)}${objeto ? '' : `${estrela(286, 112, 17)}${estrela(278, 62, 10)}`}`, OURO, 'stroke-width="3"')
    : objeto ? forma('M230 330C224 300 226 278 234 256H266C274 280 276 304 270 330Z', manga) + objeto + punho(250, 236, pele) : '';
  const suor = triste ? forma('M236 88C248 104 250 112 244 119S228 121 227 111C227 104 232 98 236 88Z', '#7fd6ff', 'stroke-width="3.5"') : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><g stroke="${TRACO}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">`
    + `${EFEITOS[de('efeito')]()}${COSTAS[de('capa')](opcional('corCapa'))}${CABECA}${atras}</g>${forma('M138 200H182V250C172 264 148 264 138 250Z', tom(pele, -0.15))}${ROUPAS[de('roupa')](corRoupa, pele)}${barba === 'Barba longa' ? '' : PESCOCOS[de('pescoco')]()}`
    + `${CABECA}${bola(101, 156, 14, pele)}${bola(219, 156, 14, pele)}${forma('M102 142C102 102 124 82 160 82S218 102 218 142C218 188 194 217 160 217S102 188 102 142Z', pele)}`
    + `${rosto}${MASCARAS[mascara](opcional('corMascara'))}${frente}${BRINCOS[de('brinco')]()}${OCULOS[de('oculos')]()}${CHAPEUS[chapeu](opcional('corChapeu'), cabelo === 'Careca' ? pele : corCabelo, corRoupa)}${suor}</g>${extras}</g></svg>`;
}

const prontos = new Map();
/** O desenho como endereço de imagem, para usar em <img> e no mapa. `humor`: null, 'acertou' ou 'errou'. */
export function srcDesenho(aparencia, humor = null) {
  const chave = `${PECAS.map((p) => aparencia[p.id]).join('.')}|${humor ?? ''}`;
  let src = prontos.get(chave);
  if (!src) {
    if (prontos.size > 600) prontos.clear(); // quem monta experimenta muita combinação
    src = `data:image/svg+xml,${encodeURIComponent(desenhar(aparencia, humor))}`;
    prontos.set(chave, src);
  }
  return src;
}
