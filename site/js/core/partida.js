// Motor da partida. Roda na TV (dona do estado); os celulares só mandam ações.
// Puro: não usa relógio nem DOM — quem chama passa `agora` (ms). A TV decide o ritmo
// (voz, animações) e chama avancar/abrirRespostas; tique() fecha por tempo.
//
// Fases: lobby → aberturaRodada → lendo → respondendo → revelando → (ranking →) lendo ...
//        → fimRodada → aberturaRodada ... → (desempate: lendo/respondendo/revelando) → podio
import { IDS_PERSONAGENS } from './personagens.js';
import { configDoPacote, normalizarConfig, tempoRespostaMs, tempoPistaMs } from './config.js';
import { montarRodadas, perguntaDesempate } from './selecao.js';
import { confereTexto, lerNumero, ordemCerta } from './respostas.js';
import {
  PONTOS, pontosVelocidade, bonusSequencia, pontosPistas, pontosVF, pontosEstimativa, erroRelativo,
} from './pontuacao.js';

export const MAX_JOGADORES = 16;
export const TAMANHO_NOME = 14;
const ESCOLHA = new Set(['multipla', 'logica', 'memoria']);

function limparNome(nome) {
  return String(nome ?? '').replace(/\s+/g, ' ').trim().slice(0, TAMANHO_NOME);
}

export class Partida {
  constructor({ banco = [], rng = Math.random, historico = new Set() } = {}) {
    this.banco = banco;
    this.rng = rng;
    this.historico = historico;
    this.fase = 'lobby';
    this.jogadores = new Map();
    this.ordem = [];
    this.config = configDoPacote('normal');
    this.rodadas = [];
    this.usadas = [];
    this.rodadaIdx = -1;
    this.perguntaIdx = -1;
    this.pergunta = null;
    this.respostas = new Map();
    this.resultado = null;
    this.abertura = null;
    this.prazo = null;
    this.pistaIdx = 0;
    this.desempate = null;
    this.pausa = null;
    this.numeroPergunta = 0;
    this.versao = 0;
  }

  mudou() { this.versao += 1; }

  // ------------------------------------------------------------ jogadores

  get diretor() {
    return this.ordem.find((id) => this.jogadores.get(id)?.conectado) ?? null;
  }

  jogador(id) { return this.jogadores.get(id) ?? null; }

  get rodada() { return this.rodadas[this.rodadaIdx] ?? null; }

  /** Quem pode responder a pergunta atual. */
  participantes() {
    if (this.desempate) return this.desempate.ids.slice();
    return this.ordem.filter((id) => this.jogadores.get(id).ativo);
  }

  personagensLivres(excetoId = null) {
    const ocupados = new Set([...this.jogadores.values()]
      .filter((j) => j.id !== excetoId && j.personagem).map((j) => j.personagem));
    return IDS_PERSONAGENS.filter((p) => !ocupados.has(p));
  }

  /** Entra ou reconecta (mesmo id guardado no celular). */
  entrar(id, nome) {
    const existente = this.jogadores.get(id);
    if (existente) {
      existente.conectado = true;
      const n = limparNome(nome);
      if (n && this.fase === 'lobby') existente.nome = this.nomeUnico(n, id);
      this.mudou();
      return { ok: true, reconectou: true };
    }
    if (this.jogadores.size >= MAX_JOGADORES && this.fase === 'lobby') this.removerDesconectados();
    if (this.jogadores.size >= MAX_JOGADORES) return { ok: false, erro: 'sala-cheia' };
    const n = limparNome(nome) || `Jogador ${this.jogadores.size + 1}`;
    this.jogadores.set(id, {
      id,
      nome: this.nomeUnico(n, id),
      personagem: null,
      pontos: 0,
      sequencia: 0,
      sequenciaVF: 0,
      conectado: true,
      ativo: this.fase === 'lobby',
      posicaoAntes: null,
    });
    this.ordem.push(id);
    this.mudou();
    return { ok: true, reconectou: false };
  }

  nomeUnico(nome, id) {
    const outros = new Set([...this.jogadores.values()].filter((j) => j.id !== id).map((j) => j.nome.toLowerCase()));
    if (!outros.has(nome.toLowerCase())) return nome;
    for (let i = 2; ; i += 1) {
      const c = `${nome.slice(0, TAMANHO_NOME - 2)} ${i}`;
      if (!outros.has(c.toLowerCase())) return c;
    }
  }

  /** Quem cai fica na lista (esmaecido) e volta com o mesmo id; no início do jogo sai. */
  desconectar(id) {
    const j = this.jogadores.get(id);
    if (!j) return;
    j.conectado = false;
    this.mudou();
  }

  removerDesconectados() {
    for (const id of [...this.ordem]) {
      if (!this.jogadores.get(id).conectado) {
        this.jogadores.delete(id);
        this.ordem = this.ordem.filter((x) => x !== id);
      }
    }
  }

  escolherPersonagem(id, personagemId) {
    const j = this.jogadores.get(id);
    if (!j) return { ok: false, erro: 'jogador' };
    if (!this.personagensLivres(id).includes(personagemId)) return { ok: false, erro: 'ocupado' };
    j.personagem = personagemId;
    this.mudou();
    return { ok: true };
  }

  ranking() {
    const ordemDesempate = this.desempate?.ordem ?? [];
    const pos = (id) => {
      const i = ordemDesempate.indexOf(id);
      return i === -1 ? Infinity : i;
    };
    return [...this.jogadores.values()]
      .filter((j) => j.ativo || j.pontos > 0)
      .sort((a, b) => (b.pontos - a.pontos)
        || (pos(a.id) - pos(b.id))
        || (this.ordem.indexOf(a.id) - this.ordem.indexOf(b.id)));
  }

  // ------------------------------------------------------------ início

  configurar(id, cfg) {
    if (id !== this.diretor || this.fase !== 'lobby') return { ok: false, erro: 'nao-pode' };
    this.config = normalizarConfig(cfg);
    this.mudou();
    return { ok: true };
  }

  iniciar(id) {
    if (id !== this.diretor || this.fase !== 'lobby') return { ok: false, erro: 'nao-pode' };
    this.removerDesconectados();
    const conectados = this.ordem.slice();
    if (!conectados.length) return { ok: false, erro: 'sem-jogadores' };
    for (const x of conectados) {
      const j = this.jogadores.get(x);
      if (!j.personagem) j.personagem = this.personagensLivres(x)[0] ?? null;
    }
    const { rodadas, usadas } = montarRodadas(this.config, this.banco, this.historico, this.rng);
    if (!rodadas.length) return { ok: false, erro: 'banco-vazio' };
    this.rodadas = rodadas;
    this.usadas = usadas;
    this.rodadaIdx = 0;
    this.perguntaIdx = -1;
    this.numeroPergunta = 0;
    this.ativarTodos();
    this.fase = 'aberturaRodada';
    this.mudou();
    return { ok: true };
  }

  ativarTodos() {
    for (const j of this.jogadores.values()) {
      if (j.conectado) j.ativo = true;
      j.sequenciaVF = 0;
    }
  }

  // ------------------------------------------------------------ perguntas

  carregar(pergunta) {
    this.pergunta = pergunta;
    this.respostas = new Map();
    this.resultado = null;
    this.abertura = null;
    this.prazo = null;
    this.pistaIdx = 0;
    this.numeroPergunta += 1;
    this.fase = 'lendo';
  }

  limiteMs() {
    return tempoRespostaMs(this.pergunta.tipo, this.config.tempo);
  }

  abrirRespostas(agora) {
    if (this.fase !== 'lendo') return false;
    this.abertura = agora;
    this.prazo = agora + this.limiteMs();
    this.pistaIdx = 0;
    this.fase = 'respondendo';
    this.mudou();
    return true;
  }

  /** Converte e valida o que veio do celular. Devolve undefined se inválido. */
  lerValor(valor) {
    const q = this.pergunta;
    if (ESCOLHA.has(q.tipo)) return Number.isInteger(valor) && valor >= 0 && valor <= 3 ? valor : undefined;
    if (q.tipo === 'vf') return typeof valor === 'boolean' ? valor : undefined;
    if (q.tipo === 'pistas') {
      const s = String(valor ?? '').trim().slice(0, 40);
      return s ? s : undefined;
    }
    if (q.tipo === 'ordenar') {
      // o celular manda as POSIÇÕES DE TELA na ordem tocada; convertemos para a ordem certa
      if (!Array.isArray(valor) || valor.length !== 4) return undefined;
      if (new Set(valor).size !== 4 || !valor.every((v) => Number.isInteger(v) && v >= 0 && v <= 3)) return undefined;
      return valor.map((k) => q.exibicao[k]);
    }
    if (q.tipo === 'conta' || q.tipo === 'estimativa') {
      const n = lerNumero(valor);
      return n == null ? undefined : n;
    }
    return undefined;
  }

  responder(id, valor, agora) {
    if (this.fase !== 'respondendo' || this.pausa) return { ok: false, erro: 'fora-de-hora' };
    if (!this.participantes().includes(id)) return { ok: false, erro: 'nao-participa' };
    if (this.respostas.has(id)) return { ok: false, erro: 'ja-respondeu' };
    const v = this.lerValor(valor);
    if (v === undefined) return { ok: false, erro: 'invalido' };
    this.respostas.set(id, { valor: v, ms: Math.max(0, agora - this.abertura), pistaIdx: this.pistaIdx });
    this.mudou();
    const todos = this.participantes()
      .filter((x) => this.jogadores.get(x).conectado)
      .every((x) => this.respostas.has(x));
    if (todos) this.fecharRespostas(agora);
    return { ok: true, fechou: todos };
  }

  /** Chamar a cada ~200 ms na TV: revela pistas e fecha quando acaba o tempo. */
  tique(agora) {
    if (this.fase !== 'respondendo' || this.pausa) return false;
    let mudou = false;
    if (this.pergunta.tipo === 'pistas') {
      const idx = Math.min(2, Math.floor((agora - this.abertura) / tempoPistaMs(this.config.tempo)));
      if (idx !== this.pistaIdx) { this.pistaIdx = idx; this.mudou(); mudou = true; }
    }
    if (agora >= this.prazo) { this.fecharRespostas(agora); mudou = true; }
    return mudou;
  }

  avaliar(r) {
    const q = this.pergunta;
    if (!r) return { acertou: false, base: 0 };
    const limite = this.limiteMs();
    switch (q.tipo) {
      case 'multipla': case 'logica': case 'memoria':
        return { acertou: r.valor === q.correta, base: pontosVelocidade(r.ms, limite) };
      case 'vf':
        return { acertou: r.valor === q.verdadeiro, base: 0 };
      case 'pistas':
        return { acertou: confereTexto(r.valor, [q.resposta, ...(q.aceitas ?? [])]), base: pontosPistas(r.pistaIdx) };
      case 'ordenar':
        return { acertou: ordemCerta(r.valor), base: pontosVelocidade(r.ms, limite) };
      case 'conta':
        return { acertou: r.valor === q.resposta, base: pontosVelocidade(r.ms, limite) };
      case 'estimativa':
        return {
          acertou: erroRelativo(r.valor, q.resposta) <= PONTOS.estimativaAcertoRelativo,
          base: pontosEstimativa(r.valor, q.resposta),
        };
      default:
        return { acertou: false, base: 0 };
    }
  }

  fecharRespostas(agora) {
    if (this.fase !== 'respondendo') return false;
    const q = this.pergunta;
    const ids = this.participantes();
    const rank = this.ranking().map((j) => j.id);
    const porJogador = {};

    // mais perto na estimativa (quem respondeu)
    let maisPerto = [];
    if (q.tipo === 'estimativa' || this.desempate) {
      const erros = ids.filter((id) => this.respostas.has(id))
        .map((id) => ({ id, erro: Math.abs(this.respostas.get(id).valor - q.resposta) }));
      const menor = Math.min(...erros.map((e) => e.erro));
      maisPerto = erros.filter((e) => e.erro === menor).map((e) => e.id);
      if (this.desempate) {
        this.desempate.ordem = erros.sort((a, b) => a.erro - b.erro).map((e) => e.id)
          .concat(ids.filter((id) => !this.respostas.has(id)));
      }
    }

    for (const id of ids) {
      const j = this.jogadores.get(id);
      const r = this.respostas.get(id);
      const { acertou, base } = this.avaliar(r);
      let pontos = 0;
      if (this.desempate) {
        pontos = 0;
      } else if (q.tipo === 'vf') {
        j.sequenciaVF = acertou ? j.sequenciaVF + 1 : 0;
        pontos = acertou ? pontosVF(j.sequenciaVF) : 0;
      } else if (q.tipo === 'estimativa') {
        pontos = base + (maisPerto.includes(id) ? PONTOS.estimativaMaisPerto : 0);
        j.sequencia = acertou ? j.sequencia + 1 : 0;
        if (acertou) pontos += bonusSequencia(j.sequencia);
      } else {
        j.sequencia = acertou ? j.sequencia + 1 : 0;
        pontos = acertou ? base + bonusSequencia(j.sequencia) : 0;
      }
      if (this.rodada?.dobro && !this.desempate) pontos *= 2;
      j.posicaoAntes = rank.indexOf(id);
      j.pontos += pontos;
      porJogador[id] = {
        respondeu: Boolean(r),
        valor: r ? r.valor : null,
        ms: r ? r.ms : null,
        pistaIdx: r ? r.pistaIdx : null,
        acertou,
        pontos,
        maisPerto: maisPerto.includes(id),
        sequencia: q.tipo === 'vf' ? j.sequenciaVF : j.sequencia,
      };
    }

    let distribuicao = null;
    if (ESCOLHA.has(q.tipo) || q.tipo === 'vf') {
      distribuicao = q.tipo === 'vf' ? { true: 0, false: 0 } : [0, 0, 0, 0];
      for (const r of this.respostas.values()) distribuicao[r.valor] += 1;
    }
    this.resultado = { porJogador, distribuicao, maisPerto };
    this.prazo = null;
    this.fase = 'revelando';
    this.mudou();
    return true;
  }

  get ultimaDaRodada() {
    return this.perguntaIdx >= (this.rodada?.perguntas.length ?? 0) - 1;
  }

  /** A TV chama quando a fala/animação da fase atual terminou. */
  avancar() {
    switch (this.fase) {
      case 'aberturaRodada':
        this.perguntaIdx = 0;
        this.carregar(this.rodada.perguntas[0]);
        break;
      case 'revelando':
        if (this.desempate) this.fase = 'podio';
        else if (this.ultimaDaRodada) this.fase = 'fimRodada';
        else if (this.rodada.tipo === 'vf') { this.perguntaIdx += 1; this.carregar(this.rodada.perguntas[this.perguntaIdx]); }
        else this.fase = 'ranking';
        break;
      case 'ranking':
        this.perguntaIdx += 1;
        this.carregar(this.rodada.perguntas[this.perguntaIdx]);
        break;
      case 'fimRodada':
        if (this.rodadaIdx < this.rodadas.length - 1) {
          this.rodadaIdx += 1;
          this.perguntaIdx = -1;
          this.ativarTodos();
          this.fase = 'aberturaRodada';
        } else {
          this.irParaFinal();
        }
        break;
      default:
        return false;
    }
    this.mudou();
    return true;
  }

  /** Ids empatados no 1º lugar (dois ou mais, com pontos); vazio se não há empate. */
  empatadosNoTopo() {
    const r = this.ranking().filter((j) => j.ativo);
    const topo = r[0]?.pontos ?? 0;
    const empatados = r.filter((j) => j.pontos === topo).map((j) => j.id);
    return empatados.length >= 2 && topo > 0 ? empatados : [];
  }

  irParaFinal() {
    const empatados = this.empatadosNoTopo();
    if (empatados.length) {
      const usadasAgora = new Set(this.usadas);
      this.desempate = { ids: empatados, ordem: null };
      const q = perguntaDesempate(this.banco, this.historico, usadasAgora, this.rng);
      if (q.id) this.usadas.push(q.id);
      this.carregar(q);
    } else {
      this.fase = 'podio';
    }
  }

  // ------------------------------------------------------------ comandos do diretor

  pular(id, agora) {
    if (id !== this.diretor) return { ok: false, erro: 'nao-pode' };
    if (this.pausa) this.retomar(id, agora);
    if (this.fase === 'lendo') this.abrirRespostas(agora);
    if (this.fase === 'respondendo') { this.fecharRespostas(agora); return { ok: true }; }
    return { ok: this.avancar() };
  }

  pausar(id, agora) {
    if (id !== this.diretor || this.pausa || this.fase === 'lobby' || this.fase === 'podio') return { ok: false };
    this.pausa = { inicio: agora };
    this.mudou();
    return { ok: true };
  }

  retomar(id, agora) {
    if (id !== this.diretor || !this.pausa) return { ok: false };
    const delta = agora - this.pausa.inicio;
    if (this.abertura != null) this.abertura += delta;
    if (this.prazo != null) this.prazo += delta;
    this.pausa = null;
    this.mudou();
    return { ok: true };
  }

  encerrar(id) {
    if (id !== this.diretor || this.fase === 'lobby') return { ok: false };
    this.pausa = null;
    this.fase = 'podio';
    this.mudou();
    return { ok: true };
  }

  /** Volta ao lobby com os mesmos jogadores e pontos zerados. */
  novaPartida(id) {
    if (id !== this.diretor || this.fase !== 'podio') return { ok: false };
    this.removerDesconectados();
    for (const j of this.jogadores.values()) {
      Object.assign(j, { pontos: 0, sequencia: 0, sequenciaVF: 0, ativo: true, posicaoAntes: null });
    }
    for (const u of this.usadas) this.historico.add(u);
    Object.assign(this, {
      fase: 'lobby', rodadas: [], usadas: [], rodadaIdx: -1, perguntaIdx: -1, pergunta: null,
      respostas: new Map(), resultado: null, abertura: null, prazo: null, pistaIdx: 0,
      desempate: null, pausa: null, numeroPergunta: 0,
    });
    this.mudou();
    return { ok: true };
  }
}
