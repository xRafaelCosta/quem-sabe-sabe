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

/** Conta rápida: resposta numérica exata digitada no celular. */
export function gerarConta(dificuldade, rng) {
  let enunciado;
  let resposta;
  if (dificuldade === 'facil') {
    const a = inteiro(12, 89, rng);
    const b = inteiro(11, 79, rng);
    enunciado = `Quanto é ${a} + ${b}?`;
    resposta = a + b;
  } else if (dificuldade === 'media') {
    if (rng() < 0.5) {
      const a = inteiro(3, 9, rng);
      const b = inteiro(12, 39, rng);
      enunciado = `Quanto é ${b} × ${a}?`;
      resposta = a * b;
    } else {
      const a = inteiro(40, 99, rng);
      const b = inteiro(15, 60, rng);
      const c = inteiro(5, 30, rng);
      enunciado = `Quanto é ${a} + ${b} − ${c}?`;
      resposta = a + b - c;
    }
  } else {
    const pct = sortear([10, 15, 20, 25, 30, 40, 50, 75], rng);
    const base = sortear([40, 60, 80, 120, 160, 200, 240, 360, 400], rng);
    if (rng() < 0.5 && (pct * base) % 100 === 0) {
      enunciado = `Quanto é ${pct}% de ${base}?`;
      resposta = (pct * base) / 100;
    } else {
      const a = inteiro(11, 25, rng);
      const b = inteiro(11, 19, rng);
      enunciado = `Quanto é ${a} × ${b}?`;
      resposta = a * b;
    }
  }
  return { id: 'gerada-conta', tipo: 'conta', categoria: 'raciocinio', dificuldade, enunciado, resposta, unidade: '' };
}
