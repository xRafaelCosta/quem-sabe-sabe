// O que cada celular precisa mostrar. A TV manda isto a cada mudança; o celular
// só desenha. Nunca inclui a resposta certa antes da revelação.
import { possibilidades } from './codeboom.js';
import { textoResposta, textoValor, numeroDaPergunta, textoAnos, mascaraPalavra, dicaLetras } from './leitura.js';
import { TEMAS, nomeDoTema } from './conteudo.js';
import { CHANCES_EMOJI } from './config.js';
import { corTinta, textoSegundos } from './relampago.js';
import { PASSO_GENIUS_MS } from './genius.js';
import { TIMES, textosAproveitamento } from './times.js';
import { nomeDaEquipe } from './equipes.js';
import { imagemDaCena } from './cenas.js';
import { VALORES_CASSINO, FASES_CASSINO } from './cassino.js';
import { PONTOS } from './pontuacao.js';

/**
 * O celular mostra tudo o que a TV mostra (imagens, desenho, bolinhas, sequências), para ninguém
 * precisar olhar para a TV. Só quem joga pelo computador não recebe: lá a tela da TV já está ao lado.
 */
const veNoCelular = (j) => !j?.pc;

const LETRAS_LOROTA = 'ABCDEFGHI';
const COM_ALTERNATIVAS = ['multipla', 'logica', 'memoria', 'ditado'];

/** O texto que a TV mostra como pergunta (todos leem no celular). */
function textoNaTela(q) {
  switch (q.tipo) {
    case 'multipla': return q.pergunta ?? q.enunciado;
    case 'vf': return q.afirmacao;
    case 'pensou': return q.tema;
    case 'antesdepois': return q.criterio ? `O que veio primeiro? (${q.criterio.replace(/\.$/, '')})` : 'O que veio primeiro?';
    case 'pistas': return null; // o duelo manda tema e pistas à parte
    case 'ditado': return `${q.inicio}…`;
    case 'maioria': case 'provavel': return q.pergunta;
    case 'emoji': return 'Que charada é essa?';
    case 'lorota': return `O que significa ${q.palavra}?`;
    case 'local': return `Onde fica ${q.lugar}?`;
    case 'rabisco': return null;
    default: return q.enunciado ?? null;
  }
}

/** "Foto: Fulano · CC BY-SA 4.0 · Wikimedia Commons" (a atribuição que a licença pede). */
export function creditoFoto(img) {
  return `Foto: ${img.autor || 'autor desconhecido'} · ${img.licenca} · Wikimedia Commons`;
}

function controles(p, id, agora) {
  const q = p.pergunta;
  const c = {
    n: p.numeroPergunta,
    tipo: q.tipo,
    participa: p.participantes().includes(id),
    respondi: p.respostas.has(id),
    restanteMs: p.prazo != null ? Math.max(0, p.prazo - agora) : null,
    // o que está escrito na tela da TV (nunca a resposta certa)
    texto: textoNaTela(q),
    categoria: q.cena ? null : nomeDoTema(q), // Jogo da Memória: o tema não ajuda em nada
    primeiroLeva: Boolean(q.primeiroLeva) && !p.desempate,
    ouro: Boolean(q.ouro) && q.tipo === 'vf',
    mini: vistaMini(p, id, agora),
  };
  if (COM_ALTERNATIVAS.includes(q.tipo)) c.alternativas = q.alternativas.slice();
  if (q.tipo === 'maioria') c.alternativas = q.opcoes.slice();
  // a própria resposta continua marcada nos botões (mesmo se o celular recarregar)
  if (c.respondi && [...COM_ALTERNATIVAS, 'maioria', 'vf', 'antesdepois'].includes(q.tipo)) c.minha = p.respostas.get(id).valor;
  // Às Cegas: primeiro só as alternativas; depois a pergunta, com os botões sem texto
  if (c.mini?.tipo === 'cegas' && p.fase !== 'revelando') {
    if (c.mini.etapa === 'alternativas') c.texto = null;
    else c.alternativas = c.alternativas.map(() => '');
  }
  // Jogo da Memória: a pergunta e as alternativas só vão depois que a imagem some; a imagem
  // vai na hora de decorar
  if (q.cena && p.imagem) {
    c.imagem = { ...p.imagem, src: veNoCelular(p.jogador(id)) && p.imagem.etapa === 'mostrando' ? imagemDaCena(q).cel : null, credito: q.foto ? creditoFoto(q.foto) : null };
    if (p.fase === 'lendo' && p.imagem.etapa !== 'depois') {
      c.texto = null;
      c.alternativas = null;
    }
  }
  if (q.tipo === 'provavel') {
    c.candidatos = (p.candidatos ?? []).map((x) => ({ nome: p.jogador(x).nome, personagem: p.jogador(x).personagem, eu: x === id }));
    const voto = p.respostas.get(id)?.valor;
    c.meuVoto = voto ? p.candidatos.indexOf(voto) : null;
  }
  if (q.tipo === 'emoji') {
    const r = p.respostas.get(id);
    c.emojis = q.emojis;
    c.tipoEmoji = q.dica; // filme, ditado, música… aparece desde o começo
    c.dica = p.dicaEmoji || p.fase === 'revelando' ? dicaLetras(q.resposta) : null;
    c.chutes = (p.chutesEmoji.get(id) ?? []).filter((x) => !r?.acertou || x !== r.valor);
    c.chances = CHANCES_EMOJI - (p.chutesEmoji.get(id)?.length ?? 0);
    c.acertei = Boolean(r?.acertou);
  }
  if (q.tipo === 'local') {
    c.mapa = q.mapa;
    c.lugar = q.lugar;
  }
  if (q.imagem) c.foto = { src: q.imagem.cel, credito: creditoFoto(q.imagem) };
  if (q.tipo === 'lorota') {
    const L = p.lorota;
    c.palavra = q.palavra;
    c.etapa = L?.etapa ?? 'escrever';
    c.minhaMentira = p.respostas.get(id)?.valor ?? null;
    // escreveu a definição verdadeira: o celular avisa para inventar outra
    c.recusada = !c.minhaMentira && Boolean(L?.recusadas.has(id));
    if (c.etapa === 'votar' && L?.opcoes) {
      c.opcoes = L.opcoes.map((o) => o.texto);
      const minha = L.opcoes.findIndex((o) => o.autores.includes(id));
      c.minha = minha >= 0 ? minha : null;
      c.meuVoto = L.votos.has(id) ? L.votos.get(id) : null;
      c.respondi = L.votos.has(id);
    }
  }
  if (q.tipo === 'rabisco' && p.rabisco) {
    const R = p.rabisco;
    const des = R.desenhista ? p.jogador(R.desenhista) : null;
    c.desenhista = des ? { nome: des.nome, personagem: des.personagem } : null;
    c.souDesenhista = R.desenhista === id;
    // em equipes só a equipe de quem desenha adivinha: a rival acompanha
    c.assisto = Boolean(p.equipes) && p.ladoDe(R.desenhista) !== p.ladoDe(id);
    if (c.souDesenhista) {
      c.palavra = q.palavra;
      c.podeTrocar = !R.trocou;
      c.acertaram = p.respostas.size;
      c.respondi = true;
    } else {
      c.mascara = mascaraPalavra(q.palavra, R.dica);
      c.acertei = p.respostas.has(id);
      c.meusChutes = R.chutes.filter((x) => x.id === id).map((x) => x.texto).slice(-4);
      // o desenho inteiro; cada traço novo chega depois pela mensagem 'desenho'
      if (veNoCelular(p.jogador(id))) {
        c.tracos = R.tracos;
        c.geracao = R.geracao;
      }
    }
  }
  if (q.tipo === 'antesdepois') c.opcoes = q.opcoes.slice();
  // a sequência da memória só vai enquanto a TV ainda está mostrando
  if (q.tipo === 'memoria' && p.fase === 'lendo') c.sequencia = q.sequencia.slice();
  if (q.tipo === 'ordenar') c.itens = q.exibicao.map((i) => q.itens[i]);
  if (q.tipo === 'pistas') c.pistaIdx = p.pistaIdx;
  if (q.tipo === 'bomba') c.unidade = p.perguntaBomba?.unidade ?? '';
  if (q.tipo === 'conta' || q.tipo === 'estimativa') c.unidade = q.unidade ?? '';
  return c;
}

/** Vem pro X1 e Três Pistas: a votação de quem está fora do duelo. */
function vistaVotacao(p, id) {
  const dupla = p.duplaDoDuelo();
  const { palpites } = p.votosDuelo;
  const votantes = p.votantesDuelo();
  return {
    dupla: dupla.map((x) => ({ nome: p.jogador(x).nome, personagem: p.jogador(x).personagem })),
    souVotante: votantes.includes(id),
    meuVoto: palpites[id] ? dupla.indexOf(palpites[id]) : null,
    votos: Object.keys(palpites).length,
    total: votantes.length,
    premio: p.premioVoto,
  };
}

/** O voto de cada um segue na tela dele durante o duelo. */
function meuVotoNoDuelo(p, id) {
  const alvo = p.votosDuelo?.palpites[id];
  return alvo ? { nome: p.jogador(alvo)?.nome ?? '', premio: p.premioVoto } : null;
}

/** Acabou o duelo: em quem eu votei, se acertei e quanto ganhei. */
function votoNoResultado(p, id) {
  const v = (p.resultado.x1 ?? p.resultado.duelo)?.palpites?.[id];
  return v ? { nome: p.jogador(v.alvo)?.nome ?? '', acertou: v.acertou, pontos: v.pontos } : null;
}

export function vistaCelular(p, id, agora = 0) {
  const j = p.jogador(id);
  if (!j) return { fase: 'fora', v: p.versao };
  const rank = p.ranking();
  const lado = p.ladoDe(id);
  // placar secreto (última rodada): nada de pontos nem posição; a Aposta e o Cassino ainda precisam do saldo
  const secreto = p.placarSecreto;
  const v = {
    v: p.versao,
    fase: p.fase,
    pausado: Boolean(p.pausa),
    voltando: Boolean(p.volta), // a TV recarregou e está esperando os celulares
    souDiretor: p.diretor === id,
    secreto,
    eu: {
      nome: j.nome,
      personagem: j.personagem,
      // no modo Equipes os pontos e a posição são os da equipe
      pontos: secreto && p.modo !== 'aposta' && p.modo !== 'cassino' ? null : p.saldo(id),
      posicao: secreto ? null : p.equipes ? posicaoDaEquipe(p, lado) : rank.findIndex((x) => x.id === id) + 1,
      total: p.equipes ? 2 : rank.length,
      ativo: j.ativo,
    },
  };
  if (p.equipes) v.equipes = vistaEquipes(p, id, agora);
  if (p.fase === 'lobby') {
    v.lobby = {
      jogadores: p.ordem.map((x) => p.jogador(x)).filter((x) => !x.saiu).map((x) => ({ nome: x.nome, personagem: x.personagem, caiu: !x.conectado })),
      config: p.config,
    };
  }
  // quem dirige vê a sala toda e pode tirar alguém (a TV acha a pessoa pelo nome, que não se repete)
  if (v.souDiretor && p.fase !== 'podio') {
    v.sala = p.ordem.map((x) => p.jogador(x)).map((x) => ({
      nome: x.nome, personagem: x.personagem, eu: x.id === id,
      estado: x.saiu === 'lider' ? 'tirado' : x.saiu ? 'saiu' : x.conectado ? 'dentro' : 'caiu',
    }));
  }
  if (p.fase === 'lobby' || !j.personagem) v.livres = p.personagensLivres(id);
  if (p.rodada && p.fase !== 'lobby') {
    v.rodada = {
      nome: p.rodada.nome,
      tipo: p.rodada.tipo,
      idx: p.rodadaIdx,
      pergunta: p.perguntaIdx + 1,
      perguntas: p.rodada.perguntas.length,
      total: p.rodadas.length,
      dobro: p.rodada.dobro,
    };
  }
  // Jogo da Memória: o celular baixa antes as imagens da rodada (o tempo de olhar é curto)
  if (p.rodada?.tipo === 'jogodamemoria' && !p.desempate && veNoCelular(j)) {
    v.baixar = [...new Set(p.rodada.perguntas.map((q) => imagemDaCena(q).cel))];
  }
  if (p.desempate) v.desempate = { participo: p.desempate.ids.includes(id) };
  // Balão-Bomba: com quem está o balão, a pergunta dele e os chutes (o pavio nunca vai)
  if (p.bomba && p.pergunta) {
    const b = p.bomba;
    const q = p.perguntaBomba;
    const dono = b.dono ? p.jogador(b.dono) : null;
    let [lo, hi] = [q.min, q.max];
    for (const c of b.chutes) {
      if (c.dica === 'mais') lo = Math.max(lo, c.valor + 1);
      else hi = Math.min(hi, c.valor - 1);
    }
    v.bomba = {
      dono: dono ? { nome: dono.nome, personagem: dono.personagem } : null,
      souDono: b.dono === id,
      souProximo: p.fase === 'respondendo' && b.dono !== id && p.proximoDaBomba === id,
      pergunta: { enunciado: q.enunciado, min: q.min, max: q.max, unidade: q.unidade ?? '' },
      faixa: [lo, hi],
      chutes: b.chutes.map((c) => ({ ...c })),
      passaram: b.passes.length,
    };
  }
  // Três Pistas: a dupla, de quem é a vez, a pista dela e os palpites errados até agora
  if (p.duelo && p.pergunta) {
    const d = p.duelo;
    const q = p.pergunta;
    const respondendo = p.fase === 'respondendo';
    v.duelo = {
      jogadores: d.ids.map((x) => ({ id: x === id ? 'eu' : null, nome: p.jogador(x).nome, personagem: p.jogador(x).personagem })),
      euJogo: d.ids.includes(id),
      vez: respondendo ? d.ids.indexOf(p.daVez) : null,
      minhaVez: respondendo && p.daVez === id,
      ultimaChance: respondendo && d.vez === 3, // o adversário tenta mais uma vez com as três pistas
      souPrimeiro: d.ids[0] === id,
      tema: q.tema ?? null,
      pistas: respondendo ? q.pistas.slice(0, p.pistaIdx + 1) : [],
      erros: d.tentativas.filter((t) => !t.acertou).map((t) => ({ nome: p.jogador(t.id).nome, valor: t.valor })),
      votacao: p.fase === 'pistasVotando' ? vistaVotacao(p, id) : null,
      meuVoto: meuVotoNoDuelo(p, id),
      restanteMs: p.fase === 'pistasVotando' && p.prazo != null ? Math.max(0, p.prazo - agora) : null,
    };
  }
  // Mão na Campainha: quem está respondendo, quem já errou e se eu ainda posso apertar
  if (p.campainha && p.pergunta) {
    const c = p.campainha;
    const tentei = c.tentativas.find((t) => t.id === id);
    const vez = c.vez ? p.jogador(c.vez) : null;
    v.campainha = {
      vez: vez ? { nome: vez.nome, personagem: vez.personagem } : null,
      minhaVez: c.vez === id,
      tentei: Boolean(tentei),
      // depois do primeiro aperto, ninguém mais aperta
      castigo: c.castigo.includes(id),
      podeApertar: p.fase === 'respondendo' && p.participantes().includes(id) && !c.vez && !c.tentativas.length && !c.castigo.includes(id),
      erros: c.tentativas.filter((t) => !t.acertou).map((t) => ({ nome: p.jogador(t.id).nome, valor: t.valor })),
    };
  }
  // Último de Pé: ainda estou na rodada? quantos sobram?
  if (p.modo === 'ultimo' && p.vivos) {
    v.ultimo = { vivo: p.vivos.includes(id), vivos: p.participantes().length, inicio: p.inicioUltimo };
  }
  // Ladrão de Pontos: quem rouba, os alvos (só para o ladrão) e, depois, quem foi roubado
  const rb = p.resultado?.roubo;
  if (p.fase === 'roubando' && rb) {
    const l = p.jogador(rb.ladrao);
    const vit = rb.vitima ? p.jogador(rb.vitima) : null;
    v.roubo = {
      ladrao: { nome: l.nome, personagem: l.personagem },
      souLadrao: rb.ladrao === id,
      alvos: rb.ladrao === id && !rb.feito ? rb.alvos.map((x) => ({ nome: p.jogador(x).nome, personagem: p.jogador(x).personagem, pontos: secreto ? null : p.jogador(x).pontos })) : null,
      feito: rb.feito,
      vitima: vit ? { nome: vit.nome, personagem: vit.personagem } : null,
      // em equipes o roubo é da equipe inteira: de uma para a outra
      equipe: rb.equipe != null ? nomeDaEquipe(p.equipes, rb.equipe) : null,
      minhaRoubou: rb.equipe != null && lado === 1 - rb.equipe,
      escudoDe: rb.escudoDe ? { nome: p.jogador(rb.escudoDe)?.nome ?? '', eu: rb.escudoDe === id } : null,
      souVitima: rb.equipe != null ? lado === rb.equipe : rb.vitima === id,
      valor: rb.valor,
      escudo: Boolean(rb.escudo),
      automatico: Boolean(rb.automatico),
      restanteMs: p.prazo != null ? Math.max(0, p.prazo - agora) : null,
    };
  }
  // Code BOOM: meu código (só eu vejo), o alvo da vez e tudo que já foi chutado contra ele
  if (p.boom && p.modo === 'codeboom') v.boom = vistaBoom(p, id, agora);
  // Genius (rodada): a volta, a sequência (só para quem precisa) e quem ainda está de pé
  if (p.genius && p.modo === 'genius') v.genius = vistaGenius(p, id, agora);
  // Jogo do Impostor: a palavra (ou, só para o impostor, o tema) e as palavras já escritas
  if (p.impostor && p.modo === 'impostor') v.impostor = vistaImpostor(p, id, agora);
  // Presente de Grego: com quem está o presente (e o que tem dentro, só para quem recebeu primeiro)
  if (p.grego && p.modo === 'presente') v.presente = vistaPresente(p, id, agora);
  // Quem Escreveu?: a pergunta, a minha resposta, a resposta da vez (sem autor) e o meu voto
  if (p.qe && p.modo === 'quemescreveu') v.qe = vistaQE(p, id, agora);
  // Cassino: o pote, o tema (e a pergunta, sem alternativas, na segunda fase) e a decisão de cada um
  if (p.cassino && p.modo === 'cassino' && p.pergunta) v.cassino = vistaCassino(p, id, agora);
  // Time contra Time: os dois times, o meu e o placar de aproveitamento
  if (p.times && p.modo === 'times') v.times = vistaTimes(p, id);
  // Vem pro X1: quem desafia, quem foi chamado e o placar do duelo
  const x = p.x1;
  if (x && p.modo === 'x1') {
    const pessoa = (i) => (i && p.jogador(i) ? { nome: p.jogador(i).nome, personagem: p.jogador(i).personagem } : null);
    v.x1 = {
      desafiante: pessoa(x.desafiante),
      souDesafiante: x.desafiante === id,
      alvos: p.fase === 'desafiando' && x.desafiante === id && !x.escolhido ? x.alvos.map(pessoa) : null,
      escolhido: pessoa(x.escolhido),
      souEscolhido: x.escolhido === id,
      automatico: Boolean(x.automatico),
      repescagem: Boolean(x.repescagem),
      duelo: x.duelo ? x.duelo.ids.map((i) => ({ ...pessoa(i), placar: x.duelo.placar[i], eu: i === id })) : null,
      jaDuelei: x.usados.includes(id) && !(x.duelo?.ids.includes(id)),
      restanteMs: (p.fase === 'desafiando' || p.fase === 'x1Votando') && p.prazo != null ? Math.max(0, p.prazo - agora) : null,
      // votação antes do duelo: quem está de fora aposta em quem vai levar
      votacao: p.fase === 'x1Votando' ? vistaVotacao(p, id) : null,
      meuVoto: meuVotoNoDuelo(p, id),
    };
  }
  // Coringa do Lanterna: o último colocado escolhe o tema da próxima pergunta
  if (p.fase === 'coringa' && p.coringa) {
    const c = p.coringa;
    v.coringa = {
      quem: { nome: p.jogador(c.quem)?.nome ?? '', personagem: p.jogador(c.quem)?.personagem },
      souEu: c.quem === id,
      temas: c.quem === id && !c.escolhido ? c.temas.map((t) => TEMAS[t] ?? t) : null,
      escolhido: c.escolhido ? TEMAS[c.escolhido] ?? c.escolhido : null,
      automatico: c.automatico,
      restanteMs: p.prazo != null ? Math.max(0, p.prazo - agora) : null,
    };
  }
  // mini-game relâmpago entre as rodadas
  if (p.fase === 'relampago' && p.relampago) v.relampago = vistaRelampago(p, id, agora);
  // Escudo: quem tem (aparece no celular de quem tem)
  v.escudo = Boolean(p.jogador(id)?.escudo);
  const fasePergunta = ['apostando', 'lendo', 'respondendo', 'revelando'].includes(p.fase);
  // Cassino: a mão que acabou sem pergunta (todos correram) não mostra a pergunta nem as alternativas
  const semPerguntaCassino = p.fase === 'revelando' && Boolean(p.resultado?.cassino?.semPergunta);
  if (p.pergunta && fasePergunta && !semPerguntaCassino) v.pergunta = controles(p, id, agora);
  // quem já respondeu (o que a TV mostra com o ✔ embaixo de cada personagem)
  // (na leitura todos já aparecem no palco, ainda sem o ✔)
  if (p.pergunta && ['lendo', 'respondendo'].includes(p.fase) && !p.bomba && !p.duelo && !p.campainha) {
    const q = p.pergunta;
    const L = q.tipo === 'lorota' ? p.lorota : null;
    const desenhista = q.tipo === 'rabisco' ? p.rabisco?.desenhista : null;
    v.quemRespondeu = p.participantes().filter((x) => x !== desenhista).map((x) => {
      const r = p.respostas.get(x);
      const feito = L?.etapa === 'votar' ? L.votos.has(x) : q.tipo === 'emoji' ? Boolean(r?.acertou) : Boolean(r);
      return { nome: p.jogador(x).nome, personagem: p.jogador(x).personagem, eu: x === id, feito, lado: p.ladoDe(x) };
    });
  }
  // Aposta e Berlinda: o que o celular precisa para apostar e para lembrar a aposta
  if (p.pergunta && fasePergunta && (p.modo === 'aposta' || (p.modo === 'berlinda' && p.sorteado))) {
    const s = p.sorteado ? p.jogador(p.sorteado) : null;
    v.aposta = {
      modo: p.modo,
      participa: p.apostadores().includes(id),
      minha: p.apostas.has(id) ? p.apostas.get(id) : null,
      opcoes: p.fase === 'apostando' && p.modo === 'aposta' ? p.opcoesDe(id) : null,
      sorteado: s ? { nome: s.nome, personagem: s.personagem } : null,
      souSorteado: p.sorteado === id,
      // o tema aparece antes de apostar (Aposta e Berlinda)
      categoria: nomeDoTema(p.pergunta),
    };
  }
  if (p.fase === 'revelando' && p.resultado) {
    const q = p.pergunta;
    const pensou = q.tipo === 'pensou';
    const meu = p.resultado.porJogador[id] ?? { respondeu: false, acertou: false, pontos: 0 };
    const rb = p.resultado.bomba;
    const b = p.resultado.berlinda;
    const doSorteado = b ? p.resultado.porJogador[b.sorteado] : null;
    v.resultado = {
      ...meu,
      certo: pensou ? (p.resultado.grupos?.[0]?.rotulo ?? '')
        : rb ? (rb.pergunta ? `${numeroDaPergunta(rb.pergunta, rb.pergunta.resposta)}${rb.pergunta.unidade ? ` ${rb.pergunta.unidade}` : ''}` : '')
          : q.imagem ? `${q.lugar} (${q.onde})` : textoResposta(q),
      minha: meu.respondeu && !meu.apostador && !meu.palpiteiro
        ? (q.tipo === 'provavel' ? p.jogador(meu.valor)?.nome ?? ''
          : q.tipo === 'lorota' ? p.resultado.lorota?.opcoes[meu.valor]?.texto ?? ''
            : q.tipo === 'local' ? textoValor(q, { km: meu.km })
              : meu.desenhista ? null : textoValor(q, meu.valor)) : null,
      sorteadoAcertou: b ? b.acertou : null,
      respostaSorteado: doSorteado?.respondeu ? textoValor(q, doSorteado.valor) : null,
      // o comentário que a TV mostra depois da resposta
      extra: q.tipo === 'vf' ? (q.verdadeiro ? null : q.explicacao ?? null)
        : q.tipo === 'antesdepois' ? textoAnos(q)
          : q.tipo === 'ditado' ? q.significado ?? null
            : q.tipo === 'emoji' ? q.emojis : (q.curiosidade || q.explicacao || null),
      bonus: meu.bonus ?? 0,
      escudo: Boolean(meu.escudo),
      eliminado: Boolean(p.resultado.ultimo?.eliminados.includes(id)),
      campeaoUltimo: Boolean(p.resultado.ultimo?.campeoes.includes(id)),
      apertou: Boolean(meu.apertou),
      campainhaRodada: Boolean(p.resultado.campainha),
      comDica: Boolean(meu.comDica),
      x1: p.resultado.x1 ? {
        ponto: p.jogador(p.resultado.x1.ponto)?.nome ?? null,
        souPonto: p.resultado.x1.ponto === id,
        fim: p.resultado.x1.fim,
        vencedor: p.jogador(p.resultado.x1.vencedor)?.nome ?? null,
        souVencedor: p.resultado.x1.vencedor === id,
        placar: p.resultado.x1.ids.map((i) => ({ nome: p.jogador(i)?.nome ?? '', n: p.resultado.x1.placar[i] })),
      } : null,
      // Três Pistas: quem matou a charada (quem assiste ao duelo também quer saber)
      duelo: p.resultado.duelo ? { vencedor: p.jogador(p.resultado.duelo.vencedor)?.nome ?? null } : null,
      // Vem pro X1 e Três Pistas: o meu voto, quando o duelo acaba
      voto: votoNoResultado(p, id),
      primeiroLeva: p.resultado.primeiroLeva
        ? { vencedor: p.jogador(p.resultado.primeiroLeva.vencedor)?.nome ?? null, souEu: p.resultado.primeiroLeva.vencedor === id }
        : null,
    };
    // Jogo da Memória: na revelação a imagem volta, com a resposta destacada
    if (q.cena && veNoCelular(j)) v.resultado.cena = { src: imagemDaCena(q).cel, marcas: q.marcas ?? [], credito: q.foto ? creditoFoto(q.foto) : null };
    // Onde Fica?: na revelação o celular vê o mapa com o lugar certo e o pino de cada um (como a TV)
    if (q.tipo === 'local') {
      v.resultado.mapa = {
        mapa: q.mapa,
        onde: q.onde ?? null,
        certo: { lat: q.lat, lon: q.lon },
        pinos: Object.entries(p.resultado.porJogador).map(([x, r]) => {
          const jx = p.jogador(x);
          const pino = p.respostas.get(x)?.valor;
          if (!jx || !r.respondeu || !pino) return null;
          return { id: x, eu: x === id, lat: pino.lat, lon: pino.lon, km: r.km ?? 0, nome: jx.nome, personagem: jx.personagem, perto: (r.pontos ?? 0) > 0 };
        }).filter(Boolean),
      };
    }
    // o palco da revelação: todo mundo da pergunta, o que respondeu e quanto ganhou
    if (!rb && !p.resultado.cassino) {
      const lr = p.resultado.lorota;
      const gente = Object.keys(p.resultado.porJogador).filter((x) => p.jogador(x));
      v.resultado.todos = gente.map((x) => {
        const jx = p.jogador(x);
        const r = p.resultado.porJogador[x];
        const valor = r.desenhista ? 'desenhou' : !r.respondeu ? null
          : r.apostador ? (r.valor ? 'vai acertar' : 'vai errar')
            : q.tipo === 'local' ? textoValor(q, { km: r.km })
              : q.tipo === 'provavel' ? p.jogador(r.valor)?.nome ?? ''
                : lr ? LETRAS_LOROTA[r.valor] ?? ''
                  : pensou ? String(r.valor ?? '') : textoValor(q, r.valor);
        return { nome: jx.nome, personagem: jx.personagem, eu: x === id, valor, acertou: Boolean(r.acertou), pontos: secreto ? null : r.pontos ?? 0, lado: p.ladoDe(x) };
      });
      v.resultado.quadro = quadroDaRevelacao(p, id, gente);
    }
    // Cassino: o pote, quem levou e o que cada um ganhou ou perdeu (verde e vermelho)
    if (p.resultado.cassino) {
      const rc = p.resultado.cassino;
      const pessoaC = (i) => ({ nome: p.jogador(i)?.nome ?? '', personagem: p.jogador(i)?.personagem, eu: i === id });
      if (rc.semPergunta) v.resultado.certo = '';
      v.resultado.cassino = {
        semPergunta: rc.semPergunta, motivo: rc.motivo, pote: rc.pote, mesa: rc.mesa, minima: rc.minima, abre: pessoaC(rc.abre),
        nenhumAcertou: rc.nenhumAcertou, ganhei: rc.ganhadores.includes(id), ganhadores: rc.ganhadores.map(pessoaC),
        posto: meu.posto ?? 0, parte: meu.parte ?? 0, liquido: meu.pontos ?? 0,
        correu: Boolean(meu.correu), fora: Boolean(meu.fora), jogou: Boolean(meu.jogou),
        todos: Object.entries(p.resultado.porJogador).map(([x, r]) => ({
          ...pessoaC(x), liquido: r.pontos, posto: r.posto, parte: r.parte,
          estado: r.acertou ? 'ganhou' : r.correu ? 'correu' : r.jogou ? 'perdeu' : r.fora || !r.posto ? 'fora' : 'recuperou',
        })),
      };
    }
    // Fuja da Maioria: quantos foram em cada opção e se deu empate
    if (p.resultado.fuja) {
      v.resultado.fuja = {
        ...p.resultado.fuja,
        opcoes: q.opcoes.map((o, i) => ({ texto: o, n: p.resultado.distribuicao[i] })),
      };
    }
    // Lorota: quantos caíram na minha mentira
    if (p.resultado.lorota) {
      const lr = p.resultado.lorota;
      v.resultado.lorota = {
        enganou: meu.enganou ?? 0,
        minhaMentira: meu.minha != null ? lr.opcoes[meu.minha]?.texto ?? null : null,
        caiNaCasa: meu.valor != null && Boolean(lr.opcoes[meu.valor]?.casa),
        autoresDoMeuVoto: meu.valor != null ? lr.opcoes[meu.valor].autores.map((x) => p.jogador(x)?.nome ?? '') : [],
        // quem caiu na minha
        enganados: meu.minha != null ? lr.opcoes[meu.minha].eleitores.filter((x) => p.jogador(x) && (!p.equipes || p.ladoDe(x) !== p.ladoDe(id))).map((x) => ({ nome: p.jogador(x).nome, personagem: p.jogador(x).personagem })) : [],
      };
    }
    // Rabisco: quem desenhou e quantos acertaram
    if (p.resultado.rabisco) {
      const rr = p.resultado.rabisco;
      v.resultado.rabisco = {
        desenhista: p.jogador(rr.desenhista)?.nome ?? '',
        souDesenhista: rr.desenhista === id,
        assisti: Boolean(p.equipes) && p.ladoDe(rr.desenhista) !== p.ladoDe(id),
        acertaram: rr.acertaram,
        posicao: rr.ordem.indexOf(id) + 1,
      };
    }
    // Quem é Mais Provável?: o mais votado (nomes)
    if (p.resultado.provavel) {
      const pv = p.resultado.provavel;
      v.resultado.provavel = {
        votos: pv.votos.slice(0, 5).map((x) => ({ nome: p.jogador(x.id)?.nome ?? '', personagem: p.jogador(x.id)?.personagem, n: x.n, eu: x.id === id })),
        empate: pv.maisVotados.length > 1,
        ninguem: !pv.maisVotados.length,
        souMaisVotado: pv.maisVotados.includes(id),
      };
    }
    if (rb) {
      const quem = rb.estourou ? p.jogador(rb.estourou) : null;
      v.resultado.minha = null;
      v.resultado.bomba = {
        estourouComigo: rb.estourou === id,
        quem: quem ? quem.nome : null,
        perda: rb.perda,
        passes: meu.passes ?? 0,
        pergunta: rb.pergunta?.enunciado ?? '',
      };
    }
  }
  // o placar (o celular só mostra depois que a TV revela)
  // (no modo Equipes o placar é o das duas equipes: já foi em `v.equipes`)
  if (!p.equipes && ((!secreto && ['revelando', 'roubando', 'ranking', 'fimRodada', 'relampago', 'geniusResultado'].includes(p.fase)) || p.fase === 'podio' || (p.fase === 'impostorResultado' && !secreto && p.impostor?.revelado) || (p.fase === 'qeRevelando' && !secreto && p.qe?.revelado) || (p.fase === 'timesResultado' && !secreto && p.times?.revelado) || (p.fase === 'presenteAbrindo' && !secreto && p.grego?.revelado))) {
    // `antes`: a posição antes dos últimos pontos, para a linha subir ou descer como na TV
    v.placar = rank.map((x) => ({ nome: x.nome, personagem: x.personagem, pontos: x.pontos, eu: x.id === id, antes: x.posicaoAntes ?? null }));
  }
  if (p.fase === 'podio' && !p.equipes) v.podio = rank.slice(0, 3).map((x) => ({ nome: x.nome, personagem: x.personagem, pontos: x.pontos }));
  return v;
}

/** A posição da equipe: 1, 2 ou null (empate, ou quem ainda espera uma equipe). */
function posicaoDaEquipe(p, lado) {
  const [a, b] = p.equipes.pontos;
  if (lado == null || (a === b && !p.desempate?.ordem?.length)) return null;
  return p.rankingEquipes().indexOf(lado) + 1;
}

/**
 * Modo Equipes visto por um jogador: as duas equipes (nome, gente e pontos), qual é a dele e, na hora
 * dos nomes, se é ele quem escreve. `antes` é o placar de antes da pergunta: o celular só mostra o novo
 * depois que a TV revela.
 */
export function vistaEquipes(p, id, agora) {
  const E = p.equipes;
  const secreto = p.placarSecreto;
  const minha = p.ladoDe(id);
  const pessoa = (x) => (p.jogador(x) ? { nome: p.jogador(x).nome, personagem: p.jogador(x).personagem, eu: x === id, fora: !p.jogador(x).conectado } : null);
  const v = {
    minha,
    // chegou no meio: com as equipes iguais, só entra junto com mais uma pessoa
    espera: minha != null ? null : p.esperandoEquipe().length < 2 && p.membros(0).length === p.membros(1).length ? 'par' : 'rodada',
    sorteio: E.sorteio,
    times: [0, 1].map((lado) => ({
      cor: TIMES[lado].nome,
      icone: TIMES[lado].icone,
      nome: nomeDaEquipe(E, lado),
      pontos: secreto ? null : E.pontos[lado],
      antes: secreto ? null : E.antes[lado],
      membros: p.membros(lado).map(pessoa),
    })),
    ordem: secreto ? null : p.rankingEquipes(),
    empate: !secreto && p.equipesEmpatadas,
  };
  // no pódio, quanto cada um somou para a equipe
  if (p.fase === 'podio') v.times.forEach((t, lado) => Object.assign(t, { deCada: p.pontosDeCada(lado).map((x) => ({ ...pessoa(x.id), pontos: x.pontos })), roubados: E.roubados[lado] }));
  if (p.fase === 'equipesNome') {
    v.nome = {
      lideres: E.lideres.map(pessoa),
      escritos: E.nomes.map(Boolean),
      escrevo: minha != null && E.lideres[minha] === id && !E.nomes[minha],
      repetido: minha != null && E.repetido[minha],
      restanteMs: p.prazo != null ? Math.max(0, p.prazo - agora) : null,
    };
  }
  return v;
}

/**
 * O que a TV põe no palco na revelação, para o celular montar a mesma cena: as opções com quem
 * marcou cada uma, os grupos, os votos ou as lorotas. As pessoas vão pelo lugar em `gente`
 * (a mesma ordem de `resultado.todos`).
 */
function quadroDaRevelacao(p, id, gente) {
  const q = p.pergunta;
  const r = p.resultado;
  const lugar = (x) => gente.indexOf(x);
  // na Berlinda, quem apostou não marcou alternativa nenhuma
  const marcaram = (valor) => gente.filter((x) => { const y = r.porJogador[x]; return y.respondeu && !y.apostador && !y.palpiteiro && y.valor === valor; }).map(lugar);
  const meu = r.porJogador[id];
  const minha = (valor) => Boolean(meu?.respondeu && !meu.apostador && !meu.palpiteiro && meu.valor === valor);
  if (COM_ALTERNATIVAS.includes(q.tipo)) {
    return { tipo: 'opcoes', itens: q.alternativas.map((texto, i) => ({ texto, certa: i === q.correta, minha: minha(i), quem: marcaram(i) })) };
  }
  switch (q.tipo) {
    case 'maioria':
      return { tipo: 'opcoes', contar: true, itens: q.opcoes.map((texto, i) => ({ texto, certa: Boolean(r.fuja?.vencedoras.includes(i)), minha: minha(i), quem: marcaram(i) })) };
    case 'vf':
      return { tipo: 'vf', itens: [true, false].map((x) => ({ texto: x ? 'Verdadeiro' : 'Falso', certa: q.verdadeiro === x, minha: minha(x), quem: marcaram(x) })) };
    case 'antesdepois':
      return { tipo: 'cartas', itens: q.opcoes.map((texto, i) => ({ texto, detalhe: String(q.anos[i]), certa: i === q.correta, minha: minha(i), quem: marcaram(i) })) };
    case 'ordenar': {
      const ordem = meu?.respondeu ? meu.valor : null;
      return { tipo: 'ordem', itens: q.itens.map((texto, i) => ({ texto, detalhe: q.valores?.[i] != null ? String(q.valores[i]) : '', minha: ordem ? ordem.indexOf(i) + 1 : null })) };
    }
    case 'pensou':
      return { tipo: 'grupos', itens: (r.grupos ?? []).map((g) => ({ texto: g.rotulo, minha: g.ids.includes(id), quem: g.ids.filter((x) => gente.includes(x)).map(lugar) })) };
    case 'provavel':
      return { tipo: 'votos', itens: r.provavel.votos.map((x) => ({
        texto: p.jogador(x.id)?.nome ?? '', personagem: p.jogador(x.id)?.personagem, eu: x.id === id, certa: r.provavel.maisVotados.includes(x.id), minha: minha(x.id), quem: marcaram(x.id),
      })) };
    case 'lorota':
      return { tipo: 'lorota', itens: r.lorota.opcoes.map((o, i) => ({
        texto: o.texto, certa: Boolean(o.verdadeira), casa: Boolean(o.casa), minha: minha(i),
        autores: o.autores.filter((x) => p.jogador(x)).map((x) => ({ nome: p.jogador(x).nome, personagem: p.jogador(x).personagem, eu: x === id })),
        quem: (o.eleitores ?? []).filter((x) => gente.includes(x)).map(lugar),
      })) };
    case 'emoji': return { tipo: 'emoji', emojis: q.emojis, resposta: q.resposta };
    case 'local': return { tipo: 'mapa' };
    case 'rabisco': return { tipo: 'desenho', resposta: q.palavra };
    default: return { tipo: 'resposta', resposta: textoResposta(q) };
  }
}

/**
 * Mini-game relâmpago visto por um jogador. O celular recebe também o que a TV mostra
 * (bolinhas, sequência, palavra pintada); o resultado só aparece no fim.
 */
function vistaRelampago(p, id, agora) {
  const r = p.relampago;
  const d = r.dados;
  const pessoa = (x) => ({ nome: p.jogador(x)?.nome ?? '', personagem: p.jogador(x)?.personagem });
  const noCelular = veNoCelular(p.jogador(id));
  const v = {
    tipo: r.tipo,
    nome: r.nome,
    etapa: r.etapa,
    participo: r.ids.includes(id),
    respondi: Boolean(r.resultados[id]),
    valor: r.pontos,
    // quanto falta do tempo mostrado (o celular conta no próprio relógio a partir daqui)
    restanteMs: r.etapa === 'jogando' && r.t0 != null && r.tipo !== 'sinal' ? Math.max(0, r.t0 + d.jogarMs - agora) : null,
    decorridoMs: r.etapa === 'mostrando' && r.mostrarDesde != null ? Math.max(0, agora - r.mostrarDesde) : 0,
    verde: Boolean(r.verde),
    prontos: r.ids.filter((x) => r.resultados[x]).length,
    total: r.ids.length,
  };
  if (r.tipo === 'segura') { v.alvoMs = d.alvoMs; v.limiteMs = d.limiteMs ?? 12000; }
  if (r.tipo === 'sinal') v.janelaMs = d.janelaMs;
  if (r.tipo === 'bolinhas' && r.etapa === 'mostrando' && noCelular) v.bolinhas = d.pontos;
  if (r.tipo === 'tinta') {
    v.opcoes = d.opcoes.map((o) => ({ id: o, nome: corTinta(o).nome, css: corTinta(o).css }));
    if (noCelular && r.etapa === 'jogando') v.palavra = { texto: corTinta(d.palavra).nome, css: corTinta(d.tinta).css };
  }
  if (r.tipo === 'genius') {
    v.passoMs = d.passoMs ?? PASSO_GENIUS_MS;
    // o celular mostra a sequência acender e depois confere cada toque na hora
    if (r.etapa === 'jogando' || (r.etapa === 'mostrando' && noCelular)) v.sequencia = d.sequencia.slice();
  }
  if (r.etapa === 'resultado') {
    v.ganhei = r.ganhadores.includes(id);
    v.ordem = r.ordem.map((o) => ({ ...pessoa(o.id), rotulo: o.rotulo, fora: o.fora, lugar: o.lugar, eu: o.id === id, ganhou: r.ganhadores.includes(o.id) }));
    if (r.tipo === 'bolinhas') v.certo = `${d.n} bolinhas`;
    if (r.tipo === 'segura') v.certo = `O tempo era ${textoSegundos(d.alvoMs)}`;
    if (r.tipo === 'tinta') v.certo = `A tinta era ${corTinta(d.tinta).nome.toLowerCase()}`;
    if (r.tipo === 'genius') v.sequencia = d.sequencia.slice();
  }
  return v;
}

/**
 * Genius (rodada) visto por um jogador. Os campos de tempo têm o mesmo nome do mini-game
 * relâmpago (etapa, sequencia, passoMs, decorridoMs, restanteMs), para o celular reaproveitar
 * os mesmos pads. A sequência acende também no celular; quem está de pé ganha a
 * sequência na hora de repetir (o celular confere cada toque); nunca vai nada antes da volta.
 */
export function vistaGenius(p, id, agora) {
  const g = p.genius;
  const pessoa = (i) => ({ nome: p.jogador(i)?.nome ?? '', personagem: p.jogador(i)?.personagem, eu: i === id });
  const secreto = p.placarSecreto;
  const vivo = g.vivos.includes(id);
  const v = {
    volta: g.volta,
    maxVoltas: g.maxVoltas,
    tamanho: g.sequencia.length,
    etapa: g.etapa,
    passoMs: g.passoMs,
    participo: g.ids.includes(id),
    vivo,
    assistindo: g.ids.includes(id) && !vivo,
    caiNaVolta: g.saiu[id] ?? null,
    respondi: Boolean(g.toques[id]),
    prontos: g.vivos.filter((x) => g.toques[x]).length,
    total: g.vivos.length,
    decorridoMs: g.etapa === 'mostrando' && g.mostrarDesde != null ? Math.max(0, agora - g.mostrarDesde) : 0,
    restanteMs: g.etapa === 'repetindo' && g.t0 != null ? Math.max(0, g.t0 + g.jogarMs - agora) : null,
    jogadores: g.ids.filter((i) => !p.jogador(i)?.saiu).map((i) => ({ ...pessoa(i), vivo: g.vivos.includes(i), pronto: Boolean(g.toques[i]), caiNaVolta: g.saiu[i] ?? null })),
  };
  if (g.etapa === 'mostrando' && veNoCelular(p.jogador(id))) v.sequencia = g.sequencia.slice();
  if (g.etapa === 'repetindo' && vivo) v.sequencia = g.sequencia.slice();
  const r = p.resultado?.genius;
  if (g.etapa === 'resultado' && r) {
    const meu = p.resultado.porJogador[id];
    v.sequencia = r.sequencia.slice();
    v.resultado = {
      fim: r.fim,
      passei: r.passaram.includes(id),
      errei: r.erraram.some((e) => e.id === id),
      venci: r.vencedores.includes(id) && g.ids.length > 1,
      pontos: secreto ? null : meu?.pontos ?? 0,
      porVolta: r.porVolta,
      bonus: r.bonus,
      passaram: r.passaram.map((i) => pessoa(i)),
      erraram: r.erraram.map((e) => ({ ...pessoa(e.id), acertos: e.acertos })),
      vencedores: r.vencedores.map((i) => pessoa(i)),
    };
  }
  return v;
}

/**
 * Jogo do Impostor visto por um jogador. O segredo é de cada um: quem não é o impostor recebe a
 * palavra (e nada sobre quem é o impostor); o impostor recebe só o tema. Quem era o impostor, a
 * palavra e os pontos só vão para todos depois de `revelarImpostor` (a revelação na TV).
 */
export function vistaImpostor(p, id, agora) {
  const I = p.impostor;
  const pessoa = (i) => ({ nome: p.jogador(i)?.nome ?? '', personagem: p.jogador(i)?.personagem, eu: i === id });
  const participo = I.ids.includes(id);
  const souImpostor = participo && I.impostor === id;
  const mapa = I.palavras[I.volta - 1] ?? {};
  const minha = mapa[id] ?? null;
  const fechada = (k) => k < I.volta || (k === I.volta && ['impostorMostrando', 'impostorVotando', 'impostorResultado'].includes(p.fase));
  const votando = I.etapa === 'votando';
  const naVotacao = p.fase === 'impostorVotando';
  // em equipes só a rival da equipe do impostor vota; a equipe dele só se conta a partir da votação
  const voto = participo && ['impostorVotando', 'impostorResultado'].includes(p.fase) && p.votantesImpostor().includes(id);
  const candidatos = participo ? p.candidatosImpostor(id) : [];
  const meuAlvo = I.votos[id] ?? null;
  const sala = (naVotacao ? p.votantesImpostor() : I.ids).filter((i) => p.jogador(i)?.conectado);
  const v = {
    jogo: I.jogo,
    totalJogos: I.totalJogos,
    volta: I.volta,
    etapa: I.etapa,
    participo,
    souImpostor,
    palavra: participo && !souImpostor ? I.palavra : null,
    tema: souImpostor ? I.tema : null,
    minhaPalavra: minha,
    recusada: !minha && I.recusadas.has(id),
    restanteMs: ['escrevendo', 'votando'].includes(I.etapa) && p.prazo != null ? Math.max(0, p.prazo - agora) : null,
    prontos: sala.filter((i) => (votando ? i in I.votos : i in mapa)).length,
    total: sala.length,
    // as palavras de cada volta já encerrada (o que a TV mostra), na ordem da sala
    // (na votação, `voto` diz qual candidato é cada linha: dá para votar tocando nela)
    voltas: [1, 2].filter(fechada).map((k) => I.ids.map((i) => ({ ...pessoa(i), texto: I.palavras[k - 1][i] ?? null, ...(votando && voto ? { voto: candidatos.indexOf(i) } : {}) }))),
    candidatos: votando && voto ? candidatos.map((i) => ({ nome: p.jogador(i)?.nome ?? '', personagem: p.jogador(i)?.personagem })) : null,
    meuVoto: meuAlvo ? candidatos.indexOf(meuAlvo) : null,
    votei: id in I.votos,
  };
  if (p.equipes && ['impostorVotando', 'impostorResultado'].includes(p.fase)) v.lados = ladosDaVotacao(p, id, I.impostor, voto);
  const r = p.resultado?.impostor;
  if (p.fase === 'impostorResultado' && r) {
    // antes da revelação só vai quem votou em quem (que a TV também mostra); nada sobre quem era
    v.resultado = {
      revelado: I.revelado,
      fim: r.fim,
      votos: I.ids.map((i) => ({ ...pessoa(i), ...(p.equipes ? { aliado: p.ladoDe(i) !== p.ladoDoImpostor() } : {}), n: r.contagem[i] ?? 0, eleitores: I.ids.filter((x) => r.votos[x] === i && p.jogador(x)).map(pessoa) })),
    };
    if (I.revelado) {
      const meu = p.resultado.porJogador[id];
      Object.assign(v.resultado, {
        impostor: { ...pessoa(r.impostor), i: I.ids.indexOf(r.impostor) },
        souImpostor,
        palavra: r.palavra,
        tema: r.tema,
        descoberto: r.descoberto,
        acertei: Boolean(meu?.acertou),
        pontos: p.placarSecreto ? null : meu?.pontos ?? 0,
        acertaram: r.acertaram.map(pessoa),
        pontosImpostor: r.pontosImpostor,
        meuVoto: r.votos[id] ? pessoa(r.votos[id]) : null,
        // quem votou em outra pessoa foi enganado pelo impostor
        enganados: I.ids.filter((i) => i !== r.impostor && r.votos[i] && !r.acertaram.includes(i) && p.jogador(i)).map(pessoa),
      });
    }
  }
  return v;
}

/**
 * Jogos de enganar no modo Equipes: de que equipe é `dono` (o impostor, quem escreveu ou quem inventou),
 * qual é a rival, que vota, e de que lado eu estou.
 */
function ladosDaVotacao(p, id, dono, voto) {
  const lado = p.ladoDe(dono);
  const time = (k) => ({ icone: TIMES[k].icone, nome: nomeDaEquipe(p.equipes, k) });
  return { dele: time(lado), rival: time(1 - lado), voto, souDaEquipeDele: p.ladoDe(id) === lado };
}

/**
 * Presente de Grego visto por um jogador. O que tem dentro vai só para o celular de quem recebeu
 * primeiro; para os outros, só depois que o presente abre na TV (`revelarPresente`).
 */
export function vistaPresente(p, id, agora) {
  const P = p.grego;
  const pessoa = (i) => ({ nome: p.jogador(i)?.nome ?? '', personagem: p.jogador(i)?.personagem, eu: i === id });
  const escolhe = p.quemEscolhePresente;
  const r = p.resultado?.presente;
  const v = {
    n: P.n,
    total: p.totalPresentes,
    valor: PONTOS.presente * (p.rodada?.dobro ? 2 : 1),
    caminho: P.caminho.map(pessoa),
    souPrimeiro: P.caminho[0] === id,
    souDono: P.caminho.at(-1) === id,
    podeSerMeu: p.contra(P.caminho[0], [id]).length > 0, // em equipes, só a rival de quem manda recebe
    escolho: escolhe === id,
    decisao: P.decisao,
    automatico: P.automatico,
    // o número de cada um é o lugar na lista; quem caiu continua nela, mas não pode receber
    alvos: escolhe === id ? P.alvos.map((i) => ({ ...pessoa(i), fora: !p.podeReceberPresente(i), devolve: p.fase === 'presenteDecidindo' && i === P.caminho[0] })) : null,
    restanteMs: escolhe && p.prazo != null ? Math.max(0, p.prazo - agora) : null,
    revelado: P.revelado,
  };
  if (P.caminho[0] === id || P.revelado) v.bomba = P.bomba;
  // placar secreto: a perda pode ser menor que o valor do presente e entregaria os pontos de quem ficou
  if (P.revelado && r) v.resultado = { pontos: p.placarSecreto ? null : r.pontos, escudo: r.escudo };
  return v;
}

/**
 * Quem Escreveu? visto por um jogador. Durante a escrita só a própria resposta vai; na votação, o
 * texto da resposta da vez (nunca o autor) e, só para o autor, o aviso de que é dele. Quem escreveu
 * e quem foi enganado só vão para todos depois de `revelarQE` (a revelação na TV).
 */
export function vistaQE(p, id, agora) {
  const Q = p.qe;
  const pessoa = (i) => ({ nome: p.jogador(i)?.nome ?? '', personagem: p.jogador(i)?.personagem, eu: i === id });
  const participo = Q.ids.includes(id);
  const escrevendo = p.fase === 'qeEscrevendo';
  const votando = p.fase === 'qeVotando';
  const sala = Q.ids.filter((i) => p.jogador(i)?.conectado);
  const comItem = ['qeVotando', 'qeRevelando'].includes(p.fase) && Q.itens[Q.item];
  const souAutor = Boolean(comItem) && participo && Q.autores[Q.item] === id;
  // em equipes só a rival do autor vota
  const voto = Boolean(comItem) && participo && !souAutor && (!p.equipes || p.ladoDe(id) !== p.ladoDe(Q.autores[Q.item]));
  const candidatos = participo ? p.candidatosQE(id) : [];
  const meuAlvo = Q.votos[id] ?? null;
  const v = {
    jogo: Q.jogo,
    totalJogos: Q.totalJogos,
    etapa: Q.etapa,
    participo,
    texto: Q.texto,
    minhaResposta: escrevendo ? Q.respostas[id] ?? null : null,
    recusada: escrevendo && !(id in Q.respostas) && Q.recusadas.has(id),
    restanteMs: ['escrevendo', 'votando'].includes(Q.etapa) && p.prazo != null ? Math.max(0, p.prazo - agora) : null,
    prontos: escrevendo ? sala.filter((i) => i in Q.respostas).length : sala.filter((i) => i in Q.votos).length,
    total: escrevendo ? sala.length : comItem ? p.votantesQE().length : 0,
    item: comItem ? { n: Q.item + 1, de: Q.itens.length, texto: Q.itens[Q.item].texto } : null,
    souAutor,
    candidatos: votando && Q.etapa === 'votando' && voto ? candidatos.map((i) => ({ nome: p.jogador(i)?.nome ?? '', personagem: p.jogador(i)?.personagem })) : null,
    votei: id in Q.votos,
    meuVoto: meuAlvo ? candidatos.indexOf(meuAlvo) : null,
  };
  if (p.equipes && comItem) v.lados = ladosDaVotacao(p, id, Q.autores[Q.item], voto);
  const r = p.resultado?.qe;
  if (p.fase === 'qeRevelando' && r) {
    v.resultado = { revelado: Q.revelado, fim: r.fim, ultimoItem: r.ultimoItem };
    if (Q.revelado) {
      const meu = p.resultado.porJogador[id];
      Object.assign(v.resultado, {
        autor: pessoa(r.autor),
        souAutor: r.autor === id,
        acertei: Boolean(meu?.acertou),
        fuiEnganado: Boolean(meu?.enganado),
        votei: Boolean(meu?.respondeu),
        enganei: r.autor === id ? r.enganados.length : 0,
        pontos: p.placarSecreto ? null : meu?.pontos ?? 0,
        meuVoto: r.votos[id] ? pessoa(r.votos[id]) : null,
        acertaram: r.acertaram.map(pessoa),
        // quem caiu e em quem votou
        enganados: r.enganados.map((i) => ({ ...pessoa(i), votou: p.jogador(r.votos[i])?.nome ?? '' })),
        // como fui em cada resposta desta pergunta já revelada (a última é a da vez)
        historico: participo ? Q.autores.slice(0, r.item + 1).map((autor, k) => {
          const voto = Q.todosVotos[k]?.[id];
          if (autor === id) return 'minha';
          if (p.equipes && p.ladoDe(autor) === p.ladoDe(id)) return 'aliado'; // de um aliado: quem votou foi a rival
          return !voto ? 'nada' : voto === autor ? 'acertou' : 'errou';
        }) : [],
      });
    }
  }
  return v;
}

/**
 * Cassino visto por um jogador: o pote, o tema (e, da fase da pergunta em diante, o enunciado sem as
 * alternativas), quem decidiu o quê (só depois do passo fechar) e o que eu posso decidir agora.
 * A decisão dos outros no passo aberto nunca vai: só quem já decidiu.
 */
export function vistaCassino(p, id, agora) {
  const C = p.cassino;
  const q = p.pergunta;
  const pessoa = (i) => ({ nome: p.jogador(i)?.nome ?? '', personagem: p.jogador(i)?.personagem, eu: i === id });
  const noPasso = FASES_CASSINO.includes(p.fase);
  const decidem = noPasso ? p.quemDecideCassino() : [];
  const aberta = noPasso && C.etapa === 'aberta';
  const possoDecidir = aberta && decidem.includes(id) && !(id in C.pendentes);
  const dinheiro = p.fase === 'cassinoMinima' || p.fase === 'cassinoAposta';
  const estadoDe = (i) => {
    if (C.correram.includes(i)) return 'correu';
    if (C.recusaram.includes(i)) return 'fora';
    if (C.ficaram.includes(i)) return i === C.abre ? 'abre' : 'dentro';
    if (C.foram.includes(i)) return i === C.abre ? 'abre' : 'foi';
    return 'esperando';
  };
  return {
    n: C.n,
    total: C.total,
    passo: C.passo,
    etapa: C.etapa,
    abre: pessoa(C.abre),
    souAbre: C.abre === id,
    tema: nomeDoTema(q),
    // o enunciado só aparece na fase da pergunta (as alternativas só para quem ficou, depois)
    enunciado: ['cassinoAposta', 'cassinoPaga'].includes(p.fase) ? textoNaTela(q) : null,
    minima: C.minima,
    mesa: C.mesa,
    pote: p.poteCassino(),
    saldo: p.saldo(id),
    meuPosto: C.posto[id] ?? 0,
    livre: p.livreCassino(id),
    possoDecidir,
    decidi: id in C.pendentes,
    minhaDecisao: C.pendentes[id] ?? null,
    opcoes: possoDecidir && dinheiro ? VALORES_CASSINO.slice() : null,
    minhaAposta: C.apostas[id] ?? null,
    foi: C.foram.includes(id),
    ficou: C.ficaram.includes(id),
    correu: C.correram.includes(id),
    participo: C.ids.includes(id),
    decideAgora: decidem.includes(id),
    prontos: decidem.filter((x) => x in C.pendentes).length,
    totalDecidem: decidem.length,
    restanteMs: aberta && p.prazo != null ? Math.max(0, p.prazo - agora) : null,
    jogadores: C.ids.map((i) => ({
      ...pessoa(i),
      estado: estadoDe(i),
      posto: C.posto[i] ?? 0,
      aposta: C.apostas[i] ?? null,
      pensando: aberta && decidem.includes(i) && !(i in C.pendentes),
      decidiu: aberta && i in C.pendentes,
    })),
  };
}

/** Code BOOM visto por um jogador (o código dos outros nunca vai para o celular antes de cair). */
export function vistaBoom(p, id, agora) {
  const b = p.boom;
  const pessoa = (i) => ({ id: i, nome: p.jogador(i)?.nome ?? '', personagem: p.jogador(i)?.personagem });
  const historicoDe = (alvo) => (b.chutes[alvo] ?? []).map((c) => ({ ...pessoa(c.por), codigo: c.codigo, cores: c.cores, turno: c.turno, eu: c.por === id }));
  const destruido = (i) => b.destruidos.find((d) => d.id === i);
  const chutadores = p.fase === 'chutandoBoom' ? p.chutadoresBoom() : [];
  return {
    participo: b.ids.includes(id),
    meuCodigo: b.codigos[id] ?? null,
    souDestruido: Boolean(destruido(id)),
    escolhendo: p.fase === 'escolhendoCodigo',
    faltamEscolher: b.ids.filter((i) => !b.codigos[i] && p.jogador(i)?.conectado).length,
    turno: b.turno,
    maxTurnos: b.maxTurnos,
    alvo: b.alvo ? pessoa(b.alvo) : null,
    souAlvo: b.alvo === id,
    daMinhaEquipe: Boolean(p.equipes && b.alvo && p.ladoDe(b.alvo) === p.ladoDe(id)),
    possoChutar: chutadores.includes(id) && !b.atuais[id] && p.prazo != null,
    meuChute: b.atuais[id] ?? null,
    chutaram: chutadores.filter((i) => b.atuais[i]).length,
    chutadores: chutadores.length,
    historico: b.alvo ? historicoDe(b.alvo) : [],
    possibilidades: b.alvo ? possibilidades(b.chutes[b.alvo] ?? []) : null,
    jogadores: b.ids.filter((i) => !p.jogador(i)?.saiu).map((i) => ({
      ...pessoa(i), vivo: b.vivos.includes(i), eu: i === id,
      codigo: destruido(i)?.codigo ?? (p.fase === 'boomFinal' ? b.codigos[i] : null),
    })),
    resultado: p.resultado?.boom ? {
      ...p.resultado.boom,
      acertaram: (p.resultado.boom.acertaram ?? []).map((i) => pessoa(i).nome),
      acertei: (p.resultado.boom.acertaram ?? []).includes(id),
      sobreviventes: (p.resultado.boom.sobreviventes ?? []).map((i) => pessoa(i).nome),
      sobrevivi: (p.resultado.boom.sobreviventes ?? []).includes(id),
      pontos: p.resultado.porJogador?.[id]?.pontos ?? 0,
      chutes: undefined,
    } : null,
    restanteMs: ['escolhendoCodigo', 'chutandoBoom'].includes(p.fase) && p.prazo != null ? Math.max(0, p.prazo - agora) : null,
  };
}

/**
 * Time contra Time visto por um jogador. Na revelação vão os dois placares: o de antes da pergunta e
 * o novo (o celular só troca quando a TV mostra a resposta, para não estragar a surpresa).
 */
export function vistaTimes(p, id) {
  const T = p.times;
  const r = p.resultado?.times ?? null;
  const pergunta = p.fase === 'revelando' ? r : null;
  const fim = p.fase === 'timesResultado' && T.revelado ? r : null;
  const textos = textosAproveitamento(T.placar);
  const textosAntes = pergunta ? textosAproveitamento(pergunta.antes) : textos;
  return {
    minha: T.ids.findIndex((ids) => ids.includes(id)),
    sorteio: T.sorteio,
    revelado: T.revelado,
    times: T.ids.map((ids, k) => ({
      ...TIMES[k],
      membros: ids.map((x) => ({ nome: p.jogador(x)?.nome ?? '', personagem: p.jogador(x)?.personagem, eu: x === id, fora: !p.jogador(x)?.conectado })),
      placar: { ...T.placar[k], texto: textos[k] },
      antes: { ...(pergunta ? pergunta.antes[k] : T.placar[k]), texto: textosAntes[k] },
      pergunta: pergunta ? { ...pergunta.pergunta[k] } : null,
      venceu: fim ? fim.vencedores.includes(k) : null,
    })),
    fim: fim ? { ganhei: (p.resultado.porJogador[id]?.pontos ?? 0) > 0, bonus: fim.bonus, empate: fim.empate, vazio: Boolean(fim.vazio), ninguem: !fim.vencedores.length } : null,
  };
}

/** Mini-game da pergunta, como o celular de um jogador vê. */
export function vistaMini(p, id, agora) {
  const m = p.mini;
  if (!m || p.desempate) return null;
  const nome = (i) => p.jogador(i)?.nome ?? '';
  const pessoa = (i) => ({ nome: nome(i), personagem: p.jogador(i)?.personagem, eu: i === id });
  const r = p.fase === 'revelando' ? p.resultado?.mini : null;
  const base = { tipo: m.tipo };
  if (m.tipo === 'sumindo') return { ...base, sumidas: p.sumidas(agora) };
  if (m.tipo === 'cegas') return { ...base, etapa: m.etapa };
  if (m.tipo === 'equipes') {
    const minha = m.equipes.findIndex((eq) => eq.includes(id));
    return {
      ...base, minha,
      equipes: m.equipes.map((eq, k) => ({ membros: eq.map(pessoa), acertou: r ? r.equipes[k].acertou : null })),
    };
  }
  if (m.tipo === 'derruba') return { ...base, lider: pessoa(m.lider), souLider: m.lider === id, liderAcertou: r ? r.liderAcertou : null };
  if (m.tipo === 'dueloSurpresa') {
    return {
      ...base,
      duelistas: m.ids.map(pessoa),
      souDuelista: m.ids.includes(id),
      meuPalpite: m.palpites[id] ? m.ids.indexOf(m.palpites[id]) : null,
      podePalpitar: !p.equipes && !m.ids.includes(id) && !m.palpites[id] && ['lendo', 'respondendo'].includes(p.fase) && Boolean(p.jogador(id)?.ativo),
      palpites: Object.keys(m.palpites).length,
      vencedor: r ? (r.vencedor ? nome(r.vencedor) : '') : null,
    };
  }
  if (m.tipo === 'escudo') return { ...base, ganhou: r ? (r.ganhou ? nome(r.ganhou) : '') : null, ganhei: r ? r.ganhou === id : false };
  if (m.tipo === 'coringa') return { ...base, quem: nome(m.quem), tema: m.tema ? TEMAS[m.tema] ?? m.tema : null };
  return base;
}
