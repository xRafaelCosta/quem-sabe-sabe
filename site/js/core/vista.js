// O que cada celular precisa mostrar. A TV manda isto a cada mudança; o celular
// só desenha. Nunca inclui a resposta certa antes da revelação.
import { possibilidades } from './codeboom.js';
import { textoResposta, textoValor, formatarNumero, textoAnos, mascaraPalavra, dicaLetras } from './leitura.js';
import { CATEGORIAS, TEMAS } from './conteudo.js';
import { CHANCES_EMOJI } from './config.js';

/** O texto que a TV mostra como pergunta (quem joga de longe lê no celular). */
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
    // para quem joga longe da TV: o que está escrito na tela (nunca a resposta certa)
    texto: textoNaTela(q),
    categoria: CATEGORIAS[q.categoria] ?? null,
    primeiroLeva: Boolean(q.primeiroLeva) && !p.desempate,
    ouro: Boolean(q.ouro) && q.tipo === 'vf',
    mini: vistaMini(p, id, agora),
  };
  if (['multipla', 'logica', 'memoria', 'ditado'].includes(q.tipo)) c.alternativas = q.alternativas.slice();
  if (q.tipo === 'maioria') c.alternativas = q.opcoes.slice();
  // Às Cegas: primeiro só as alternativas; depois a pergunta, com os botões sem texto
  if (c.mini?.tipo === 'cegas' && p.fase !== 'revelando') {
    if (c.mini.etapa === 'alternativas') c.texto = null;
    else c.alternativas = c.alternativas.map(() => '');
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
    if (c.souDesenhista) {
      c.palavra = q.palavra;
      c.podeTrocar = !R.trocou;
      c.acertaram = p.respostas.size;
      c.respondi = true;
    } else {
      c.mascara = mascaraPalavra(q.palavra, R.dica);
      c.acertei = p.respostas.has(id);
      c.meusChutes = R.chutes.filter((x) => x.id === id).map((x) => x.texto).slice(-4);
      // quem está longe não vê a TV: o desenho vai junto (perto da TV não precisa)
      if (p.jogador(id)?.longe) {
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

export function vistaCelular(p, id, agora = 0) {
  const j = p.jogador(id);
  if (!j) return { fase: 'fora', v: p.versao };
  const rank = p.ranking();
  // placar secreto (última rodada): nada de pontos nem posição; a Aposta ainda precisa do saldo
  const secreto = p.placarSecreto;
  const v = {
    v: p.versao,
    fase: p.fase,
    pausado: Boolean(p.pausa),
    souDiretor: p.diretor === id,
    secreto,
    eu: {
      nome: j.nome,
      personagem: j.personagem,
      pontos: secreto && p.modo !== 'aposta' ? null : j.pontos,
      posicao: secreto ? null : rank.findIndex((x) => x.id === id) + 1,
      total: rank.length,
      ativo: j.ativo,
    },
  };
  if (p.fase === 'lobby') {
    v.lobby = {
      jogadores: p.ordem.map((x) => ({ nome: p.jogador(x).nome, personagem: p.jogador(x).personagem })),
      config: p.config,
    };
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
      souVitima: rb.vitima === id,
      valor: rb.valor,
      automatico: Boolean(rb.automatico),
      restanteMs: p.prazo != null ? Math.max(0, p.prazo - agora) : null,
    };
  }
  // Code BOOM: meu código (só eu vejo), o alvo da vez e tudo que já foi chutado contra ele
  if (p.boom && p.modo === 'codeboom') v.boom = vistaBoom(p, id, agora);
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
      restanteMs: p.fase === 'desafiando' && p.prazo != null ? Math.max(0, p.prazo - agora) : null,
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
  // Escudo: quem tem (aparece no celular de quem tem)
  v.escudo = Boolean(p.jogador(id)?.escudo);
  const fasePergunta = ['apostando', 'lendo', 'respondendo', 'revelando'].includes(p.fase);
  if (p.pergunta && fasePergunta) v.pergunta = controles(p, id, agora);
  // quem já respondeu (o que a TV mostra com o ✔ embaixo de cada personagem)
  if (p.pergunta && p.fase === 'respondendo' && !p.bomba && !p.duelo && !p.campainha) {
    const q = p.pergunta;
    const L = q.tipo === 'lorota' ? p.lorota : null;
    const desenhista = q.tipo === 'rabisco' ? p.rabisco?.desenhista : null;
    v.quemRespondeu = p.participantes().filter((x) => x !== desenhista).map((x) => {
      const r = p.respostas.get(x);
      const feito = L?.etapa === 'votar' ? L.votos.has(x) : q.tipo === 'emoji' ? Boolean(r?.acertou) : Boolean(r);
      return { nome: p.jogador(x).nome, personagem: p.jogador(x).personagem, eu: x === id, feito };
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
      // na Aposta o tema fica escondido (aposta às cegas); na Berlinda aparece
      categoria: p.modo === 'berlinda' ? CATEGORIAS[p.pergunta.categoria] ?? null : null,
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
        : rb ? (rb.pergunta ? `${formatarNumero(rb.pergunta.resposta)}${rb.pergunta.unidade ? ` ${rb.pergunta.unidade}` : ''}` : '')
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
      primeiroLeva: p.resultado.primeiroLeva
        ? { vencedor: p.jogador(p.resultado.primeiroLeva.vencedor)?.nome ?? null, souEu: p.resultado.primeiroLeva.vencedor === id }
        : null,
    };
    // o que cada um respondeu (na TV aparece embaixo de cada personagem)
    if (!rb && !p.resultado.rabisco && !p.resultado.lorota && !p.resultado.provavel && !p.duelo && !b) {
      v.resultado.todos = Object.entries(p.resultado.porJogador).map(([x, r]) => {
        const jx = p.jogador(x);
        if (!jx) return null;
        const valor = !r.respondeu ? null : q.tipo === 'local' ? textoValor(q, { km: r.km }) : pensou ? String(r.valor ?? '') : textoValor(q, r.valor);
        return { nome: jx.nome, personagem: jx.personagem, eu: x === id, valor, acertou: Boolean(r.acertou), pontos: secreto ? null : r.pontos ?? 0 };
      }).filter(Boolean);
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
      };
    }
    // Rabisco: quem desenhou e quantos acertaram
    if (p.resultado.rabisco) {
      const rr = p.resultado.rabisco;
      v.resultado.rabisco = {
        desenhista: p.jogador(rr.desenhista)?.nome ?? '',
        souDesenhista: rr.desenhista === id,
        acertaram: rr.acertaram,
        posicao: rr.ordem.indexOf(id) + 1,
      };
    }
    // Quem é Mais Provável?: o mais votado (nomes: quem está longe não vê a TV)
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
  // placar para quem está longe (o celular só mostra depois que a TV revela)
  if ((!secreto && ['revelando', 'roubando', 'ranking', 'fimRodada'].includes(p.fase)) || p.fase === 'podio') {
    v.placar = rank.map((x) => ({ nome: x.nome, personagem: x.personagem, pontos: x.pontos, eu: x.id === id }));
  }
  if (p.fase === 'podio') v.podio = rank.slice(0, 3).map((x) => ({ nome: x.nome, personagem: x.personagem, pontos: x.pontos }));
  return v;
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
    faltamEscolher: b.ids.filter((i) => !b.codigos[i]).length,
    turno: b.turno,
    maxTurnos: b.maxTurnos,
    alvo: b.alvo ? pessoa(b.alvo) : null,
    souAlvo: b.alvo === id,
    possoChutar: chutadores.includes(id) && !b.atuais[id] && p.prazo != null,
    meuChute: b.atuais[id] ?? null,
    chutaram: chutadores.filter((i) => b.atuais[i]).length,
    chutadores: chutadores.length,
    historico: b.alvo ? historicoDe(b.alvo) : [],
    possibilidades: b.alvo ? possibilidades(b.chutes[b.alvo] ?? []) : null,
    jogadores: b.ids.map((i) => ({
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
      podePalpitar: !m.ids.includes(id) && !m.palpites[id] && ['lendo', 'respondendo'].includes(p.fase) && Boolean(p.jogador(id)?.ativo),
      palpites: Object.keys(m.palpites).length,
      vencedor: r ? (r.vencedor ? nome(r.vencedor) : '') : null,
    };
  }
  if (m.tipo === 'escudo') return { ...base, ganhou: r ? (r.ganhou ? nome(r.ganhou) : '') : null, ganhei: r ? r.ganhou === id : false };
  if (m.tipo === 'coringa') return { ...base, quem: nome(m.quem), tema: m.tema ? TEMAS[m.tema] ?? m.tema : null };
  return base;
}
