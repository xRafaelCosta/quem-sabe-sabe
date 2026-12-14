// Motor da partida. Roda na TV (dona do estado); os celulares só mandam ações.
// Puro: não usa relógio nem DOM — quem chama passa `agora` (ms). A TV decide o ritmo
// (voz, animações) e chama avancar/abrirRespostas; tique() fecha por tempo.
//
// Fases: lobby → aberturaRodada → (apostando →) lendo → respondendo → revelando → (ranking →) ...
//        → fimRodada → aberturaRodada ... → (desempate: lendo/respondendo/revelando) → podio
// "apostando" só existe na Aposta (cada um escolhe quanto arrisca) e na Berlinda (os outros
// apostam se o sorteado vai acertar).
// Três Pistas é um duelo: dois jogadores por pergunta, uma pista e uma chance por vez.
// Errou (ou o tempo acabou), a próxima pista vai para o outro: 1ª pista A, 2ª B, 3ª A.
// Balão-Bomba: cada "pergunta" da rodada é um balão com uma fila de perguntas de número.
// Quem está com o balão chuta até acertar o valor exato (o jogo diz "mais" ou "menos");
// acertou, o balão passa para o próximo com outra pergunta. O pavio é sorteado e secreto:
// quando acaba, o balão estoura e quem está com ele perde pontos.
// Mão na Campainha: múltipla escolha em que só quem aperta primeiro responde; errou (ou
// demorou), perde pontos e a vez passa ao próximo da fila de quem apertou.
// Último de Pé: quem erra sai da rodada; se todos erram, ninguém sai. O último leva o bônus.
// Ladrão de Pontos: depois da resposta ("roubando"), quem acertou mais rápido rouba de alguém.
// Emojinário: todos digitam o que os emojis querem dizer (3 chances); a dica aparece no meio.
// Fuja da Maioria: opinião sem resposta certa; ganha quem fica na opção menos escolhida.
// Complete o Ditado: múltipla escolha com o fim do ditado.
// Quem é Mais Provável?: cada um vota em alguém da sala; ganha quem votou no mais votado.
// Lorota: duas etapas na mesma pergunta. Todos inventam uma definição para a palavra rara;
// depois votam em qual é a verdadeira (misturada com as inventadas). Acertou ganha; quem
// enganou ganha por voto recebido. Com pouca gente entram as "lorotas da casa" do banco.
// Onde Fica?: cada um toca no mapa; pontos pela distância (o mais perto leva bônus).
// Rabisco: um por vez desenha a palavra secreta no celular; os outros chutam até acertar.
// Quem acerta mais cedo ganha mais, e quem desenhou ganha por cada um que acertou.
import { IDS_PERSONAGENS } from './personagens.js';
import {
  configDoPacote, normalizarConfig, tempoRespostaMs, tempoApostaMs, pavioMs, segundosMs, ajustarAoGrupo,
  TEMPO_CAMPAINHA, TEMPO_REABRE_CAMPAINHA, TEMPO_VEZ_CAMPAINHA, TEMPO_ROUBO, DICA_EMOJI, CHANCES_EMOJI,
  TEMPO_VOTO_LOROTA, DICA_RABISCO,
} from './config.js';
import { montarRodadas, perguntaDesempate } from './selecao.js';
import { confereTexto, lerNumero, ordemCerta, agruparRespostas } from './respostas.js';
import {
  PONTOS, pontosVelocidade, bonusSequencia, pontosPistas, pontosVF, pontosEstimativa, erroRelativo,
  opcoesAposta, resultadoAposta, pontosPensou, perdaEstouro, perdaLimitada,
  pontosEmoji, resultadoFuja, maisVotados, pontosRabisco,
} from './pontuacao.js';
import { embaralhar } from './aleatorio.js';
import { LIMITES } from './conteudo.js';
import { distanciaKm, pontosLocal, dentroDoMapa } from './mapa.js';
import { aplicarAcao } from '../comum/rabisco.js';

export const MAX_JOGADORES = 16;
export const TAMANHO_NOME = 14;
const ESCOLHA = new Set(['multipla', 'logica', 'memoria', 'ditado']);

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
    this.pinos = new Map();
    this.resultado = null;
    this.abertura = null;
    this.prazo = null;
    this.pistaIdx = 0;
    this.desempate = null;
    this.pausa = null;
    this.numeroPergunta = 0;
    this.apostas = new Map();
    this.sorteado = null;
    this.filaBerlinda = [];
    this.ultimoSorteado = null;
    this.duracao = null;
    this.duelo = null;
    this.ordemDuelo = [];
    this.bomba = null;
    this.ordemBomba = [];
    this.vezBomba = 0;
    this.campainha = null;
    this.vivos = null;
    this.inicioUltimo = 0;
    this.ultimaVitima = null;
    this.lorota = null;
    this.rabisco = null;
    this.ordemRabisco = [];
    // o desenho muda muitas vezes por segundo: conta à parte para não reenviar tudo a todos
    this.versaoDesenho = 0;
    this.versao = 0;
  }

  mudou() { this.versao += 1; }

  // ------------------------------------------------------------ jogadores

  get diretor() {
    return this.ordem.find((id) => this.jogadores.get(id)?.conectado) ?? null;
  }

  jogador(id) { return this.jogadores.get(id) ?? null; }

  get rodada() { return this.rodadas[this.rodadaIdx] ?? null; }

  /**
   * Placar secreto: na última rodada (de uma partida com mais de uma) ninguém vê pontos,
   * posições nem quem lidera, nem no desempate. Tudo aparece no pódio.
   */
  get placarSecreto() {
    return this.rodadas.length > 1 && this.rodadaIdx >= this.rodadas.length - 1 && !['lobby', 'podio'].includes(this.fase);
  }

  /** Tipo da rodada que manda nas regras agora (o desempate tem regra própria). */
  get modo() {
    return this.desempate ? null : (this.rodada?.tipo ?? null);
  }

  ativos() {
    return this.ordem.filter((id) => this.jogadores.get(id).ativo);
  }

  /** Quem joga a pergunta atual (na Berlinda, só o sorteado; nas Três Pistas, os dois do duelo). */
  participantes() {
    if (this.desempate) return this.desempate.ids.slice();
    if (this.duelo) return this.duelo.ids.slice();
    if (this.bomba) return this.bomba.dono ? [this.bomba.dono] : [];
    if (this.sorteado) return [this.sorteado];
    if (this.modo === 'ultimo' && this.vivos) return this.vivos.filter((id) => this.jogadores.get(id)?.ativo);
    return this.ativos();
  }

  /** Três Pistas: de quem é a vez de responder (a pista atual é dele). */
  get daVez() {
    const d = this.duelo;
    return d ? d.ids[d.vez % d.ids.length] : null;
  }

  /** Quem aposta antes da pergunta: na Aposta todos; na Berlinda todos menos o sorteado. */
  apostadores() {
    if (this.modo === 'aposta') return this.ativos();
    if (this.modo === 'berlinda' && this.sorteado) return this.ativos().filter((id) => id !== this.sorteado);
    return [];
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
      longe: false,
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

  /** O celular avisa se está longe da TV (aí recebe o desenho do Rabisco, que a TV mostra). */
  marcarLonge(id, longe) {
    const j = this.jogadores.get(id);
    if (!j || j.longe === Boolean(longe)) return;
    j.longe = Boolean(longe);
    this.mudou();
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
    this.config = ajustarAoGrupo(this.config, conectados.length, this.rng);
    const { rodadas, usadas } = montarRodadas(this.config, this.banco, this.historico, this.rng, conectados.length);
    if (!rodadas.length) return { ok: false, erro: 'banco-vazio' };
    this.rodadas = rodadas;
    this.usadas = usadas;
    this.rodadaIdx = 0;
    this.perguntaIdx = -1;
    this.numeroPergunta = 0;
    this.filaBerlinda = [];
    this.ultimoSorteado = null;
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
    this.pinos = new Map(); // Onde Fica?: pino marcado e ainda não confirmado
    this.resultado = null;
    this.abertura = null;
    this.prazo = null;
    this.pistaIdx = 0;
    this.numeroPergunta += 1;
    this.apostas = new Map();
    this.sorteado = null;
    this.duracao = null;
    this.duelo = null;
    this.bomba = null;
    this.campainha = this.modo === 'campainha' && pergunta.tipo === 'multipla'
      ? { fila: [], vez: null, tentativas: [] } : null;
    this.chutesEmoji = new Map();
    this.dicaEmoji = false;
    // Quem é Mais Provável?: a lista de quem pode receber voto fica fixa durante a pergunta
    this.candidatos = pergunta.tipo === 'provavel' ? this.ativos() : null;
    this.lorota = pergunta.tipo === 'lorota' ? { etapa: 'escrever', opcoes: null, votos: new Map(), recusadas: new Set() } : null;
    this.rabisco = pergunta.tipo === 'rabisco' ? this.montarRabisco() : null;
    if (this.modo === 'berlinda') this.sorteado = this.sortearBerlinda();
    if (pergunta.tipo === 'bomba') {
      this.bomba = this.montarBalao(pergunta);
      this.marcarBomba();
    }
    if (this.modo === 'pistas' && pergunta.tipo === 'pistas') this.duelo = this.montarDuelo();
    const aposta = this.modo === 'aposta' || (this.modo === 'berlinda' && this.sorteado);
    this.fase = aposta && this.apostadores().length ? 'apostando' : 'lendo';
  }

  /** Rabisco: a ordem de quem desenha é sorteada no início da rodada; quem saiu é pulado. */
  montarRabisco() {
    const conectados = this.ativos().filter((id) => this.jogadores.get(id).conectado);
    if (this.perguntaIdx <= 0 || !this.ordemRabisco.length) this.ordemRabisco = embaralhar(conectados, this.rng);
    const n = this.ordemRabisco.length;
    let desenhista = null;
    for (let k = 0; k < n && !desenhista; k += 1) {
      const c = this.ordemRabisco[(Math.max(0, this.perguntaIdx) + k) % n];
      if (conectados.includes(c)) desenhista = c;
    }
    // geracao: sobe a cada desfazer/limpar, para a TV redesenhar do zero
    return { desenhista: desenhista ?? conectados[0] ?? null, tracos: [], geracao: 0, chutes: [], trocou: false, dica: false };
  }

  /** Rabisco: o desenhista manda um pedaço de traço, desfaz ou limpa. */
  rabiscar(id, acao) {
    const R = this.rabisco;
    if (!R || id !== R.desenhista || this.fase !== 'respondendo' || this.pausa) return { ok: false, erro: 'fora-de-hora' };
    const novo = aplicarAcao(R.tracos, acao);
    if (novo !== R.tracos) {
      R.tracos = novo;
      if (acao?.op !== 'traco') R.geracao += 1;
      this.versaoDesenho += 1;
    }
    return { ok: true };
  }

  /** Rabisco: o desenhista pode trocar a palavra uma vez (o desenho recomeça). */
  trocarPalavra(id) {
    const R = this.rabisco;
    if (!R || id !== R.desenhista || R.trocou || !['lendo', 'respondendo'].includes(this.fase) || this.pausa) return { ok: false, erro: 'fora-de-hora' };
    const categorias = new Set(this.config.categorias);
    const usadas = new Set([...this.usadas, ...this.historico]);
    const livres = this.banco.filter((q) => q.tipo === 'rabisco' && q.id !== this.pergunta.id && !usadas.has(q.id));
    const daqui = livres.filter((q) => categorias.has(q.categoria));
    const pool = daqui.length ? daqui : livres;
    if (!pool.length) return { ok: false, erro: 'sem-palavras' };
    const nova = pool[Math.floor(this.rng() * pool.length)];
    this.pergunta = nova;
    if (!this.usadas.includes(nova.id)) this.usadas.push(nova.id);
    R.trocou = true;
    R.tracos = [];
    R.chutes = [];
    this.versaoDesenho += 1;
    this.mudou();
    return { ok: true };
  }

  /** Na Berlinda todo mundo vai uma vez antes de alguém repetir (e nunca duas seguidas). */
  sortearBerlinda() {
    const candidatos = this.ativos().filter((id) => this.jogadores.get(id).conectado);
    if (!candidatos.length) return null;
    this.filaBerlinda = this.filaBerlinda.filter((id) => candidatos.includes(id));
    if (!this.filaBerlinda.length) {
      this.filaBerlinda = embaralhar(candidatos, this.rng);
      if (this.filaBerlinda.length > 1 && this.filaBerlinda[0] === this.ultimoSorteado) {
        this.filaBerlinda.push(this.filaBerlinda.shift());
      }
    }
    this.ultimoSorteado = this.filaBerlinda.shift();
    return this.ultimoSorteado;
  }

  /**
   * Três Pistas: a dupla da pergunta. A ordem é sorteada no início da rodada; na pergunta i
   * começa o i-ésimo da ordem, então cada um começa o mesmo número de vezes (é o justo:
   * quem começa tem duas das três pistas). O adversário gira a cada volta.
   */
  montarDuelo() {
    const conectados = this.ativos().filter((id) => this.jogadores.get(id).conectado);
    if (!conectados.length) return null;
    const i = Math.max(0, this.perguntaIdx);
    if (i === 0 || !this.ordemDuelo.length) this.ordemDuelo = embaralhar(conectados, this.rng);
    const ordem = this.ordemDuelo;
    const n = ordem.length;
    let a = ordem[i % n];
    let b = n > 1 ? ordem[(i % n + 1 + (Math.floor(i / n) % (n - 1))) % n] : null;
    // quem caiu é trocado por alguém que está na sala
    const reserva = conectados.filter((id) => id !== a && id !== b);
    if (!conectados.includes(a)) a = reserva.shift() ?? null;
    if (!a) { a = b; b = null; }
    if (b && (!conectados.includes(b) || b === a)) b = reserva.find((id) => id !== a) ?? null;
    if (!b && n > 1) b = conectados.find((id) => id !== a) ?? null;
    return { ids: [a, b].filter(Boolean), vez: 0, tentativas: [] };
  }

  /** Balão-Bomba: o balão novo começa com quem vem depois de quem ficou com o anterior. */
  montarBalao(balao) {
    if (this.perguntaIdx <= 0 || !this.ordemBomba.length) {
      this.ordemBomba = embaralhar(this.ativos().filter((id) => this.jogadores.get(id).conectado), this.rng);
      this.vezBomba = 0;
    }
    return { fila: balao.fila, qIdx: 0, dono: this.proximoDono(), chutes: [], passes: [], estouraEm: null, inicio: null };
  }

  /** O próximo da roda que está na sala (pula quem caiu). */
  proximoDono() {
    const ordem = this.ordemBomba;
    for (let k = 0; k < ordem.length; k += 1) {
      const i = (this.vezBomba + k) % ordem.length;
      const j = this.jogadores.get(ordem[i]);
      if (j?.conectado && j.ativo) {
        this.vezBomba = i + 1;
        return ordem[i];
      }
    }
    return null;
  }

  /** A pergunta que está com o balão agora. */
  get perguntaBomba() {
    const b = this.bomba;
    return b ? b.fila[b.qIdx % b.fila.length] : null;
  }

  /** Quem pega o balão depois do dono atual (para o celular avisar "você é o próximo"). */
  get proximoDaBomba() {
    const ordem = this.ordemBomba;
    for (let k = 0; k < ordem.length; k += 1) {
      const id = ordem[(this.vezBomba + k) % ordem.length];
      const j = this.jogadores.get(id);
      if (j?.conectado && j.ativo) return id;
    }
    return null;
  }

  // ------------------------------------------------------------ apostas

  /** Valores que o jogador pode apostar agora (Aposta). */
  opcoesDe(id) {
    return opcoesAposta(this.jogadores.get(id)?.pontos ?? 0);
  }

  abrirApostas(agora) {
    if (this.fase !== 'apostando' || this.prazo != null) return false;
    this.duracao = tempoApostaMs(this.config.tempo);
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  /** Aposta: um dos valores oferecidos. Berlinda: true (vai acertar) ou false (vai errar). */
  apostar(id, valor) {
    if (this.fase !== 'apostando' || this.pausa) return { ok: false, erro: 'fora-de-hora' };
    if (!this.apostadores().includes(id)) return { ok: false, erro: 'nao-participa' };
    if (this.apostas.has(id)) return { ok: false, erro: 'ja-apostou' };
    if (this.modo === 'aposta' && !this.opcoesDe(id).includes(valor)) return { ok: false, erro: 'invalido' };
    if (this.modo === 'berlinda' && typeof valor !== 'boolean') return { ok: false, erro: 'invalido' };
    this.apostas.set(id, valor);
    this.mudou();
    const todos = this.apostadores()
      .filter((x) => this.jogadores.get(x).conectado)
      .every((x) => this.apostas.has(x));
    if (todos) this.fecharApostas();
    return { ok: true, fechou: todos };
  }

  /** Acabou o tempo de apostar: quem não apostou na Aposta fica com a menor. */
  fecharApostas() {
    if (this.fase !== 'apostando') return false;
    if (this.modo === 'aposta') {
      for (const id of this.apostadores()) {
        if (!this.apostas.has(id) && this.jogadores.get(id).conectado) this.apostas.set(id, this.opcoesDe(id)[0]);
      }
    }
    this.prazo = null;
    this.duracao = null;
    this.fase = 'lendo';
    this.mudou();
    return true;
  }

  limiteMs() {
    // Onde Fica Isso?: olhar a foto pede um pouco mais de tempo
    const q = this.pergunta;
    return tempoRespostaMs(q.imagem ? 'foto' : q.tipo, this.config.tempo);
  }

  abrirRespostas(agora) {
    if (this.fase !== 'lendo') return false;
    if (this.bomba) return this.acenderPavio(agora);
    this.abertura = agora;
    this.duracao = this.campainha ? segundosMs(TEMPO_CAMPAINHA, this.config.tempo) : this.limiteMs();
    this.prazo = agora + this.duracao;
    this.pistaIdx = 0;
    if (this.duelo) this.duelo.vez = 0;
    this.fase = 'respondendo';
    this.mudou();
    return true;
  }

  /** Balão-Bomba: começa a encher. Sem prazo visível: o pavio fica só aqui. */
  acenderPavio(agora) {
    const rank = this.ranking().map((j) => j.id);
    for (const j of this.jogadores.values()) {
      const i = rank.indexOf(j.id);
      j.posicaoAntes = i === -1 ? null : i;
    }
    this.abertura = agora;
    this.prazo = null;
    this.duracao = null;
    this.bomba.inicio = agora;
    this.bomba.estouraEm = agora + pavioMs(this.config.tempo, this.rng);
    this.fase = 'respondendo';
    this.mudou();
    return true;
  }

  /** Balão-Bomba: um chute. Exato passa o balão (e vale ponto); senão diz "mais" ou "menos". */
  /** Só a pergunta do balão que chegou à tela entra no histórico (a fila tem sobra). */
  marcarBomba() {
    const q = this.perguntaBomba;
    if (q?.id && q.id.startsWith('bb-') && !this.usadas.includes(q.id)) this.usadas.push(q.id);
  }

  responderBomba(id, valor, agora) {
    const b = this.bomba;
    if (id !== b.dono) return { ok: false, erro: 'nao-e-sua-vez' };
    const n = lerNumero(valor);
    if (n == null) return { ok: false, erro: 'invalido' };
    const q = this.perguntaBomba;
    if (n === q.resposta) {
      const pontos = PONTOS.bombaAcerto * (this.rodada?.dobro ? 2 : 1);
      this.jogadores.get(id).pontos += pontos;
      b.passes.push({ id, pergunta: q.enunciado, resposta: q.resposta, chutes: b.chutes.length + 1, pontos, ms: agora - (b.desde ?? b.inicio) });
      b.qIdx += 1;
      b.chutes = [];
      b.desde = agora;
      b.dono = this.proximoDono();
      this.marcarBomba();
      this.mudou();
      return { ok: true, acertou: true };
    }
    const dica = n < q.resposta ? 'mais' : 'menos';
    b.chutes.push({ valor: n, dica });
    this.mudou();
    return { ok: true, acertou: false, dica };
  }

  /** Balão-Bomba: acabou o pavio (ou o diretor pulou, sem castigo). */
  estourar(comPerda) {
    const b = this.bomba;
    const q = this.perguntaBomba;
    const dono = b.dono ? this.jogadores.get(b.dono) : null;
    const perda = comPerda && dono ? perdaEstouro(dono.pontos, this.rodada?.dobro) : 0;
    if (dono) dono.pontos -= perda;
    const porJogador = {};
    for (const p of b.passes) {
      const r = porJogador[p.id] ?? (porJogador[p.id] = { respondeu: true, acertou: true, pontos: 0, passes: 0 });
      r.pontos += p.pontos;
      r.passes += 1;
    }
    if (dono) {
      const r = porJogador[dono.id] ?? (porJogador[dono.id] = { respondeu: b.chutes.length > 0, acertou: false, pontos: 0, passes: 0 });
      r.pontos -= perda;
      r.estourou = comPerda;
      r.valor = b.chutes.length ? b.chutes[b.chutes.length - 1].valor : null;
    }
    this.resultado = {
      porJogador, distribuicao: null, maisPerto: [], berlinda: null,
      bomba: {
        estourou: comPerda ? (dono?.id ?? null) : null,
        dono: dono?.id ?? null,
        perda,
        pergunta: q ? { id: q.id, enunciado: q.enunciado, resposta: q.resposta, unidade: q.unidade ?? '' } : null,
        chutes: b.chutes.slice(),
        passes: b.passes.slice(),
      },
    };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'revelando';
    this.mudou();
    return true;
  }

  /** Converte e valida o que veio do celular. Devolve undefined se inválido. */
  lerValor(valor) {
    const q = this.pergunta;
    if (ESCOLHA.has(q.tipo)) return Number.isInteger(valor) && valor >= 0 && valor <= 3 ? valor : undefined;
    if (q.tipo === 'vf') return typeof valor === 'boolean' ? valor : undefined;
    if (q.tipo === 'antesdepois') return valor === 0 || valor === 1 ? valor : undefined;
    if (q.tipo === 'maioria') return Number.isInteger(valor) && valor >= 0 && valor < q.opcoes.length ? valor : undefined;
    if (q.tipo === 'provavel') return Number.isInteger(valor) ? (this.candidatos?.[valor] ?? undefined) : undefined;
    if (q.tipo === 'local') {
      const lat = Number(valor?.lat);
      const lon = Number(valor?.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || !dentroDoMapa(q.mapa, lat, lon)) return undefined;
      return { lat: Math.round(lat * 1000) / 1000, lon: Math.round(lon * 1000) / 1000 };
    }
    if (q.tipo === 'lorota') {
      const s = String(valor ?? '').replace(/\s+/g, ' ').trim().slice(0, LIMITES.definicao);
      return s.length >= 3 ? s : undefined;
    }
    if (q.tipo === 'pistas' || q.tipo === 'pensou' || q.tipo === 'emoji' || q.tipo === 'rabisco') {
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
    if (this.duelo) return this.responderDuelo(id, valor, agora);
    if (this.bomba) return this.responderBomba(id, valor, agora);
    if (this.campainha) return this.responderCampainha(id, valor, agora);
    if (this.lorota) return this.responderLorota(id, valor, agora);
    if (this.rabisco) return this.responderRabisco(id, valor, agora);
    if (this.respostas.has(id)) return { ok: false, erro: 'ja-respondeu' };
    if (this.pergunta.tipo === 'emoji') return this.responderEmoji(id, valor, agora);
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

  /**
   * Onde Fica?: o celular manda o pino a cada toque, antes do "Confirmar". Se o tempo acabar
   * sem confirmar, vale o último pino marcado (ver fecharRespostas).
   */
  marcarPino(id, valor) {
    if (this.fase !== 'respondendo' || this.pausa || this.pergunta?.tipo !== 'local') return false;
    if (!this.participantes().includes(id) || this.respostas.has(id)) return false;
    const v = this.lerValor(valor);
    if (v === undefined) return false;
    this.pinos.set(id, v);
    return true;
  }

  /** Lorota: primeiro cada um escreve uma definição inventada; depois vota na verdadeira. */
  responderLorota(id, valor, agora) {
    const L = this.lorota;
    const conectados = this.participantes().filter((x) => this.jogadores.get(x).conectado);
    if (L.etapa === 'escrever') {
      if (this.respostas.has(id)) return { ok: false, erro: 'ja-respondeu' };
      const v = this.lerValor(valor);
      if (v === undefined) return { ok: false, erro: 'invalido' };
      // escreveu a verdadeira (ou quase): não vale, tem de inventar
      if (confereTexto(v, [this.pergunta.definicao])) {
        L.recusadas.add(id);
        this.mudou();
        return { ok: false, erro: 'verdadeira' };
      }
      this.respostas.set(id, { valor: v, ms: Math.max(0, agora - this.abertura) });
      this.mudou();
      if (conectados.every((x) => this.respostas.has(x))) this.abrirVotacao(agora);
      return { ok: true, fechou: false };
    }
    if (L.votos.has(id)) return { ok: false, erro: 'ja-respondeu' };
    const o = Number.isInteger(valor) ? L.opcoes[valor] : null;
    if (!o) return { ok: false, erro: 'invalido' };
    if (o.autores.includes(id)) return { ok: false, erro: 'propria' };
    L.votos.set(id, valor);
    this.mudou();
    const todos = conectados.every((x) => L.votos.has(x));
    if (todos) this.fecharRespostas(agora);
    return { ok: true, fechou: todos };
  }

  /** Lorota: junta as inventadas (iguais viram uma só), a verdadeira e, se faltar, as da casa. */
  abrirVotacao(agora) {
    const L = this.lorota;
    const q = this.pergunta;
    const inventadas = [];
    for (const [id, r] of this.respostas) {
      const igual = inventadas.find((o) => confereTexto(r.valor, [o.texto]));
      if (igual) igual.autores.push(id);
      else if (inventadas.length < 8) inventadas.push({ texto: r.valor, autores: [id], verdadeira: false, casa: false });
    }
    const daCasa = Math.max(0, 4 - (inventadas.length + 1));
    const opcoes = [
      { texto: q.definicao, autores: [], verdadeira: true, casa: false },
      ...inventadas,
      ...(q.falsas ?? []).slice(0, daCasa).map((t) => ({ texto: t, autores: [], verdadeira: false, casa: true })),
    ];
    L.opcoes = embaralhar(opcoes, this.rng);
    L.etapa = 'votar';
    this.abertura = agora;
    this.duracao = segundosMs(TEMPO_VOTO_LOROTA, this.config.tempo);
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  /** Lorota: acertou a verdadeira +500; cada um que caiu na sua mentira +300 para você. */
  fecharLorota(ids) {
    const L = this.lorota;
    const dobro = this.rodada?.dobro ? 2 : 1;
    const certa = L.opcoes.findIndex((o) => o.verdadeira);
    const eleitores = L.opcoes.map(() => []);
    for (const [id, i] of L.votos) eleitores[i].push(id);
    const porJogador = {};
    for (const id of ids) {
      const j = this.jogadores.get(id);
      const voto = L.votos.has(id) ? L.votos.get(id) : null;
      const acertou = voto === certa;
      const minha = L.opcoes.findIndex((o) => o.autores.includes(id));
      const enganou = minha >= 0 ? eleitores[minha].filter((x) => x !== id).length : 0;
      const pontos = ((acertou ? PONTOS.lorotaAcerto : 0) + enganou * PONTOS.lorotaEngano) * dobro;
      j.sequencia = acertou ? j.sequencia + 1 : 0;
      j.pontos += pontos;
      porJogador[id] = {
        respondeu: voto != null, valor: voto, acertou, pontos, enganou, minha: minha >= 0 ? minha : null, sequencia: j.sequencia,
      };
    }
    this.resultado = {
      porJogador, distribuicao: null, maisPerto: [], berlinda: null,
      lorota: { certa, opcoes: L.opcoes.map((o, i) => ({ ...o, eleitores: eleitores[i] })) },
    };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'revelando';
    this.mudou();
    return true;
  }

  /** Rabisco: quem não desenha chuta quantas vezes quiser; o primeiro acerto fica valendo. */
  responderRabisco(id, valor, agora) {
    const R = this.rabisco;
    if (id === R.desenhista) return { ok: false, erro: 'desenhista' };
    if (this.respostas.has(id)) return { ok: false, erro: 'ja-respondeu' };
    const v = this.lerValor(valor);
    if (v === undefined) return { ok: false, erro: 'invalido' };
    const q = this.pergunta;
    if (!confereTexto(v, [q.palavra, ...(q.aceitas ?? [])])) {
      R.chutes.push({ id, texto: v });
      if (R.chutes.length > 40) R.chutes.shift();
      this.mudou();
      return { ok: true, acertou: false };
    }
    this.respostas.set(id, { valor: v, ms: Math.max(0, agora - this.abertura), acertou: true });
    this.mudou();
    const faltam = this.participantes()
      .filter((x) => x !== R.desenhista && this.jogadores.get(x).conectado && !this.respostas.has(x));
    if (!faltam.length) this.fecharRespostas(agora);
    return { ok: true, acertou: true, fechou: this.fase === 'revelando' };
  }

  /** Rabisco: pontos pela rapidez; o desenhista ganha por cada um que acertou. */
  fecharRabisco(ids) {
    const R = this.rabisco;
    const dobro = this.rodada?.dobro ? 2 : 1;
    const limite = this.limiteMs();
    const porJogador = {};
    let acertaram = 0;
    for (const id of ids) {
      if (id === R.desenhista) continue;
      const j = this.jogadores.get(id);
      const r = this.respostas.get(id);
      const acertou = Boolean(r?.acertou);
      if (acertou) acertaram += 1;
      const pontos = acertou ? pontosRabisco(r.ms, limite) * dobro : 0;
      j.pontos += pontos;
      const chutes = R.chutes.filter((c) => c.id === id);
      porJogador[id] = {
        respondeu: acertou || chutes.length > 0, valor: r?.valor ?? chutes.at(-1)?.texto ?? null, ms: r?.ms ?? null, acertou, pontos, sequencia: j.sequencia,
      };
    }
    const d = R.desenhista ? this.jogadores.get(R.desenhista) : null;
    if (d) {
      const pontos = acertaram * PONTOS.rabiscoDesenhista * dobro;
      d.pontos += pontos;
      porJogador[d.id] = { respondeu: true, acertou: acertaram > 0, pontos, desenhista: true, acertaram, sequencia: d.sequencia };
    }
    const ordem = [...this.respostas.entries()].filter(([, r]) => r.acertou).sort((a, b) => a[1].ms - b[1].ms).map(([x]) => x);
    this.resultado = {
      porJogador, distribuicao: null, maisPerto: [], berlinda: null,
      rabisco: { desenhista: R.desenhista, acertaram, ordem },
    };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'revelando';
    this.mudou();
    return true;
  }

  /** Emojinário: cada um chuta até acertar ou gastar as chances; a resposta fica valendo. */
  responderEmoji(id, valor, agora) {
    const q = this.pergunta;
    const v = this.lerValor(valor);
    if (v === undefined) return { ok: false, erro: 'invalido' };
    const chutes = this.chutesEmoji.get(id) ?? [];
    const acertou = confereTexto(v, [q.resposta, ...(q.aceitas ?? [])]);
    chutes.push(v);
    this.chutesEmoji.set(id, chutes);
    if (acertou || chutes.length >= CHANCES_EMOJI) {
      this.respostas.set(id, { valor: v, ms: Math.max(0, agora - this.abertura), acertou, comDica: this.dicaEmoji, chutes: chutes.length });
    }
    this.mudou();
    const todos = this.participantes()
      .filter((x) => this.jogadores.get(x).conectado)
      .every((x) => this.respostas.has(x));
    if (todos) this.fecharRespostas(agora);
    return { ok: true, acertou, fechou: todos };
  }

  /** Emojinário: quando a dica aparece (ms depois de abrir as respostas). */
  dicaEmojiMs() {
    return segundosMs(DICA_EMOJI, this.config.tempo);
  }

  /** Três Pistas: só quem está na vez responde, uma chance por pista. */
  responderDuelo(id, valor, agora) {
    if (id !== this.daVez) return { ok: false, erro: 'nao-e-sua-vez' };
    const v = this.lerValor(valor);
    if (v === undefined) return { ok: false, erro: 'invalido' };
    const q = this.pergunta;
    const acertou = confereTexto(v, [q.resposta, ...(q.aceitas ?? [])]);
    this.duelo.tentativas.push({ id, valor: v, pista: Math.min(this.duelo.vez, 2), acertou });
    if (acertou) this.fecharRespostas(agora);
    else this.proximaVez(agora);
    return { ok: true, acertou, fechou: this.fase === 'revelando' };
  }

  /**
   * Errou ou acabou o tempo: a próxima pista vai para o outro. Se quem tinha a 3ª errar, o
   * adversário ainda tem uma última chance com as três pistas (vez 3); depois, acabou.
   */
  proximaVez(agora) {
    const d = this.duelo;
    const ultimaVez = d.ids.length > 1 ? 3 : 2;
    if (d.vez >= ultimaVez) { this.fecharRespostas(agora); return; }
    d.vez += 1;
    this.pistaIdx = Math.min(d.vez, 2);
    this.abertura = agora;
    this.prazo = agora + this.duracao;
    this.mudou();
  }

  // ------------------------------------------------------------ Mão na Campainha

  /** Aperta a campainha. O primeiro responde; quem aperta enquanto outro responde entra na fila. */
  apertar(id, agora) {
    const c = this.campainha;
    if (!c || this.fase !== 'respondendo' || this.pausa) return { ok: false, erro: 'fora-de-hora' };
    if (!this.participantes().includes(id)) return { ok: false, erro: 'nao-participa' };
    if (c.vez === id || c.fila.includes(id) || c.tentativas.some((t) => t.id === id)) return { ok: false, erro: 'ja-apertou' };
    c.fila.push(id);
    if (!c.vez) this.darVez(agora);
    this.mudou();
    return { ok: true, vez: c.vez === id };
  }

  /** O próximo da fila (que está na sala) responde; sem fila, a campainha reabre por uns segundos. */
  darVez(agora) {
    const c = this.campainha;
    c.fila = c.fila.filter((x) => this.jogadores.get(x)?.conectado);
    c.vez = c.fila.shift() ?? null;
    this.duracao = segundosMs(c.vez ? TEMPO_VEZ_CAMPAINHA : TEMPO_REABRE_CAMPAINHA, this.config.tempo);
    this.prazo = agora + this.duracao;
  }

  /** Todos os que estão na sala já tentaram: não sobra ninguém para apertar. */
  campainhaEsgotada() {
    const c = this.campainha;
    return this.participantes()
      .filter((x) => this.jogadores.get(x).conectado)
      .every((x) => c.tentativas.some((t) => t.id === x));
  }

  responderCampainha(id, valor, agora) {
    const c = this.campainha;
    if (id !== c.vez) return { ok: false, erro: 'nao-e-sua-vez' };
    const v = this.lerValor(valor);
    if (v === undefined) return { ok: false, erro: 'invalido' };
    const acertou = v === this.pergunta.correta;
    c.tentativas.push({ id, valor: v, acertou });
    c.vez = null;
    if (acertou || this.campainhaEsgotada()) this.fecharRespostas(agora);
    else { this.darVez(agora); this.mudou(); }
    return { ok: true, acertou, fechou: this.fase === 'revelando' };
  }

  /** Mão na Campainha: quem acertou ganha; cada um que apertou e errou (ou demorou) perde. */
  fecharCampainha() {
    const c = this.campainha;
    const dobro = this.rodada?.dobro;
    const certa = c.tentativas.find((t) => t.acertou) ?? null;
    const porJogador = {};
    for (const id of this.participantes()) {
      const j = this.jogadores.get(id);
      const t = c.tentativas.find((x) => x.id === id);
      let pontos = 0;
      if (t?.acertou) pontos = PONTOS.campainhaAcerto * (dobro ? 2 : 1);
      else if (t) pontos = -perdaLimitada(PONTOS.campainhaErro, j.pontos, dobro) || 0; // sem "−0"
      j.pontos += pontos;
      porJogador[id] = {
        respondeu: t?.valor != null, valor: t?.valor ?? null, acertou: Boolean(t?.acertou), pontos, apertou: Boolean(t), sequencia: j.sequencia,
      };
    }
    const distribuicao = [0, 0, 0, 0];
    for (const t of c.tentativas) if (t.valor != null) distribuicao[t.valor] += 1;
    this.resultado = {
      porJogador, distribuicao, maisPerto: [], berlinda: null,
      campainha: { tentativas: c.tentativas.map((t) => ({ ...t })), vencedor: certa?.id ?? null },
    };
    c.vez = null;
    c.fila = [];
    this.prazo = null;
    this.duracao = null;
    this.fase = 'revelando';
    this.mudou();
    return true;
  }

  // ------------------------------------------------------------ Ladrão de Pontos

  /** O ladrão tem alguns segundos para escolher de quem roubar. */
  abrirRoubo(agora) {
    const r = this.resultado?.roubo;
    if (this.fase !== 'roubando' || this.prazo != null || !r || r.feito) return false;
    this.duracao = segundosMs(TEMPO_ROUBO, this.config.tempo);
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  /** O ladrão escolhe a vítima pela posição dela na lista de alvos. */
  roubar(id, alvo) {
    const r = this.resultado?.roubo;
    if (this.fase !== 'roubando' || this.pausa || !r || r.feito) return { ok: false, erro: 'fora-de-hora' };
    if (id !== r.ladrao) return { ok: false, erro: 'nao-e-sua-vez' };
    const vitima = r.alvos[alvo];
    if (!vitima) return { ok: false, erro: 'invalido' };
    this.executarRoubo(vitima);
    return { ok: true };
  }

  executarRoubo(vitima) {
    const r = this.resultado.roubo;
    const v = this.jogadores.get(vitima);
    const valor = perdaLimitada(PONTOS.roubo, v.pontos, this.rodada?.dobro);
    v.pontos -= valor;
    this.jogadores.get(r.ladrao).pontos += valor;
    Object.assign(r, { vitima, valor, feito: true });
    this.ultimaVitima = vitima;
    this.prazo = null;
    this.duracao = null;
    this.mudou();
  }

  /**
   * Acabou o tempo (ou o diretor pulou): o jogo rouba de quem tem mais pontos. Com o placar
   * secreto, sorteia (roubar do mais rico entregaria quem está na frente).
   */
  roubarSozinho() {
    const r = this.resultado?.roubo;
    if (!r || r.feito) return false;
    const vitima = this.placarSecreto
      ? r.alvos[Math.floor(this.rng() * r.alvos.length)]
      : r.alvos.slice().sort((a, b) => this.jogadores.get(b).pontos - this.jogadores.get(a).pontos)[0];
    r.automatico = true;
    this.executarRoubo(vitima);
    return true;
  }

  /** Chamar a cada ~200 ms na TV: fecha quando acaba o tempo (no duelo, passa a vez). */
  tique(agora) {
    if (this.pausa) return false;
    if (this.fase === 'apostando') {
      if (this.prazo == null || agora < this.prazo) return false;
      return this.fecharApostas();
    }
    if (this.fase === 'roubando') {
      if (this.prazo == null || agora < this.prazo) return false;
      return this.roubarSozinho();
    }
    if (this.fase !== 'respondendo') return false;
    if (this.bomba) {
      const b = this.bomba;
      if (agora >= b.estouraEm) return this.estourar(true);
      // quem está com o balão caiu: passa para o próximo, sem ponto
      if (b.dono && !this.jogadores.get(b.dono).conectado) {
        b.dono = this.proximoDono();
        b.chutes = [];
        b.qIdx += 1;
        b.desde = agora;
        this.marcarBomba();
        this.mudou();
        return true;
      }
      return false;
    }
    if (this.rabisco) {
      const R = this.rabisco;
      // sem desenhista não tem como adivinhar: acaba sem pontos para ninguém
      if (!R.desenhista || !this.jogadores.get(R.desenhista)?.conectado) return this.fecharRespostas(agora);
      if (!R.dica && agora >= this.abertura + this.duracao * DICA_RABISCO) {
        R.dica = true;
        this.mudou();
        if (agora < this.prazo) return true;
      }
    }
    if (this.pergunta?.tipo === 'emoji' && !this.dicaEmoji && agora >= this.abertura + this.dicaEmojiMs()) {
      this.dicaEmoji = true;
      this.mudou();
      if (agora < this.prazo) return true;
    }
    if (agora < this.prazo) return false;
    if (this.campainha) {
      const c = this.campainha;
      if (!c.vez) return this.fecharRespostas(agora);
      // apertou e não respondeu a tempo: conta como erro e a vez passa
      c.tentativas.push({ id: c.vez, valor: null, acertou: false });
      c.vez = null;
      if (this.campainhaEsgotada()) return this.fecharRespostas(agora);
      this.darVez(agora);
      this.mudou();
      return true;
    }
    if (this.duelo) {
      this.duelo.tentativas.push({ id: this.daVez, valor: null, pista: Math.min(this.duelo.vez, 2), acertou: false });
      this.proximaVez(agora);
    } else {
      this.fecharRespostas(agora);
    }
    return true;
  }

  avaliar(r) {
    const q = this.pergunta;
    if (!r) return { acertou: false, base: 0 };
    const limite = this.limiteMs();
    switch (q.tipo) {
      case 'multipla': case 'logica': case 'memoria': case 'ditado':
        return { acertou: r.valor === q.correta, base: pontosVelocidade(r.ms, limite) };
      case 'emoji':
        return { acertou: Boolean(r.acertou), base: pontosEmoji(r.ms, this.dicaEmojiMs(), limite) };
      case 'local': {
        const km = distanciaKm(r.valor.lat, r.valor.lon, q.lat, q.lon);
        const base = pontosLocal(km, q.mapa);
        return { acertou: base >= 500, base, km: Math.round(km) };
      }
      case 'vf':
        return { acertou: r.valor === q.verdadeiro, base: 0 };
      case 'antesdepois':
        return { acertou: r.valor === q.correta, base: 0 };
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
    if (this.bomba) return this.estourar(false); // o diretor pulou: acaba o balão sem castigo
    // Lorota: acabou o tempo de escrever (ou todos escreveram): agora é votar
    if (this.lorota?.etapa === 'escrever') return this.abrirVotacao(agora);
    const q = this.pergunta;
    const ids = this.participantes();
    // Onde Fica?: quem marcou o pino e não confirmou responde com ele, no último instante
    if (q.tipo === 'local') {
      for (const id of ids) {
        if (!this.respostas.has(id) && this.pinos.has(id)) {
          this.respostas.set(id, { valor: this.pinos.get(id), ms: Math.max(0, agora - (this.abertura ?? agora)), pistaIdx: 0, semConfirmar: true });
        }
      }
    }
    const rank = this.ranking().map((j) => j.id);
    for (const j of this.jogadores.values()) {
      const i = rank.indexOf(j.id);
      j.posicaoAntes = i === -1 ? null : i;
    }
    if (this.campainha) return this.fecharCampainha();
    if (q.tipo === 'pensou' && !this.desempate) return this.fecharPensou(ids);
    if (q.tipo === 'maioria') return this.fecharFuja(ids);
    // Emojinário: quem chutou e não acertou nem gastou as chances fica com o último chute
    if (q.tipo === 'emoji') {
      for (const [id, chutes] of this.chutesEmoji) {
        if (!this.respostas.has(id)) this.respostas.set(id, { valor: chutes.at(-1), ms: null, acertou: false, comDica: this.dicaEmoji, chutes: chutes.length });
      }
    }
    if (q.tipo === 'provavel') return this.fecharProvavel(ids);
    if (this.lorota) return this.fecharLorota(ids);
    if (this.rabisco) return this.fecharRabisco(ids);
    if (this.duelo) return this.fecharDuelo();
    const modo = this.modo;
    const porJogador = {};

    // mais perto na estimativa (quem respondeu)
    let maisPerto = [];
    if (q.tipo === 'local' && !this.desempate) {
      const dist = ids.filter((id) => this.respostas.has(id))
        .map((id) => ({ id, km: this.avaliar(this.respostas.get(id)).km }));
      const menor = Math.min(...dist.map((e) => e.km));
      maisPerto = dist.filter((e) => e.km === menor).map((e) => e.id);
    }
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
      const { acertou, base, km } = this.avaliar(r);
      let pontos = 0;
      if (this.desempate) {
        pontos = 0;
      } else if (modo === 'aposta') {
        pontos = resultadoAposta(this.apostas.get(id) ?? 0, acertou, j.pontos);
      } else if (modo === 'berlinda') {
        pontos = acertou ? PONTOS.berlindaSorteado : 0;
      } else if (modo === 'ultimo') {
        pontos = acertou ? PONTOS.ultimoSobreviveu : 0;
      } else if (q.tipo === 'vf' || q.tipo === 'antesdepois') {
        j.sequenciaVF = acertou ? j.sequenciaVF + 1 : 0;
        pontos = acertou ? pontosVF(j.sequenciaVF) : 0;
      } else if (q.tipo === 'local') {
        pontos = base + (maisPerto.includes(id) && base > 0 ? PONTOS.localMaisPerto : 0);
        j.sequencia = acertou ? j.sequencia + 1 : 0;
        if (acertou) pontos += bonusSequencia(j.sequencia);
      } else if (q.tipo === 'estimativa') {
        pontos = base + (maisPerto.includes(id) ? PONTOS.estimativaMaisPerto : 0);
        j.sequencia = acertou ? j.sequencia + 1 : 0;
        if (acertou) pontos += bonusSequencia(j.sequencia);
      } else {
        j.sequencia = acertou ? j.sequencia + 1 : 0;
        pontos = acertou ? base + bonusSequencia(j.sequencia) : 0;
      }
      if (this.rodada?.dobro && !this.desempate) pontos *= 2;
      j.pontos += pontos;
      porJogador[id] = {
        respondeu: Boolean(r),
        valor: r ? r.valor : null,
        ms: r ? r.ms : null,
        pistaIdx: r ? r.pistaIdx : null,
        comDica: r?.comDica ?? false,
        km: km ?? null,
        acertou,
        pontos,
        maisPerto: maisPerto.includes(id),
        sequencia: q.tipo === 'vf' || q.tipo === 'antesdepois' ? j.sequenciaVF : j.sequencia,
        aposta: modo === 'aposta' ? (this.apostas.get(id) ?? 0) : null,
      };
    }

    // Último de Pé: quem errou sai (se todos erraram, ninguém sai); o último leva o bônus
    let ultimo = null;
    if (modo === 'ultimo' && this.vivos && !this.desempate) {
      const todosErraram = !ids.some((id) => porJogador[id].acertou);
      const eliminados = todosErraram ? [] : ids.filter((id) => !porJogador[id].acertou);
      this.vivos = this.vivos.filter((id) => !eliminados.includes(id));
      const vivos = this.participantes();
      const fim = (this.inicioUltimo >= 2 && vivos.length <= 1) || this.perguntaIdx >= this.rodada.perguntas.length - 1;
      const campeoes = fim ? vivos : [];
      const bonus = PONTOS.ultimoBonus * (this.rodada?.dobro ? 2 : 1);
      for (const id of campeoes) {
        this.jogadores.get(id).pontos += bonus;
        porJogador[id].pontos += bonus;
        porJogador[id].bonus = bonus;
      }
      ultimo = { eliminados, vivos, todosErraram, fim, campeoes };
    }

    // Ladrão de Pontos: quem acertou mais rápido rouba de alguém que tem pontos
    let roubo = null;
    if (modo === 'ladrao' && !this.desempate) {
      const ladrao = ids.filter((id) => porJogador[id].acertou).sort((a, b) => porJogador[a].ms - porJogador[b].ms)[0];
      if (ladrao) {
        let alvos = this.ativos().filter((id) => id !== ladrao && this.jogadores.get(id).pontos > 0);
        // ninguém é roubado duas vezes seguidas (se houver outra opção)
        if (alvos.length > 1) alvos = alvos.filter((id) => id !== this.ultimaVitima);
        if (alvos.length) roubo = { ladrao, alvos, vitima: null, valor: 0, feito: false };
      }
    }

    // Berlinda: quem apostou no que aconteceu com o sorteado ganha
    let berlinda = null;
    if (modo === 'berlinda' && this.sorteado) {
      const acertouSorteado = porJogador[this.sorteado]?.acertou ?? false;
      berlinda = { sorteado: this.sorteado, acertou: acertouSorteado, fe: [], duvida: [] };
      for (const id of this.apostadores()) {
        const j = this.jogadores.get(id);
        const palpite = this.apostas.has(id) ? this.apostas.get(id) : null;
        if (palpite === true) berlinda.fe.push(id);
        if (palpite === false) berlinda.duvida.push(id);
        const ganhou = palpite === acertouSorteado;
        let pontos = ganhou ? PONTOS.berlindaAposta : 0;
        if (this.rodada?.dobro) pontos *= 2;
        j.pontos += pontos;
        porJogador[id] = {
          respondeu: palpite != null, valor: palpite, apostador: true, acertou: ganhou, pontos, sequencia: j.sequencia,
        };
      }
    }

    let distribuicao = null;
    if (ESCOLHA.has(q.tipo) || q.tipo === 'vf' || q.tipo === 'antesdepois') {
      distribuicao = q.tipo === 'vf' ? { true: 0, false: 0 } : q.tipo === 'antesdepois' ? [0, 0] : [0, 0, 0, 0];
      for (const r of this.respostas.values()) distribuicao[r.valor] += 1;
    }
    this.resultado = { porJogador, distribuicao, maisPerto, berlinda, ultimo, roubo };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'revelando';
    this.mudou();
    return true;
  }

  /** Pensou Igual: junta as respostas iguais; vale mais quanto mais gente escreveu o mesmo. */
  fecharPensou(ids) {
    const q = this.pergunta;
    const respostas = ids.filter((id) => this.respostas.has(id)).map((id) => ({ id, texto: this.respostas.get(id).valor }));
    const grupos = agruparRespostas(respostas, q.grupos ?? []);
    const porJogador = {};
    for (const id of ids) {
      const j = this.jogadores.get(id);
      const r = this.respostas.get(id);
      const g = grupos.find((x) => x.ids.includes(id));
      const iguais = g ? g.ids.length - 1 : 0;
      let pontos = r ? pontosPensou(iguais, ids.length - 1, g?.conhecido) : 0;
      if (this.rodada?.dobro) pontos *= 2;
      j.pontos += pontos;
      porJogador[id] = {
        respondeu: Boolean(r), valor: r ? r.valor : null, ms: r ? r.ms : null,
        grupo: g?.rotulo ?? null, iguais, acertou: pontos > 0, pontos, sequencia: j.sequencia,
      };
    }
    this.resultado = { porJogador, grupos, distribuicao: null, maisPerto: [], berlinda: null };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'revelando';
    this.mudou();
    return true;
  }

  /** Fuja da Maioria: só quem ficou na opção menos escolhida pontua. */
  fecharFuja(ids) {
    const q = this.pergunta;
    const contagem = q.opcoes.map(() => 0);
    for (const id of ids) if (this.respostas.has(id)) contagem[this.respostas.get(id).valor] += 1;
    const { vencedoras, valor } = resultadoFuja(contagem);
    const porJogador = {};
    for (const id of ids) {
      const j = this.jogadores.get(id);
      const r = this.respostas.get(id);
      const ganhou = Boolean(r) && vencedoras.includes(r.valor);
      const pontos = ganhou ? valor * (this.rodada?.dobro ? 2 : 1) : 0;
      j.pontos += pontos;
      porJogador[id] = {
        respondeu: Boolean(r), valor: r ? r.valor : null, ms: r ? r.ms : null, acertou: ganhou, pontos, sequencia: j.sequencia,
      };
    }
    this.resultado = {
      porJogador, distribuicao: contagem, maisPerto: [], berlinda: null,
      fuja: { vencedoras, sozinho: valor === PONTOS.fujaSozinho, empate: !vencedoras.length && contagem.some((c) => c > 0) },
    };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'revelando';
    this.mudou();
    return true;
  }

  /** Quem é Mais Provável?: quem votou no mais votado pontua; o votado não perde nada. */
  fecharProvavel(ids) {
    const votos = {};
    for (const id of this.candidatos ?? []) votos[id] = 0;
    for (const id of ids) {
      const r = this.respostas.get(id);
      if (r) votos[r.valor] = (votos[r.valor] ?? 0) + 1;
    }
    const topo = maisVotados(votos);
    const porJogador = {};
    for (const id of ids) {
      const j = this.jogadores.get(id);
      const r = this.respostas.get(id);
      const ganhou = Boolean(r) && topo.includes(r.valor);
      const pontos = ganhou ? PONTOS.provavelMaioria * (this.rodada?.dobro ? 2 : 1) : 0;
      j.pontos += pontos;
      porJogador[id] = {
        respondeu: Boolean(r), valor: r ? r.valor : null, ms: r ? r.ms : null, acertou: ganhou, pontos, sequencia: j.sequencia,
      };
    }
    const placar = Object.entries(votos).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
      .map(([id, n]) => ({ id, n, eleitores: ids.filter((x) => this.respostas.get(x)?.valor === id) }));
    this.resultado = {
      porJogador, distribuicao: null, maisPerto: [], berlinda: null,
      provavel: { votos: placar, maisVotados: topo },
    };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'revelando';
    this.mudou();
    return true;
  }

  /** Três Pistas: só quem acertou pontua, e vale pela pista em que acertou. */
  fecharDuelo() {
    const d = this.duelo;
    const certa = d.tentativas.find((t) => t.acertou) ?? null;
    const porJogador = {};
    for (const id of d.ids) {
      const j = this.jogadores.get(id);
      const minhas = d.tentativas.filter((t) => t.id === id);
      const ultima = minhas.filter((t) => t.valor != null).pop();
      const acertou = certa?.id === id;
      let pontos = acertou ? pontosPistas(certa.pista) : 0;
      if (this.rodada?.dobro) pontos *= 2;
      j.pontos += pontos;
      porJogador[id] = {
        respondeu: Boolean(ultima),
        valor: acertou ? certa.valor : (ultima?.valor ?? null),
        pistaIdx: acertou ? certa.pista : null,
        acertou,
        pontos,
        sequencia: j.sequencia,
        tentativas: minhas.map((t) => t.valor),
      };
    }
    this.resultado = {
      porJogador, distribuicao: null, maisPerto: [], berlinda: null,
      duelo: { ids: d.ids.slice(), tentativas: d.tentativas.map((t) => ({ ...t })), vencedor: certa?.id ?? null, pista: certa?.pista ?? null },
    };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'revelando';
    this.mudou();
    return true;
  }

  get ultimaDaRodada() {
    if (this.modo === 'ultimo' && this.resultado?.ultimo?.fim) return true;
    return this.perguntaIdx >= (this.rodada?.perguntas.length ?? 0) - 1;
  }

  /** A TV chama quando a fala/animação da fase atual terminou. */
  avancar() {
    switch (this.fase) {
      case 'aberturaRodada':
        this.perguntaIdx = 0;
        if (this.rodada.tipo === 'ultimo') {
          this.vivos = this.ativos().filter((id) => this.jogadores.get(id).conectado);
          this.inicioUltimo = this.vivos.length;
        }
        this.carregar(this.rodada.perguntas[0]);
        break;
      // o placar ao vivo fica na tela: o ranking inteiro só aparece no fim da rodada
      case 'revelando':
        // Ladrão de Pontos: antes da próxima pergunta, o roubo
        if (this.resultado?.roubo && !this.resultado.roubo.feito) {
          this.fase = 'roubando';
          this.prazo = null;
          break;
        }
        this.seguir();
        break;
      case 'roubando':
        if (!this.resultado?.roubo?.feito) return false;
        this.seguir();
        break;
      case 'ranking':
        this.perguntaIdx += 1;
        this.carregar(this.rodada.perguntas[this.perguntaIdx]);
        break;
      case 'fimRodada':
        if (this.rodadaIdx < this.rodadas.length - 1) {
          this.rodadaIdx += 1;
          this.perguntaIdx = -1;
          this.sorteado = null;
          this.filaBerlinda = [];
          this.duelo = null;
          this.ordemDuelo = [];
          this.bomba = null;
          this.ordemBomba = [];
          this.campainha = null;
          this.vivos = null;
          this.ultimaVitima = null;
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

  /** Depois da resposta: próxima pergunta, fim da rodada ou (no desempate) o pódio. */
  seguir() {
    if (this.desempate) this.fase = 'podio';
    else if (this.ultimaDaRodada) this.fase = 'fimRodada';
    else { this.perguntaIdx += 1; this.carregar(this.rodada.perguntas[this.perguntaIdx]); }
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
      this.sorteado = null;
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
    if (this.fase === 'apostando') return { ok: this.fecharApostas() };
    if (this.fase === 'roubando' && !this.resultado?.roubo?.feito) return { ok: this.roubarSozinho() };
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
    if (this.bomba?.estouraEm != null) {
      this.bomba.estouraEm += delta;
      this.bomba.inicio += delta;
      if (this.bomba.desde != null) this.bomba.desde += delta;
    }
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
      apostas: new Map(), sorteado: null, filaBerlinda: [], ultimoSorteado: null, duracao: null,
      duelo: null, ordemDuelo: [], bomba: null, ordemBomba: [], vezBomba: 0,
      campainha: null, vivos: null, inicioUltimo: 0, ultimaVitima: null,
    });
    this.mudou();
    return { ok: true };
  }
}
