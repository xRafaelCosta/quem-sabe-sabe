// Motor da partida. Roda na TV (dona do estado); os celulares só mandam ações.
// Puro: não usa relógio nem DOM — quem chama passa `agora` (ms). A TV decide o ritmo
// (voz, animações) e chama avancar/abrirRespostas; tique() fecha por tempo.
//
// Fases: lobby → aberturaRodada → (apostando →) lendo → respondendo → revelando → (ranking →) ...
//        → fimRodada → (relampago →) aberturaRodada ... → (desempate: lendo/respondendo/revelando) → podio
// "apostando" só existe na Aposta (cada um escolhe quanto arrisca) e na Berlinda (os outros
// apostam se o sorteado vai acertar).
// Três Pistas é um duelo: dois jogadores por pergunta, uma pista e uma chance por vez.
// Errou (ou o tempo acabou), a próxima pista vai para o outro: 1ª pista A, 2ª B, 3ª A.
// Antes de cada duelo ("pistasVotando"; no Vem pro X1, "x1Votando"), quem está de fora vota em quem vai ganhar.
// Balão-Bomba: cada "pergunta" da rodada é um balão com uma fila de perguntas de número.
// Quem está com o balão chuta até acertar o valor exato (o jogo diz "mais" ou "menos");
// acertou, o balão passa para o próximo com outra pergunta. O pavio é sorteado e secreto:
// quando acaba, o balão estoura e quem está com ele perde pontos.
// Mão na Campainha: múltipla escolha em que só quem aperta primeiro responde. Depois dele
// ninguém mais aperta: acertou leva os pontos, errou (ou demorou) perde, e a pergunta acaba.
// Vem pro X1: do líder ao último (placar do começo da rodada), quem ainda não duelou chama
// alguém que também não duelou ("desafiando"). A dupla joga melhor de 3: em cada pergunta,
// o primeiro acerto marca o ponto e encerra. Quem fizer 2 leva o bônus. Número ímpar: quem
// sobrar não fica de fora; ele escolhe qual dos perdedores quer enfrentar (repescagem).
// Último de Pé: quem erra sai da rodada; se todos erram, ninguém sai. O último leva o bônus.
// Ladrão de Pontos: depois da resposta ("roubando"), quem acertou mais rápido rouba de alguém.
// Emojinário: todos digitam o que os emojis querem dizer (3 chances); a dica aparece no meio.
// Fuja da Maioria: opinião sem resposta certa; ganha quem fica na opção menos escolhida.
// Complete o Ditado: múltipla escolha com o fim do ditado.
// Quem é Mais Provável?: cada um vota em alguém da sala; ganha quem votou no mais votado.
// Lorota: duas etapas na mesma pergunta. Todos inventam uma definição para a palavra rara;
// depois votam em qual é a verdadeira (misturada com as inventadas). Acertou ganha; quem
// enganou ganha por voto recebido. Com pouca gente entram as "lorotas da casa" do banco.
// Jogo do Impostor: todos recebem a mesma palavra secreta no celular, menos um impostor (sorteado,
// só ele sabe) que recebe apenas o tema. Duas voltas de uma palavra cada (a TV mostra todas), depois
// todos votam em quem é o impostor. Pegou, perdeu; escapou, 1000; quem votou nele, 500.
// Cassino: pote com duas rodadas de apostas antes da pergunta (cassinoMinima/Ir: só o tema; cassinoAposta/Paga:
// a pergunta sem alternativas); quem ficou responde (lendo/respondendo/revelando) e quem acerta divide o pote.
// Time contra Time: dois times sorteados (timesSorteio) respondem múltipla escolha, cada um pelos
// próprios pontos. No fim (timesResultado), o time de maior aproveitamento leva o bônus para todos os seus.
// Onde Fica?: cada um toca no mapa; pontos pela distância (o mais perto leva bônus).
// Jogo da Memória: a imagem aparece alguns segundos, some, e só então vem a pergunta (múltipla escolha).
// Quem cai (ou some com o celular escondido) deixa de ser esperado em GRACA_MS e sai da partida em
// SAIR_MS (`retirar`); quem dirige também pode tirar alguém (`tirar`). Quem saiu continua em `jogadores`
// (os pontos ficam guardados), mas não conta em nada: `ativos`, `ranking` e os sorteios pulam.
// Modo Equipes (config.equipes): a partida inteira em duas equipes. Antes da primeira rodada vêm o sorteio
// (equipesSorteio), o nome que o líder sorteado escreve (equipesNome) e o confronto (equipesProntas). Todo
// ponto passa por `somar`/`saldo`, que no modo Equipes usam o total da equipe. Ninguém joga contra a própria
// equipe: no X1, nas Três Pistas, no Duelo Surpresa, no Ladrão, no Code BOOM e na Berlinda o alvo é a rival.
// Rabisco: um por vez desenha a palavra secreta no celular; os outros chutam até acertar.
// Quem acerta mais cedo ganha mais, e quem desenhou ganha por cada um que acertou.
import { IDS_PERSONAGENS, lerCriado } from './personagens.js';
import {
  configDoPacote, normalizarConfig, tempoRespostaMs, tempoApostaMs, pavioMs, segundosMs, ajustarAoGrupo,
  TEMPO_CAMPAINHA, TEMPO_VEZ_CAMPAINHA, TEMPO_ROUBO, TEMPO_VOTO_DUELO, FASES_VOTO_DUELO, TEMPO_RELAMPAGO, PASSO_SUMINDO, TEMPO_CORINGA, TEMPO_CODIGO_BOOM, TEMPO_CHUTE_BOOM, DICA_EMOJI, CHANCES_EMOJI,
  TEMPO_VOTO_LOROTA, DICA_RABISCO, FATORES_TEMPO, TEMPO_IMAGEM,
} from './config.js';
import { assuntosDe, montarRodadas, perguntaDesempate, prepararPergunta, sortearPorAssunto, MAX_PERGUNTAS_X1, MAX_SEM_PONTO_X1 } from './selecao.js';
import { confereTexto, confereFrase, lerNumero, ordemCerta, agruparRespostas } from './respostas.js';
import {
  PONTOS, pontosVelocidade, bonusSequencia, pontosPistas, pontosVF, pontosEstimativa, erroRelativo,
  opcoesAposta, resultadoAposta, pontosPensou, perdaEstouro, perdaLimitada,
  pontosEmoji, resultadoFuja, maisVotados, pontosRabisco,
} from './pontuacao.js';
import { embaralhar, sortear } from './aleatorio.js';
import { LIMITES, TEMAS, temaDaPergunta } from './conteudo.js';
import { distanciaKm, pontosLocal, dentroDoMapa } from './mapa.js';
import { aplicarAcao } from '../comum/rabisco.js';
import { codigoValido, coresDoChute, codigoAleatorio } from './codeboom.js';
import {
  GENIUS_VOLTAS_PADRAO, tamanhoDaVolta, passoDaVolta, mostrarMsGenius, repetirMsGenius, corGeniusAleatoria,
  avaliarVoltaGenius, fimDoGenius, toquesGeniusValidos,
} from './genius.js';
import {
  TEMPO_PALAVRA_IMPOSTOR, TEMPO_VOTO_IMPOSTOR, validarPalavraImpostor, apurarImpostor,
} from './impostor.js';
import {
  QE_MIN_JOGADORES, QE_MAX_RESPOSTAS, TEMPO_ESCREVER_QE, TEMPO_VOTO_QE, validarRespostaQE, apurarRespostaQE,
} from './quemescreveu.js';
import {
  VALORES_CASSINO, FASES_CASSINO, CASSINO_MIN_JOGADORES, quemAbreCassino, mesaDasApostas, pontosDaMao, dividirPote,
} from './cassino.js';
import { PRESENTE_MIN_JOGADORES, TEMPO_PRESENTE, CHANCE_BOMBA_PRESENTE, FICAR } from './presente.js';
import { TIMES_MIN_JOGADORES, dividirTimes, mesmaDivisao, timesVencedores } from './times.js';
import {
  EQUIPES_MIN_JOGADORES, TEMPO_NOME_EQUIPE, faltamParaEquipes, limparNomeEquipe, mesmoNomeEquipe, nomeDaEquipe, ladoNasEquipes, intercalar, equipeNaFrente,
} from './equipes.js';
import { criarRelampago, validarResultado, resolverRelampago, temFaseMostrar, GRACA_MS, INFO_RELAMPAGO } from './relampago.js';

export const MAX_JOGADORES = 16;
export const TAMANHO_NOME = 14;
// quem cai e não volta neste tempo sai da partida sozinho (se voltar, continua com os pontos)
export const SAIR_MS = 30000;
// a TV voltou depois de recarregar: do primeiro celular que volta, quanto o jogo espera pelos outros
export const ESPERA_VOLTA_MS = 20000;
// e o relógio da pergunta volta com pelo menos isto: ninguém perde a vez porque a TV reiniciou
export const FOLGA_VOLTA_MS = 8000;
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
    this.x1 = null;
    this.boom = null;
    this.genius = null;
    this.impostor = null;
    this.qe = null;
    this.cassino = null;
    this.ordemCassino = [];
    this.times = null;
    // modo Equipes: quem é de cada lado, os totais, os nomes e os líderes (null: partida individual)
    this.equipes = null;
    this.grego = null;
    this.mini = null;
    this.coringa = null;
    this.imagem = null;
    // mini-game relâmpago entre as rodadas: o que está no ar e depois de qual rodada o último saiu
    this.relampago = null;
    this.relampagoFeito = -1;
    // o desenho muda muitas vezes por segundo: conta à parte para não reenviar tudo a todos
    this.versaoDesenho = 0;
    this.versao = 0;
    this.avisosSala = []; // quem saiu ou voltou: a TV mostra e esvazia
    this.volta = null; // a TV recarregou no meio do jogo e está esperando os celulares: {esperando, pausada, desde, continuaEm}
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

  /** Pontos que alguém ganhou na pergunta que está sendo revelada (quem votou no duelo também entra). */
  ganhoNaPergunta(id) {
    const r = this.resultado;
    return (r?.porJogador?.[id]?.pontos ?? 0) + ((r?.x1 ?? r?.duelo)?.palpites?.[id]?.pontos ?? 0);
  }

  /** Quem joga a pergunta atual (na Berlinda, só o sorteado; nas Três Pistas, os dois do duelo). */
  participantes() {
    if (this.desempate) return this.desempate.ids.slice();
    if (this.duelo) return this.duelo.ids.slice();
    if (this.x1?.duelo) return this.x1.duelo.ids.slice();
    if (this.boom) return this.fase === 'chutandoBoom' ? this.chutadoresBoom() : this.boom.ids.slice();
    if (this.genius) return this.fase === 'geniusJogando' ? this.genius.vivos.slice() : this.genius.ids.slice();
    if (this.impostor) return this.impostor.ids.slice();
    if (this.qe) return this.qe.ids.slice();
    if (this.cassino && this.modo === 'cassino') return this.participantesCassino();
    if (this.times && this.modo === 'times') return this.times.ids.flat().filter((id) => this.jogadores.get(id)?.ativo);
    if (this.bomba) return this.bomba.dono ? [this.bomba.dono] : [];
    if (this.mini?.tipo === 'dueloSurpresa') return this.mini.ids.filter((id) => this.jogadores.get(id)?.ativo);
    if (this.sorteado) return [this.sorteado];
    if (this.rabisco && this.equipes) return this.turmaDoRabisco();
    if (this.modo === 'ultimo' && this.vivos) return this.vivos.filter((id) => this.jogadores.get(id)?.ativo);
    return this.ativos();
  }

  /** Três Pistas: de quem é a vez de responder (a pista atual é dele). */
  get daVez() {
    const d = this.duelo;
    return d ? d.ids[d.vez % d.ids.length] : null;
  }

  /** Quem aposta antes da pergunta: na Aposta todos; na Berlinda todos menos o sorteado (em equipes, só a rival). */
  apostadores() {
    if (this.modo === 'aposta') return this.ativos();
    if (this.modo === 'berlinda' && this.sorteado) return this.contra(this.sorteado, this.ativos());
    return [];
  }

  // ------------------------------------------------------------ modo Equipes: quem está com quem

  /** A equipe de alguém: 0, 1 ou null (partida individual, ou chegou no meio e ainda espera). */
  ladoDe(id) { return ladoNasEquipes(this.equipes, id); }

  /** Quem é da equipe e não saiu da partida. */
  membros(lado) {
    return (this.equipes?.ids[lado] ?? []).filter((id) => this.jogadores.has(id) && !this.jogadores.get(id).saiu);
  }

  /** De uma lista, quem pode jogar contra `id`: todos os outros ou, em equipes, só a equipe rival. */
  contra(id, lista) {
    return lista.filter((x) => x !== id && (!this.equipes || this.ladoDe(x) !== this.ladoDe(id)));
  }

  /** De uma lista, quem é da equipe de `id` (sem contar a própria pessoa). */
  aliados(id, lista) {
    return lista.filter((x) => x !== id && this.ladoDe(x) === this.ladoDe(id));
  }

  personagensLivres(excetoId = null) {
    const ocupados = new Set([...this.jogadores.values()]
      .filter((j) => j.id !== excetoId && j.personagem && !j.saiu).map((j) => j.personagem));
    return IDS_PERSONAGENS.filter((p) => !ocupados.has(p));
  }

  /** Entra ou reconecta (mesmo id guardado no celular). */
  entrar(id, nome) {
    const existente = this.jogadores.get(id);
    const naPartida = () => [...this.jogadores.values()].filter((j) => !j.saiu).length;
    if (existente) {
      if (existente.saiu && naPartida() >= MAX_JOGADORES) return { ok: false, erro: 'sala-cheia' };
      existente.conectado = true;
      existente.caiuEm = null;
      // no pódio o resultado já está na tela: quem tinha saído só volta a contar na próxima partida
      if (existente.saiu && this.fase !== 'podio') this.trazerDeVolta(existente);
      const n = limparNome(nome);
      if (n && this.fase === 'lobby') existente.nome = this.nomeUnico(n, id);
      this.mudou();
      return { ok: true, reconectou: true };
    }
    if (naPartida() >= MAX_JOGADORES && this.fase === 'lobby') this.removerDesconectados();
    if (naPartida() >= MAX_JOGADORES) return { ok: false, erro: 'sala-cheia' };
    const n = limparNome(nome) || `Jogador ${this.jogadores.size + 1}`;
    this.jogadores.set(id, {
      id,
      nome: this.nomeUnico(n, id),
      personagem: null,
      pontos: 0,
      sequencia: 0,
      sequenciaVF: 0,
      conectado: true,
      caiuEm: null,
      saiu: null, // fora da partida: 'caiu' (não voltou a tempo) ou 'lider' (quem dirige tirou)
      ativo: this.fase === 'lobby',
      posicaoAntes: null,
      pc: false,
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

  /** Quem cai fica na lista (esmaecido) por SAIR_MS e volta com o mesmo id; no início do jogo sai. */
  desconectar(id, agora = Date.now()) {
    const j = this.jogadores.get(id);
    if (!j) return;
    j.conectado = false;
    j.caiuEm = agora;
    this.mudou();
  }

  /** Voltou depois de ter saído: os pontos continuam lá; joga a partir da próxima pergunta. */
  trazerDeVolta(j) {
    j.saiu = null;
    if (this.fase === 'lobby') j.ativo = true;
    else j.voltou = true;
    // alguém pode ter pegado o personagem enquanto ele estava fora
    if (j.personagem && !lerCriado(j.personagem) && !this.personagensLivres(j.id).includes(j.personagem)) {
      j.personagem = this.personagensLivres(j.id)[0] ?? null;
    }
    this.avisosSala.push({ tipo: 'voltou', nome: j.nome, personagem: j.personagem });
  }

  /** Quem tinha saído e voltou entra de novo no jogo (a cada pergunta nova). */
  reativar() {
    for (const j of this.jogadores.values()) {
      if (j.voltou && j.conectado && (!this.equipes || this.ladoDe(j.id) != null)) Object.assign(j, { ativo: true, voltou: false });
    }
  }

  /**
   * Tira alguém da partida: some do placar, dos sorteios e das listas, e ninguém mais espera por ele.
   * O jogador continua guardado (com os pontos) para o caso de voltar.
   */
  retirar(id, motivo) {
    const j = this.jogadores.get(id);
    if (!j || j.saiu) return false;
    Object.assign(j, { saiu: motivo, conectado: false, caiuEm: null, ativo: false, voltou: false, sequencia: 0, sequenciaVF: 0, posicaoAntes: null });
    if (this.vivos) this.vivos = this.vivos.filter((x) => x !== id);
    // Code BOOM: não é mais alvo; se era o da vez, o jogo mostra os chutes e passa para o próximo
    const b = this.boom;
    if (b && !b.sobreviventes) {
      b.vivos = b.vivos.filter((x) => x !== id);
      b.fila = b.fila.filter((x) => x !== id);
      if (this.fase === 'chutandoBoom' && b.alvo === id) this.fecharChutes();
    }
    if (this.genius) this.genius.vivos = this.genius.vivos.filter((x) => x !== id);
    // Vem pro X1: ninguém pode chamar quem saiu; sem ninguém para chamar, vem o próximo desafio
    const x = this.x1;
    if (this.fase === 'desafiando' && x && !x.escolhido) {
      x.alvos = x.alvos.filter((a) => a !== id);
      if (x.desafiante === id || !x.alvos.length) this.proximoX1();
    }
    // Presente de Grego: era a vez dela de escolher; esse presente vai embora e vem o próximo
    if (this.quemEscolhePresente === id) this.novoPresente();
    this.avisosSala.push({ tipo: 'saiu', nome: j.nome, personagem: j.personagem });
    this.mudou();
    return true;
  }

  /** Quem dirige tira alguém da partida, pelo nome (não se repete). Vale até com o jogo pausado. */
  tirar(id, nome) {
    if (id !== this.diretor || this.fase === 'podio') return { ok: false, erro: 'nao-pode' };
    const j = [...this.jogadores.values()].find((x) => x.nome === nome);
    if (!j || j.id === id) return { ok: false, erro: 'invalido' };
    return this.retirar(j.id, 'lider') ? { ok: true, id: j.id } : { ok: false, erro: 'ja-saiu' };
  }

  /** Quem caiu há mais de SAIR_MS sai da partida (no pódio não: o resultado já está valendo). */
  tirarQuemCaiu(agora) {
    if (this.fase === 'podio') return;
    const fora = [...this.jogadores.values()].filter((j) => !j.conectado && !j.saiu);
    // todos caíram juntos: foi a internet da TV, não as pessoas. A conta só começa quando alguém voltar
    if (!this.diretor) { for (const j of fora) j.caiuEm = agora; return; }
    for (const j of fora) if (j.caiuEm != null && agora - j.caiuEm >= SAIR_MS) this.retirar(j.id, 'caiu');
  }

  removerDesconectados() {
    for (const id of [...this.ordem]) {
      if (!this.jogadores.get(id).conectado) {
        this.jogadores.delete(id);
        this.ordem = this.ordem.filter((x) => x !== id);
      }
    }
  }

  /** Quem joga pelo computador vê a tela da TV espelhada; todos os outros veem o jogo no celular. */
  marcarPc(id, pc) {
    const j = this.jogadores.get(id);
    if (!j || j.pc === Boolean(pc)) return;
    j.pc = Boolean(pc);
    this.mudou();
  }

  escolherPersonagem(id, personagemId) {
    const j = this.jogadores.get(id);
    if (!j) return { ok: false, erro: 'jogador' };
    // o que o jogador montou no celular é só dele: não disputa vaga com os prontos
    const criado = lerCriado(personagemId);
    if (!criado && !this.personagensLivres(id).includes(personagemId)) return { ok: false, erro: 'ocupado' };
    j.personagem = criado?.id ?? personagemId;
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
      .filter((j) => !j.saiu && (j.ativo || j.pontos > 0))
      .sort((a, b) => (b.pontos - a.pontos)
        || (pos(a.id) - pos(b.id))
        || (this.ordem.indexOf(a.id) - this.ordem.indexOf(b.id)));
  }

  /** Como estava o placar antes dos próximos pontos (a TV e o celular mostram quem subiu). */
  guardarPosicoes() {
    const rank = this.ranking().map((j) => j.id);
    for (const j of this.jogadores.values()) {
      const i = rank.indexOf(j.id);
      j.posicaoAntes = i === -1 ? null : i;
    }
    if (this.equipes) this.equipes.antes = this.equipes.pontos.slice();
  }

  // ------------------------------------------------------------ pontos
  // Todo ponto da partida passa por aqui: no modo Equipes ele vai para o total da equipe, não para a pessoa.

  /** Soma (ou tira) pontos de alguém: do placar dele ou da equipe dele, que nunca fica abaixo de zero. */
  somar(id, pontos) {
    if (!this.equipes) { this.jogadores.get(id).pontos += pontos; return; }
    const mudou = this.somarNaEquipe(this.ladoDe(id), pontos);
    if (mudou) this.equipes.deCada[id] = (this.equipes.deCada[id] ?? 0) + mudou;
  }

  /** Muda o total de uma equipe e devolve quanto ele mudou de verdade (o total nunca fica abaixo de zero). */
  somarNaEquipe(lado, pontos) {
    if (lado == null) return 0;
    const E = this.equipes;
    const antes = E.pontos[lado];
    E.pontos[lado] = Math.max(0, antes + pontos);
    return E.pontos[lado] - antes;
  }

  /**
   * Quanto cada um somou (ou tirou) do total da equipe, do maior para o menor. Com o que a rival roubou,
   * dá o total certinho. Quem saiu da partida só aparece se deixou pontos.
   */
  pontosDeCada(lado) {
    const { ids, deCada = {} } = this.equipes;
    return ids[lado].filter((id) => this.jogadores.has(id) && (!this.jogadores.get(id).saiu || deCada[id]))
      .map((id) => ({ id, pontos: deCada[id] ?? 0 }))
      .sort((a, b) => b.pontos - a.pontos);
  }

  /** Quanto alguém tem a perder: os pontos dele ou, no modo Equipes, os da equipe. */
  saldo(id) {
    if (!this.equipes) return this.jogadores.get(id)?.pontos ?? 0;
    const lado = this.ladoDe(id);
    return lado == null ? 0 : this.equipes.pontos[lado];
  }

  /**
   * Em que ordem somar os pontos de uma pergunta em que uns ganham e outros perdem. No modo Equipes os
   * ganhos entram antes: assim o que um colega perde não depende de quem está primeiro na lista.
   */
  ordemDosPontos(ids, ganhou) {
    return this.equipes ? [...ids.filter(ganhou), ...ids.filter((id) => !ganhou(id))] : ids;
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
    if (this.config.equipes && faltamParaEquipes(conectados.length)) { this.mudou(); return { ok: false, erro: 'equipes' }; }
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
    for (const j of this.jogadores.values()) j.escudo = false;
    this.castigoCampainha = [];
    this.equipes = this.config.equipes ? this.criarEquipes(conectados) : null;
    this.ativarTodos();
    this.fase = this.equipes ? 'equipesSorteio' : 'aberturaRodada';
    this.mudou();
    return { ok: true };
  }

  ativarTodos() {
    if (this.equipes) this.encaixarNasEquipes();
    for (const j of this.jogadores.values()) {
      if (j.conectado) Object.assign(j, { ativo: !this.equipes || this.ladoDe(j.id) != null, voltou: false });
      j.sequenciaVF = 0;
    }
  }

  // ------------------------------------------------------------ modo Equipes: sorteio e nomes

  criarEquipes(ids) {
    return {
      ids: dividirTimes(ids, this.rng), sorteio: 1, lideres: [null, null], nomes: [null, null], repetido: [false, false],
      pontos: [0, 0], antes: [0, 0],
      deCada: {}, roubados: [0, 0], // quanto cada pessoa somou para a equipe, e quanto a rival levou no Ladrão de Pontos
    };
  }

  /** Quem dirige pode sortear de novo antes dos nomes. A divisão nova é sempre outra. */
  sortearEquipes(id) {
    const E = this.equipes;
    if (id !== this.diretor || this.fase !== 'equipesSorteio' || this.pausa) return { ok: false, erro: 'nao-pode' };
    const ids = E.ids.flat().filter((x) => !this.jogadores.get(x)?.saiu);
    if (ids.length < EQUIPES_MIN_JOGADORES) return { ok: false, erro: 'falta-gente' };
    let novo = dividirTimes(ids, this.rng);
    for (let k = 0; k < 20 && mesmaDivisao(novo, E.ids); k += 1) novo = dividirTimes(ids, this.rng);
    E.ids = novo;
    E.sorteio += 1;
    this.mudou();
    return { ok: true };
  }

  /** Sorteia o líder de uma equipe (ele só escreve o nome). Prefere quem está na sala. */
  sortearLider(lado) {
    const E = this.equipes;
    const outros = this.membros(lado).filter((id) => this.jogadores.get(id).conectado && id !== E.lideres[lado]);
    E.lideres[lado] = outros.length ? sortear(outros, this.rng) : E.lideres[lado];
  }

  /** Depois do sorteio: um líder por equipe escreve o nome dela. */
  pedirNomes() {
    for (const lado of [0, 1]) this.sortearLider(lado);
    this.prazo = null;
    this.duracao = null;
    this.fase = 'equipesNome';
  }

  /** A TV abre o relógio dos nomes (depois da fala do Zé). */
  abrirNomes(agora) {
    if (this.fase !== 'equipesNome' || this.prazo != null) return false;
    this.duracao = segundosMs(TEMPO_NOME_EQUIPE, this.config.tempo);
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  /** O líder escreveu o nome da equipe (vale o primeiro; igual ao da rival não vale). */
  nomearEquipe(id, texto) {
    const E = this.equipes;
    if (this.fase !== 'equipesNome' || this.pausa || !E) return { ok: false, erro: 'fora-de-hora' };
    const lado = E.lideres.indexOf(id);
    if (lado === -1) return { ok: false, erro: 'nao-e-lider' };
    if (E.nomes[lado]) return { ok: false, erro: 'ja-escreveu' };
    const nome = limparNomeEquipe(texto);
    if (!nome) return { ok: false, erro: 'invalido' };
    if (mesmoNomeEquipe(nome, nomeDaEquipe(E, 1 - lado))) {
      E.repetido[lado] = true;
      this.mudou();
      return { ok: false, erro: 'repetido' };
    }
    E.nomes[lado] = nome;
    E.repetido[lado] = false;
    this.mudou();
    const fechou = E.nomes.every(Boolean);
    if (fechou) this.fecharNomes();
    return { ok: true, fechou };
  }

  /** Os dois nomes chegaram (ou acabou o tempo: quem não escreveu fica com a cor da equipe). */
  fecharNomes() {
    if (this.fase !== 'equipesNome') return false;
    this.prazo = null;
    this.duracao = null;
    this.fase = 'equipesProntas';
    this.mudou();
    return true;
  }

  /** O líder caiu antes de escrever: outro da equipe assume. */
  trocarLiderQueCaiu(agora) {
    const E = this.equipes;
    let trocou = false;
    for (const lado of [0, 1]) {
      if (E.nomes[lado] || this.presente(E.lideres[lado], agora)) continue;
      const antes = E.lideres[lado];
      this.sortearLider(lado);
      if (E.lideres[lado] !== antes) { E.repetido[lado] = false; trocou = true; }
    }
    if (trocou) this.mudou();
    return trocou;
  }

  /**
   * Quem chegou no meio entra na equipe menor. Com as duas iguais ninguém entra sozinho (o modo é de número
   * par): espera chegar mais um, e aí entra um em cada equipe.
   */
  encaixarNasEquipes() {
    const E = this.equipes;
    const espera = this.esperandoEquipe();
    while (espera.length) {
      const [a, b] = [0, 1].map((lado) => this.membros(lado).length);
      if (a !== b) { E.ids[a < b ? 0 : 1].push(espera.shift()); continue; }
      if (espera.length < 2) break;
      const lado = this.rng() < 0.5 ? 0 : 1;
      E.ids[lado].push(espera.shift());
      E.ids[1 - lado].push(espera.shift());
    }
  }

  /** Quem está na sala e ainda não tem equipe. */
  esperandoEquipe() {
    if (!this.equipes) return [];
    return this.ordem.filter((id) => this.jogadores.get(id).conectado && !this.jogadores.get(id).saiu && this.ladoDe(id) == null);
  }

  /** As duas equipes do primeiro para o segundo lugar (o desempate decide pontos iguais). */
  rankingEquipes() {
    const { pontos } = this.equipes;
    const primeiro = this.desempate?.ordem?.[0];
    const doDesempate = primeiro == null ? null : this.ladoDe(primeiro);
    const frente = equipeNaFrente(pontos) ?? doDesempate ?? 0;
    return [frente, 1 - frente];
  }

  /** Acabou sem vencedor: pontos iguais e ninguém decidiu no desempate. */
  get equipesEmpatadas() {
    return Boolean(this.equipes) && equipeNaFrente(this.equipes.pontos) == null && !this.desempate?.ordem?.length;
  }

  // ------------------------------------------------------------ perguntas

  carregar(pergunta) {
    this.reativar();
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
    // Mão na Campainha: quem apertou e errou na pergunta anterior fica de castigo nesta
    this.campainha = this.modo === 'campainha' && pergunta.tipo === 'multipla'
      ? { vez: null, tentativas: [], castigo: this.desempate ? [] : (this.castigoCampainha ?? []).slice() } : null;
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
    this.coringa = null;
    this.mini = this.montarMini(pergunta);
    // Jogo da Memória: a pergunta só aparece (na TV e nos celulares) depois que a imagem some
    this.imagem = pergunta.cena ? { etapa: 'antes', resta: TEMPO_IMAGEM, repetida: Boolean(pergunta.imagemRepetida) } : null;
    if (this.modo === 'cassino') { this.abrirMesaCassino(); return; }
    // Três Pistas: quem está fora do duelo vota antes da 1ª pista
    if (this.duelo && this.iniciarVotosDuelo('pistasVotando')) return;
    const aposta = this.modo === 'aposta' || (this.modo === 'berlinda' && this.sorteado);
    this.fase = aposta && this.apostadores().length ? 'apostando' : 'lendo';
  }

  /** Rabisco: a ordem de quem desenha é sorteada no início da rodada; quem saiu é pulado. */
  montarRabisco() {
    const conectados = this.ativos().filter((id) => this.jogadores.get(id).conectado);
    if (this.perguntaIdx <= 0 || !this.ordemRabisco.length) {
      const ordem = embaralhar(conectados, this.rng);
      this.ordemRabisco = this.equipes ? intercalar(ordem, (id) => this.ladoDe(id)) : ordem;
    }
    const n = this.ordemRabisco.length;
    // em equipes só os aliados adivinham: quem está sozinho do seu lado não desenha
    const temQuemAdivinhe = (id) => !this.equipes || this.aliados(id, conectados).length > 0;
    let desenhista = null;
    for (let k = 0; k < n && !desenhista; k += 1) {
      const c = this.ordemRabisco[(Math.max(0, this.perguntaIdx) + k) % n];
      if (conectados.includes(c) && temQuemAdivinhe(c)) desenhista = c;
    }
    // geracao: sobe a cada desfazer/limpar, para a TV redesenhar do zero
    return { desenhista: desenhista ?? conectados[0] ?? null, tracos: [], geracao: 0, chutes: [], trocou: false, dica: false };
  }

  /** Rabisco em equipes: quem desenha e os aliados, que adivinham (a rival só assiste). */
  turmaDoRabisco() {
    const d = this.rabisco.desenhista;
    return this.ativos().filter((id) => id === d || this.ladoDe(id) === this.ladoDe(d));
  }

  /** Rabisco: o desenhista manda um pedaço de traço, desfaz ou limpa. */
  rabiscar(id, acao) {
    const R = this.rabisco;
    if (!R || id !== R.desenhista || this.fase !== 'respondendo' || this.pausa) return { ok: false, erro: 'fora-de-hora' };
    const novo = aplicarAcao(R.tracos, acao);
    const mudou = novo !== R.tracos;
    if (mudou) {
      R.tracos = novo;
      if (acao?.op !== 'traco') R.geracao += 1;
      this.versaoDesenho += 1;
    }
    return { ok: true, mudou };
  }

  /** Rabisco: o desenhista pode trocar a palavra uma vez (o desenho recomeça). */
  trocarPalavra(id) {
    const R = this.rabisco;
    if (!R || id !== R.desenhista || R.trocou || !['lendo', 'respondendo'].includes(this.fase) || this.pausa) return { ok: false, erro: 'fora-de-hora' };
    const categorias = new Set(this.config.categorias);
    const usadas = new Set([...this.usadas, ...this.historico]);
    const livres = this.banco.filter((q) => q.tipo === 'rabisco' && q.id !== this.pergunta.id && !usadas.has(q.id));
    const daqui = livres.filter((q) => categorias.has(temaDaPergunta(q)));
    const pool = daqui.length ? daqui : livres;
    if (!pool.length) return { ok: false, erro: 'sem-palavras' };
    const nova = sortearPorAssunto(pool, assuntosDe(this.banco, categorias), this.rng);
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
    if (this.equipes) return this.montarDueloEquipes(conectados, i);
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

  /** Três Pistas em equipes: um de cada lado, e quem começa reveza entre as duas. */
  montarDueloEquipes(conectados, i) {
    const lado = (id) => this.ladoDe(id);
    const ordem = intercalar(this.ordemDuelo, lado);
    const a = conectados.includes(ordem[i % ordem.length]) ? ordem[i % ordem.length]
      : conectados.find((id) => lado(id) === lado(ordem[i % ordem.length])) ?? conectados[0];
    const rivais = this.contra(a, ordem).filter((id) => conectados.includes(id));
    const b = rivais.length ? rivais[(Math.floor(i / 2) + Math.floor(i / ordem.length)) % rivais.length] : null;
    return { ids: [a, b].filter(Boolean), vez: 0, tentativas: [] };
  }

  /** Balão-Bomba: o balão novo começa com quem vem depois de quem ficou com o anterior (em equipes, reveza os lados). */
  montarBalao(balao) {
    if (this.perguntaIdx <= 0 || !this.ordemBomba.length) {
      const ordem = embaralhar(this.ativos().filter((id) => this.jogadores.get(id).conectado), this.rng);
      this.ordemBomba = this.equipes ? intercalar(ordem, (id) => this.ladoDe(id)) : ordem;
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
    return opcoesAposta();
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
    if (this.mini?.tipo === 'relampago') return TEMPO_RELAMPAGO * 1000;
    return tempoRespostaMs(q.imagem ? 'foto' : q.cena ? 'cena' : q.tipo, this.config.tempo);
  }

  abrirRespostas(agora) {
    if (this.fase !== 'lendo') return false;
    if (this.bomba) return this.acenderPavio(agora);
    if (this.imagem) this.imagem.etapa = 'depois';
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
    this.guardarPosicoes();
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
      this.somar(id, pontos);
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
    const risco = comPerda && dono ? perdaEstouro(this.saldo(dono.id), this.rodada?.dobro) : 0;
    const salvo = dono ? this.usarEscudo(dono.id, risco) : false;
    const perda = salvo ? 0 : risco;
    if (dono) this.somar(dono.id, -perda);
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
      r.escudo = salvo;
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
    // Alternativas Sumindo: a que já sumiu não vale; quantas sobravam define os pontos
    const sumidas = this.sumidas(agora);
    if (sumidas.includes(v)) return { ok: false, erro: 'sumiu' };
    const opcoes = this.pergunta.alternativas ? this.pergunta.alternativas.length - sumidas.length : null;
    this.respostas.set(id, { valor: v, ms: Math.max(0, agora - this.abertura), pistaIdx: this.pistaIdx, opcoes });
    this.mudou();
    // Quem acertar primeiro leva: o primeiro acerto encerra a pergunta para todos
    if ((this.pergunta.primeiroLeva || this.x1?.duelo) && !this.desempate && v === this.pergunta.correta) {
      this.fecharRespostas(agora);
      return { ok: true, fechou: true };
    }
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
      // em equipes, enganar um aliado não vale
      const enganou = minha >= 0 ? this.contra(id, eleitores[minha]).length : 0;
      const pontos = ((acertou ? PONTOS.lorotaAcerto : 0) + enganou * PONTOS.lorotaEngano) * dobro;
      j.sequencia = acertou ? j.sequencia + 1 : 0;
      this.somar(id, pontos);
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
      this.somar(id, pontos);
      const chutes = R.chutes.filter((c) => c.id === id);
      porJogador[id] = {
        respondeu: acertou || chutes.length > 0, valor: r?.valor ?? chutes.at(-1)?.texto ?? null, ms: r?.ms ?? null, acertou, pontos, sequencia: j.sequencia,
      };
    }
    const d = R.desenhista ? this.jogadores.get(R.desenhista) : null;
    if (d) {
      const pontos = acertaram * PONTOS.rabiscoDesenhista * dobro;
      this.somar(d.id, pontos);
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
    const acertou = confereFrase(v, [q.resposta, ...(q.aceitas ?? [])]);
    chutes.push(v);
    this.chutesEmoji.set(id, chutes);
    if (acertou || chutes.length >= CHANCES_EMOJI) {
      this.respostas.set(id, { valor: v, ms: Math.max(0, agora - this.abertura), acertou, comDica: this.dicaEmoji, chutes: chutes.length });
    }
    this.mudou();
    // Emoji Relâmpago: o primeiro acerto encerra a charada
    if (acertou && q.primeiroLeva && !this.desempate) {
      this.fecharRespostas(agora);
      return { ok: true, acertou, fechou: true };
    }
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

  /** Aperta a campainha. Só o primeiro conta: depois dele ninguém mais aperta. */
  apertar(id, agora) {
    const c = this.campainha;
    if (!c || this.fase !== 'respondendo' || this.pausa) return { ok: false, erro: 'fora-de-hora' };
    if (!this.participantes().includes(id)) return { ok: false, erro: 'nao-participa' };
    if (c.castigo.includes(id)) return { ok: false, erro: 'castigo' };
    if (c.vez || c.tentativas.length) return { ok: false, erro: 'ja-apertaram' };
    c.vez = id;
    this.duracao = segundosMs(TEMPO_VEZ_CAMPAINHA, this.config.tempo);
    this.prazo = agora + this.duracao;
    this.mudou();
    return { ok: true, vez: true };
  }

  /** Quem apertou responde uma vez só; certo ou errado, a pergunta acaba. */
  responderCampainha(id, valor, agora) {
    const c = this.campainha;
    if (id !== c.vez) return { ok: false, erro: 'nao-e-sua-vez' };
    const v = this.lerValor(valor);
    if (v === undefined) return { ok: false, erro: 'invalido' };
    const acertou = v === this.pergunta.correta;
    c.tentativas.push({ id, valor: v, acertou });
    c.vez = null;
    this.fecharRespostas(agora);
    return { ok: true, acertou, fechou: true };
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
      const risco = t && !t.acertou ? perdaLimitada(PONTOS.campainhaErro, this.saldo(id), dobro) : 0;
      const escudo = this.usarEscudo(id, risco);
      let pontos = 0;
      if (t?.acertou) pontos = PONTOS.campainhaAcerto * (dobro ? 2 : 1);
      else if (risco && !escudo) pontos = -risco;
      this.somar(id, pontos);
      porJogador[id] = {
        respondeu: t?.valor != null, valor: t?.valor ?? null, acertou: Boolean(t?.acertou), pontos, apertou: Boolean(t), sequencia: j.sequencia, escudo,
      };
    }
    // quem apertou e errou (ou deixou o tempo acabar) não aperta na próxima pergunta da campainha
    if (!this.desempate) this.castigoCampainha = c.tentativas.filter((t) => !t.acertou).map((t) => t.id);
    const distribuicao = [0, 0, 0, 0];
    for (const t of c.tentativas) if (t.valor != null) distribuicao[t.valor] += 1;
    this.resultado = {
      porJogador, distribuicao, maisPerto: [], berlinda: null,
      campainha: { tentativas: c.tentativas.map((t) => ({ ...t })), vencedor: certa?.id ?? null },
    };
    c.vez = null;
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
    if (this.fase !== 'roubando' || this.prazo != null || !r || r.feito || r.equipe != null) return false;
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

  /** Tira da vítima e dá ao ladrão. Em equipes a vítima é a equipe rival (e o escudo de qualquer um dela protege). */
  executarRoubo(vitima) {
    const r = this.resultado.roubo;
    const alvo = r.equipe == null ? vitima : this.membros(r.equipe).find((id) => this.jogadores.get(id).escudo) ?? this.equipes.ids[r.equipe][0];
    const risco = perdaLimitada(PONTOS.roubo, this.saldo(alvo), this.rodada?.dobro);
    const escudo = this.usarEscudo(alvo, risco);
    const valor = escudo ? 0 : risco;
    // em equipes a perda é do time inteiro: não entra na conta de ninguém
    if (r.equipe == null) this.somar(alvo, -valor);
    else this.equipes.roubados[r.equipe] -= this.somarNaEquipe(r.equipe, -valor);
    r.escudo = escudo;
    this.somar(r.ladrao, valor);
    if (escudo && r.equipe != null) r.escudoDe = alvo;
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
    if (r.equipe != null) { this.executarRoubo(null); return true; }
    const vitima = this.placarSecreto
      ? r.alvos[Math.floor(this.rng() * r.alvos.length)]
      : r.alvos.slice().sort((a, b) => this.jogadores.get(b).pontos - this.jogadores.get(a).pontos)[0];
    r.automatico = true;
    this.executarRoubo(vitima);
    return true;
  }

  // ------------------------------------------------------------ Vem pro X1

  /** Quem ainda pode duelar, na ordem do placar do começo da rodada. */
  livresX1() {
    const x = this.x1;
    if (!x) return [];
    return x.ordem.filter((id) => !x.usados.includes(id) && this.jogadores.get(id)?.ativo && this.jogadores.get(id)?.conectado);
  }

  /** Próximo desafio: o mais bem colocado que ainda não duelou escolhe; sem dupla, a rodada acaba. */
  proximoX1() {
    const x = this.x1;
    let livres = this.livresX1();
    // em equipes, quem desafia reveza entre os dois lados
    const daOutra = this.equipes ? livres.find((id) => this.ladoDe(id) === 1 - x.ladoAnterior) : null;
    if (daOutra) livres = [daOutra, ...livres.filter((id) => id !== daOutra)];
    x.ladoAnterior = this.ladoDe(livres[0]);
    x.vez = (x.vez ?? 0) + 1; // a TV recomeça a tela mesmo quando um desafio vem logo depois do outro
    x.duelo = null;
    x.escolhido = null;
    x.votos = null;
    x.automatico = false;
    x.repescagem = false;
    // sobrou um só (ou, em equipes, só gente do mesmo lado): ele escolhe qual dos perdedores enfrenta
    // (sem perdedor, qualquer um que já duelou)
    const semPar = livres.length === 1 || (livres.length > 1 && !this.contra(livres[0], livres).length);
    if (semPar && x.resultados.length && this.rodada.perguntas[this.perguntaIdx + 1]) {
      const presente = (i) => this.jogadores.get(i)?.ativo && this.jogadores.get(i)?.conectado;
      const usados = this.contra(livres[0], x.usados).filter(presente);
      const perderam = x.resultados.filter((r) => r.vencedor).map((r) => r.ids.find((i) => i !== r.vencedor));
      const perdedores = usados.filter((i) => perderam.includes(i));
      const alvos = perdedores.length ? perdedores : usados;
      if (alvos.length) {
        x.desafiante = livres[0];
        x.alvos = alvos;
        x.repescagem = true;
        this.resultado = null;
        this.prazo = null;
        this.duracao = null;
        this.fase = 'desafiando';
        return;
      }
    }
    if (livres.length < 2 || semPar) {
      x.desafiante = null;
      this.fase = 'fimRodada';
      return;
    }
    x.desafiante = livres[0];
    x.alvos = this.contra(livres[0], livres);
    this.resultado = null;
    this.prazo = null;
    this.duracao = null;
    this.fase = 'desafiando';
  }

  abrirDesafio(agora) {
    const x = this.x1;
    if (this.fase !== 'desafiando' || this.prazo != null || !x || x.escolhido) return false;
    this.duracao = segundosMs(TEMPO_ROUBO, this.config.tempo);
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  /** Quem está desafiando chama alguém (posição na lista de alvos). */
  desafiar(id, alvo) {
    const x = this.x1;
    if (this.fase !== 'desafiando' || this.pausa || !x || x.escolhido) return { ok: false, erro: 'fora-de-hora' };
    if (id !== x.desafiante) return { ok: false, erro: 'nao-e-sua-vez' };
    const quem = x.alvos[alvo];
    if (!quem) return { ok: false, erro: 'invalido' };
    this.escolherX1(quem);
    return { ok: true };
  }

  escolherX1(quem) {
    const x = this.x1;
    x.escolhido = quem;
    x.estreiam = [x.desafiante, quem].filter((i) => !x.usados.includes(i));
    x.usados.push(...x.estreiam);
    this.prazo = null;
    this.duracao = null;
    this.mudou();
  }

  /** Demorou (ou o diretor pulou): o jogo sorteia quem vai pro X1. */
  desafiarSozinho() {
    const x = this.x1;
    if (!x || x.escolhido || !x.alvos?.length) return false;
    x.automatico = true;
    this.escolherX1(x.alvos[Math.floor(this.rng() * x.alvos.length)]);
    return true;
  }

  /**
   * Começa o duelo escolhido (a TV chama depois de mostrar quem foi chamado). Se um dos dois saiu da
   * partida antes de começar, não tem duelo: quem ficou volta para a fila e vem o próximo desafio.
   */
  comecarDueloX1() {
    const x = this.x1;
    if ([x.desafiante, x.escolhido].some((i) => this.jogadores.get(i)?.saiu)) {
      x.usados = x.usados.filter((i) => !x.estreiam.includes(i));
      this.proximoX1();
      return;
    }
    x.duelo = { ids: [x.desafiante, x.escolhido], placar: { [x.desafiante]: 0, [x.escolhido]: 0 }, n: 0, vencedor: null };
    this.proximaPerguntaX1();
  }

  proximaPerguntaX1() {
    const x = this.x1;
    const q = this.rodada.perguntas[this.perguntaIdx + 1];
    if (!q) {
      this.fimDueloX1();
      this.x1.resultados.push({ ids: this.x1.duelo.ids.slice(), vencedor: this.x1.duelo.vencedor });
      this.proximoX1();
      return;
    }
    this.perguntaIdx += 1;
    x.duelo.n += 1;
    this.carregar(q);
  }

  /** Ponto da pergunta: o primeiro acerto. Quem chega a 2 leva o duelo e o bônus. */
  pontoX1(ids, porJogador) {
    const d = this.x1.duelo;
    const ponto = ids.filter((id) => porJogador[id]?.acertou)
      .sort((a, b) => (porJogador[a].ms ?? Infinity) - (porJogador[b].ms ?? Infinity))[0] ?? null;
    if (ponto) d.placar[ponto] += 1;
    // duas perguntas seguidas em que os dois erram: o duelo acaba (quem está na frente leva; empatado, ninguém)
    d.semPonto = ponto ? 0 : (d.semPonto ?? 0) + 1;
    let fim = false;
    const ficaram = ids.filter((id) => !this.jogadores.get(id).saiu);
    if (ponto && d.placar[ponto] >= 2) { d.vencedor = ponto; fim = true; }
    // um dos dois saiu da partida: quem ficou leva o duelo (saíram os dois, ninguém leva)
    else if (ficaram.length < d.ids.length) { d.vencedor = ficaram[0] ?? null; fim = true; }
    else if (d.n >= MAX_PERGUNTAS_X1 || d.semPonto >= MAX_SEM_PONTO_X1) { this.fimDueloX1(); fim = true; }
    if (d.vencedor && !d.pago) {
      d.pago = true;
      const bonus = PONTOS.x1 * (this.rodada?.dobro ? 2 : 1);
      this.somar(d.vencedor, bonus);
      if (porJogador[d.vencedor]) { porJogador[d.vencedor].pontos += bonus; porJogador[d.vencedor].bonus = bonus; }
    }
    if (fim && !d.palpites) d.palpites = this.pagarVotosDuelo(d.vencedor);
    if (fim) this.x1.resultados.push({ ids: d.ids.slice(), vencedor: d.vencedor });
    return {
      ids: d.ids.slice(), placar: { ...d.placar }, ponto, fim, vencedor: d.vencedor, n: d.n,
      palpites: fim ? { ...d.palpites } : null,
    };
  }

  /** Acabaram as perguntas do duelo: vence quem estiver na frente; empatado, ninguém. */
  fimDueloX1() {
    const d = this.x1?.duelo;
    if (!d || d.vencedor) return;
    const [a, b] = d.ids;
    if (d.placar[a] !== d.placar[b]) d.vencedor = d.placar[a] > d.placar[b] ? a : b;
  }

  // ------------------------------------------------------------ votação de quem está fora do duelo
  // Vem pro X1 e Três Pistas: antes do duelo, a turma vota em quem vai ganhar.

  /** A dupla do duelo da vez (null: ainda não tem dupla, ou sobrou um só). */
  duplaDoDuelo() {
    if (this.duelo) return this.duelo.ids.length === 2 ? this.duelo.ids : null;
    return this.x1?.escolhido ? [this.x1.desafiante, this.x1.escolhido] : null;
  }

  /** Os votos no duelo da vez: {palpites: {quem votou: em quem}, fechado}. */
  get votosDuelo() { return (this.duelo ?? this.x1)?.votos ?? null; }

  /** Quanto vale votar em quem vencer o duelo. */
  get premioVoto() { return PONTOS.votoDuelo * (this.rodada?.dobro ? 2 : 1); }

  /** Quem vota: todo mundo que está na sala, menos os dois que vão duelar. Em equipes ninguém vota: cada um torce pelo aliado. */
  votantesDuelo() {
    if (this.equipes) return [];
    const dupla = this.duplaDoDuelo();
    if (!dupla) return [];
    return this.ativos().filter((id) => this.jogadores.get(id).conectado && !dupla.includes(id));
  }

  /** Abre a votação do duelo da vez (`fase`: a tela dela). Sem ninguém de fora, o duelo começa direto. */
  iniciarVotosDuelo(fase) {
    if (!this.votantesDuelo().length) return false;
    (this.duelo ?? this.x1).votos = { palpites: {}, fechado: false };
    this.resultado = null;
    this.prazo = null;
    this.duracao = null;
    this.fase = fase;
    return true;
  }

  /** A TV abre a contagem de tempo dos votos. */
  abrirVotosDuelo(agora) {
    if (!FASES_VOTO_DUELO.includes(this.fase) || this.prazo != null || !this.votosDuelo || this.votosDuelo.fechado) return false;
    this.duracao = segundosMs(TEMPO_VOTO_DUELO, this.config.tempo);
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  /** Voto de quem está de fora: `alvo` é a posição na dupla (0 ou 1). */
  votarDuelo(id, alvo) {
    const v = this.votosDuelo;
    if (!FASES_VOTO_DUELO.includes(this.fase) || this.pausa || !v || v.fechado) return { ok: false, erro: 'fora-de-hora' };
    if (!this.votantesDuelo().includes(id)) return { ok: false, erro: 'nao-participa' };
    if (v.palpites[id]) return { ok: false, erro: 'ja-respondeu' };
    const quem = this.duplaDoDuelo()[alvo];
    if (!quem) return { ok: false, erro: 'invalido' };
    v.palpites[id] = quem;
    if (this.votantesDuelo().every((i) => v.palpites[i])) { // todo mundo votou: não precisa esperar
      v.fechado = true;
      this.prazo = null;
      this.duracao = null;
    }
    this.mudou();
    return { ok: true };
  }

  /** Acabou o tempo (ou o diretor pulou): os votos que faltam ficam sem voto. */
  fecharVotosDuelo() {
    const v = this.votosDuelo;
    if (!FASES_VOTO_DUELO.includes(this.fase) || !v || v.fechado) return false;
    v.fechado = true;
    this.prazo = null;
    this.duracao = null;
    this.mudou();
    return true;
  }

  /** Acabou o duelo: quem votou no vencedor leva o prêmio do voto (duelo sem vencedor: ninguém leva). */
  pagarVotosDuelo(vencedor) {
    const palpites = {};
    for (const [votante, alvo] of Object.entries(this.votosDuelo?.palpites ?? {})) {
      const acertou = Boolean(vencedor) && alvo === vencedor;
      const pontos = acertou ? this.premioVoto : 0;
      this.somar(votante, pontos);
      palpites[votante] = { alvo, acertou, pontos };
    }
    return palpites;
  }

  // ------------------------------------------------------------ mini-games

  /** O mini-game desta pergunta, com o que ele precisa (só nas rodadas de múltipla escolha). */
  montarMini(q) {
    if (this.desempate || this.modo !== 'multipla' || q.tipo !== 'multipla') return null;
    const presentes = this.ativos().filter((id) => this.jogadores.get(id).conectado);
    if (q.sumindo) {
      const erradas = embaralhar(q.alternativas.map((_, i) => i).filter((i) => i !== q.correta), this.rng);
      return { tipo: 'sumindo', ordem: erradas.slice(0, Math.max(0, q.alternativas.length - 2)) };
    }
    if (q.relampago) return { tipo: 'relampago' };
    if (q.cegas) return { tipo: 'cegas', etapa: 'alternativas' };
    if (q.equipes) {
      if (presentes.length < 4 || presentes.length % 2) return null;
      if (this.equipes) {
        // o Todos ou Ninguém usa as equipes da partida (só com as duas do mesmo tamanho)
        const lados = [0, 1].map((lado) => presentes.filter((id) => this.ladoDe(id) === lado));
        return lados[0].length === lados[1].length ? { tipo: 'equipes', equipes: lados } : null;
      }
      const e = embaralhar(presentes, this.rng);
      return { tipo: 'equipes', equipes: [e.slice(0, e.length / 2), e.slice(e.length / 2)] };
    }
    if (q.derruba) {
      if (this.equipes) return null; // não tem líder: quem está na frente é a equipe
      const r = this.ranking().filter((j) => j.ativo && j.conectado);
      if (r.length < 2 || r[0].pontos === r[1].pontos) return null; // sem líder sozinho, sem alvo
      return { tipo: 'derruba', lider: r[0].id };
    }
    if (q.escudo) return { tipo: 'escudo' };
    if (q.dueloSurpresa) {
      if (presentes.length < 3) return null;
      const [a, ...resto] = embaralhar(presentes, this.rng);
      const b = this.contra(a, resto)[0];
      if (!b) return null;
      return { tipo: 'dueloSurpresa', ids: [a, b], palpites: {} };
    }
    if (q.coringa && q.coringaDe) return { tipo: 'coringa', ...q.coringaDe };
    return null;
  }

  /** Alternativas Sumindo: as erradas que já sumiram (uma a cada PASSO_SUMINDO segundos). */
  sumidas(agora) {
    const m = this.mini;
    if (m?.tipo !== 'sumindo' || this.abertura == null || this.fase !== 'respondendo') return [];
    const n = Math.floor(Math.max(0, agora - this.abertura) / (PASSO_SUMINDO * 1000));
    return m.ordem.slice(0, Math.min(m.ordem.length, n));
  }

  /** Às Cegas: depois de mostrar as alternativas, a TV troca para a pergunta (sem os textos). */
  mostrarPerguntaCegas() {
    if (this.mini?.tipo !== 'cegas') return false;
    this.mini.etapa = 'pergunta';
    this.mudou();
    return true;
  }

  /** Jogo da Memória: a imagem está na tela e faltam `resta` segundos para ela sumir. */
  mostrarImagem(resta = TEMPO_IMAGEM) {
    if (!this.imagem || this.fase !== 'lendo') return false;
    Object.assign(this.imagem, { etapa: 'mostrando', resta });
    this.mudou();
    return true;
  }

  /** Jogo da Memória: a imagem some e a pergunta aparece. */
  esconderImagem() {
    if (!this.imagem || this.fase !== 'lendo') return false;
    Object.assign(this.imagem, { etapa: 'depois', resta: 0 });
    this.mudou();
    return true;
  }

  /** Duelo Surpresa: quem não está no duelo palpita em quem vai ganhar. */
  palpitar(id, alvo) {
    const m = this.mini;
    if (m?.tipo !== 'dueloSurpresa' || !['lendo', 'respondendo'].includes(this.fase) || this.pausa) return { ok: false, erro: 'fora-de-hora' };
    if (this.equipes || m.ids.includes(id) || !this.jogadores.get(id)?.ativo) return { ok: false, erro: 'nao-participa' };
    if (m.palpites[id]) return { ok: false, erro: 'ja-respondeu' };
    const quem = m.ids[alvo];
    if (!quem) return { ok: false, erro: 'invalido' };
    m.palpites[id] = quem;
    this.mudou();
    return { ok: true };
  }

  /**
   * Escudo: na próxima perda de pontos, quem tem o escudo não perde (e o escudo acaba).
   * Sem nada a perder (`perda` zero, placar zerado) ele não se gasta.
   */
  usarEscudo(id, perda) {
    const j = this.jogadores.get(id);
    if (!j?.escudo || !(perda > 0)) return false;
    j.escudo = false;
    return true;
  }

  /** Bônus dos mini-games, depois dos pontos normais da pergunta. */
  fecharMini(m, ids, porJogador, maisRapidoCerto) {
    const mult = this.rodada?.dobro ? 2 : 1;
    const dar = (id, pts) => {
      this.somar(id, pts);
      porJogador[id].pontos += pts;
      porJogador[id].bonus = (porJogador[id].bonus ?? 0) + pts;
    };
    if (m.tipo === 'equipes') {
      const equipes = m.equipes.map((eq) => {
        const membros = eq.filter((id) => porJogador[id]);
        const acertou = membros.length > 0 && membros.every((id) => porJogador[id].acertou);
        if (acertou) for (const id of membros) dar(id, PONTOS.equipe * mult);
        return { ids: eq.slice(), acertou };
      });
      return { tipo: 'equipes', equipes };
    }
    if (m.tipo === 'derruba') {
      const liderAcertou = Boolean(porJogador[m.lider]?.acertou);
      if (liderAcertou) dar(m.lider, PONTOS.derruba * mult);
      else for (const id of ids) if (id !== m.lider && porJogador[id].acertou) dar(id, PONTOS.derruba * mult);
      return { tipo: 'derruba', lider: m.lider, liderAcertou };
    }
    if (m.tipo === 'escudo') {
      if (maisRapidoCerto) this.jogadores.get(maisRapidoCerto).escudo = true;
      return { tipo: 'escudo', ganhou: maisRapidoCerto };
    }
    if (m.tipo === 'dueloSurpresa') {
      for (const [v, alvo] of Object.entries(m.palpites)) {
        const certo = Boolean(maisRapidoCerto) && alvo === maisRapidoCerto;
        porJogador[v] = { respondeu: true, palpiteiro: true, palpite: alvo, acertou: certo, pontos: 0, sequencia: this.jogadores.get(v)?.sequencia ?? 0 };
        if (certo) dar(v, PONTOS.palpiteDuelo * mult);
      }
      return { tipo: 'dueloSurpresa', ids: m.ids.slice(), vencedor: maisRapidoCerto, palpites: { ...m.palpites } };
    }
    return { tipo: m.tipo, ...(m.tipo === 'coringa' ? { quem: m.quem, tema: m.tema } : {}) };
  }

  /** Quem escolhe o tema no Coringa: o último colocado ou, em equipes, um sorteado da equipe que está atrás. */
  lanterna() {
    if (this.equipes) {
      const frente = equipeNaFrente(this.equipes.pontos);
      const atras = frente == null ? [] : this.membros(1 - frente).filter((id) => this.jogadores.get(id).ativo && this.jogadores.get(id).conectado);
      return atras.length ? sortear(atras, this.rng) : null;
    }
    const r = this.ranking().filter((j) => j.ativo && j.conectado);
    return r.length < 2 ? null : r[r.length - 1].id;
  }

  /** Coringa do Lanterna: o último colocado recebe 3 temas para a próxima pergunta. */
  prepararCoringa() {
    const quem = this.lanterna();
    if (!quem) return false;
    const temas = embaralhar(this.config.categorias.filter((t) => t in TEMAS && this.perguntasDoTema(t).length), this.rng).slice(0, 3);
    if (temas.length < 2) return false;
    this.coringa = { quem, temas, escolhido: null, automatico: false };
    this.resultado = null;
    this.prazo = null;
    this.duracao = null;
    this.fase = 'coringa';
    this.mudou();
    return true;
  }

  /** Perguntas de múltipla escolha do tema que ainda não saíram (nem nesta partida). */
  perguntasDoTema(tema) {
    const usadas = new Set(this.usadas);
    for (const r of this.rodadas) for (const q of r.perguntas) if (q.id) usadas.add(q.id);
    const todas = this.banco.filter((q) => q.tipo === 'multipla' && temaDaPergunta(q) === tema && !usadas.has(q.id));
    const novas = todas.filter((q) => !this.historico.has(q.id));
    return novas.length ? novas : todas;
  }

  abrirCoringa(agora) {
    if (this.fase !== 'coringa' || this.prazo != null || this.coringa?.escolhido) return false;
    this.duracao = segundosMs(TEMPO_CORINGA, this.config.tempo);
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  escolherTema(id, idx) {
    const c = this.coringa;
    if (this.fase !== 'coringa' || this.pausa || !c || c.escolhido) return { ok: false, erro: 'fora-de-hora' };
    if (id !== c.quem) return { ok: false, erro: 'nao-e-sua-vez' };
    const tema = c.temas[idx];
    if (!tema) return { ok: false, erro: 'invalido' };
    this.aplicarCoringa(tema);
    return { ok: true };
  }

  coringaSozinho() {
    const c = this.coringa;
    if (!c || c.escolhido) return false;
    c.automatico = true;
    this.aplicarCoringa(c.temas[Math.floor(this.rng() * c.temas.length)]);
    return true;
  }

  /** Troca a próxima pergunta por uma do tema escolhido. */
  aplicarCoringa(tema) {
    const c = this.coringa;
    c.escolhido = tema;
    const pool = this.perguntasDoTema(tema);
    if (pool.length) {
      const q = prepararPergunta(sortearPorAssunto(pool, assuntosDe(pool), this.rng), this.rng);
      this.usadas.push(q.id);
      this.rodada.perguntas[this.perguntaIdx] = { ...q, coringa: true, coringaDe: { quem: c.quem, tema } };
    } else {
      this.rodada.perguntas[this.perguntaIdx] = { ...this.rodada.perguntas[this.perguntaIdx], coringaDe: { quem: c.quem, tema: null } };
    }
    this.prazo = null;
    this.duracao = null;
    this.mudou();
  }

  // ------------------------------------------------------------ mini-games relâmpago

  /** Quem joga o mini-game da troca: todos os que estão conectados. */
  jogadoresRelampago() {
    return this.ordem.filter((id) => this.jogadores.get(id)?.conectado && (!this.equipes || this.ladoDe(id) != null));
  }

  /**
   * Mini-game marcado para a troca logo depois da rodada atual (nunca antes da primeira nem
   * depois da última), ou null: nenhum sorteado, já feito, desempate ou menos de 2 jogadores.
   */
  relampagoDaTroca() {
    const r = this.rodada;
    if (!r?.relampagoDepois || this.desempate) return null;
    if (this.relampagoFeito >= this.rodadaIdx || this.rodadaIdx >= this.rodadas.length - 1) return null;
    if (this.jogadoresRelampago().length < 2) return null;
    return r.relampagoDepois;
  }

  /** Fim da rodada: se há mini-game nesta troca, entra na fase 'relampago' (explicação). */
  iniciarRelampago() {
    const tipo = this.relampagoDaTroca();
    if (!tipo) return false;
    this.relampagoFeito = this.rodadaIdx;
    this.relampago = {
      tipo,
      nome: INFO_RELAMPAGO[tipo].nome,
      etapa: 'explicando',
      ids: this.jogadoresRelampago(),
      dados: criarRelampago(tipo, this.rng),
      resultados: {},
      verde: false,
      t0: null,
      mostrarDesde: null,
      ganhadores: null,
      ordem: null,
      pontos: PONTOS.miniRelampago,
      segredo: {},
    };
    this.resultado = null;
    this.prazo = null;
    this.duracao = null;
    this.fase = 'relampago';
    return true;
  }

  /** Depois da explicação: mostra o que tem de ser mostrado (bolinhas, sequência) ou já abre o jogo. */
  abrirRelampago(agora) {
    const r = this.relampago;
    if (this.fase !== 'relampago' || !r || r.etapa !== 'explicando') return false;
    if (temFaseMostrar(r.tipo)) {
      r.etapa = 'mostrando';
      r.mostrarDesde = agora;
      this.duracao = r.dados.mostrarMs;
      this.prazo = agora + r.dados.mostrarMs;
    } else {
      this.comecarJogoRelampago(agora);
    }
    this.mudou();
    return true;
  }

  comecarJogoRelampago(agora) {
    const r = this.relampago;
    const d = r.dados;
    r.etapa = 'jogando';
    r.t0 = agora;
    if (r.tipo === 'sinal') {
      // o momento do verde é segredo da TV: o celular só fica sabendo quando acende
      r.segredo.verdeEm = agora + d.esperaMin + Math.floor(this.rng() * (d.esperaMax - d.esperaMin));
      this.duracao = r.segredo.verdeEm + d.janelaMs - agora;
    } else {
      this.duracao = d.jogarMs;
    }
    // Segura o Tempo: quem apertou no último instante ainda precisa segurar até o fim
    const segurando = r.tipo === 'segura' ? d.alvoMs : 0;
    this.prazo = agora + this.duracao + segurando + GRACA_MS;
  }

  /**
   * Quem tinha de jogar e ainda está na sala já respondeu? Quem acabou de cair (conexão que piscou)
   * ainda é esperado por GRACA_MS: o celular reconecta e reenvia a jogada, que não pode ser perdida.
   */
  todosRelampagoResponderam(agora = null) {
    const r = this.relampago;
    const esperando = r.ids.filter((id) => {
      const j = this.jogadores.get(id);
      return j?.conectado || (agora != null && j?.caiuEm != null && agora - j.caiuEm < GRACA_MS);
    });
    return esperando.every((id) => r.resultados[id]);
  }

  /** O celular manda o que mediu (toques, tempo, palpite…); a TV confere e guarda. */
  responderRelampago(id, bruto, agora) {
    const r = this.relampago;
    if (this.fase !== 'relampago' || this.pausa || !r || r.etapa !== 'jogando') return { ok: false, erro: 'fora-de-hora' };
    if (!r.ids.includes(id) || !this.jogadores.get(id)?.conectado) return { ok: false, erro: 'nao-participa' };
    if (r.resultados[id]) return { ok: false, erro: 'ja-respondeu' };
    // Sinal Verde: tocar antes de acender é queimar a largada
    const entrada = r.tipo === 'sinal' && !r.verde ? { queimou: true } : bruto;
    const res = validarResultado(r.tipo, r.dados, entrada, agora - (r.t0 ?? agora));
    if (!res) return { ok: false, erro: 'invalido' };
    r.resultados[id] = res;
    if (this.todosRelampagoResponderam(agora)) this.fecharRelampago();
    else this.mudou();
    return { ok: true };
  }

  /** Fecha o jogo: confere quem ganhou e dá os pontos (empatados levam todos). */
  fecharRelampago() {
    const r = this.relampago;
    if (!r || r.etapa === 'resultado') return false;
    const { ids, ordem } = resolverRelampago(r.tipo, r.dados, r.resultados, r.ids);
    this.guardarPosicoes();
    for (const id of ids) this.somar(id, PONTOS.miniRelampago);
    Object.assign(r, { etapa: 'resultado', ganhadores: ids, ordem });
    this.prazo = null;
    this.duracao = null;
    this.mudou();
    return true;
  }

  /** Relógio do mini-game: fim da apresentação, acender o verde e fim do tempo. */
  tiqueRelampago(agora) {
    const r = this.relampago;
    if (!r || this.prazo == null) return false;
    if (r.etapa === 'mostrando' && agora >= this.prazo) {
      this.comecarJogoRelampago(agora);
      this.mudou();
      return true;
    }
    if (r.etapa !== 'jogando') return false;
    if (r.tipo === 'sinal' && !r.verde && agora >= r.segredo.verdeEm) {
      r.verde = true;
      r.t0 = r.segredo.verdeEm;
      this.mudou();
      return true;
    }
    if (agora >= this.prazo || this.todosRelampagoResponderam(agora)) return this.fecharRelampago();
    return false;
  }

  // ------------------------------------------------------------ Code BOOM

  /** Começo da rodada: todos que estão na sala escondem um código. */
  iniciarBoom() {
    const ids = this.ativos().filter((id) => this.jogadores.get(id).conectado);
    this.boom = {
      ids, codigos: {}, escolhaFechada: false, vivos: ids.slice(), fila: [], alvo: null, turno: 0,
      maxTurnos: this.rodada.turnos ?? 6, chutes: {}, atuais: {}, destruidos: [], sobreviventes: null,
    };
    for (const id of ids) this.boom.chutes[id] = [];
    this.resultado = null;
    this.prazo = null;
    this.duracao = null;
    this.fase = 'escolhendoCodigo';
  }

  abrirCodigos(agora) {
    if (this.fase !== 'escolhendoCodigo' || this.prazo != null) return false;
    if (this.todosEscolheramBoom()) { this.boom.escolhaFechada = true; return false; }
    this.duracao = segundosMs(TEMPO_CODIGO_BOOM, this.config.tempo);
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  todosEscolheramBoom() {
    const b = this.boom;
    return Boolean(b) && b.ids.every((id) => b.codigos[id] || !this.jogadores.get(id)?.conectado);
  }

  /** O jogador esconde o código dele (pode trocar enquanto a fase não acabou). */
  definirCodigo(id, codigo) {
    const b = this.boom;
    if (this.fase !== 'escolhendoCodigo' || this.pausa || !b) return { ok: false, erro: 'fora-de-hora' };
    if (!b.ids.includes(id)) return { ok: false, erro: 'nao-participa' };
    const c = codigoValido(codigo);
    if (!c) return { ok: false, erro: 'invalido' };
    b.codigos[id] = c;
    if (this.todosEscolheramBoom()) { b.escolhaFechada = true; this.prazo = null; this.duracao = null; }
    this.mudou();
    return { ok: true };
  }

  /** Acabou o tempo (ou o diretor pulou): quem não escolheu ganha um código sorteado. */
  codigosSozinhos() {
    const b = this.boom;
    if (!b || this.fase !== 'escolhendoCodigo') return false;
    this.sortearCodigosQueFaltam();
    this.prazo = null;
    this.duracao = null;
    this.mudou();
    return true;
  }

  /** Quem caiu sem esconder um código ganha um sorteado: sem código não dá para conferir os chutes. */
  sortearCodigosQueFaltam() {
    const b = this.boom;
    for (const id of b.ids) if (!b.codigos[id]) b.codigos[id] = codigoAleatorio(this.rng);
  }

  /** Quem chuta no alvo da vez: todos da rodada menos o alvo (destruído também chuta); em equipes, só a rival. */
  chutadoresBoom() {
    const b = this.boom;
    if (!b) return [];
    return this.contra(b.alvo, b.ids).filter((id) => this.jogadores.get(id)?.conectado);
  }

  /** Sobrou um código só ou, em equipes, só códigos do mesmo lado. */
  boomDecidido() {
    const { vivos } = this.boom;
    return vivos.length <= 1 || this.soUmaEquipe(vivos);
  }

  /** Próximo alvo do turno; acabou o turno, começa outro; sobrou um (ou acabaram os turnos), fim. */
  proximoAlvoBoom() {
    const b = this.boom;
    b.fila = b.fila.filter((id) => b.vivos.includes(id));
    b.novoTurno = false;
    if (!b.fila.length) {
      if (this.boomDecidido() || b.turno >= b.maxTurnos) { this.fimBoom(); return; }
      b.turno += 1;
      b.fila = b.vivos.slice();
      b.novoTurno = true;
    }
    if (this.boomDecidido()) { this.fimBoom(); return; }
    b.alvo = b.fila.shift();
    b.atuais = {};
    this.resultado = null;
    this.prazo = null;
    this.duracao = null;
    this.fase = 'chutandoBoom';
  }

  abrirChutes(agora) {
    if (this.fase !== 'chutandoBoom' || this.prazo != null) return false;
    this.duracao = segundosMs(TEMPO_CHUTE_BOOM, this.config.tempo);
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  /** Chute no código inteiro do alvo da vez (um por alvo, todos ao mesmo tempo). */
  chutar(id, codigo) {
    const b = this.boom;
    if (this.fase !== 'chutandoBoom' || this.pausa || !b || this.prazo == null) return { ok: false, erro: 'fora-de-hora' };
    if (!this.chutadoresBoom().includes(id)) return { ok: false, erro: 'nao-participa' };
    if (b.atuais[id]) return { ok: false, erro: 'ja-chutou' };
    const c = codigoValido(codigo);
    if (!c) return { ok: false, erro: 'invalido' };
    b.atuais[id] = c;
    this.mudou();
    const fechou = this.chutadoresBoom().every((x) => b.atuais[x]);
    if (fechou) this.fecharChutes();
    return { ok: true, fechou };
  }

  /** Mostra os chutes: verde e vermelho em cada posição; acertou os dois, o alvo é destruído. */
  fecharChutes() {
    const b = this.boom;
    if (this.fase !== 'chutandoBoom') return false;
    const codigo = b.codigos[b.alvo];
    const mult = this.rodada?.dobro ? 2 : 1;
    const chutes = Object.entries(b.atuais).map(([por, c]) => ({ por, codigo: c, cores: coresDoChute(codigo, c), turno: b.turno }));
    b.chutes[b.alvo].push(...chutes);
    const acertaram = chutes.filter((c) => c.cores.every((x) => x === 'v')).map((c) => c.por);
    const porJogador = {};
    for (const c of chutes) porJogador[c.por] = { respondeu: true, acertou: acertaram.includes(c.por), pontos: 0 };
    if (acertaram.length) {
      b.vivos = b.vivos.filter((id) => id !== b.alvo);
      b.destruidos.push({ id: b.alvo, por: acertaram, turno: b.turno, codigo: codigo.slice() });
      for (const id of acertaram) {
        const pts = PONTOS.boomDestruir * mult;
        this.somar(id, pts);
        porJogador[id].pontos = pts;
      }
    }
    this.resultado = { porJogador, boom: { alvo: b.alvo, chutes, acertaram, destruido: acertaram.length > 0, codigo: acertaram.length ? codigo.slice() : null } };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'revelandoBoom';
    this.mudou();
    return true;
  }

  /** Fim do Code BOOM: quem sobrou com o código inteiro leva o bônus; os códigos aparecem. */
  fimBoom() {
    const b = this.boom;
    const mult = this.rodada?.dobro ? 2 : 1;
    b.sobreviventes = b.vivos.slice();
    const porJogador = {};
    for (const id of b.sobreviventes) {
      const pts = PONTOS.boomSobrevivente * mult;
      this.somar(id, pts);
      porJogador[id] = { respondeu: true, acertou: true, pontos: pts };
    }
    b.alvo = null;
    this.resultado = { porJogador, boom: { final: true, sobreviventes: b.sobreviventes.slice() } };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'boomFinal';
  }

  // ------------------------------------------------------------ Genius (rodada)

  /**
   * Começo da rodada: todos que estão na sala jogam ao mesmo tempo. A sequência cresce uma cor
   * por volta; quem erra sai; o último de pé leva o bônus (se todos os que restam erram juntos,
   * empatam como vencedores).
   */
  iniciarGenius() {
    const ids = this.ativos().filter((id) => this.jogadores.get(id).conectado);
    this.genius = {
      ids, vivos: ids.slice(), volta: 0, maxVoltas: this.rodada.voltas ?? GENIUS_VOLTAS_PADRAO,
      sequencia: [], etapa: 'espera', passoMs: passoDaVolta(1), mostrarDesde: null, t0: null, jogarMs: 0,
      toques: {}, saiu: {}, vencedores: null,
    };
    this.novaVoltaGenius();
  }

  /** Acrescenta uma cor e prepara a volta; a TV só acende depois da fala do Zé (abrirGenius). */
  novaVoltaGenius() {
    const g = this.genius;
    g.volta += 1;
    while (g.sequencia.length < tamanhoDaVolta(g.volta)) g.sequencia.push(corGeniusAleatoria(this.rng));
    g.passoMs = passoDaVolta(g.volta);
    g.etapa = 'espera';
    g.mostrarDesde = null;
    g.t0 = null;
    g.jogarMs = 0;
    g.toques = {};
    this.resultado = null;
    this.prazo = null;
    this.duracao = null;
    this.fase = 'geniusJogando';
  }

  /** A TV começa a acender a sequência. */
  abrirGenius(agora) {
    const g = this.genius;
    if (this.fase !== 'geniusJogando' || !g || g.etapa !== 'espera') return false;
    g.etapa = 'mostrando';
    g.mostrarDesde = agora;
    this.duracao = mostrarMsGenius(g.sequencia.length, g.passoMs);
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  /** Acabou de acender: os celulares abrem para repetir. */
  comecarRepetirGenius(agora) {
    const g = this.genius;
    if (this.fase !== 'geniusJogando' || !g || g.etapa !== 'mostrando') return false;
    g.etapa = 'repetindo';
    g.t0 = agora;
    g.jogarMs = repetirMsGenius(g.sequencia.length, FATORES_TEMPO[this.config.tempo] ?? 1);
    this.duracao = g.jogarMs;
    this.prazo = agora + g.jogarMs + GRACA_MS; // folga para a resposta atravessar a rede
    this.mudou();
    return true;
  }

  /** Quem está de pé já mandou a volta? Quem acabou de cair ainda é esperado: ele volta e reenvia os toques. */
  todosGeniusResponderam(agora = Infinity) {
    const g = this.genius;
    return g.vivos.filter((id) => this.presente(id, agora)).every((id) => g.toques[id]);
  }

  /** O celular manda os toques (até errar, completar ou o tempo acabar); a TV confere no fim da volta. */
  responderGenius(id, toques, agora) {
    const g = this.genius;
    if (this.fase !== 'geniusJogando' || this.pausa || !g || g.etapa !== 'repetindo') return { ok: false, erro: 'fora-de-hora' };
    if (!g.vivos.includes(id) || !this.jogadores.get(id)?.conectado) return { ok: false, erro: 'nao-participa' };
    if (g.toques[id]) return { ok: false, erro: 'ja-respondeu' };
    const lista = toquesGeniusValidos(toques, g.sequencia.length + 2);
    if (!lista) return { ok: false, erro: 'invalido' };
    g.toques[id] = lista;
    if (this.todosGeniusResponderam(agora)) this.fecharVoltaGenius();
    else this.mudou();
    return { ok: true };
  }

  /** Fecha a volta: quem repetiu tudo pontua e segue; quem errou ou não respondeu sai. */
  fecharVoltaGenius() {
    const g = this.genius;
    if (this.fase !== 'geniusJogando' || !g) return false;
    const mult = this.rodada?.dobro ? 2 : 1;
    const { passaram, erraram } = avaliarVoltaGenius(g.sequencia, g.vivos, g.toques);
    const vivosAntes = g.vivos.slice();
    const { fim, vencedores } = fimDoGenius({
      volta: g.volta, maxVoltas: g.maxVoltas, nJogadores: g.ids.length, vivosAntes, passaram,
    });
    this.guardarPosicoes();
    const porJogador = {};
    for (const id of vivosAntes) {
      const passou = passaram.includes(id);
      let pts = passou ? PONTOS.geniusVolta * mult : 0;
      // o bônus só existe com disputa: sozinho na sala ninguém é "o último de pé"
      const venceu = fim && vencedores.includes(id) && g.ids.length > 1;
      if (venceu) pts += PONTOS.geniusUltimo * mult;
      this.somar(id, pts);
      porJogador[id] = { respondeu: Boolean(g.toques[id]), acertou: passou, pontos: pts, venceu };
    }
    for (const e of erraram) g.saiu[e.id] = g.volta;
    g.vivos = passaram.slice();
    if (fim) g.vencedores = vencedores.slice();
    g.etapa = 'resultado';
    this.resultado = {
      porJogador,
      genius: {
        volta: g.volta, tamanho: g.sequencia.length, sequencia: g.sequencia.slice(), passaram: passaram.slice(),
        erraram: erraram.map((e) => ({ ...e })), fim, vencedores: vencedores.slice(),
        bonus: fim && g.ids.length > 1 ? PONTOS.geniusUltimo * mult : 0, porVolta: PONTOS.geniusVolta * mult,
      },
    };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'geniusResultado';
    this.mudou();
    return true;
  }

  /** Relógio da volta: fim da apresentação e fim do tempo de repetir. */
  tiqueGenius(agora) {
    const g = this.genius;
    if (!g || this.prazo == null) return false;
    if (g.etapa === 'mostrando' && agora >= this.prazo) return this.comecarRepetirGenius(agora);
    if (g.etapa !== 'repetindo') return false;
    if (agora >= this.prazo || this.todosGeniusResponderam(agora)) return this.fecharVoltaGenius();
    return false;
  }

  // ------------------------------------------------------------ Jogo do Impostor (rodada)

  /**
   * Começo da rodada: os jogadores da sala jogam ao mesmo tempo. Cada "jogo" sorteia um impostor
   * (diferente a cada jogo, enquanto der) que recebe só o tema; os outros recebem a palavra secreta.
   * Com menos de 3 na sala a rodada é pulada (a configuração já avisa que são precisos 4).
   */
  iniciarImpostor() {
    const ids = this.ativos().filter((id) => this.jogadores.get(id).conectado);
    if (ids.length < 3) {
      this.fase = 'fimRodada';
      return;
    }
    this.impostor = {
      ids, inscritos: ids.slice(), jogo: 0, totalJogos: this.rodada.perguntas.length, usados: [], impostor: null, tema: null, palavra: null,
      volta: 1, etapa: 'espera', palavras: [{}, {}], votos: {}, recusadas: new Set(), revelado: false,
    };
    this.novoJogoImpostor();
  }

  /** Impostor e Quem Escreveu?: quem começou a rodada e ainda está na partida (quem saiu e voltou também). */
  quemSegue(inscritos) {
    this.reativar();
    return inscritos.filter((id) => !this.jogadores.get(id)?.saiu);
  }

  /** Saiu gente demais para continuar: a rodada acaba aqui. */
  semGente() {
    this.resultado = null;
    this.prazo = null;
    this.duracao = null;
    this.fase = 'fimRodada';
  }

  /** Sorteia o impostor e a palavra do próximo jogo e abre a volta 1 (a TV só abre o relógio depois da fala). */
  novoJogoImpostor() {
    const I = this.impostor;
    I.ids = this.quemSegue(I.inscritos);
    if (I.ids.length < 3) { this.semGente(); return; }
    I.jogo += 1;
    this.perguntaIdx = I.jogo - 1;
    const par = this.rodada.perguntas[I.jogo - 1];
    let sala = I.ids.filter((id) => this.jogadores.get(id)?.conectado);
    if (this.equipes) {
      // só a rival vota: o impostor sai de uma equipe com mais alguém para confundir, revezando os lados
      sala = sala.filter((id) => this.aliados(id, I.ids).length && this.contra(id, sala).length);
      if (!sala.length) { this.semGente(); return; }
      const daOutra = I.impostor ? sala.filter((id) => this.ladoDe(id) !== I.ladoAnterior) : [];
      if (daOutra.length) sala = daOutra;
    }
    let candidatos = sala.filter((id) => !I.usados.includes(id));
    if (!candidatos.length) { I.usados = I.usados.filter((id) => !sala.includes(id)); candidatos = sala; }
    I.impostor = sortear(candidatos.length ? candidatos : I.ids, this.rng);
    I.usados.push(I.impostor);
    I.ladoAnterior = this.ladoDe(I.impostor);
    I.tema = par.tema;
    I.palavra = par.palavra;
    I.volta = 1;
    I.etapa = 'espera';
    I.palavras = [{}, {}];
    I.votos = {};
    I.recusadas = new Set();
    I.revelado = false;
    this.resultado = null;
    this.prazo = null;
    this.duracao = null;
    this.fase = 'impostorEscrevendo';
  }

  /** A TV abre o relógio da escrita ou da votação (depois da fala do Zé). */
  abrirImpostor(agora) {
    const I = this.impostor;
    if (!I || I.etapa !== 'espera') return false;
    if (this.fase === 'impostorEscrevendo') {
      I.etapa = 'escrevendo';
      this.duracao = segundosMs(TEMPO_PALAVRA_IMPOSTOR, this.config.tempo);
    } else if (this.fase === 'impostorVotando') {
      I.etapa = 'votando';
      this.duracao = segundosMs(TEMPO_VOTO_IMPOSTOR, this.config.tempo);
    } else return false;
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  /** Quem vota: todos ou, em equipes, só a rival da equipe do impostor. */
  votantesImpostor() {
    const I = this.impostor;
    return this.equipes ? this.contra(I.impostor, I.ids) : I.ids.slice();
  }

  /** De que equipe é o impostor. (No espelho do computador o nome dele é segredo e só vem o `lado`.) */
  ladoDoImpostor() { return this.impostor.lado ?? this.ladoDe(this.impostor.impostor); }

  /** Quem os outros podem acusar (na ordem da sala, sem mim): o celular vota pelo número. Em equipes, a equipe do impostor. */
  candidatosImpostor(id) {
    const I = this.impostor;
    if (!I) return [];
    return I.ids.filter((x) => x !== id && (!this.equipes || this.ladoDe(x) === this.ladoDe(I.impostor)));
  }

  /** Quem está na sala e joga este jogo ainda não mandou a palavra (ou o voto) da volta? */
  todosImpostorResponderam() {
    const I = this.impostor;
    const votando = this.fase === 'impostorVotando';
    const feito = votando ? (id) => id in I.votos : (id) => id in I.palavras[I.volta - 1];
    return (votando ? this.votantesImpostor() : I.ids).filter((id) => this.jogadores.get(id)?.conectado).every(feito);
  }

  /**
   * O celular manda a palavra da volta (texto) ou o voto (número do candidato ou id). A palavra
   * não pode ser a secreta nem conter ela; para o impostor (que não a conhece) isso não se
   * confere, senão a recusa entregaria a palavra a ele.
   */
  responderImpostor(id, valor) {
    const I = this.impostor;
    if (!I || this.pausa) return { ok: false, erro: 'fora-de-hora' };
    if (!I.ids.includes(id) || !this.jogadores.get(id)?.conectado) return { ok: false, erro: 'nao-participa' };
    if (this.fase === 'impostorEscrevendo' && I.etapa === 'escrevendo') {
      const mapa = I.palavras[I.volta - 1];
      if (id in mapa) return { ok: false, erro: 'ja-respondeu' };
      const v = validarPalavraImpostor(valor, id === I.impostor ? null : I.palavra);
      if (!v.ok) {
        if (v.erro === 'proibida') I.recusadas.add(id);
        this.mudou();
        return { ok: false, erro: v.erro };
      }
      mapa[id] = v.texto;
      I.recusadas.delete(id);
      if (this.todosImpostorResponderam()) this.fecharEscritaImpostor();
      else this.mudou();
      return { ok: true };
    }
    if (this.fase === 'impostorVotando' && I.etapa === 'votando') {
      if (!this.votantesImpostor().includes(id)) return { ok: false, erro: 'nao-participa' };
      if (id in I.votos) return { ok: false, erro: 'ja-respondeu' };
      const lista = this.candidatosImpostor(id);
      const alvo = typeof valor === 'string' ? valor : lista[Number(valor)];
      if (alvo === id) return { ok: false, erro: 'em-si-mesmo' };
      if (!lista.includes(alvo)) return { ok: false, erro: 'invalido' };
      I.votos[id] = alvo;
      if (this.todosImpostorResponderam()) this.fecharVotacaoImpostor();
      else this.mudou();
      return { ok: true };
    }
    return { ok: false, erro: 'fora-de-hora' };
  }

  /** Acabou a escrita da volta: as palavras aparecem na TV para todos analisarem. */
  fecharEscritaImpostor() {
    const I = this.impostor;
    if (this.fase !== 'impostorEscrevendo' || !I || I.etapa !== 'escrevendo') return false;
    I.etapa = 'mostrando';
    this.prazo = null;
    this.duracao = null;
    this.fase = 'impostorMostrando';
    this.mudou();
    return true;
  }

  /**
   * Acabou a votação: apura, mas ainda não dá pontos nem entrega quem era o impostor
   * (isso só sai em `revelarImpostor`, no momento da revelação na TV).
   */
  fecharVotacaoImpostor() {
    const I = this.impostor;
    if (this.fase !== 'impostorVotando' || !I || I.etapa !== 'votando') return false;
    const ap = apurarImpostor(I.ids, I.votos, I.impostor);
    const mult = this.rodada?.dobro ? 2 : 1;
    const pontosImpostor = ap.descoberto ? 0 : PONTOS.impostorVenceu * mult;
    const porJogador = {};
    for (const id of I.ids) {
      const acertou = ap.acertaram.includes(id);
      const pontos = (id === I.impostor ? pontosImpostor : 0) + (acertou ? PONTOS.impostorAcerto * mult : 0);
      porJogador[id] = { respondeu: id in I.votos, voto: I.votos[id] ?? null, acertou, pontos, impostor: id === I.impostor };
    }
    this.resultado = {
      porJogador,
      impostor: {
        jogo: I.jogo, totalJogos: I.totalJogos, fim: I.jogo >= I.totalJogos, mult,
        contagem: ap.contagem, votos: { ...I.votos }, topo: ap.topo,
        impostor: I.impostor, tema: I.tema, palavra: I.palavra, descoberto: ap.descoberto,
        acertaram: ap.acertaram, pontosImpostor,
      },
    };
    I.etapa = 'resultado';
    this.prazo = null;
    this.duracao = null;
    this.fase = 'impostorResultado';
    this.mudou();
    return true;
  }

  /** A TV faz a revelação: só agora o impostor e a palavra viram públicos e os pontos entram. */
  revelarImpostor() {
    const I = this.impostor;
    if (this.fase !== 'impostorResultado' || !I || I.revelado || !this.resultado?.impostor) return false;
    this.guardarPosicoes();
    for (const [id, r] of Object.entries(this.resultado.porJogador)) this.somar(id, r.pontos);
    I.revelado = true;
    this.mudou();
    return true;
  }

  /** Relógio da escrita e da votação. */
  tiqueImpostor(agora) {
    const I = this.impostor;
    if (!I || I.etapa === 'espera' || this.prazo == null || agora < this.prazo) return false;
    return this.fase === 'impostorEscrevendo' ? this.fecharEscritaImpostor() : this.fecharVotacaoImpostor();
  }

  // ------------------------------------------------------------ Presente de Grego (rodada)

  /** Começo da rodada: cada um da sala começa com um presente uma vez, em ordem sorteada. */
  iniciarPresente() {
    const ids = this.ativos().filter((id) => this.jogadores.get(id).conectado);
    if (ids.length < PRESENTE_MIN_JOGADORES) {
      this.fase = 'fimRodada';
      return;
    }
    // `caminho`: por quem o presente já passou (o último está com ele). `bomba` é segredo até a revelação:
    // só o celular da 1ª pessoa sabe.
    this.grego = { fila: embaralhar(ids, this.rng), n: 0, caminho: [], alvos: [], bomba: null, decisao: null, automatico: false, revelado: false };
    this.novoPresente();
  }

  /** Um presente novo, para o próximo da fila. Todos já começaram uma vez (ou saiu gente demais): a rodada acaba. */
  novoPresente() {
    const P = this.grego;
    this.reativar();
    // em equipes o presente só vai para a rival: precisa haver alguém do outro lado
    const naPartida = (id) => this.jogadores.get(id)?.ativo && this.contra(id, this.ativos()).length > 0;
    // quem caiu deixa a vez para os outros e começa depois, se voltar
    const primeiro = P.fila.find((id) => naPartida(id) && this.jogadores.get(id).conectado) ?? P.fila.find(naPartida);
    if (!primeiro || this.ativos().length < PRESENTE_MIN_JOGADORES) { this.semGente(); return; }
    P.fila = P.fila.filter((id) => id !== primeiro);
    P.n += 1;
    P.caminho = [primeiro];
    P.bomba = this.rng() < CHANCE_BOMBA_PRESENTE;
    P.revelado = false;
    this.resultado = null;
    this.esperarEscolhaPresente('presenteEntregando');
  }

  /** Quem está com o presente vai escolher; a TV só liga o relógio depois da fala do Zé. */
  esperarEscolhaPresente(fase) {
    const P = this.grego;
    // a lista fica fixa durante a escolha: o celular manda o número da pessoa
    P.alvos = this.contra(P.caminho.at(-1), this.ativos());
    P.decisao = null;
    P.automatico = false;
    this.prazo = null;
    this.duracao = null;
    this.fase = fase;
  }

  /** De quem é a escolha agora (null: ninguém está escolhendo). */
  get quemEscolhePresente() {
    const P = this.grego;
    if (!P || P.decisao || !['presenteEntregando', 'presenteDecidindo'].includes(this.fase)) return null;
    return P.caminho.at(-1);
  }

  /** Quantos presentes a rodada vai ter, contando os que já saíram. */
  get totalPresentes() {
    const P = this.grego;
    return P ? P.n + P.fila.filter((id) => this.jogadores.get(id)?.ativo).length : 0;
  }

  /** Dá para passar o presente para esta pessoa? (quem caiu ou saiu depois que a lista foi montada, não) */
  podeReceberPresente(id) {
    const j = this.jogadores.get(id);
    return Boolean(j?.ativo && j.conectado);
  }

  abrirPresente(agora) {
    if (!this.quemEscolhePresente || this.prazo != null) return false;
    this.duracao = segundosMs(TEMPO_PRESENTE, this.config.tempo);
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  /** O celular manda o número de quem vai receber; a 2ª pessoa também pode mandar "ficar". */
  responderPresente(id, valor) {
    const P = this.grego;
    if (this.pausa || !this.quemEscolhePresente) return { ok: false, erro: 'fora-de-hora' };
    if (id !== this.quemEscolhePresente) return { ok: false, erro: 'nao-e-sua-vez' };
    if (valor === FICAR) {
      if (this.fase !== 'presenteDecidindo') return { ok: false, erro: 'obrigado-a-passar' };
      this.decidirPresente(null);
      return { ok: true };
    }
    const quem = Number.isInteger(valor) ? P.alvos[valor] : null;
    if (!quem || !this.podeReceberPresente(quem)) return { ok: false, erro: 'invalido' };
    this.decidirPresente(quem);
    return { ok: true };
  }

  /** Passa para `quem`; sem ninguém, fica com o presente. */
  decidirPresente(quem) {
    const P = this.grego;
    P.decisao = quem ? 'passou' : 'ficou';
    if (quem) P.caminho.push(quem);
    this.prazo = null;
    this.duracao = null;
    this.mudou();
  }

  /** Demorou, caiu ou o diretor pulou: a 1ª pessoa passa para alguém sorteado; a 2ª fica com o presente. */
  presenteSozinho() {
    const P = this.grego;
    if (!this.quemEscolhePresente) return false;
    let quem = null;
    if (this.fase === 'presenteEntregando') {
      const naSala = P.alvos.filter((id) => this.podeReceberPresente(id));
      quem = sortear(naSala.length ? naSala : P.alvos, this.rng);
    }
    P.automatico = true;
    this.decidirPresente(quem);
    return true;
  }

  /** O presente abre na mão de quem ficou: só agora se sabe o que tinha dentro e os pontos entram. */
  revelarPresente() {
    const P = this.grego;
    if (this.fase !== 'presenteAbrindo' || !P || P.revelado) return false;
    const dono = P.caminho.at(-1);
    const j = this.jogadores.get(dono);
    this.guardarPosicoes();
    let pontos = PONTOS.presente * (this.rodada?.dobro ? 2 : 1);
    let escudo = false;
    if (P.bomba) {
      const risco = perdaLimitada(PONTOS.presente, this.saldo(dono), this.rodada?.dobro);
      escudo = !j.saiu && this.usarEscudo(dono, risco);
      pontos = risco && !escudo ? -risco : 0;
    }
    if (j.saiu) pontos = 0; // saiu da partida com o presente na mão
    this.somar(dono, pontos);
    this.resultado = {
      porJogador: { [dono]: { respondeu: true, acertou: !P.bomba, pontos, escudo } },
      presente: { dono, bomba: P.bomba, pontos, escudo },
    };
    P.revelado = true;
    this.mudou();
    return true;
  }

  // ------------------------------------------------------------ Time contra Time (rodada)

  /** Começo da rodada: sorteia os dois times. Com menos de 4 na sala a rodada é pulada. */
  iniciarTimes() {
    const presentes = this.ativos().filter((id) => this.jogadores.get(id).conectado);
    if (presentes.length < TIMES_MIN_JOGADORES) {
      this.fase = 'fimRodada';
      return;
    }
    this.times = {
      ids: dividirTimes(presentes, this.rng), sorteio: 1,
      placar: [{ acertos: 0, possiveis: 0 }, { acertos: 0, possiveis: 0 }], revelado: false,
    };
    this.resultado = null;
    this.prazo = null;
    this.duracao = null;
    this.fase = 'timesSorteio';
  }

  /** Quem dirige pode sortear de novo, só antes da primeira pergunta. A divisão nova é sempre outra. */
  sortearTimes(id) {
    const T = this.times;
    if (id !== this.diretor || this.fase !== 'timesSorteio' || this.pausa || !T) return { ok: false, erro: 'nao-pode' };
    const presentes = this.ativos().filter((x) => this.jogadores.get(x).conectado);
    if (presentes.length < TIMES_MIN_JOGADORES) return { ok: false, erro: 'falta-gente' };
    let novo = dividirTimes(presentes, this.rng);
    for (let k = 0; k < 20 && mesmaDivisao(novo, T.ids); k += 1) novo = dividirTimes(presentes, this.rng);
    T.ids = novo;
    T.sorteio += 1;
    this.mudou();
    return { ok: true };
  }

  /** Um dos times ficou sem ninguém conectado? */
  timeVazio() {
    return Boolean(this.times) && this.times.ids.some((ids) => !ids.some((id) => this.jogadores.get(id)?.conectado));
  }

  /**
   * Fecha a pergunta para os times: soma os acertos e as respostas possíveis. Quem estava sem
   * conexão e não respondeu não conta (nem como acerto nem como erro).
   */
  pontuarTimes(porJogador) {
    const T = this.times;
    const antes = T.placar.map((x) => ({ ...x }));
    const pergunta = T.ids.map((ids) => {
      const contam = ids.filter((id) => porJogador[id] && (porJogador[id].respondeu || this.jogadores.get(id).conectado));
      return { acertos: contam.filter((id) => porJogador[id].acertou).length, possiveis: contam.length };
    });
    T.placar = antes.map((x, k) => ({ acertos: x.acertos + pergunta[k].acertos, possiveis: x.possiveis + pergunta[k].possiveis }));
    return { pergunta, antes, placar: T.placar.map((x) => ({ ...x })) };
  }

  /** Acabou a última pergunta (ou um time ficou vazio): a TV mostra o placar final e revela o vencedor. */
  fecharTimes() {
    this.resultado = null;
    this.prazo = null;
    this.duracao = null;
    this.times.vazio = this.timeVazio();
    this.fase = 'timesResultado';
  }

  /** A TV faz a revelação: só agora o bônus entra, para quem é do time vencedor e está conectado. */
  revelarTimes() {
    const T = this.times;
    if (this.fase !== 'timesResultado' || !T || T.revelado) return false;
    this.guardarPosicoes();
    const vencedores = T.vazio ? [] : timesVencedores(T.placar);
    const bonus = PONTOS.times * (this.rodada?.dobro ? 2 : 1);
    const porJogador = {};
    T.ids.forEach((ids, k) => {
      for (const id of ids) {
        const j = this.jogadores.get(id);
        if (!j) continue;
        const ganhou = vencedores.includes(k);
        const pontos = ganhou && j.conectado ? bonus : 0;
        this.somar(id, pontos);
        porJogador[id] = { respondeu: true, acertou: ganhou, pontos, sequencia: j.sequencia };
      }
    });
    T.revelado = true;
    this.resultado = { porJogador, times: { vencedores, bonus, vazio: T.vazio, empate: vencedores.length === 2 } };
    this.mudou();
    return true;
  }

  // ------------------------------------------------------------ Quem Escreveu? (rodada)

  /**
   * Começo da rodada: os jogadores da sala jogam ao mesmo tempo. Cada "pergunta" é pessoal; todos
   * respondem escondido, as respostas aparecem embaralhadas (sem autor) e a turma adivinha
   * quem escreveu cada uma. Com menos de 3 na sala a rodada é pulada.
   */
  iniciarQE() {
    const ids = this.ativos().filter((id) => this.jogadores.get(id).conectado);
    if (ids.length < QE_MIN_JOGADORES) {
      this.fase = 'fimRodada';
      return;
    }
    this.qe = {
      ids, inscritos: ids.slice(), jogo: 0, totalJogos: this.rodada.perguntas.length, texto: '', etapa: 'espera',
      respostas: {}, recusadas: new Set(), itens: [], autores: [], item: 0, votos: {}, todosVotos: [], revelado: false,
    };
    this.novaPerguntaQE();
  }

  /** Abre a pergunta seguinte (a TV só abre o relógio depois da fala). */
  novaPerguntaQE() {
    const Q = this.qe;
    Q.ids = this.quemSegue(Q.inscritos);
    if (Q.ids.length < QE_MIN_JOGADORES) { this.semGente(); return; }
    Q.jogo += 1;
    this.perguntaIdx = Q.jogo - 1;
    Q.texto = this.rodada.perguntas[Q.jogo - 1].texto;
    Q.etapa = 'espera';
    Q.respostas = {};
    Q.recusadas = new Set();
    Q.itens = [];
    Q.autores = [];
    Q.item = 0;
    Q.votos = {};
    Q.todosVotos = [];
    Q.revelado = false;
    this.resultado = null;
    this.prazo = null;
    this.duracao = null;
    this.fase = 'qeEscrevendo';
  }

  /** A TV abre o relógio da escrita ou da votação da resposta atual (depois da fala do Zé). */
  abrirQE(agora) {
    const Q = this.qe;
    if (!Q || Q.etapa !== 'espera') return false;
    if (this.fase === 'qeEscrevendo') {
      Q.etapa = 'escrevendo';
      this.duracao = segundosMs(TEMPO_ESCREVER_QE, this.config.tempo);
    } else if (this.fase === 'qeVotando') {
      Q.etapa = 'votando';
      this.duracao = segundosMs(TEMPO_VOTO_QE, this.config.tempo);
    } else return false;
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  /** Em quem cada um pode votar (na ordem da sala, sem mim): o celular vota pelo número. Em equipes, a equipe do autor. */
  candidatosQE(id) {
    const Q = this.qe;
    if (!Q) return [];
    const autor = Q.autores[Q.item];
    return Q.ids.filter((x) => x !== id && (!this.equipes || this.ladoDe(x) === this.ladoDe(autor)));
  }

  /** De que equipe é quem escreveu a resposta da vez. (No espelho do computador só vem o `lado`.) */
  ladoDoAutor() { return this.qe.lado ?? this.ladoDe(this.qe.autores[this.qe.item]); }

  /** Quem vota na resposta atual: a sala toda, menos o autor dela (em equipes, só a rival do autor). */
  votantesQE() {
    const Q = this.qe;
    return this.contra(Q.autores[Q.item], Q.ids).filter((id) => this.jogadores.get(id)?.conectado);
  }

  /** Todos os que ainda estão na sala já mandaram a resposta (ou o voto da resposta atual)? */
  todosQEResponderam() {
    const Q = this.qe;
    if (this.fase === 'qeVotando') return this.votantesQE().every((id) => id in Q.votos);
    return Q.ids.filter((id) => this.jogadores.get(id)?.conectado).every((id) => id in Q.respostas);
  }

  /**
   * O celular manda a resposta (texto) ou o voto (número do candidato ou id). Resposta vazia não
   * vale; o autor não vota na própria resposta e ninguém vota em si mesmo.
   */
  responderQE(id, valor) {
    const Q = this.qe;
    if (!Q || this.pausa) return { ok: false, erro: 'fora-de-hora' };
    if (!Q.ids.includes(id) || !this.jogadores.get(id)?.conectado) return { ok: false, erro: 'nao-participa' };
    if (this.fase === 'qeEscrevendo' && Q.etapa === 'escrevendo') {
      if (id in Q.respostas) return { ok: false, erro: 'ja-respondeu' };
      const v = validarRespostaQE(valor);
      if (!v.ok) {
        Q.recusadas.add(id);
        this.mudou();
        return { ok: false, erro: v.erro };
      }
      Q.respostas[id] = v.texto;
      Q.recusadas.delete(id);
      if (this.todosQEResponderam()) this.fecharEscritaQE();
      else this.mudou();
      return { ok: true };
    }
    if (this.fase === 'qeVotando' && Q.etapa === 'votando') {
      if (id === Q.autores[Q.item]) return { ok: false, erro: 'autor' };
      if (!this.votantesQE().includes(id)) return { ok: false, erro: 'nao-participa' };
      if (id in Q.votos) return { ok: false, erro: 'ja-respondeu' };
      const lista = this.candidatosQE(id);
      const alvo = typeof valor === 'string' ? valor : lista[Number(valor)];
      if (alvo === id) return { ok: false, erro: 'em-si-mesmo' };
      if (!lista.includes(alvo)) return { ok: false, erro: 'invalido' };
      Q.votos[id] = alvo;
      if (this.todosQEResponderam()) this.fecharVotoQE();
      else this.mudou();
      return { ok: true };
    }
    return { ok: false, erro: 'fora-de-hora' };
  }

  /**
   * Acabou a escrita: as respostas válidas são embaralhadas (no máximo QE_MAX_RESPOSTAS, sorteadas)
   * e a votação começa pela primeira. Com menos de 2 respostas não há o que adivinhar.
   */
  fecharEscritaQE() {
    const Q = this.qe;
    if (this.fase !== 'qeEscrevendo' || !Q || Q.etapa !== 'escrevendo') return false;
    let autores = embaralhar(Q.ids.filter((id) => id in Q.respostas), this.rng);
    // em equipes só a rival vota: precisa haver quem vote e mais alguém do lado do autor, e os lados se revezam
    if (this.equipes) autores = intercalar(autores.filter((id) => this.aliados(id, Q.ids).length && this.contra(id, Q.ids).length), (id) => this.ladoDe(id));
    autores = autores.slice(0, QE_MAX_RESPOSTAS);
    this.prazo = null;
    this.duracao = null;
    if (autores.length < 2) {
      Q.etapa = 'vazio';
      Q.itens = [];
      Q.autores = [];
      this.fase = 'qeVazio';
    } else {
      Q.autores = autores;
      Q.itens = autores.map((a) => ({ texto: Q.respostas[a] }));
      Q.item = 0;
      Q.votos = {};
      Q.todosVotos = [];
      Q.etapa = 'espera';
      this.fase = 'qeVotando';
    }
    this.mudou();
    return true;
  }

  /**
   * Acabou a votação da resposta: guarda os votos e passa para a próxima resposta, SEM revelar nada.
   * Só depois que todas as respostas foram votadas começa a revelação (uma a uma, `seguirQE`): assim
   * ninguém descobre o autor das últimas respostas por eliminação dos que já apareceram.
   */
  fecharVotoQE() {
    const Q = this.qe;
    if (this.fase !== 'qeVotando' || !Q || Q.etapa !== 'votando') return false;
    Q.todosVotos[Q.item] = { ...Q.votos };
    this.prazo = null;
    this.duracao = null;
    if (Q.item < Q.itens.length - 1) {
      Q.item += 1;
      Q.votos = {};
      Q.etapa = 'espera';
      this.fase = 'qeVotando';
    } else {
      this.prepararRevelacaoQE(0);
    }
    this.mudou();
    return true;
  }

  /**
   * Apura a resposta `item` com os votos guardados, mas ainda não dá pontos nem entrega o autor
   * (isso só sai em `revelarQE`, no momento da revelação na TV).
   */
  prepararRevelacaoQE(item) {
    const Q = this.qe;
    const autor = Q.autores[item];
    const votos = Q.todosVotos[item] ?? {};
    const ap = apurarRespostaQE(Q.ids, autor, votos);
    const mult = this.rodada?.dobro ? 2 : 1;
    const pontosAutor = ap.enganados.length * PONTOS.quemEscreveuEnganou * mult;
    const porJogador = {};
    for (const id of Q.ids) {
      const acertou = ap.acertaram.includes(id);
      const enganado = ap.enganados.includes(id);
      const pontos = (acertou ? PONTOS.quemEscreveuAcerto * mult : 0) + (id === autor ? pontosAutor : 0);
      porJogador[id] = { respondeu: id in votos, voto: votos[id] ?? null, acertou, enganado, pontos, autor: id === autor };
    }
    const ultimoItem = item >= Q.itens.length - 1;
    Q.item = item;
    Q.votos = { ...votos };
    Q.revelado = false;
    this.resultado = {
      porJogador,
      qe: {
        jogo: Q.jogo, totalJogos: Q.totalJogos, item, totalItens: Q.itens.length, ultimoItem,
        fim: ultimoItem && Q.jogo >= Q.totalJogos, mult, texto: Q.itens[item].texto,
        autor, votos: { ...votos }, acertaram: ap.acertaram, enganados: ap.enganados, pontosAutor,
      },
    };
    Q.etapa = 'resultado';
    this.fase = 'qeRevelando';
  }

  /** A TV faz a revelação: só agora o autor vira público e os pontos entram. */
  revelarQE() {
    const Q = this.qe;
    if (this.fase !== 'qeRevelando' || !Q || Q.revelado || !this.resultado?.qe) return false;
    this.guardarPosicoes();
    for (const [id, r] of Object.entries(this.resultado.porJogador)) this.somar(id, r.pontos);
    Q.revelado = true;
    this.mudou();
    return true;
  }

  /** Depois de revelar uma resposta: a próxima revelação, a próxima pergunta ou o fim da rodada. */
  seguirQE() {
    const Q = this.qe;
    const r = this.resultado?.qe;
    if (this.fase === 'qeVazio') {
      if (Q.jogo >= Q.totalJogos) this.fase = 'fimRodada';
      else this.novaPerguntaQE();
      return;
    }
    this.revelarQE();
    if (r?.fim) this.fase = 'fimRodada';
    else if (r?.ultimoItem) this.novaPerguntaQE();
    else this.prepararRevelacaoQE(Q.item + 1); // a próxima resposta da revelação (a votação já acabou)
  }

  /** Relógio da escrita e da votação. */
  tiqueQE(agora) {
    const Q = this.qe;
    if (!Q || Q.etapa === 'espera' || this.prazo == null || agora < this.prazo) return false;
    return this.fase === 'qeEscrevendo' ? this.fecharEscritaQE() : this.fecharVotoQE();
  }

  // ------------------------------------------------------------ Cassino (rodada)

  /** Modo Equipes: só sobrou gente do mesmo lado (não há contra quem jogar). */
  soUmaEquipe(ids) {
    return Boolean(this.equipes) && new Set(ids.map((id) => this.ladoDe(id))).size === 1;
  }

  /** Quem está na sala e joga o Cassino agora. */
  presentesCassino() {
    return this.ativos().filter((id) => this.jogadores.get(id).conectado);
  }

  /** Quem joga em cada fase: a mesa toda no tema, quem foi na pergunta, quem ficou na resposta. */
  participantesCassino() {
    const C = this.cassino;
    if (this.fase === 'cassinoMinima' || this.fase === 'cassinoIr') return C.ids.slice();
    if (this.fase === 'cassinoAposta' || this.fase === 'cassinoPaga') return C.foram.slice();
    return C.ficaram.slice();
  }

  /** Tudo o que está no pote agora. */
  poteCassino() {
    return Object.values(this.cassino?.posto ?? {}).reduce((a, b) => a + b, 0);
  }

  /** Começa a mão (uma pergunta): revezando, um jogador abre; a fase do tema mostra só o tema. */
  abrirMesaCassino() {
    const presentes = this.presentesCassino();
    if (this.perguntaIdx <= 0 || !this.ordemCassino.length) this.ordemCassino = presentes.slice();
    const abre = quemAbreCassino(this.ordemCassino, this.perguntaIdx, (id) => presentes.includes(id));
    this.cassino = {
      n: this.perguntaIdx + 1, total: this.rodada.perguntas.length, ids: presentes, abre,
      passo: 'minima', etapa: 'espera', minima: null, posto: {}, foram: abre ? [abre] : [], recusaram: [],
      decisoesTema: {}, pendentes: {}, apostas: {}, mesa: null, decidem: [], decisoesPaga: {}, correram: [], ficaram: [],
    };
    this.prazo = null;
    this.duracao = null;
    if (presentes.length < CASSINO_MIN_JOGADORES || !abre) this.finalizarCassinoSemPergunta('poucos');
    else this.fase = 'cassinoMinima';
  }

  /** A TV abre o relógio do passo (depois da fala do Zé). */
  abrirCassino(agora) {
    const C = this.cassino;
    if (!C || !FASES_CASSINO.includes(this.fase) || C.etapa !== 'espera') return false;
    C.etapa = 'aberta';
    this.duracao = tempoApostaMs(this.config.tempo);
    this.prazo = agora + this.duracao;
    this.mudou();
    return true;
  }

  /** Quem precisa decidir neste passo. */
  quemDecideCassino() {
    const C = this.cassino;
    if (!C) return [];
    if (this.fase === 'cassinoMinima') return C.abre ? [C.abre] : [];
    if (this.fase === 'cassinoIr') return C.ids.filter((id) => id !== C.abre);
    if (this.fase === 'cassinoAposta') return C.foram.slice();
    if (this.fase === 'cassinoPaga') return C.decidem.slice();
    return [];
  }

  /** Quanto este jogador ainda pode pôr no pote (ninguém fica abaixo de zero, como na Aposta). */
  livreCassino(id) {
    return Math.max(0, this.saldo(id) - (this.cassino?.posto[id] ?? 0));
  }

  /** Põe `valor` no pote. O valor é cheio; o que se perde na mão é que fica limitado aos pontos (`pontosDaMao`). */
  poteAdd(id, valor) {
    const C = this.cassino;
    C.posto[id] = (C.posto[id] ?? 0) + valor;
    return valor;
  }

  /**
   * O celular manda a decisão do passo: o valor (aposta mínima e aposta da pergunta: 50, 100, 250
   * ou 500), 'ir' / 'fora' (fase do tema) ou 'pagar' / 'correr' (fase da pergunta). Fica secreta
   * até o passo fechar.
   */
  decidirCassino(id, valor) {
    const C = this.cassino;
    if (!C || !FASES_CASSINO.includes(this.fase) || C.etapa !== 'aberta' || this.pausa) return { ok: false, erro: 'fora-de-hora' };
    if (!this.quemDecideCassino().includes(id) || !this.jogadores.get(id)?.conectado) return { ok: false, erro: 'nao-participa' };
    if (id in C.pendentes) return { ok: false, erro: 'ja-decidiu' };
    const dinheiro = this.fase === 'cassinoMinima' || this.fase === 'cassinoAposta';
    const validos = dinheiro ? VALORES_CASSINO : this.fase === 'cassinoIr' ? ['ir', 'fora'] : ['pagar', 'correr'];
    if (!validos.includes(valor)) return { ok: false, erro: 'invalido' };
    C.pendentes[id] = valor;
    const todos = this.quemDecideCassino().filter((x) => this.jogadores.get(x).conectado).every((x) => x in C.pendentes);
    if (todos) this.fecharCassino();
    else this.mudou();
    return { ok: true, fechou: todos };
  }

  /**
   * Acabou o tempo (ou todos decidiram): quem não decidiu fica com o padrão (abertura: 50; tema: não
   * ir; aposta: 50; pagar: correr) e o passo é apurado. O que entra no pote sai dos pontos só na
   * resolução da mão.
   */
  fecharCassino() {
    const C = this.cassino;
    if (!C || !FASES_CASSINO.includes(this.fase) || C.etapa !== 'aberta') return false;
    const padrao = { cassinoMinima: 50, cassinoIr: 'fora', cassinoAposta: 50, cassinoPaga: 'correr' }[this.fase];
    for (const id of this.quemDecideCassino()) if (!(id in C.pendentes)) C.pendentes[id] = padrao;
    this.prazo = null;
    this.duracao = null;
    if (this.fase === 'cassinoMinima') {
      C.minima = C.pendentes[C.abre];
      this.poteAdd(C.abre, C.minima);
      C.pendentes = {};
      if (C.ids.length < CASSINO_MIN_JOGADORES) { this.finalizarCassinoSemPergunta('ninguemFoi'); return true; }
      this.entrarPassoCassino('cassinoIr', 'ir');
      return true;
    }
    if (this.fase === 'cassinoIr') {
      for (const id of this.quemDecideCassino()) {
        const vai = C.pendentes[id] === 'ir';
        C.decisoesTema[id] = vai ? 'ir' : 'fora';
        if (vai) { C.foram.push(id); this.poteAdd(id, C.minima); } else C.recusaram.push(id);
      }
    } else if (this.fase === 'cassinoAposta') {
      C.apostas = { ...C.pendentes };
      C.mesa = mesaDasApostas(C.apostas);
      C.decidem = C.foram.filter((id) => C.apostas[id] < C.mesa);
      C.ficaram = C.foram.filter((id) => C.apostas[id] === C.mesa);
      for (const id of C.ficaram) this.poteAdd(id, C.mesa);
    } else if (this.fase === 'cassinoPaga') {
      const pagaram = new Set(C.decidem.filter((id) => C.pendentes[id] === 'pagar'));
      for (const id of C.decidem) {
        C.decisoesPaga[id] = pagaram.has(id) ? 'pagar' : 'correr';
        if (pagaram.has(id)) this.poteAdd(id, C.mesa); else C.correram.push(id);
      }
      C.ficaram = C.foram.filter((id) => C.ficaram.includes(id) || pagaram.has(id));
    }
    C.pendentes = {};
    C.etapa = 'resultado';
    this.mudou();
    return true;
  }

  entrarPassoCassino(fase, passo) {
    const C = this.cassino;
    C.passo = passo;
    C.etapa = 'espera';
    this.prazo = null;
    this.duracao = null;
    this.fase = fase;
  }

  /** A TV acabou de mostrar o resultado do passo: vem o próximo (ou a pergunta, ou o fim da mão). */
  seguirCassino() {
    const C = this.cassino;
    if (!C || C.etapa !== 'resultado') return false;
    if (this.fase === 'cassinoIr') {
      if (C.foram.length < 2 || this.soUmaEquipe(C.foram)) this.finalizarCassinoSemPergunta('ninguemFoi');
      else this.entrarPassoCassino('cassinoAposta', 'aposta');
    } else if (this.fase === 'cassinoAposta' && C.decidem.length) {
      this.entrarPassoCassino('cassinoPaga', 'paga');
    } else if (C.ficaram.length <= 1 || this.soUmaEquipe(C.ficaram)) {
      this.finalizarCassinoSemPergunta('sozinho');
    } else {
      // quem ficou vê as alternativas e responde (lendo → respondendo → revelando, como nas outras rodadas)
      C.passo = 'pergunta';
      this.fase = 'lendo';
    }
    return true;
  }

  /** A mão acaba sem pergunta: todos correram (o que apostou mais leva o pote) ou ninguém quis ir. */
  finalizarCassinoSemPergunta(motivo) {
    const C = this.cassino;
    this.guardarPosicoes();
    // em equipes pode sobrar mais de um aliado: leva quem apostou a mesa
    const vencedor = motivo === 'sozinho' ? C.ficaram.find((id) => C.apostas[id] === C.mesa) ?? C.ficaram[0] : null;
    const pote = vencedor ? this.poteCassino() : 0;
    const porJogador = {};
    for (const id of this.ordemDosPontos(C.ids, (x) => x === vencedor)) {
      // sem vencedor, quem pôs recupera; em equipes, o aliado que ficou na mesa também não perde (o pote é da equipe)
      const perde = vencedor && !C.ficaram.includes(id) ? (C.posto[id] ?? 0) : 0;
      const parte = id === vencedor ? pote : 0;
      const pontos = pontosDaMao(parte, perde, this.saldo(id));
      this.somar(id, pontos);
      porJogador[id] = {
        respondeu: false, valor: null, ms: null, acertou: id === vencedor, pontos, posto: C.posto[id] ?? 0, parte,
        correu: C.correram.includes(id), fora: C.recusaram.includes(id), jogou: C.foram.includes(id), sequencia: this.jogadores.get(id).sequencia,
      };
    }
    this.resultado = {
      porJogador, distribuicao: null, maisPerto: [], berlinda: null, ultimo: null, roubo: null, primeiroLeva: null, mini: null, x1: null,
      cassino: {
        semPergunta: true, motivo, pote, mesa: C.mesa, minima: C.minima, abre: C.abre,
        ganhadores: vencedor ? [vencedor] : [], partes: vencedor ? { [vencedor]: pote } : {},
        correram: C.correram.slice(), recusaram: C.recusaram.slice(), ficaram: C.ficaram.slice(), nenhumAcertou: false,
      },
    };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'revelando';
    this.mudou();
    return true;
  }

  /**
   * Acabou a pergunta: quem acertou divide o pote inteiro (partes múltiplas de 10; a sobra vai para quem
   * acertou mais rápido, e o que a pessoa pôs não é descontado), quem errou perde o que pôs, quem correu perdeu a aposta do tema e quem
   * não foi não ganha nem perde. Ninguém acertou: o pote some.
   */
  fecharRespostasCassino(ids) {
    const C = this.cassino;
    const acertaram = ids.filter((id) => this.respostas.has(id) && this.avaliar(this.respostas.get(id)).acertou)
      .sort((a, b) => this.respostas.get(a).ms - this.respostas.get(b).ms);
    const pote = this.poteCassino();
    const partes = dividirPote(pote, acertaram);
    const porJogador = {};
    for (const id of this.ordemDosPontos(C.ids, (x) => acertaram.includes(x))) {
      const j = this.jogadores.get(id);
      const r = this.respostas.get(id);
      const posto = C.posto[id] ?? 0;
      const pontos = pontosDaMao(partes[id] ?? 0, posto, this.saldo(id));
      this.somar(id, pontos);
      porJogador[id] = {
        respondeu: Boolean(r), valor: r ? r.valor : null, ms: r ? r.ms : null, pistaIdx: null, comDica: false, km: null,
        acertou: acertaram.includes(id), pontos, posto, parte: partes[id] ?? 0, maisPerto: false, sequencia: j.sequencia,
        correu: C.correram.includes(id), fora: C.recusaram.includes(id), jogou: ids.includes(id),
      };
    }
    const distribuicao = [0, 0, 0, 0];
    for (const r of this.respostas.values()) distribuicao[r.valor] += 1;
    this.resultado = {
      porJogador, distribuicao, maisPerto: [], berlinda: null, ultimo: null, roubo: null, primeiroLeva: null, mini: null, x1: null,
      cassino: {
        semPergunta: false, motivo: acertaram.length ? 'dividiu' : 'ninguemAcertou', pote, mesa: C.mesa, minima: C.minima, abre: C.abre,
        ganhadores: acertaram, partes, correram: C.correram.slice(), recusaram: C.recusaram.slice(), ficaram: ids.slice(),
        nenhumAcertou: !acertaram.length,
      },
    };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'revelando';
    this.mudou();
    return true;
  }

  /** Relógio de cada passo: acabou o tempo, vale o padrão de quem não decidiu. */
  tiqueCassino(agora) {
    const C = this.cassino;
    if (!C || C.etapa !== 'aberta' || this.prazo == null || agora < this.prazo) return false;
    return this.fecharCassino();
  }

  // ------------------------------------------------------------ quem caiu não segura o jogo

  /**
   * De quem o jogo está esperando resposta, aposta, voto ou escolha agora (só quem ainda não mandou).
   * Null: a fase não espera ninguém. O Genius, o relâmpago e o balão cuidam disso no próprio relógio.
   */
  esperados() {
    if (this.prazo == null) return null;
    const faltam = (ids, feitos) => ids.filter((id) => !(feitos instanceof Map ? feitos.has(id) : id in feitos));
    const { x1, boom, impostor: I, qe: Q, cassino: C, campainha, lorota, rabisco } = this;
    switch (this.fase) {
      case 'equipesNome': return this.equipes.lideres.filter((id, lado) => id && !this.equipes.nomes[lado]);
      case 'apostando': return faltam(this.apostadores(), this.apostas);
      case 'roubando': return this.resultado?.roubo && !this.resultado.roubo.feito ? [this.resultado.roubo.ladrao] : null;
      case 'coringa': return this.coringa?.escolhido ? null : [this.coringa.quem];
      case 'desafiando': return x1.escolhido ? null : [x1.desafiante];
      case 'x1Votando': case 'pistasVotando': return this.votosDuelo.fechado ? null
        : faltam(this.ativos().filter((id) => !this.duplaDoDuelo().includes(id)), this.votosDuelo.palpites);
      case 'presenteEntregando': case 'presenteDecidindo': return this.quemEscolhePresente ? [this.quemEscolhePresente] : null;
      case 'escolhendoCodigo': return faltam(boom.ids, boom.codigos);
      case 'chutandoBoom': return faltam(this.contra(boom.alvo, boom.ids), boom.atuais);
      case 'impostorEscrevendo': return faltam(I.ids, I.palavras[I.volta - 1]);
      case 'impostorVotando': return faltam(this.votantesImpostor(), I.votos);
      case 'qeEscrevendo': return faltam(Q.ids, Q.respostas);
      case 'qeVotando': return faltam(this.contra(Q.autores[Q.item], Q.ids), Q.votos);
      case 'cassinoMinima': case 'cassinoIr': case 'cassinoAposta': case 'cassinoPaga':
        return faltam(this.quemDecideCassino(), C.pendentes);
      case 'respondendo':
        if (this.bomba) return null;
        if (campainha) return campainha.vez ? [campainha.vez] : null; // ninguém é obrigado a apertar
        if (this.duelo) return [this.daVez];
        // um dos dois do X1 saiu da partida: o duelo acaba já
        if (x1?.duelo && !this.desempate && x1.duelo.ids.some((id) => this.jogadores.get(id)?.saiu)) return [];
        if (lorota?.etapa === 'votar') return faltam(this.participantes(), lorota.votos);
        return faltam(this.participantes().filter((id) => id !== rabisco?.desenhista), this.respostas);
      default: return null;
    }
  }

  /** Está na sala, ou caiu agora mesmo (a conexão pode só ter piscado). */
  presente(id, agora) {
    const j = this.jogadores.get(id);
    return Boolean(j) && (j.conectado || (j.caiuEm != null && agora - j.caiuEm < GRACA_MS));
  }

  /** Todos os que faltavam caíram ou saíram: não adianta esperar o tempo acabar. */
  ninguemFalta(agora) {
    if (!this.diretor) return false; // caiu todo mundo: o jogo não sai correndo sozinho
    const faltam = this.esperados();
    return faltam != null && !faltam.some((id) => this.presente(id, agora));
  }

  /** Fecha a espera como se o tempo tivesse acabado. */
  fecharSemQuemCaiu(agora) {
    switch (this.fase) {
      case 'equipesNome': return this.fecharNomes();
      case 'apostando': return this.fecharApostas();
      case 'roubando': return this.jogadores.get(this.resultado.roubo.ladrao)?.saiu ? this.cancelarRoubo() : this.roubarSozinho();
      case 'coringa': return this.coringaSozinho();
      // quem ia desafiar caiu: a vez passa para o próximo (ele ainda pode duelar se voltar)
      case 'desafiando': this.proximoX1(); this.mudou(); return true;
      case 'x1Votando': case 'pistasVotando': return this.fecharVotosDuelo();
      case 'presenteEntregando': case 'presenteDecidindo': return this.presenteSozinho();
      case 'escolhendoCodigo': return this.codigosSozinhos();
      case 'chutandoBoom': return this.fecharChutes();
      case 'impostorEscrevendo': return this.fecharEscritaImpostor();
      case 'impostorVotando': return this.fecharVotacaoImpostor();
      case 'qeEscrevendo': return this.fecharEscritaQE();
      case 'qeVotando': return this.fecharVotoQE();
      case 'respondendo': return this.acabouOTempo(agora);
      default: return this.fecharCassino();
    }
  }

  /** O ladrão saiu da partida antes de escolher: ninguém é roubado e o jogo segue. */
  cancelarRoubo() {
    this.resultado.roubo = null;
    this.prazo = null;
    this.duracao = null;
    this.seguir();
    this.mudou();
    return true;
  }

  /** Chamar a cada ~200 ms na TV: fecha quando acaba o tempo (no duelo, passa a vez). */
  tique(agora) {
    if (this.pausa) return false;
    this.tirarQuemCaiu(agora);
    if (this.fase === 'equipesNome') this.trocarLiderQueCaiu(agora);
    if (this.ninguemFalta(agora)) return this.fecharSemQuemCaiu(agora);
    // Alternativas Sumindo: a cada passo some uma errada (a tela e os celulares precisam saber)
    if (this.fase === 'respondendo' && this.mini?.tipo === 'sumindo') {
      const n = this.sumidas(agora).length;
      if (n !== (this.mini.vistas ?? 0)) { this.mini.vistas = n; this.mudou(); }
    }
    if (this.fase === 'equipesNome') {
      if (this.prazo == null || agora < this.prazo) return false;
      return this.fecharNomes();
    }
    if (this.fase === 'apostando') {
      if (this.prazo == null || agora < this.prazo) return false;
      return this.fecharApostas();
    }
    if (this.fase === 'roubando') {
      if (this.prazo == null || agora < this.prazo) return false;
      return this.roubarSozinho();
    }
    if (this.fase === 'desafiando') {
      if (this.prazo == null || agora < this.prazo) return false;
      return this.desafiarSozinho();
    }
    if (FASES_VOTO_DUELO.includes(this.fase)) {
      if (this.prazo == null || agora < this.prazo) return false;
      return this.fecharVotosDuelo();
    }
    if (this.fase === 'presenteEntregando' || this.fase === 'presenteDecidindo') {
      if (this.prazo == null || agora < this.prazo) return false;
      return this.presenteSozinho();
    }
    if (this.fase === 'escolhendoCodigo') {
      if (this.prazo == null || agora < this.prazo) return false;
      return this.codigosSozinhos();
    }
    if (this.fase === 'coringa') {
      if (this.prazo == null || agora < this.prazo) return false;
      return this.coringaSozinho();
    }
    if (this.fase === 'relampago') return this.tiqueRelampago(agora);
    if (this.fase === 'geniusJogando') return this.tiqueGenius(agora);
    if (this.fase === 'impostorEscrevendo' || this.fase === 'impostorVotando') return this.tiqueImpostor(agora);
    if (this.fase === 'qeEscrevendo' || this.fase === 'qeVotando') return this.tiqueQE(agora);
    if (FASES_CASSINO.includes(this.fase)) return this.tiqueCassino(agora);
    if (this.fase === 'chutandoBoom') {
      if (this.prazo == null || agora < this.prazo) return false;
      return this.fecharChutes();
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
    return this.acabouOTempo(agora);
  }

  /** Fim do tempo de responder: na campainha conta como erro, no duelo passa a vez, no resto fecha. */
  acabouOTempo(agora) {
    if (this.campainha) {
      const c = this.campainha;
      // ninguém apertou, ou quem apertou não respondeu a tempo (conta como erro): acabou
      if (c.vez) c.tentativas.push({ id: c.vez, valor: null, acertou: false });
      c.vez = null;
      return this.fecharRespostas(agora);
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
    this.guardarPosicoes();
    if (this.campainha) return this.fecharCampainha();
    if (this.cassino && this.modo === 'cassino') return this.fecharRespostasCassino(ids);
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
        // em equipes, dois palpites igualmente bons: vale o mais rápido; ninguém respondeu, ninguém desempata
        const ms = (e) => (this.equipes ? this.respostas.get(e.id).ms : 0);
        this.desempate.ordem = erros.sort((a, b) => a.erro - b.erro || ms(a) - ms(b)).map((e) => e.id)
          .concat(this.equipes ? [] : ids.filter((id) => !this.respostas.has(id)));
      }
    }

    // Quem acertar primeiro leva: só o acerto mais rápido pontua
    const primeiroLeva = q.primeiroLeva && !this.desempate;
    const vencedorPrimeiro = primeiroLeva
      ? ids.filter((id) => this.respostas.has(id) && this.avaliar(this.respostas.get(id)).acertou)
        .sort((a, b) => this.respostas.get(a).ms - this.respostas.get(b).ms)[0] ?? null
      : null;

    // mini-games da múltipla escolha (o desempate nunca tem)
    const mini = this.desempate ? null : this.mini;
    const maisRapidoCerto = ids.filter((id) => this.respostas.has(id) && this.avaliar(this.respostas.get(id)).acertou)
      .sort((a, b) => this.respostas.get(a).ms - this.respostas.get(b).ms)[0] ?? null;

    for (const id of modo === 'aposta' ? this.ordemDosPontos(ids, (x) => this.avaliar(this.respostas.get(x)).acertou) : ids) {
      const j = this.jogadores.get(id);
      const r = this.respostas.get(id);
      const { acertou, base, km } = this.avaliar(r);
      let pontos = 0;
      let escudo = false;
      if (this.desempate || this.x1?.duelo) {
        pontos = 0; // no X1 os pontos vêm só no fim do duelo (abaixo)
      } else if (primeiroLeva) {
        // o primeiro acerto fechou a pergunta: quem ainda não tinha respondido não errou, e mantém a sequência
        if (id === vencedorPrimeiro) j.sequencia += 1;
        else if (r || !vencedorPrimeiro) j.sequencia = 0;
        pontos = id === vencedorPrimeiro ? (q.tipo === 'emoji' ? PONTOS.emojiRelampago : PONTOS.primeiroLeva) : 0;
      } else if (mini?.tipo === 'sumindo') {
        j.sequencia = acertou ? j.sequencia + 1 : 0;
        pontos = acertou ? PONTOS.sumindo[Math.min(2, Math.max(0, q.alternativas.length - (r.opcoes ?? q.alternativas.length)))] : 0;
      } else if (mini?.tipo === 'relampago') {
        j.sequencia = acertou ? j.sequencia + 1 : 0;
        pontos = acertou ? PONTOS.relampago : 0;
      } else if (mini?.tipo === 'dueloSurpresa') {
        pontos = id === maisRapidoCerto ? PONTOS.dueloSurpresa : 0;
      } else if (modo === 'aposta') {
        pontos = resultadoAposta(this.apostas.get(id) ?? 0, acertou, this.saldo(id));
        escudo = this.usarEscudo(id, -pontos);
        if (escudo) pontos = 0;
      } else if (modo === 'berlinda') {
        pontos = acertou ? PONTOS.berlindaSorteado : 0;
      } else if (modo === 'ultimo') {
        pontos = acertou ? PONTOS.ultimoSobreviveu : 0;
      } else if (q.tipo === 'vf' || q.tipo === 'antesdepois') {
        j.sequenciaVF = acertou ? j.sequenciaVF + 1 : 0;
        pontos = acertou ? (q.ouro ? PONTOS.ouro : pontosVF(j.sequenciaVF)) : 0;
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
      this.somar(id, pontos);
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
        escudo,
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
        this.somar(id, bonus);
        porJogador[id].pontos += bonus;
        porJogador[id].bonus = bonus;
      }
      ultimo = { eliminados, vivos, todosErraram, fim, campeoes };
    }

    // Ladrão de Pontos: quem acertou mais rápido rouba de alguém que tem pontos
    let roubo = null;
    if (modo === 'ladrao' && !this.desempate) {
      const ladrao = ids.filter((id) => porJogador[id].acertou).sort((a, b) => porJogador[a].ms - porJogador[b].ms)[0];
      if (ladrao && this.equipes) {
        // em equipes não tem escolha: rouba da rival, se ela tiver pontos
        const equipe = 1 - this.ladoDe(ladrao);
        if (this.equipes.pontos[equipe] > 0) roubo = { ladrao, equipe, alvos: [], vitima: null, valor: 0, feito: false };
      } else if (ladrao) {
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
        this.somar(id, pontos);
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
    const times = this.times && modo === 'times' ? this.pontuarTimes(porJogador) : null;
    const resMini = mini ? this.fecharMini(mini, ids, porJogador, maisRapidoCerto) : null;
    const x1 = this.x1?.duelo && !this.desempate ? this.pontoX1(ids, porJogador) : null;
    this.resultado = {
      porJogador, distribuicao, maisPerto, berlinda, ultimo, roubo,
      primeiroLeva: primeiroLeva ? { vencedor: vencedorPrimeiro } : null,
      mini: resMini,
      x1,
      times,
    };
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
      this.somar(id, pontos);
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
      this.somar(id, pontos);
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
      this.somar(id, pontos);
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

  /** Três Pistas: só quem acertou pontua (vale pela pista em que acertou), e quem votou nele. */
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
      this.somar(id, pontos);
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
      duelo: { ids: d.ids.slice(), tentativas: d.tentativas.map((t) => ({ ...t })), vencedor: certa?.id ?? null, pista: certa?.pista ?? null, palpites: this.pagarVotosDuelo(certa?.id ?? null) },
    };
    this.prazo = null;
    this.duracao = null;
    this.fase = 'revelando';
    this.mudou();
    return true;
  }

  get ultimaDaRodada() {
    if (this.modo === 'ultimo' && this.resultado?.ultimo?.fim) return true;
    if (this.modo === 'x1') {
      const sobra = this.livresX1().length;
      return Boolean(this.resultado?.x1?.fim) && (sobra === 0 || (sobra === 1 && this.x1.repescagem));
    }
    return this.perguntaIdx >= (this.rodada?.perguntas.length ?? 0) - 1;
  }

  /** A TV chama quando a fala/animação da fase atual terminou. */
  avancar() {
    switch (this.fase) {
      case 'equipesSorteio':
        this.pedirNomes();
        break;
      case 'equipesProntas':
        this.fase = 'aberturaRodada';
        break;
      case 'aberturaRodada':
        if (this.rodada.tipo === 'quemescreveu') {
          this.perguntaIdx = 0;
          this.iniciarQE();
          break;
        }
        if (this.rodada.tipo === 'impostor') {
          this.perguntaIdx = 0;
          this.iniciarImpostor();
          break;
        }
        if (this.rodada.tipo === 'presente') {
          this.perguntaIdx = 0;
          this.iniciarPresente();
          break;
        }
        if (this.rodada.tipo === 'genius') {
          this.perguntaIdx = 0;
          this.iniciarGenius();
          break;
        }
        if (this.rodada.tipo === 'codeboom') {
          this.perguntaIdx = 0;
          this.iniciarBoom();
          break;
        }
        if (this.rodada.tipo === 'x1') {
          // a ordem de quem escolhe é o placar de agora (antes da rodada: não entrega o placar secreto)
          // (em equipes a ordem é sorteada e reveza os lados)
          const ordem = this.equipes ? intercalar(embaralhar(this.ativos().filter((x) => this.jogadores.get(x).conectado), this.rng), (x) => this.ladoDe(x))
            : this.ranking().filter((j) => j.ativo && j.conectado).map((j) => j.id);
          this.x1 = { ordem, usados: [], desafiante: null, alvos: [], escolhido: null, duelo: null, automatico: false, repescagem: false, resultados: [] };
          this.perguntaIdx = -1;
          this.proximoX1();
          break;
        }
        this.perguntaIdx = 0;
        // Cassino: sem 2 jogadores na sala não tem pote; a rodada é pulada
        if (this.rodada.tipo === 'cassino' && this.presentesCassino().length < CASSINO_MIN_JOGADORES) {
          this.fase = 'fimRodada';
          break;
        }
        if (this.rodada.tipo === 'ultimo') {
          this.vivos = this.ativos().filter((id) => this.jogadores.get(id).conectado);
          this.inicioUltimo = this.vivos.length;
        }
        if (this.rodada.tipo === 'times') {
          this.iniciarTimes();
          break;
        }
        this.carregar(this.rodada.perguntas[0]);
        break;
      // o placar ao vivo fica na tela: o ranking inteiro só aparece no fim da rodada
      case 'revelando':
        // Vem pro X1: o duelo segue, ou vem o próximo desafio
        if (this.x1?.duelo && !this.desempate) {
          if (this.resultado?.x1?.fim) this.proximoX1();
          else this.proximaPerguntaX1();
          break;
        }
        // Ladrão de Pontos: antes da próxima pergunta, o roubo
        if (this.resultado?.roubo && !this.resultado.roubo.feito && !this.jogadores.get(this.resultado.roubo.ladrao)?.saiu) {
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
      case 'desafiando':
        if (!this.x1?.escolhido) return false;
        if (this.iniciarVotosDuelo('x1Votando')) break;
        this.comecarDueloX1();
        break;
      case 'x1Votando':
        if (!this.votosDuelo?.fechado) return false;
        this.comecarDueloX1();
        break;
      case 'pistasVotando':
        if (!this.votosDuelo?.fechado) return false;
        this.fase = 'lendo';
        break;
      case 'coringa':
        if (!this.coringa?.escolhido) return false;
        this.carregar(this.rodada.perguntas[this.perguntaIdx]);
        break;
      case 'escolhendoCodigo':
        // depois de fechada, quem estava fora e voltou nesse instante também ganha um código sorteado
        if (!this.boom.escolhaFechada && !this.todosEscolheramBoom()) return false;
        this.sortearCodigosQueFaltam();
        this.proximoAlvoBoom();
        break;
      case 'revelandoBoom':
        this.proximoAlvoBoom();
        break;
      case 'boomFinal':
        this.fase = 'fimRodada';
        break;
      case 'impostorMostrando':
        this.impostor.etapa = 'espera';
        if (this.impostor.volta === 1) {
          this.impostor.volta = 2;
          this.fase = 'impostorEscrevendo';
        } else {
          this.fase = 'impostorVotando';
        }
        break;
      case 'cassinoIr':
      case 'cassinoAposta':
      case 'cassinoPaga':
        if (!this.cassino || this.cassino.etapa !== 'resultado') return false;
        this.seguirCassino();
        break;
      case 'qeRevelando':
      case 'qeVazio':
        // pulou a revelação: ela acontece agora (os pontos só entram nela)
        this.seguirQE();
        break;
      case 'impostorResultado':
        // pulou a revelação: ela acontece agora (os pontos só entram nela)
        this.revelarImpostor();
        if (this.resultado?.impostor?.fim) this.fase = 'fimRodada';
        else this.novoJogoImpostor();
        break;
      case 'presenteEntregando':
        if (!this.grego?.decisao) return false;
        // quem ia receber saiu enquanto o presente estava a caminho: vem o próximo
        if (this.jogadores.get(this.grego.caminho.at(-1))?.saiu) this.novoPresente();
        else this.esperarEscolhaPresente('presenteDecidindo');
        break;
      case 'presenteDecidindo':
        if (!this.grego?.decisao) return false;
        if (this.jogadores.get(this.grego.caminho.at(-1))?.saiu) this.novoPresente();
        else this.fase = 'presenteAbrindo';
        break;
      case 'presenteAbrindo':
        // pulou a revelação: ela acontece agora (os pontos só entram nela)
        this.revelarPresente();
        this.novoPresente();
        break;
      case 'timesSorteio':
        // um time inteiro caiu antes de começar: não tem disputa
        if (this.timeVazio()) this.fecharTimes();
        else this.carregar(this.rodada.perguntas[0]);
        break;
      case 'timesResultado':
        // pulou a revelação: ela acontece agora (o bônus só entra nela)
        this.revelarTimes();
        this.fase = 'fimRodada';
        break;
      case 'geniusResultado':
        if (this.resultado?.genius?.fim) this.fase = 'fimRodada';
        else this.novaVoltaGenius();
        break;
      case 'ranking':
        this.perguntaIdx += 1;
        this.carregar(this.rodada.perguntas[this.perguntaIdx]);
        break;
      case 'fimRodada':
        if (this.rodadaIdx < this.rodadas.length - 1) {
          // mini-game relâmpago entre as duas rodadas (de vez em quando)
          if (!this.iniciarRelampago()) this.proximaRodada();
        } else {
          this.irParaFinal();
        }
        break;
      case 'relampago':
        if (this.relampago?.etapa !== 'resultado') return false;
        this.proximaRodada();
        break;
      default:
        return false;
    }
    this.mudou();
    return true;
  }

  /** Passa para a abertura da rodada seguinte. */
  proximaRodada() {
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
    this.x1 = null;
    this.boom = null;
    this.genius = null;
    this.impostor = null;
    this.qe = null;
    this.cassino = null;
    this.ordemCassino = [];
    this.times = null;
    this.grego = null;
    this.relampago = null;
    this.ativarTodos();
    this.fase = 'aberturaRodada';
  }

  /** Depois da resposta: próxima pergunta, fim da rodada ou (no desempate) o pódio. */
  seguir() {
    if (this.desempate) this.fase = 'podio';
    else if (this.modo === 'times' && (this.ultimaDaRodada || this.timeVazio())) this.fecharTimes();
    else if (this.ultimaDaRodada) this.fase = 'fimRodada';
    else {
      this.perguntaIdx += 1;
      const q = this.rodada.perguntas[this.perguntaIdx];
      // Coringa do Lanterna: antes desta pergunta, o último colocado escolhe o tema
      if (q.coringa && !q.coringaDe && this.prepararCoringa()) return;
      this.carregar(q);
    }
  }

  /** Ids empatados no 1º lugar (dois ou mais, com pontos); vazio se não há empate. Em equipes, as duas inteiras. */
  empatadosNoTopo() {
    if (this.equipes) {
      const empate = equipeNaFrente(this.equipes.pontos) == null && this.equipes.pontos[0] > 0;
      const jogam = empate ? this.ativos() : [];
      return new Set(jogam.map((id) => this.ladoDe(id))).size === 2 ? jogam : [];
    }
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
    if (this.fase === 'equipesNome') return { ok: this.fecharNomes() };
    if (this.fase === 'apostando') return { ok: this.fecharApostas() };
    if (this.fase === 'roubando' && !this.resultado?.roubo?.feito) return { ok: this.roubarSozinho() };
    if (this.fase === 'desafiando' && !this.x1?.escolhido) return { ok: this.desafiarSozinho() };
    if (FASES_VOTO_DUELO.includes(this.fase)) return { ok: this.fecharVotosDuelo() };
    if (this.quemEscolhePresente) return { ok: this.presenteSozinho() };
    if (this.fase === 'escolhendoCodigo' && !this.todosEscolheramBoom()) return { ok: this.codigosSozinhos() };
    if (this.fase === 'coringa' && !this.coringa?.escolhido) return { ok: this.coringaSozinho() };
    if (this.fase === 'chutandoBoom') return { ok: this.fecharChutes() };
    if (this.fase === 'geniusJogando' && this.genius) {
      const e = this.genius.etapa;
      if (e === 'espera') return { ok: this.abrirGenius(agora) };
      if (e === 'mostrando') return { ok: this.comecarRepetirGenius(agora) };
      return { ok: this.fecharVoltaGenius() };
    }
    if (FASES_CASSINO.includes(this.fase) && this.cassino) {
      const e = this.cassino.etapa;
      if (e === 'espera') return { ok: this.abrirCassino(agora) };
      if (e === 'aberta') return { ok: this.fecharCassino() };
      return { ok: this.avancar() };
    }
    if ((this.fase === 'qeEscrevendo' || this.fase === 'qeVotando') && this.qe) {
      if (this.qe.etapa === 'espera') return { ok: this.abrirQE(agora) };
      return { ok: this.fase === 'qeEscrevendo' ? this.fecharEscritaQE() : this.fecharVotoQE() };
    }
    if ((this.fase === 'impostorEscrevendo' || this.fase === 'impostorVotando') && this.impostor) {
      if (this.impostor.etapa === 'espera') return { ok: this.abrirImpostor(agora) };
      return { ok: this.fase === 'impostorEscrevendo' ? this.fecharEscritaImpostor() : this.fecharVotacaoImpostor() };
    }
    if (this.fase === 'relampago' && this.relampago) {
      if (this.relampago.etapa === 'explicando') return { ok: this.abrirRelampago(agora) };
      if (this.relampago.etapa !== 'resultado') return { ok: this.fecharRelampago() };
    }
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
    // a TV acabou de voltar e quem dirige não quer esperar os outros
    this.soltarPausa(agora, this.volta ? this.folgaDaVolta() : 0);
    this.volta = null;
    return { ok: true };
  }

  /** O relógio anda de novo; `folga` devolve esse tanto de tempo a quem está jogando. */
  soltarPausa(agora, folga = 0) {
    const delta = agora - this.pausa.inicio + folga;
    if (this.abertura != null) this.abertura += delta;
    if (this.prazo != null) this.prazo += delta;
    if (this.genius) {
      const g = this.genius;
      if (g.mostrarDesde != null) g.mostrarDesde += delta;
      if (g.t0 != null) g.t0 += delta;
    }
    if (this.relampago) {
      const rl = this.relampago;
      if (rl.t0 != null) rl.t0 += delta;
      if (rl.mostrarDesde != null) rl.mostrarDesde += delta;
      if (rl.segredo?.verdeEm != null) rl.segredo.verdeEm += delta;
    }
    if (this.bomba?.estouraEm != null) {
      this.bomba.estouraEm += delta;
      this.bomba.inicio += delta;
      if (this.bomba.desde != null) this.bomba.desde += delta;
    }
    // o tempo parado não conta para quem caiu durante a pausa
    for (const j of this.jogadores.values()) if (!j.conectado && !j.saiu) j.caiuEm = agora;
    this.pausa = null;
    this.mudou();
  }

  // ------------------------------------------------------------ a TV recarregou no meio do jogo

  /**
   * A partida acabou de ser refeita do que a TV guardou em `em`: ninguém está conectado. No meio do jogo
   * ela fica parada (como na pausa) até os celulares voltarem; no início e no pódio não há o que esperar.
   */
  prepararVolta(em, agora = em) {
    const antes = this.volta; // recarregou de novo enquanto ainda esperava
    const esperando = this.ordem.filter((id) => {
      const j = this.jogadores.get(id);
      return !j.saiu && (j.conectado || antes?.esperando.includes(id));
    });
    for (const j of this.jogadores.values()) if (!j.saiu) Object.assign(j, { conectado: false, caiuEm: agora });
    if (this.equipes) this.equipes = { deCada: {}, roubados: [0, 0], ...this.equipes }; // guardada por uma versão mais antiga
    this.volta = null;
    if (this.fase !== 'lobby' && this.fase !== 'podio') {
      this.volta = { esperando, pausada: antes ? antes.pausada : Boolean(this.pausa), desde: null, continuaEm: null };
      this.pausa ??= { inicio: em };
      this.recomecarEtapa();
    }
    this.mudou();
  }

  /** O que a TV estava mostrando e ninguém mais viu recomeça do início; as respostas já dadas ficam. */
  recomecarEtapa() {
    if (this.fase === 'lendo') {
      if (this.mini?.tipo === 'cegas') this.mini.etapa = 'alternativas';
      if (this.imagem) Object.assign(this.imagem, { etapa: 'antes', resta: TEMPO_IMAGEM });
    }
    // Genius e mini-games relâmpago medem o tempo no celular: a volta (ou o mini-game) recomeça para todos
    const g = this.genius;
    if (this.fase === 'geniusJogando' && g) {
      Object.assign(g, { etapa: 'espera', mostrarDesde: null, t0: null, jogarMs: 0, toques: {} });
      this.prazo = null;
      this.duracao = null;
    }
    const r = this.relampago;
    if (this.fase === 'relampago' && r && r.etapa !== 'resultado') {
      Object.assign(r, { etapa: 'explicando', resultados: {}, verde: false, t0: null, mostrarDesde: null, segredo: {} });
      this.prazo = null;
      this.duracao = null;
    }
  }

  /** Já dá para continuar? Todos voltaram, ou o primeiro voltou há ESPERA_VOLTA_MS. */
  podeContinuar(agora) {
    const v = this.volta;
    if (!v) return false;
    if (!this.diretor) { v.desde = null; return false; } // ninguém voltou ainda
    v.desde ??= agora;
    const falta = v.esperando.some((id) => { const j = this.jogadores.get(id); return j && !j.conectado && !j.saiu; });
    return !falta || agora - v.desde >= ESPERA_VOLTA_MS;
  }

  /** Quanto devolver ao relógio para sobrarem FOLGA_VOLTA_MS (ou o tempo todo da etapa, se for menor). */
  folgaDaVolta() {
    const fim = this.prazo ?? this.bomba?.estouraEm;
    if (fim == null) return 0;
    return Math.max(0, Math.min(this.duracao ?? FOLGA_VOLTA_MS, FOLGA_VOLTA_MS) - (fim - this.pausa.inicio));
  }

  /** O jogo segue de onde parou. Se quem dirige tinha pausado antes, continua pausado. */
  continuarVolta(agora) {
    const v = this.volta;
    if (!v) return false;
    const folga = v.pausada ? 0 : this.folgaDaVolta();
    this.volta = null;
    if (v.pausada) this.mudou();
    else this.soltarPausa(agora, folga);
    return true;
  }

  encerrar(id) {
    if (id !== this.diretor || this.fase === 'lobby') return { ok: false };
    this.pausa = null;
    this.volta = null;
    this.fase = 'podio';
    this.mudou();
    return { ok: true };
  }

  /** Volta ao lobby com os mesmos jogadores e pontos zerados. */
  novaPartida(id) {
    if (id !== this.diretor || this.fase !== 'podio') return { ok: false };
    this.removerDesconectados();
    for (const j of this.jogadores.values()) {
      Object.assign(j, { pontos: 0, sequencia: 0, sequenciaVF: 0, ativo: true, saiu: null, voltou: false, posicaoAntes: null });
    }
    for (const u of this.usadas) this.historico.add(u);
    Object.assign(this, {
      fase: 'lobby', rodadas: [], usadas: [], rodadaIdx: -1, perguntaIdx: -1, pergunta: null,
      respostas: new Map(), resultado: null, abertura: null, prazo: null, pistaIdx: 0,
      desempate: null, pausa: null, volta: null, numeroPergunta: 0,
      apostas: new Map(), sorteado: null, filaBerlinda: [], ultimoSorteado: null, duracao: null,
      duelo: null, ordemDuelo: [], bomba: null, ordemBomba: [], vezBomba: 0,
      campainha: null, x1: null, boom: null, genius: null, impostor: null, qe: null, cassino: null, ordemCassino: [], times: null, equipes: null, grego: null, mini: null, coringa: null, relampago: null, relampagoFeito: -1, vivos: null, inicioUltimo: 0, ultimaVitima: null,
    });
    this.mudou();
    return { ok: true };
  }
}
