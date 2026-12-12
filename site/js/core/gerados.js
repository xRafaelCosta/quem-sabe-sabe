// Perguntas geradas na hora (rodada Raciocínio): memória e conta rápida.
import { embaralhar, sortear, inteiro } from './aleatorio.js';

export const FIGURAS = [
  { id: 'maca', emoji: '🍎', nome: 'Maçã' },
  { id: 'carro', emoji: '🚗', nome: 'Carro' },
  { id: 'estrela', emoji: '⭐', nome: 'Estrela' },
  { id: 'cachorro', emoji: '🐶', nome: 'Cachorro' },
  { id: 'bola', emoji: '⚽', nome: 'Bola' },
  { id: 'guitarra', emoji: '🎸', nome: 'Guitarra' },
  { id: 'cacto', emoji: '🌵', nome: 'Cacto' },
  { id: 'pizza', emoji: '🍕', nome: 'Pizza' },
  { id: 'foguete', emoji: '🚀', nome: 'Foguete' },
  { id: 'cartola', emoji: '🎩', nome: 'Cartola' },
  { id: 'gato', emoji: '🐱', nome: 'Gato' },
  { id: 'girassol', emoji: '🌻', nome: 'Girassol' },
  { id: 'chave', emoji: '🔑', nome: 'Chave' },
  { id: 'melancia', emoji: '🍉', nome: 'Melancia' },
  { id: 'peixe', emoji: '🐟', nome: 'Peixe' },
  { id: 'sorvete', emoji: '🍦', nome: 'Sorvete' },
];

const TAMANHO_MEMORIA = { facil: 4, media: 5, dificil: 6 };
const ORDINAIS = ['primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto'];

function alternativasDeFiguras(certa, erradas, rng) {
  const ops = embaralhar([certa, ...erradas.slice(0, 3)], rng);
  return { alternativas: ops.map((f) => `${f.emoji} ${f.nome}`), correta: ops.indexOf(certa) };
}

/**
 * Memória: a TV mostra a sequência por `exibirMs`, esconde e pergunta.
 * Formato de resposta igual à múltipla escolha (4 alternativas).
 */
export function gerarMemoria(dificuldade, rng) {
  const n = TAMANHO_MEMORIA[dificuldade] ?? 5;
  const modo = sortear(['posicao', 'ausente', 'contagem'], rng);
  let sequencia;
  let enunciado;
  let alt;
  if (modo === 'contagem') {
    const alvo = sortear(FIGURAS, rng);
    const outras = embaralhar(FIGURAS.filter((f) => f !== alvo), rng).slice(0, 3);
    const vezes = inteiro(1, Math.min(3, n - 2), rng);
    const resto = Array.from({ length: n - vezes }, () => sortear(outras, rng));
    sequencia = embaralhar([...Array(vezes).fill(alvo), ...resto], rng);
    enunciado = `Quantas vezes apareceu ${alvo.emoji} ${alvo.nome}?`;
    const numeros = embaralhar([0, 1, 2, 3, 4].filter((v) => v !== vezes), rng).slice(0, 3);
    const ops = embaralhar([vezes, ...numeros], rng);
    alt = { alternativas: ops.map(String), correta: ops.indexOf(vezes) };
  } else {
    sequencia = embaralhar(FIGURAS, rng).slice(0, n);
    const fora = FIGURAS.filter((f) => !sequencia.includes(f));
    if (modo === 'posicao') {
      const k = inteiro(0, n - 1, rng);
      enunciado = `Qual figura apareceu em ${ORDINAIS[k]} lugar?`;
      const erradas = embaralhar([...sequencia.filter((_, i) => i !== k), ...fora], rng);
      alt = alternativasDeFiguras(sequencia[k], erradas, rng);
    } else {
      enunciado = 'Qual destas figuras NÃO apareceu?';
      const certa = sortear(fora, rng);
      alt = alternativasDeFiguras(certa, embaralhar(sequencia, rng), rng);
    }
  }
  return {
    id: `gerada-memoria-${modo}`,
    tipo: 'memoria',
    categoria: 'raciocinio',
    dificuldade,
    modo,
    sequencia: sequencia.map((f) => f.emoji),
    exibirMs: 3000 + n * 700,
    enunciado,
    ...alt,
  };
}

/** Conta de cabeça "de gente grande": várias operações e prioridade da multiplicação. */
function contaMedia(rng) {
  const tipo = inteiro(0, 4, rng);
  if (tipo === 0) {
    const a = inteiro(13, 29, rng);
    const b = inteiro(11, 19, rng);
    return { enunciado: `Quanto é ${a} × ${b}?`, resposta: a * b };
  }
  if (tipo === 1) {
    const pct = sortear([15, 20, 25, 30, 35, 40, 45, 60, 75], rng);
    const base = sortear([80, 120, 160, 240, 280, 320, 360, 440, 480, 520], rng);
    if ((pct * base) % 100 === 0) return { enunciado: `Quanto é ${pct}% de ${base}?`, resposta: (pct * base) / 100 };
  }
  if (tipo === 2) {
    const d = inteiro(12, 19, rng);
    const r = inteiro(14, 48, rng);
    return { enunciado: `Quanto é ${d * r} dividido por ${d}?`, resposta: r };
  }
  if (tipo === 3) {
    const a = inteiro(13, 25, rng);
    return { enunciado: `Quanto é ${a} ao quadrado?`, resposta: a * a };
  }
  const a = inteiro(7, 19, rng);
  const b = inteiro(6, 14, rng);
  const c = inteiro(4, 9, rng);
  const d = inteiro(8, 40, rng);
  return { enunciado: `Some ${a} com ${b}, multiplique por ${c} e tire ${d}. Quanto dá?`, resposta: (a + b) * c - d };
}

/** Charadas de número montadas na hora: cada partida tem valores novos. */
function charadaNumero(rng) {
  const tipo = inteiro(0, 7, rng);
  switch (tipo) {
    case 0: {
      const x = inteiro(7, 39, rng);
      const k = inteiro(3, 9, rng);
      const s = inteiro(5, 45, rng);
      return { enunciado: `Pensei num número, multipliquei por ${k} e somei ${s}. Deu ${x * k + s}. Que número eu pensei?`, resposta: x };
    }
    case 1: {
      const a = inteiro(25, 95, rng);
      const b = inteiro(6, a - 4, rng);
      return { enunciado: `Dois números somam ${a + b} e a diferença entre eles é ${a - b}. Qual é o maior?`, resposta: a };
    }
    case 2: {
      const n = inteiro(8, 19, rng);
      return { enunciado: `Tenho o triplo da idade do meu filho. Daqui a ${n} anos terei o dobro da idade dele. Quantos anos eu tenho?`, resposta: 3 * n };
    }
    case 3: {
      const n = inteiro(5, 13, rng);
      return { enunciado: `Numa festa, cada pessoa apertou a mão de todas as outras uma vez. Foram ${(n * (n - 1)) / 2} apertos. Quantas pessoas havia?`, resposta: n };
    }
    case 4: {
      const v = sortear([60, 72, 84, 90, 96, 108, 120], rng);
      const h = inteiro(2, 4, rng);
      const m = sortear([20, 25, 35, 40, 45, 50], rng);
      if ((v * m) % 60 === 0) {
        return { enunciado: `Um carro faz ${v * h} km em ${h} horas, sempre no mesmo ritmo. Quantos km ele faz em ${m} minutos?`, resposta: (v * m) / 60 };
      }
      return charadaNumero(rng);
    }
    case 5: {
      const a = inteiro(16, 32, rng);
      const b = inteiro(4, 14, rng);
      return { enunciado: `Quanto é ${a} ao quadrado menos ${b} ao quadrado?`, resposta: a * a - b * b };
    }
    case 6: {
      const preco = sortear([200, 400, 500, 600, 800], rng);
      const desc = sortear([10, 20, 25, 50], rng);
      const aum = sortear([10, 20, 50], rng);
      const final = (preco * (100 - desc) * (100 + aum)) / 10000;
      if (Number.isInteger(final)) {
        return { enunciado: `Um produto de ${preco} reais teve ${desc}% de desconto e depois subiu ${aum}%. Quanto custa agora, em reais?`, resposta: final };
      }
      return charadaNumero(rng);
    }
    default: {
      const pessoas = inteiro(3, 6, rng);
      const dias = inteiro(4, 12, rng);
      const total = pessoas * dias;
      const outras = sortear([2, 3, 4, 6, 8, 12].filter((x) => total % x === 0 && x !== pessoas), rng);
      if (!outras) return charadaNumero(rng);
      return { enunciado: `${pessoas} pessoas pintam um muro em ${dias} dias. No mesmo ritmo, em quantos dias ${outras} pessoas pintam o mesmo muro?`, resposta: total / outras };
    }
  }
}

/**
 * Conta rápida: resposta numérica exata digitada no celular.
 * Fácil já é conta de cabeça de verdade; média mistura operações; difícil é charada de número.
 */
export function gerarConta(dificuldade, rng) {
  let c;
  if (dificuldade === 'facil') {
    if (rng() < 0.5) {
      const a = inteiro(14, 39, rng);
      const b = inteiro(4, 9, rng);
      c = { enunciado: `Quanto é ${a} × ${b}?`, resposta: a * b };
    } else {
      const a = inteiro(120, 480, rng);
      const b = inteiro(45, 160, rng);
      const d = inteiro(25, 99, rng);
      c = { enunciado: `Quanto é ${a} mais ${b} menos ${d}?`, resposta: a + b - d };
    }
  } else if (dificuldade === 'media') {
    c = contaMedia(rng);
  } else {
    c = charadaNumero(rng);
  }
  return { id: 'gerada-conta', tipo: 'conta', categoria: 'raciocinio', dificuldade, ...c, unidade: '' };
}

/** Faixa "entre X e Y" do Balão-Bomba: larga o bastante para precisar chutar, sem passar de ~7 chutes. */
function faixaBomba(resposta, rng) {
  const largura = resposta < 60 ? 50 : resposta < 300 ? 100 : 200;
  const passo = largura >= 100 ? 10 : 5;
  const antes = Math.round((rng() * 0.8 + 0.1) * largura / passo) * passo;
  const min = Math.max(0, Math.floor((resposta - antes) / passo) * passo);
  return { min, max: min + largura };
}

/** Pergunta de número gerada para o Balão-Bomba (quando o banco não tem mais). */
export function gerarBomba(rng) {
  const c = rng() < 0.5 ? contaMedia(rng) : charadaNumero(rng);
  return { id: 'gerada-bomba', tipo: 'bomba', categoria: 'raciocinio', dificuldade: 'media', ...c, unidade: '', ...faixaBomba(c.resposta, rng) };
}
