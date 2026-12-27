// O celular: entra na sala, escolhe personagem, responde e (se for o diretor)
// configura e controla a partida. Só desenha o que a TV manda.
import { html, render, useState, useEffect, useRef } from '../../vendor/preact-htm.js';
import { conectar, idDoAparelho } from '../rede/controle.js';
import {
  PERSONAGENS, PECAS, FANTASIAS, vestirFantasia, TAMANHO_NOME_PERSONAGEM, personagem, lerCriado, idDoCriado, sortearAparencia,
} from '../core/personagens.js';
import { PONTOS } from '../core/pontuacao.js';
import { FASES_VOTO_DUELO } from '../core/config.js';
import { FASES_EQUIPES, faltamParaEquipes } from '../core/equipes.js';
import { INFO_RELAMPAGO, comoRelampago, textoSegundos, MIN_TINTA_MS, MIN_SEGURA_MS, FOLGA_SINAL_MS } from '../core/relampago.js';
import { COR_GENIUS, NOME_COR_GENIUS, corAcesaGenius } from '../core/genius.js';
import { TAMANHO_NOME } from '../core/partida.js';
import { iniciarEfeitos, efeito as tocarEfeito, musica as tocarMusica, volumeMusica, abaixarMusica, pausarSom } from '../tv/som.js';
import {
  Avatar, Apresentador, Logo, CORES_RESPOSTA, LETRAS, CORES_9, LETRAS_9, COMO_JOGAR, COMO_JOGAR_EQUIPES, EMOTES, FRASES, pontos, ordinal, precarregar, srcPersonagem,
} from '../comum/visual.js';
import { coresQuadro, LogoQuadro } from '../comum/quadros.js';
import { FEMININOS_EMOJI, LIMITES } from '../core/conteudo.js';
import { numeroDaPergunta } from '../core/leitura.js';
import { aplicarAcao } from '../comum/rabisco.js';
import { MenuPartida, PartidaEscolhida, Folha, Fechar, folhaAcabouDeFechar } from './menu.js';
import { FolhaJogadores } from './jogadores.js';
import { pausarRelogio, horaDoJogo, jogoParado } from './relogio.js';
import { MapaCel } from './mapa-cel.js';
import { MapaTV } from '../tv/mapa-tv.js';
import { geometria } from '../core/mapa.js';
import { Prancheta } from './prancheta.js';
import { QuadroDesenho } from '../tv/quadro-desenho.js';
import { marcaEquipe, nomeEquipe, suspenseDoPodio, EquipesCel, EsperaEquipe, PlacarEquipesCel, PodioEquipesCel, RouboEquipesCel } from './equipes.js';
import { CenarioCel, ZeNoPalco, QuemRespondeu, FilaDaRevelacao } from './palco.js';
import { Revelacao, COM_PALPITES } from './revelacao.js';
import { ResultadoQE, ResultadoImpostor, SuspeitosCel } from './enganar.js';
import { PlacarPalco, PodioCel } from './placar.js';
import { PresenteCel } from './presente.js';

// ?j=2 simula outro aparelho no mesmo navegador (testes)
const SUFIXO = (new URLSearchParams(location.search).get('j') || '').replace(/\W/g, '').slice(0, 8);
const CHAVE_NOME = `qss-nome${SUFIXO ? `-${SUFIXO}` : ''}`;
// sala desta aba: recarregar a página volta direto para o jogo, sem pedir o nome de novo
const CHAVE_SALA = `qss-sala${SUFIXO ? `-${SUFIXO}` : ''}`;
// o convite para quem está em outro lugar abre com &longe=1: esse celular já começa com o som ligado
const PELO_CONVITE = new URLSearchParams(location.search).get('longe') === '1';
// no computador: a tela da TV espelhada e o painel de respostas ao lado. Liga sozinho em tela
// grande com mouse; ?pc=1 / ?pc=0 forçam, e a escolha fica guardada.
const CHAVE_PC = `qss-pc${SUFIXO ? `-${SUFIXO}` : ''}`;
const parametroPc = new URLSearchParams(location.search).get('pc');
if (parametroPc === '1' || parametroPc === '0') { try { localStorage.setItem(CHAVE_PC, parametroPc); } catch { /* sem armazenamento */ } }
const telaDeComputador = () => window.innerWidth >= 1000 && window.matchMedia?.('(pointer: fine)').matches;
const lerPc = () => {
  try { const g = localStorage.getItem(CHAVE_PC); if (g === '1' || g === '0') return g === '1'; } catch { /* sem armazenamento */ }
  return Boolean(telaDeComputador());
};
// o relógio da TV manda: no espelho os prazos vêm no horário dela
const agoraReal = Date.now.bind(Date);
function acertarRelogio(agoraTV) {
  const dif = agoraTV - agoraReal();
  Date.now = () => agoraReal() + dif;
}
let rede = null;
let seqReacao = 0;

// perguntas que este aparelho já viu (as mais recentes no fim), para a TV não repetir
const CHAVE_VISTAS = `qss-vistas${SUFIXO ? `-${SUFIXO}` : ''}`;
const MAX_VISTAS = 1500;
function lerVistas() {
  try { const l = JSON.parse(localStorage.getItem(CHAVE_VISTAS) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; }
}
function guardarVistas(ids) {
  if (!Array.isArray(ids) || !ids.length) return;
  const novas = new Set(ids);
  const tudo = [...lerVistas().filter((id) => !novas.has(id)), ...novas].slice(-MAX_VISTAS);
  try { localStorage.setItem(CHAVE_VISTAS, JSON.stringify(tudo)); } catch { /* sem espaço: ignora */ }
}

function acao(nome, dados) {
  return rede ? rede.acao(nome, dados) : false;
}

function vibrar(ms = 40) {
  // o navegador só deixa vibrar depois do primeiro toque na tela
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try { navigator.vibrate?.(ms); } catch { /* sem vibração */ }
}

// ------------------------------------------------------------ entrada

function Entrada({ codigoInicial, aoEntrar }) {
  const [codigo, setCodigo] = useState(codigoInicial ?? '');
  const [nome, setNome] = useState(() => localStorage.getItem(CHAVE_NOME) ?? '');
  const valido = /^[A-Z]{4}$/.test(codigo) && nome.trim().length > 0;
  const enviar = (e) => {
    e.preventDefault();
    if (!valido) return;
    localStorage.setItem(CHAVE_NOME, nome.trim());
    aoEntrar(codigo, nome.trim());
  };
  return html`<form class="cel-entrada" onSubmit=${enviar}>
    <${Logo} classe="medio" />
    ${!codigoInicial ? html`<label>Código da sala
      <input class="campo-codigo" value=${codigo} maxlength="4" autocapitalize="characters" autocomplete="off"
        onInput=${(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} placeholder="ABCD" />
    </label>` : html`<p class="sala-info">Sala <b>${codigo}</b></p>`}
    <label>Seu nome
      <input value=${nome} maxlength=${TAMANHO_NOME} autocomplete="nickname"
        onInput=${(e) => setNome(e.target.value)} placeholder="Como quer aparecer no jogo" />
    </label>
    <button class="botao grande" type="submit" disabled=${!valido}>Entrar no jogo</button>
  </form>`;
}

// ------------------------------------------------------------ lobby

// o personagem que a pessoa montou fica guardado no aparelho, para a próxima partida
const CHAVE_CRIADO = `qss-meu-personagem${SUFIXO ? `-${SUFIXO}` : ''}`;
const lerMeuPersonagem = () => { try { return lerCriado(localStorage.getItem(CHAVE_CRIADO)); } catch { return null; } };

// grupos e, em cada um, uma aba por peça; `cor` é a paleta que acompanha, `foco` aproxima a
// miniatura da parte que muda
const GRUPOS_CRIAR = [
  { icone: '🎭', nome: 'Fantasias', abas: [{ peca: 'fantasia', nome: 'Fantasias prontas' }] },
  { icone: '😀', nome: 'Rosto', abas: [
    { peca: 'pele' }, { peca: 'olhos', cor: 'corOlhos', foco: 'rosto' }, { peca: 'boca', cor: 'corBatom', foco: 'rosto' },
    { peca: 'maquiagem', cor: 'corMaquiagem', foco: 'rosto' }, { peca: 'pintura', cor: 'corPintura', foco: 'rosto' }, { peca: 'detalhe', foco: 'rosto' },
    { peca: 'barba', cor: 'corCabelo', foco: 'rosto' }, { peca: 'sobrancelha', foco: 'rosto' }, { peca: 'nariz', foco: 'rosto' },
  ] },
  { icone: '💇', nome: 'Cabeça', abas: [
    { peca: 'cabelo', cor: 'corCabelo' }, { peca: 'chapeu', nome: 'Chapéu', cor: 'corChapeu' }, { peca: 'oculos', foco: 'rosto' },
    { peca: 'mascara', cor: 'corMascara', foco: 'rosto' }, { peca: 'brinco', foco: 'rosto' },
  ] },
  { icone: '👕', nome: 'Corpo', abas: [
    { peca: 'roupa', cor: 'corRoupa', foco: 'corpo' }, { peca: 'capa', nome: 'Capa e asas', cor: 'corCapa' }, { peca: 'pescoco', foco: 'corpo' }, { peca: 'mao', foco: 'mao' },
  ] },
  { icone: '🎨', nome: 'Fundo', abas: [{ peca: 'estampa', cor: 'fundo' }, { peca: 'moldura' }, { peca: 'efeito' }] },
];
const pecaDe = (id) => PECAS.find((p) => p.id === id);

/** Monta o próprio personagem numa tela só: prévia fixa em cima, abas, opções e botões embaixo. */
function CriarPersonagem({ inicial, aoPronto, aoCancelar }) {
  const [aparencia, setAparencia] = useState(() => inicial?.aparencia ?? sortearAparencia());
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [semFantasia, setSemFantasia] = useState(null); // como estava antes de provar fantasias
  const [grupo, setGrupo] = useState(GRUPOS_CRIAR[0]);
  const [aba, setAba] = useState(GRUPOS_CRIAR[0].abas[0]);
  const [humor, setHumor] = useState(null);
  const [erro, setErro] = useState(false);
  const painel = useRef(null);
  useEffect(() => {
    document.body.classList.add('criando');
    return () => document.body.classList.remove('criando');
  }, []);
  const trocarTudo = (nova) => { vibrar(20); setSemFantasia(null); setAparencia(nova); };
  const mudar = (peca, i) => trocarTudo({ ...aparencia, [peca]: i });
  const vestir = (f) => { // de uma fantasia para outra, nada da anterior sobra
    const antes = semFantasia ?? aparencia;
    vibrar(20);
    setSemFantasia(antes);
    setAparencia(vestirFantasia(antes, f));
  };
  const abrir = (a, e) => {
    setAba(a);
    setHumor(null);
    if (painel.current) painel.current.scrollTop = 0;
    e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };
  const abrirGrupo = (g) => { setGrupo(g); setAba(g.abas[0]); if (painel.current) painel.current.scrollTop = 0; };
  const usar = () => {
    const id = idDoCriado(aparencia, nome);
    try { localStorage.setItem(CHAVE_CRIADO, id); } catch { /* sem armazenamento */ }
    vibrar();
    if (acao('personagem', { personagem: id })) aoPronto(); else setErro(true);
  };
  const cores = (p) => p.opcoes.map((cor, i) => html`<button type="button" class=${`${aparencia[p.id] === i ? 'sel' : ''} ${cor ? '' : 'original'}`}
    style=${cor ? `background:${cor}` : ''} aria-label=${cor ? `${p.nome} ${i + 1}` : `${p.nome}: original`} aria-pressed=${aparencia[p.id] === i}
    onClick=${() => mudar(p.id, i)}></button>`);
  const peca = pecaDe(aba.peca);
  return html`<div class="criar" role="dialog" aria-label="Crie seu personagem">
    <div class="criar-topo">
      <${Avatar} id=${idDoCriado(aparencia, nome)} tamanho="var(--previa)" figura humor=${humor} />
      <div class="criar-lado">
        <input value=${nome} maxlength=${TAMANHO_NOME_PERSONAGEM} autocomplete="off" aria-label="Nome do personagem"
          placeholder="Dê um nome" onInput=${(e) => setNome(e.target.value)} />
        <div class="segmentos">${[[null, 'Normal'], ['acertou', 'Acertou'], ['errou', 'Errou']].map(([h, rotulo]) => html`
          <button type="button" class=${humor === h ? 'sel' : ''} onClick=${() => setHumor(h)}>${rotulo}</button>`)}</div>
        <button type="button" class="botao fino" onClick=${() => trocarTudo(sortearAparencia())}>🎲 Sortear</button>
      </div>
    </div>
    <div class="criar-grupos">${GRUPOS_CRIAR.map((g) => html`<button type="button" key=${g.nome} class=${g === grupo ? 'sel' : ''} aria-pressed=${g === grupo}
      onClick=${() => abrirGrupo(g)}><i>${g.icone}</i>${g.nome}</button>`)}</div>
    ${grupo.abas.length > 1 ? html`<div class="criar-abas" key=${grupo.nome}>${grupo.abas.map((a) => html`<button type="button" key=${a.peca} class=${a === aba ? 'sel' : ''} aria-pressed=${a === aba}
      onClick=${(e) => abrir(a, e)}>${a.nome ?? pecaDe(a.peca).nome}</button>`)}</div>` : ''}
    ${aba.cor ? html`<div class="criar-cores" key=${aba.cor} aria-label=${pecaDe(aba.cor).nome}>${cores(pecaDe(aba.cor))}</div>` : ''}
    <div class="criar-painel" ref=${painel}>
      ${!peca ? html`<div class="criar-opcoes fantasias">
          <button type="button" disabled=${!semFantasia} onClick=${() => trocarTudo(semFantasia)}>
            <${Avatar} id=${idDoCriado(semFantasia ?? aparencia, nome)} tamanho="54px" /><span>Tirar</span></button>
          ${FANTASIAS.map((f) => html`<button type="button" key=${f.nome} onClick=${() => vestir(f)}>
            <${Avatar} id=${idDoCriado(vestirFantasia(semFantasia ?? aparencia, f), nome)} tamanho="54px" /><span>${f.nome}</span></button>`)}</div>`
        : peca.cor ? html`<div class="criar-cores grandes">${cores(peca)}</div>`
          : html`<div class=${`criar-opcoes foco-${aba.foco ?? 'todo'}`}>${peca.opcoes.map((o, i) => html`
          <button type="button" key=${`${peca.id}${i}`} class=${aparencia[peca.id] === i ? 'sel' : ''} aria-label=${o} title=${o} aria-pressed=${aparencia[peca.id] === i} onClick=${() => mudar(peca.id, i)}>
            <${Avatar} id=${idDoCriado({ ...aparencia, [peca.id]: i }, nome)} tamanho="50px" /></button>`)}</div>`}
    </div>
    ${erro ? html`<p class="aviso-erro">Sem conexão com a TV. Ficou guardado: tente de novo daqui a pouco.</p>` : ''}
    <div class="criar-pe">
      <button type="button" class="botao fino" onClick=${aoCancelar}>Voltar</button>
      <button type="button" class="botao" onClick=${usar}>Usar personagem</button>
    </div>
  </div>`;
}

/** Dois caminhos: um personagem pronto (a lista abre numa folha) ou o que a pessoa montou. */
function EscolherPersonagem({ v, aoCriar, aoVoltar }) {
  const [prontos, setProntos] = useState(false);
  const atual = v.eu.personagem;
  const livres = new Set(v.livres ?? []);
  const guardado = lerMeuPersonagem();
  const usar = (id) => {
    vibrar();
    setProntos(false);
    if (id === atual) aoVoltar(); else acao('personagem', { personagem: id });
  };
  return html`<div class="escolher">
    <h2>Escolha seu personagem</h2>
    <div class="caminhos">
      <button type="button" onClick=${() => { vibrar(20); setProntos(true); }}>
        <span class="caminho-rostos">${PERSONAGENS.slice(0, 3).map((p) => html`<${Avatar} id=${p.id} tamanho="46px" />`)}</span>
        <b>Escolher um pronto</b><small>${PERSONAGENS.length} personagens</small></button>
      ${guardado ? html`<button type="button" onClick=${() => usar(guardado.id)}>
        <${Avatar} id=${guardado.id} tamanho="58px" /><b>Usar o meu</b><small>${guardado.nome}</small></button>`
        : html`<button type="button" onClick=${aoCriar}>
        <i>+</i><b>Criar o meu</b><small>Do seu jeito</small></button>`}
    </div>
    ${atual ? html`<button type="button" class="botao fino" onClick=${aoVoltar}>Voltar</button>` : ''}
    ${prontos ? html`<${Folha} rotulo="Personagens prontos" classe="folha-prontos" aoFechar=${() => setProntos(false)}>
      <header><h2>Escolha um pronto</h2><${Fechar} aoFechar=${() => setProntos(false)} /></header>
      <div class="folha-miolo"><div class="prontos">${PERSONAGENS.map((p) => html`
        <button type="button" key=${p.id} class=${`op-personagem ${atual === p.id ? 'meu' : ''}`} disabled=${!livres.has(p.id) && atual !== p.id} onClick=${() => usar(p.id)}>
          <${Avatar} id=${p.id} tamanho="min(15vw, 60px)" /><span>${p.nome}</span></button>`)}</div></div>
    <//>` : ''}
  </div>`;
}

const quemEstaNaSala = (v) => v.lobby.jogadores.filter((j) => !j.caiu).length;

function Lobby({ v }) {
  const [trocar, setTrocar] = useState(false);
  const [criando, setCriando] = useState(false);
  const escolher = !v.eu.personagem || trocar;
  const meu = lerCriado(v.eu.personagem);
  useEffect(() => {
    setTrocar(false);
    if (v.eu.personagem) precarregar([srcPersonagem(v.eu.personagem, 'acertou'), srcPersonagem(v.eu.personagem, 'errou')]);
  }, [v.eu.personagem]);
  const perfil = criando ? html`<${CriarPersonagem} inicial=${meu ?? lerMeuPersonagem()} aoCancelar=${() => setCriando(false)}
        aoPronto=${() => { setCriando(false); setTrocar(false); }} />`
    : escolher ? html`<${EscolherPersonagem} v=${v} aoCriar=${() => setCriando(true)} aoVoltar=${() => setTrocar(false)} />` : html`<div class="meu-perfil">
      <${Avatar} id=${v.eu.personagem} tamanho=${v.souDiretor ? '15vw' : '24vw'} />
      <div class="perfil-info"><b>${personagem(v.eu.personagem)?.nome}</b><div class="perfil-botoes">
        ${meu ? html`<button class="botao fino" onClick=${() => setCriando(true)}>Editar</button>` : ''}
        <button class="botao fino" onClick=${() => setTrocar(true)}>Trocar</button></div></div>
    </div>`;
  const naSala = html`<div class="na-sala"><small>Na sala (${v.lobby.jogadores.length})
        ${v.sala?.some((j) => !j.eu) ? html`<button type="button" class="na-sala-tirar" onClick=${v.abrirSala}>Tirar alguém</button>` : ''}</small>
      <ul>${v.lobby.jogadores.map((j) => html`<li class=${j.caiu ? 'caiu' : ''}>${j.personagem ? html`<${Avatar} id=${j.personagem} tamanho="30px" />` : html`<span class="na-sala-vazio">?</span>`}<span>${j.nome}</span></li>`)}</ul>
    </div>`;
  const explicar = (tipo) => comoJogar(tipo, v.longe, v.lobby.config.equipes);
  const n = v.lobby.jogadores.length;
  const presentes = quemEstaNaSala(v); // quem caiu não conta para o número par das equipes
  // quem dirige tem a partida logo no alto (e o Começar fixo embaixo); os outros, o próprio personagem
  return html`<div class=${`lobby-cel tw-flex tw-flex-col [gap:16px] ${v.souDiretor ? 'dirige' : ''}`}>
    ${perfil}
    ${naSala}
    ${v.souDiretor ? html`<${MenuPartida} cfg=${v.lobby.config} n=${n} presentes=${presentes} enviar=${(config) => acao('config', { config })} vibrar=${vibrar} comoJogar=${explicar} />` : ''}
    <${SomEConvite} v=${v} />
    ${v.souDiretor ? '' : html`<${PartidaEscolhida} cfg=${v.lobby.config} n=${n} presentes=${presentes} vibrar=${vibrar} comoJogar=${explicar} />
      <div class="aguardando-diretor [background:rgba(0,0,0,.25)] [border-radius:16px] [padding:18px] tw-text-center tw-font-bold">Aguardando quem dirige escolher a partida e começar…</div>`}
  </div>`;
}

/** O som do jogo neste celular e o convite para quem vai jogar de outro lugar. */
function SomEConvite({ v }) {
  const [aviso, setAviso] = useState(null);
  const convidar = async () => {
    const url = `${location.origin}${location.pathname}?s=${v.codigo}&longe=1`;
    const texto = `Vem jogar Quem Sabe, Sabe! comigo. Sala ${v.codigo}, é só abrir:`;
    try {
      if (navigator.share) { await navigator.share({ title: 'Quem Sabe, Sabe!', text: texto, url }); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    try {
      await navigator.clipboard.writeText(`${texto} ${url}`);
      setAviso('Link copiado! Cole no WhatsApp de quem está longe.');
    } catch { setAviso(url); }
  };
  return html`<div class="som-e-convite">
    ${v.pc ? '' : html`<div class="segmentos">
      <button class=${v.somCel ? '' : 'sel'} onClick=${() => v.mudarSomCel(false)}>🔇 Sem som</button>
      <button class=${v.somCel ? 'sel' : ''} onClick=${() => v.mudarSomCel(true)}>🔊 Com som</button>
    </div>
    <small>${v.somCel ? 'O Zé, os efeitos e a música tocam aqui no celular.' : 'O jogo inteiro aparece aqui, e o som sai pela TV. Não está perto dela? Ligue o som.'}</small>`}
    <button class="botao fino convidar" onClick=${convidar}>📨 Convidar quem está longe</button>
    ${aviso ? html`<small class="aviso-link">${aviso}</small>` : ''}
  </div>`;
}

// ------------------------------------------------------------ o jogo inteiro no celular
// `v.longe`: o celular mostra tudo o que a TV mostra. Vale para todos, estejam ou não vendo a TV;
// só no computador é falso, porque lá a própria tela da TV aparece ao lado do painel.

/** As regras do quadro; no celular, sem mandar olhar a TV. */
const COMO_JOGAR_LONGE = {
  multipla: 'Leia a pergunta aqui e toque na alternativa certa. Acertou, +500, e quem responde rápido ganha um bônus (até +100).',
  pensou: 'Aparece um tema e você digita o que a maioria vai escrever. Quanto mais gente escrever igual a você, mais pontos.',
  campainha: 'A pergunta aparece aqui e o celular vira uma campainha. Quem apertar primeiro responde sozinho: acertou, +500; errou, −250 e fica sem apertar na próxima. Depois do primeiro aperto, ninguém mais aperta.',
  emoji: 'Os emojis contam um filme, uma música, um ditado (aparece qual). Digite o que é: 3 chances. No meio do tempo aparecem as primeiras letras. Antes delas vale 500 ou 250; depois, 100.',
  lorota: 'Aparece uma palavra rara. Invente um significado com cara de verdade. Depois todos votam na definição verdadeira: acertou, +500; cada um que cair na sua mentira dá +250 para você.',
  genius: 'A sequência de cores acende aqui no celular, e todos repetem ao mesmo tempo. A cada volta entra uma cor nova. Errou, está fora! Cada volta sobrevivida vale +50, e quem sobrar de pé leva +750. Se os últimos errarem juntos, empatam e todos levam o bônus.',
  impostor: 'Você recebe aqui a palavra secreta (só o impostor não: ele recebe o tema). Escreva uma palavra que combine, duas vezes; as palavras de todos aparecem aqui. Depois vote em quem é o impostor. Se ele escapar, leva +1000; pegou, perdeu. Quem votar nele leva +500.',
  cassino: 'Cada pergunta é uma mão. Primeiro só o tema: quem abre escolhe a aposta mínima (50, 100, 250 ou 500) e você vai (põe o mesmo valor) ou fica de fora sem perder nada. Depois vem a pergunta, sem as alternativas: aposte de novo, a maior aposta vira a mesa, e quem apostou menos paga ou corre (perde o que pôs no tema). Quem ficar vê as alternativas aqui: quem acertar divide o pote, quem errar perde o que pôs. Quem correu também acompanha a pergunta aqui, só olhando.',
  presente: 'Na sua vez, você vê aqui se tem 500 pontos ou uma bomba, e tem que passar o presente. Quem recebe escolhe sem ver: ficar ou passar (pode até devolver). Se passar, a próxima pessoa é obrigada a ficar.',
  quemescreveu: 'Aparece uma pergunta pessoal: responda escondido, com poucas palavras (vale imitar outra pessoa!). Depois as respostas aparecem uma a uma, sem nome, e você escolhe quem escreveu. Os autores só são revelados no final, depois de todas as respostas votadas. Não vale votar em você, e o autor não vota na própria. Acertou, +250; o autor leva +150 por cada pessoa que chutou outra.',
  ondefica: 'Aparece o nome de um lugar. Toque no mapa (dá para aproximar) e confirme. Quanto mais perto, mais pontos; o mais perto de todos ganha bônus.',
  jogodamemoria: 'Uma imagem fica 5 segundos aqui no celular (deitado, ela fica maior). Decore tudo! Ela some e vem uma pergunta sobre um detalhe. Acertou, +500, e quem responde rápido ganha um bônus (até +100). A mesma imagem pode voltar com outra pergunta.',
  provavel: 'Aparece "quem é mais provável de..." e cada um vota em alguém da sala. Votou no mais votado, +500. Quem recebe os votos não perde nada.',
};
const comoJogar = (tipo, longe, equipes) => (equipes && COMO_JOGAR_EQUIPES[tipo]) || (longe && COMO_JOGAR_LONGE[tipo]) || COMO_JOGAR[tipo];

/** O Zé no celular: o rosto reage como na TV (humor e boca) e a fala aparece
 *  num balão por cima da tela, sem empurrar o que está embaixo. */
function FalaZe({ v }) {
  const t = v.tv?.bolha;
  if (!v.longe || !t) return null;
  return html`<div class="fala-ze" key=${t}>
    <div class="ze-cel"><${Apresentador} humor=${v.tv.humor ?? 'feliz'} falando=${Boolean(v.tv.falando)} /></div>
    <p><b>Zé:</b> ${t}</p></div>`;
}

/** O rufar do suspense: o Zé tenso, como na TV (no computador, que já mostra o Zé, o tambor). */
function OlhoRufar({ v }) {
  if (!v.longe) return html`<div class="olho">🥁</div>`;
  return html`<div class="ze-suspense"><${Apresentador} humor="suspense" /></div>`;
}

/** Emotes e frases dos outros jogadores subindo na tela (o que a TV mostra no palco). */
function ReacoesCel({ lista }) {
  if (!lista?.length) return null;
  return html`<div class="reacoes-voo" aria-hidden="true">${lista.map((r) => html`
    <div class=${`reacao-voo ${r.frase ? 'frase' : ''}`} key=${r.k} style=${`left:${r.x}%`}>
      ${r.frase ? html`<span class="rv-texto">${r.frase}</span>` : html`<span class="rv-emoji">${r.emoji}</span>`}
      <span class="rv-quem"><${Avatar} id=${r.personagem} tamanho="22px" />${r.nome}</span>
    </div>`)}</div>`;
}

/** Na revelação, o que cada um respondeu (o que a TV mostra embaixo dos personagens). */
function RespostasDeTodos({ r }) {
  if (!r?.todos || r.todos.length < 2) return null;
  const ordem = r.todos.slice().sort((a, b) => (b.pontos ?? 0) - (a.pontos ?? 0) || Number(b.acertou) - Number(a.acertou));
  return html`<div class="todos-resp"><h3>Quem respondeu o quê</h3>
    <ul>${ordem.map((j) => html`<li class=${`${j.acertou ? 'ok' : j.valor ? 'erro' : 'nada'} ${j.eu ? 'eu' : ''}`}>
      <${Avatar} id=${j.personagem} tamanho="8vw" />
      <span class="tr-nome">${j.eu ? 'Você' : j.nome}</span>
      <span class="tr-valor">${j.valor || 'não respondeu'}</span>
      ${j.pontos ? html`<b>${j.pontos > 0 ? '+' : '−'}${pontos(Math.abs(j.pontos))}</b>` : html`<b class="tr-zero">${j.acertou ? '✔' : '✖'}</b>`}
    </li>`)}</ul></div>`;
}

/** Às Cegas na etapa de decorar: o celular recebe as alternativas, mas ainda sem a pergunta. */
function decorandoCegas(p) {
  return p?.mini?.tipo === 'cegas' && p.mini.etapa === 'alternativas' && Boolean(p.alternativas?.length);
}

/** O que a TV mostra: tema, pergunta e, se quiser, as alternativas. Aparece para todos
 *  (perto da TV também: às vezes é mais fácil ler no celular). */
function CartaoPergunta({ v, alternativas = false, marcada = -1 }) {
  const p = v.pergunta;
  // Às Cegas, hora de decorar: a TV mostra só as alternativas (sem a pergunta); o celular também
  if (decorandoCegas(p)) {
    return html`<div class="cel-pergunta">
      <p class="cel-enunciado">Decore as respostas!</p>
      ${v.pausado ? '' /* pausado, elas somem: senão dava para decorar com calma */ : html`<ol class="cel-alts">${p.alternativas.map((a, i) => html`
        <li style=${`--cor:${CORES_RESPOSTA[i]}`}><b>${LETRAS[i]}</b><span>${a}</span></li>`)}</ol>`}
    </div>`;
  }
  if (!p?.texto) return null;
  return html`<div class="cel-pergunta">
    ${p.categoria && p.tipo !== 'pensou' ? html`<small>${p.categoria}</small>` : ''}
    ${p.foto ? html`<${FotoCel} foto=${p.foto} key=${p.n} pequena />` : ''}
    <p class="cel-enunciado">${p.tipo === 'pensou' ? html`O que a maioria vai escrever? <b>${p.texto}</b>` : p.texto}</p>
    ${p.tipo === 'emoji' && p.emojis ? html`<div class="emoji-cel no-cartao">${p.emojis}</div>` : ''}
    ${alternativas && p.alternativas ? html`<ol class=${`cel-alts ${marcada >= 0 ? 'travadas' : ''}`}>${p.alternativas.map((a, i) => html`
      <li class=${i === marcada ? 'marcada' : ''} style=${`--cor:${CORES_RESPOSTA[i]}`}><b>${LETRAS[i]}</b><span>${a}</span>${i === marcada ? html`<i class="sua">✔ sua</i>` : ''}</li>`)}</ol>` : ''}
    ${alternativas && p.tipo === 'ordenar' && p.itens ? html`<ol class="cel-alts">${p.itens.map((a, i) => html`
      <li style=${`--cor:${CORES_RESPOSTA[i]}`}><b>${LETRAS[i]}</b><span>${a}</span></li>`)}</ol>` : ''}
  </div>`;
}

/** Memória: avisa, mostra a sequência e esconde, junto com a TV. */
function Memorizar({ v }) {
  const fase = v.tv?.memoria;
  if (fase === 'mostrando' && v.pergunta?.sequencia) {
    return html`<div class="cel-memoria"><small>Memorize!</small>
      <div class="memoria-seq-cel">${v.pergunta.sequencia.map((e, i) => html`<span key=${i} style=${`animation-delay:${i * 0.12}s`}>${e}</span>`)}</div></div>`;
  }
  if (fase === 'antes') return html`<div class="aviso-cel"><div class="olho">🧠</div>Memorize a sequência!<small>Ela aparece aqui em instantes</small></div>`;
  return html`<${CartaoPergunta} v=${v} alternativas />`;
}

/** Jogo da Memória: a hora de olhar. A imagem aparece aqui; no computador, na tela ao lado. */
function OlharImagem({ v }) {
  const { etapa, resta, repetida, src, credito } = v.pergunta.imagem;
  const mostrando = etapa === 'mostrando';
  if (mostrando && v.longe && !v.pausado) {
    return html`<div class="cena-cel"><p>Decore a imagem! <b>${resta}</b></p><${ImagemCel} src=${src} credito=${credito} key=${v.pergunta.n} /></div>`;
  }
  return html`<div class="aviso-cel olhe">
    <small>Pergunta ${v.rodada?.pergunta} de ${v.rodada?.perguntas}</small>
    <div class="olho">👀</div>
    <b>${v.longe ? 'Decore a imagem!' : 'Olhe para a TV!'}</b>
    ${mostrando && !v.longe ? html`<b class="cena-cel-conta" key=${resta}>${resta}</b>` : ''}
    <small>${repetida ? 'A mesma imagem, com outra pergunta' : v.longe ? 'Ela aparece aqui em instantes e some em 5 segundos' : 'A imagem some em 5 segundos. A pergunta vem depois.'}</small>
  </div>`;
}

/** A imagem do Jogo da Memória no celular; na revelação, com a resposta destacada. */
function ImagemCel({ src, marcas = [], estavam = false, credito = null }) {
  const [erro, setErro] = useState(false);
  if (!src) return null;
  if (erro) return html`<div class="cena-quadro cena-erro">🖼️ A imagem não carregou</div>`;
  return html`<div class="cena-quadro"><img src=${src} alt="" onError=${() => setErro(true)} />
    ${marcas.map(([x, y, w, h]) => html`<i class=${`cena-marca ${estavam ? 'estava' : ''}`} style=${`left:${x}%;top:${y}%;width:${w}%;height:${h}%`}></i>`)}
    ${credito ? html`<small class="cena-credito">${credito}</small>` : ''}</div>`;
}

/** Placar inteiro, em ordem, com você em destaque. */
function PlacarCel({ v, titulo }) {
  if (!v.placar?.length) return null;
  return html`<div class="placar-cel">
    ${titulo ? html`<h3>${titulo}</h3>` : ''}
    <ol>${v.placar.map((j, i) => html`<li class=${`${j.eu ? 'eu' : ''} ${i < 3 ? `pos${i + 1}` : ''}`}>
      <span class="[width:30px] [opacity:.85]">${i + 1}º</span><${Avatar} id=${j.personagem} tamanho="9vw" />
      <span class="pc-nome">${j.eu ? 'Você' : j.nome}</span><b>${pontos(j.pontos)}</b></li>`)}</ol>
  </div>`;
}

// ------------------------------------------------------------ respostas

/** Grade de gente para escolher (votar, roubar, chamar pro X1): colunas pelo tanto de gente,
 *  para caber na tela sem rolar. Em pé: 2, 3 ou 4 colunas; deitado: até 4 por linha. */
function estiloGrade(n) {
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : n <= 12 ? 4 : 5;
  const deitado = n <= 4 ? Math.max(n, 1) : n <= 6 ? 3 : 4;
  const linhas = Math.ceil(n / cols);
  const av = linhas <= 2 ? 'min(16vw, 9dvh, 72px)' : linhas <= 3 ? 'min(13vw, 7dvh, 56px)' : 'min(10vw, 4.7dvh, 44px)';
  return `--cols:${cols};--cols-deitado:${deitado};--linhas:${linhas};--linhas-deitado:${Math.ceil(n / deitado)};--av:${av}`;
}

/** `marcada`: já respondeu. Os botões ficam onde estão, com a escolha acesa e as outras apagadas. */
function Escolha({ aoResponder, alternativas, sumidas = [], marcada = null }) {
  const travada = marcada != null;
  // Alternativas Sumindo: a que sumiu fica invisível (sem mudar os outros de lugar)
  const classe = (i) => `resp ${sumidas.includes(i) && i !== marcada ? 'sumiu' : ''} ${travada ? (i === marcada ? 'marcada' : 'apagada') : ''}`;
  // longe da TV, cada botão traz o texto da alternativa
  if (alternativas) {
    return html`<div class="botoes-resposta com-texto">${alternativas.map((a, i) => html`
      <button class=${classe(i)} style=${`--cor:${CORES_RESPOSTA[i]}`} disabled=${travada} onClick=${() => aoResponder(i, a ? `${LETRAS[i]} · ${a}` : LETRAS[i])}>
        <b>${i === marcada ? '✔' : LETRAS[i]}</b><span>${a}</span></button>`)}</div>`;
  }
  return html`<div class="botoes-resposta">${LETRAS.map((l, i) => html`
    <button class=${classe(i)} style=${`--cor:${CORES_RESPOSTA[i]}`} disabled=${travada} onClick=${() => aoResponder(i, l)}>${l}</button>`)}</div>`;
}

/** Faixa do mini-game no celular. */
function FaixaMiniCel({ v }) {
  const p = v.pergunta;
  if (!p || v.fase === 'revelando') return null;
  const vale = (pts) => pontos(pts * (v.rodada?.dobro ? 2 : 1)); // na última rodada tudo vale o dobro
  if (p.primeiroLeva) return html`<div class="faixa-mini">⚡ Quem acertar primeiro leva ${vale(p.tipo === 'emoji' ? PONTOS.emojiRelampago : PONTOS.primeiroLeva)}!</div>`;
  if (p.ouro) return html`<div class="faixa-mini">✨ Frase de Ouro: vale ${vale(PONTOS.ouro)}!</div>`;
  const m = p.mini;
  if (!m) return null;
  const textos = {
    sumindo: () => `👻 Some uma errada a cada 4 s: ${PONTOS.sumindo.map(vale).join(' / ')}`,
    relampago: () => `⚡ Relâmpago: 5 segundos, vale ${vale(PONTOS.relampago)}`,
    cegas: () => m.etapa === 'alternativas' ? '🙈 Às Cegas: decore as respostas!' : '🙈 Às Cegas: lembra qual era qual?',
    equipes: () => m.equipes ? `🤝 Sua equipe: ${m.minha >= 0 ? m.equipes[m.minha].membros.map((x) => (x.eu ? 'você' : x.nome)).join(', ') : '—'}. Todos acertam = +${vale(PONTOS.equipe)} cada` : '',
    derruba: () => m.souLider ? `🎯 Você é o líder: acerte e leve +${vale(PONTOS.derruba)}!` : `🎯 Derruba o Líder: se ${m.lider?.nome} errar, quem acertar leva +${vale(PONTOS.derruba)}`,
    escudo: () => '🛡️ Quem acertar primeiro ganha um escudo',
    dueloSurpresa: () => m.souDuelista ? `⚔️ Duelo Surpresa! Acerte primeiro: +${vale(PONTOS.dueloSurpresa)}` : `⚔️ ${m.duelistas.map((x) => x.nome).join(' × ')}: palpite em quem ganha (+${vale(PONTOS.palpiteDuelo)})`,
    coringa: () => `🃏 Tema escolhido por ${m.quem}${m.tema ? `: ${m.tema}` : ''}`,
  };
  return textos[m.tipo] ? html`<div class="faixa-mini">${textos[m.tipo]()}</div>` : null;
}

/**
 * Time contra Time, no alto da pergunta: a cor e os colegas do time. O celular mostra também o
 * placar dos times, como na TV; na revelação ele aparece para todos (só depois que a TV mostra).
 */
function FaixaTimeCel({ v }) {
  const T = v.times;
  if (!T || !['lendo', 'respondendo', 'revelando'].includes(v.fase)) return null;
  const aberto = v.fase === 'revelando' && Boolean(v.tv?.revelado);
  const meu = T.minha >= 0 ? T.times[T.minha] : null;
  const comecou = T.times.some((t) => t.antes.possiveis);
  const colegas = meu ? meu.membros.map((x) => (x.eu ? 'você' : x.nome)).join(', ') : '';
  return html`${meu && v.fase !== 'revelando' ? html`<div class=${`time-cel t${T.minha} ${v.longe && comecou ? 'com-placar' : ''}`}>${meu.icone} <b>Time ${meu.nome}:</b> ${colegas}</div>` : ''}
    ${(v.longe && comecou) || aberto ? html`<${PlacarTimesCel} T=${T} aberto=${aberto} />` : ''}`;
}

function PlacarTimesCel({ T, aberto }) {
  return html`<div class="placar-times-cel">${T.times.map((t, k) => {
    const p = aberto ? t.placar : t.antes;
    return html`<div class=${`t${k} ${k === T.minha ? 'meu' : ''}`} key=${k}>
      <span><i>${t.icone}</i> ${t.nome}${k === T.minha ? ' (seu)' : ''}</span><b>${p.possiveis ? p.texto : '–'}</b>
      ${aberto && t.pergunta ? html`<small>${t.pergunta.acertos} de ${t.pergunta.possiveis} ${t.pergunta.acertos === 1 ? 'acertou' : 'acertaram'}</small>` : ''}</div>`;
  })}</div>`;
}

/** Time contra Time: o sorteio (quem dirige pode sortear de novo) e o resultado da disputa. */
function TimesCel({ v }) {
  const T = v.times;
  const f = T.fim;
  const fim = v.fase === 'timesResultado';
  const meu = T.minha >= 0 ? T.times[T.minha] : null;
  useEffect(() => { vibrar(f?.ganhei ? [60, 50, 60] : 50); }, [T.sorteio, Boolean(f)]);
  let titulo = meu ? html`Você é do time <b>${meu.nome}</b>!` : 'Você entra na próxima rodada';
  if (fim) {
    const venceu = f ? T.times.find((t) => t.venceu) : null;
    titulo = !f ? 'E o time vencedor é…' : f.vazio ? 'Um time ficou sem ninguém' : f.ninguem ? 'Ninguém pontuou!' : f.empate ? 'Empate! Os dois times levam'
      : meu?.venceu ? 'Seu time venceu!' : html`O time <b>${venceu.nome}</b> venceu!`;
  }
  return html`<div class="times-cel">
    ${f?.ganhei && !v.secreto ? html`<${Confete} />` : ''}
    <div class=${`times-cel-titulo ${meu ? `t${T.minha}` : ''}`}>${titulo}</div>
    ${f?.ganhei ? html`<div class="times-cel-bonus">+${pontos(f.bonus)} para você</div>` : ''}
    <div class="times-cel-quadros">${T.times.map((t, k) => html`<section class=${`t${k} ${t.venceu ? 'venceu' : t.venceu === false ? 'perdeu' : ''}`} key=${k}>
      <h3>${t.icone} ${t.nome}</h3>
      ${fim ? html`<div class="times-cel-pct"><b>${t.placar.texto}</b><small>${t.placar.acertos} de ${t.placar.possiveis} certas</small></div>` : ''}
      <ul>${t.membros.map((x, i) => html`<li class=${`${x.eu ? 'eu' : ''} ${x.fora ? 'fora' : ''}`} key=${i}><${Avatar} id=${x.personagem} tamanho="min(8vw, 4.2dvh, 34px)" /><span>${x.eu ? 'Você' : x.nome}</span></li>`)}</ul>
    </section>`)}</div>
    ${!fim && v.souDiretor ? html`<button class="botao" onClick=${() => { if (acao('sortearTimes')) vibrar(40); }}>🔀 Sortear de novo</button>` : ''}
    ${!fim ? html`<small class="times-cel-dica">O time com a maior porcentagem de acertos leva +${pontos(PONTOS.times * (v.rodada?.dobro ? 2 : 1))} para cada um</small>` : ''}
  </div>`;
}

/** Duelo Surpresa: quem não está no duelo palpita em quem vai ganhar. */
function PalpiteCel({ v }) {
  const m = v.pergunta.mini;
  return html`<div class="palpite-cel"><p><b>Quem acerta primeiro?</b> ${m.meuPalpite != null ? 'Palpite enviado!' : m.podePalpitar ? 'Toque em um dos dois' : v.equipes ? 'Só os dois respondem. Torça!' : 'Só os dois respondem'}</p>
    <div class="palpite-duelo">${m.duelistas.map((d, i) => html`<button class=${m.meuPalpite === i ? 'marcado' : m.meuPalpite != null ? 'outro' : ''} disabled=${!m.podePalpitar}
      onClick=${() => { if (acao('palpitar', { alvo: i })) vibrar(40); }}><${Avatar} id=${d.personagem} tamanho="52px" figura /><span>${marcaEquipe(v, d.nome)}${d.nome}</span></button>`)}</div></div>`;
}

/** Coringa do Lanterna: o último colocado escolhe o tema da próxima pergunta. */
function CoringaCel({ v }) {
  const c = v.coringa;
  if (c.escolhido) return html`<div class="aviso-cel olhe"><div class="olho">🃏</div>${c.souEu ? 'Você escolheu' : `${c.quem.nome} escolheu`}: <b>${c.escolhido}</b></div>`;
  if (c.temas) {
    return html`<div class="roubo-cel"><b>${v.equipes ? 'Coringa! Sua equipe está atrás.' : 'Coringa! Você está em último.'}</b><small>Escolha o tema da próxima pergunta:</small></div>
      <div class="alvos-roubo">${c.temas.map((t, i) => html`<button class="alvo" onClick=${() => { if (acao('escolherTema', { alvo: i })) vibrar(60); }}><span>${t}</span></button>`)}</div>`;
  }
  return html`<div class="aviso-cel olhe"><${Avatar} id=${c.quem.personagem} tamanho="24vw" /><b>${c.quem.nome}</b> está escolhendo o tema…</div>`;
}

// ------------------------------------------------------------ mini-games relâmpago

/**
 * Manda a jogada e guarda: ela é reenviada até a TV confirmar. Se a conexão piscar bem na hora de
 * mandar, a jogada não se perde. `vez` muda quando começa outra jogada, e a guardada é esquecida.
 * Devolve `mandar` e se esta vez já teve algo mandado por este aparelho.
 */
function useReenvio(nome, vez, confirmado) {
  const pendente = useRef(null);
  const mandou = useRef(false);
  const vezDe = useRef(vez);
  if (vezDe.current !== vez) { vezDe.current = vez; pendente.current = null; mandou.current = false; }
  useEffect(() => {
    if (confirmado) { pendente.current = null; return undefined; }
    const id = setInterval(() => { if (pendente.current && !jogoParado()) acao(nome, pendente.current); }, 700);
    return () => clearInterval(id);
  }, [confirmado]);
  const mandar = (dados) => { mandou.current = true; pendente.current = dados; acao(nome, dados); };
  return [mandar, mandou.current];
}

/** Redesenha 10 vezes por segundo e devolve a hora do jogo (que para na pausa). */
function useHoraDoJogo() {
  const [, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((n) => n + 1), 100);
    return () => clearInterval(id);
  }, []);
  return horaDoJogo();
}

/** Quanto falta (ms), contando no relógio do próprio aparelho a partir do primeiro valor recebido. */
function useFaltam(ms) {
  const fim = useRef(horaDoJogo() + (ms ?? 0));
  return Math.max(0, fim.current - useHoraDoJogo());
}

/**
 * Acabou o tempo do mini-game sem jogada: avisa a TV (que fecha na hora, sem esperar a folga da
 * rede) e devolve quanto falta. `jogou` é verdadeiro depois que o jogador mandou algo.
 */
function useTempoDoJogo(restanteMs, jogou, mandar) {
  const falta = useFaltam(restanteMs);
  useEffect(() => {
    if (falta <= 0 && !jogou) mandar({ semResposta: true });
  }, [falta <= 0]);
  return falta;
}

/** Dedo Nervoso: conta os toques por 10 segundos e manda o total. */
function DedoCel({ m, mandar }) {
  const [toques, setToques] = useState(0);
  const [enviado, setEnviado] = useState(false);
  const conta = useRef(0);
  const falta = useFaltam(m.restanteMs);
  useEffect(() => {
    if (falta > 0 || enviado) return;
    setEnviado(true);
    mandar({ toques: conta.current });
  }, [falta <= 0]);
  const tocar = (e) => {
    e.preventDefault();
    if (falta <= 0 || enviado || jogoParado()) return;
    conta.current += 1;
    setToques(conta.current);
    vibrar(8);
  };
  if (enviado) return html`<div class="aviso-cel olhe"><div class="olho">🙌</div><b>${toques} toque${toques === 1 ? '' : 's'}!</b>Aguarde os outros…</div>`;
  return html`<div class="[flex:1] tw-flex tw-flex-col [gap:10px] tw-items-stretch">
    <div class="tw-text-center [font-size:56px] tw-font-black [color:var(--qa,_var(--ouro))]">${Math.ceil(falta / 1000)}</div>
    <button class="rel-cel-botao" onPointerDown=${tocar} onContextMenu=${(e) => e.preventDefault()}>
      <span>${toques}</span><small>toque, toque, toque!</small></button>
  </div>`;
}

/** Sinal Verde: vermelho espera, verde toca. O tempo é medido aqui, desde que o verde acendeu. */
function SinalCel({ m, mandar }) {
  const [feito, setFeito] = useState(null);
  const hora = useHoraDoJogo();
  const apareceu = useRef(hora);
  const t0 = useRef(null);
  if (m.verde && t0.current == null) t0.current = hora;
  // passou a janela depois do verde sem tocar: avisa a TV
  const passou = t0.current != null && hora - t0.current >= (m.janelaMs ?? 4000);
  useEffect(() => {
    if (!passou || feito) return;
    setFeito({ tarde: true });
    mandar({ semResposta: true });
  }, [passou]);
  const tocar = (e) => {
    e.preventDefault();
    if (feito || jogoParado()) return;
    // a tela acabou de aparecer embaixo do dedo: esse toque foi sem querer (o verde nunca vem tão cedo)
    if (!m.verde && horaDoJogo() - apareceu.current < FOLGA_SINAL_MS) return;
    if (!m.verde || t0.current == null) {
      setFeito({ queimou: true });
      mandar({ queimou: true });
      vibrar(200);
      return;
    }
    const ms = Math.max(1, Math.round(horaDoJogo() - t0.current));
    setFeito({ ms });
    mandar({ ms });
    vibrar(30);
  };
  if (feito?.queimou) return html`<div class="aviso-cel olhe"><div class="olho">🔥</div><b>Queimou a largada!</b>Tocou antes do verde.</div>`;
  if (feito?.tarde) return html`<div class="aviso-cel olhe"><div class="olho">⏰</div><b>Passou o tempo!</b>Aguarde os outros…</div>`;
  if (feito) return html`<div class="aviso-cel olhe"><div class="olho">⚡</div><b>${(feito.ms / 1000).toFixed(3).replace('.', ',')} s</b>Aguarde os outros…</div>`;
  return html`<button class=${`rel-cel-sinal ${m.verde ? 'verde' : 'vermelho'}`} onPointerDown=${tocar} onContextMenu=${(e) => e.preventDefault()}>
    ${m.verde ? 'TOQUE!' : 'Espere o verde…'}</button>`;
}

/** Segura o Tempo: segura o dedo e solta quando achar que passou o tempo sorteado (sem relógio). */
function SeguraCel({ m, mandar, pausado }) {
  const [estado, setEstado] = useState('espera');
  const [aviso, setAviso] = useState('');
  const inicio = useRef(null);
  const dedo = useRef(null); // só o dedo que apertou solta: outro dedo encostando e saindo não conta
  const trava = useRef(null);
  const tetoMs = m.limiteMs ?? 12000;
  const alvo = textoSegundos(m.alvoMs ?? 5000);
  const falta = useTempoDoJogo(m.restanteMs, estado !== 'espera', mandar);
  /** Esta não valeu: volta ao começo e pode segurar de novo. */
  const recomecar = (texto) => {
    clearTimeout(trava.current);
    inicio.current = null;
    setAviso(texto);
    setEstado('espera');
    if (falta <= 0) mandar({ semResposta: true }); // não dá mais tempo de tentar de novo
  };
  // a pausa pegou alguém segurando: ninguém fica com o dedo na tela até o jogo voltar
  useEffect(() => { if (pausado && inicio.current != null) recomecar('O jogo pausou. Pode segurar de novo!'); }, [pausado]);
  useEffect(() => () => clearTimeout(trava.current), []);
  const soltar = (e) => {
    if (inicio.current == null) return;
    if (e && dedo.current != null && e.pointerId !== dedo.current) return;
    clearTimeout(trava.current);
    const ms = Math.min(tetoMs, Math.round(horaDoJogo() - inicio.current));
    if (ms < MIN_SEGURA_MS) { recomecar('Foi só um toque. Aperte e segure!'); return; }
    inicio.current = null;
    setEstado('solto');
    mandar({ ms });
    vibrar(30);
  };
  const apertar = (e) => {
    e.preventDefault();
    if (estado !== 'espera' || falta <= 0 || jogoParado()) return;
    inicio.current = horaDoJogo();
    dedo.current = e.pointerId;
    setEstado('segurando');
    vibrar(20);
    trava.current = setTimeout(() => soltar(null), tetoMs);
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch { /* sem captura */ }
  };
  if (estado === 'solto') return html`<div class="aviso-cel olhe"><div class="olho">✋</div><b>Soltou!</b>Aguarde os outros…</div>`;
  if (estado === 'espera' && falta <= 0) return html`<div class="aviso-cel olhe"><div class="olho">⏰</div><b>Passou o tempo!</b>Aguarde os outros…</div>`;
  return html`<button class=${`rel-cel-segura ${estado}`} onPointerDown=${apertar} onPointerUp=${soltar} onPointerCancel=${soltar}
    onContextMenu=${(e) => e.preventDefault()}><span class="rel-cel-alvo">${(m.alvoMs ?? 5000) / 1000}</span>
    ${estado === 'segurando' ? `Segurando… solte aos ${alvo}!` : `Segure por ${alvo}`}${estado === 'espera' && aviso ? html`<small>${aviso}</small>` : ''}</button>`;
}

/** Quantas Bolinhas?: as bolinhas aparecem por 2 s; depois é só chutar. */
function BolinhasCel({ m, mandar, pausado }) {
  if (m.etapa === 'mostrando') {
    if (pausado) return null; // na pausa elas somem: senão dava para contar com calma
    return m.bolinhas
      ? html`<div class="rel-cel-bolinhas">${m.bolinhas.map((p, i) => html`<i key=${i} style=${`left:${p.x}%;top:${p.y}%;background:${p.cor}`}></i>`)}</div><p class="[margin:0] tw-text-center [font-size:18px] [opacity:.85]">Conte rápido!</p>`
      : html`<div class="aviso-cel olhe"><div class="olho">👀</div>Conte as bolinhas na TV!</div>`;
  }
  return html`<${ChuteBolinhas} m=${m} mandar=${mandar} />`;
}

/** A hora de chutar: o tempo é o mesmo da TV. Acabou com um número já digitado? Ele vale como chute. */
function ChuteBolinhas({ m, mandar }) {
  const [texto, setTexto] = useState('');
  const [enviado, setEnviado] = useState(null);
  const n = Number(texto);
  const vale = texto.trim() !== '' && Number.isInteger(n) && n >= 0 && n <= 200;
  const enviarChute = () => { mandar({ palpite: n }); setEnviado(n); vibrar(30); };
  const falta = useTempoDoJogo(m.restanteMs, enviado != null, (nada) => { if (vale) enviarChute(); else mandar(nada); });
  if (enviado != null) return html`<div class="aviso-cel olhe"><div class="olho">🔵</div><b>Chute: ${enviado}</b>Aguarde os outros…</div>`;
  if (falta <= 0) return html`<div class="aviso-cel olhe"><div class="olho">⏰</div><b>Passou o tempo!</b>Aguarde os outros…</div>`;
  return html`<form class="rel-cel-chute" novalidate onSubmit=${(e) => { e.preventDefault(); if (vale && !jogoParado()) enviarChute(); }}>
    <b>Quantas bolinhas eram?</b><small>${Math.ceil(falta / 1000)} s</small>
    <input type="number" inputmode="numeric" enterkeyhint="send" min="0" max="200" value=${texto} onInput=${(e) => setTexto(e.target.value)} placeholder="?" />
    <button class="botao grande" type="submit" disabled=${!vale}>Enviar chute</button></form>`;
}

/** Cor da Tinta: toque na cor da TINTA em que a palavra está pintada. */
function TintaCel({ m, mandar, pausado }) {
  const t0 = useRef(horaDoJogo());
  const [enviado, setEnviado] = useState(false);
  const falta = useTempoDoJogo(m.restanteMs, enviado, mandar);
  const tocar = (i) => {
    if (enviado || falta <= 0 || jogoParado()) return;
    const ms = Math.round(horaDoJogo() - t0.current);
    if (ms < MIN_TINTA_MS) return; // ninguém lê tão rápido: o dedo já estava na tela
    mandar({ opcao: i, ms });
    setEnviado(true);
    vibrar(30);
  };
  if (enviado) return html`<div class="aviso-cel olhe"><div class="olho">🎨</div><b>Enviado!</b>Aguarde os outros…</div>`;
  if (falta <= 0) return html`<div class="aviso-cel olhe"><div class="olho">⏰</div><b>Passou o tempo!</b>Aguarde os outros…</div>`;
  if (pausado) return null; // na pausa a palavra some: senão dava para ler com calma
  return html`<div class="tw-flex tw-flex-col [gap:12px] tw-text-center [font-size:20px]">
    ${m.palavra ? html`<div class="[font-size:min(15vw,66px)] tw-font-black [letter-spacing:2px] [padding:4vh_0] [text-shadow:0_3px_0_rgba(0,_0,_0,_.55)] [-webkit-text-stroke:2px_rgba(0,_0,_0,_.45)]" style=${`color:${m.palavra.css}`}>${m.palavra.texto}</div>` : html`<p class="[margin:0] tw-text-center [font-size:18px] [opacity:.85]">Olhe a TV: qual é a cor da tinta?</p>`}
    <b>Toque na cor da tinta:</b>
    <div class="rel-cel-cores">${m.opcoes.map((o, i) => html`<button key=${o.id} style=${`background:${o.css}`} onClick=${() => tocar(i)}>${o.nome}</button>`)}</div>
  </div>`;
}

/**
 * Pads do Genius, do mini-game relâmpago e da rodada: a sequência acende (no computador, só
 * na tela ao lado) e é repetida. `m.assistindo`: quem já caiu só olha.
 */
function GeniusCel({ m, mandar: enviarLista }) {
  const [toques, setToques] = useState([]);
  const [fim, setFim] = useState(null);
  const [aceso, setAceso] = useState(-1);
  const apagar = useRef(null);
  const hora = useHoraDoJogo();
  const inicio = useRef(hora - m.decorridoMs);
  const fimJogo = useRef(null);
  const repetindo = m.etapa === 'jogando' || m.etapa === 'repetindo';
  if (repetindo && fimJogo.current == null) fimJogo.current = hora + (m.restanteMs ?? 0);
  const falta = fimJogo.current == null ? Infinity : fimJogo.current - hora;
  const enviou = useRef(false);
  const mandar = (lista) => {
    if (enviou.current) return;
    enviou.current = true;
    enviarLista({ toques: lista });
  };
  useEffect(() => () => clearTimeout(apagar.current), []);
  // a sequência acende no celular junto com a TV
  useEffect(() => {
    if (m.etapa !== 'mostrando' || !m.sequencia) return undefined;
    const id = setInterval(() => {
      setAceso(corAcesaGenius(horaDoJogo() - inicio.current, m.passoMs, m.sequencia));
    }, 60);
    return () => { clearInterval(id); setAceso(-1); };
  }, [m.etapa]);
  // acabou o tempo no meio da sequência: manda o que já foi
  useEffect(() => {
    if (repetindo && !m.assistindo && falta <= 0 && !enviou.current) { mandar(toques); setFim({ acertos: toques.length, tempo: true }); }
  }, [falta <= 0]);
  const tocar = (c) => {
    if (!repetindo || m.assistindo || fim || jogoParado()) return;
    const lista = [...toques, c];
    setToques(lista);
    setAceso(c);
    clearTimeout(apagar.current); // dois toques seguidos: o primeiro não apaga a luz do segundo
    apagar.current = setTimeout(() => setAceso(-1), 180);
    vibrar(15);
    const certo = c === m.sequencia[lista.length - 1];
    if (!certo || lista.length >= m.sequencia.length) {
      mandar(lista);
      setFim({ acertos: certo ? lista.length : lista.length - 1, completo: certo });
    }
  };
  if (fim) {
    return html`<div class="aviso-cel olhe"><div class="olho">${fim.completo ? '🏆' : '🧠'}</div>
      <b>${fim.completo ? 'Sequência perfeita!' : fim.acertos ? `Você foi até a ${fim.acertos}ª cor` : fim.tempo ? 'Passou o tempo!' : 'Errou logo na primeira cor!'}</b>Aguarde os outros…</div>`;
  }
  const jogando = repetindo && !m.assistindo;
  return html`<div class="rel-cel-genius tw-flex tw-flex-col [gap:14px] tw-text-center [font-size:20px]">
    <b>${m.assistindo ? (repetindo ? 'Os outros estão repetindo…' : m.sequencia ? 'Você caiu, mas pode acompanhar!' : 'Você caiu. Olhe a TV!')
      : jogando ? `Repita a sequência (${toques.length} de ${m.sequencia?.length ?? 0})` : m.sequencia ? 'Memorize a sequência!' : 'Olhe a TV e memorize!'}</b>
    <div class="rel-cel-pads">${COR_GENIUS.map((c, i) => html`<button key=${i} class=${i === aceso ? 'aceso' : ''} style=${`--cor:${c}`} aria-label=${NOME_COR_GENIUS[i]}
      disabled=${!jogando} onPointerDown=${(e) => { e.preventDefault(); tocar(i); }}></button>`)}</div>
  </div>`;
}

/** Rodada Genius: todos repetem a sequência ao mesmo tempo; errou, saiu. */
function GeniusRodadaCel({ v }) {
  const g = v.genius;
  const [mandar] = useReenvio('genius', `${g.volta}|${g.etapa === 'espera'}`, g.respondi || g.etapa === 'resultado');
  const cabecalho = html`<div class="rel-cel-topo"><b>🧠 Volta ${g.volta}</b><small>${g.tamanho} cores${g.vivo ? '' : ' · você caiu'}</small></div>`;
  if (v.fase === 'geniusResultado') {
    const r = g.resultado;
    if (!r) return html`<div class="aviso-cel olhe">Aguarde…</div>`;
    const titulo = r.fim ? (r.venci ? 'Você foi o último de pé!' : r.vencedores.length === 1 ? `${r.vencedores[0].nome} foi o último de pé!` : 'Empate no topo!')
      : r.passei ? 'Você passou!' : r.errei ? 'Você errou!' : 'Volta encerrada';
    const emoji = r.fim ? (r.venci ? '🏆' : '🧠') : r.passei ? '✅' : r.errei ? '💥' : '👀';
    return html`<div class=${`rel-cel-fim ${r.passei || r.venci ? 'ganhei' : ''}`}>
      <div class="olho">${emoji}</div>
      <b>${titulo}</b>
      ${r.pontos ? html`<div class="res-pontos">+${pontos(r.pontos)}</div>` : ''}
      ${!r.fim ? html`<p>${r.passaram.length} de pé · ${r.erraram.length ? `caíram: ${r.erraram.map((e) => (e.eu ? 'você' : e.nome)).join(', ')}` : 'ninguém caiu'}</p>` : ''}
      ${r.fim && r.vencedores.length > 1 ? html`<p>${r.vencedores.map((e) => (e.eu ? 'Você' : e.nome)).join(', ')} levam o bônus de ${pontos(r.bonus)}.</p>` : ''}
    </div>${v.longe ? html`<${PlacarCel} v=${v} titulo="Placar" />` : ''}`;
  }
  if (!g.participo) {
    return html`<div class="aviso-cel olhe"><div class="olho">🧠</div>${v.longe ? 'Genius em andamento…' : 'Olhe a TV'}<small>Você entra na próxima!</small></div>`;
  }
  if (g.etapa === 'espera') {
    return html`${cabecalho}<div class="aviso-cel olhe"><div class="olho">🧠</div><b>${g.volta === 1 ? 'Prepare-se!' : 'Mais uma cor!'}</b>${g.vivo ? 'Memorize a sequência que vai acender.' : 'Você caiu. Acompanhe a próxima volta!'}</div>`;
  }
  if (g.respondi && g.etapa === 'repetindo' && !g.assistindo) {
    return html`${cabecalho}<div class="aviso-cel olhe"><div class="olho">✅</div><b>Enviado!</b>Aguarde os outros… (${g.prontos} de ${g.total})</div>`;
  }
  const m = { ...g, valor: 0 };
  return html`<div class="rel-cel">${cabecalho}<${GeniusCel} key=${`gen-${g.volta}-${g.assistindo ? 'a' : 'j'}`} m=${m} mandar=${mandar} /></div>`;
}

/** As palavras de cada volta (as mesmas que a TV mostra). */
/** `soRival`: em equipes, só a gente da equipe do impostor pode receber voto (as linhas dos aliados apagam). */
function PalavrasImpostor({ voltas, votar = null, meuVoto = null, soRival = false }) {
  if (!voltas?.length) return null;
  const jaVotei = meuVoto != null;
  const linha = (j, i) => {
    const conteudo = html`<span class="imp-cel-quem"><${Avatar} id=${j.personagem} tamanho="34px" /><span>${j.eu ? 'Você' : j.nome}</span></span>
      ${voltas.map((vlt, k) => html`<span class=${`imp-cel-pal ${vlt[i].texto ? '' : 'vazia'}`} key=${k}>${vlt[i].texto ?? '—'}</span>`)}`;
    // na votação a própria linha é o botão: dá para ler as palavras e votar no mesmo lugar
    if ((votar || jaVotei) && !j.eu && j.voto >= 0) {
      return html`<button class=${`imp-cel-linha votavel ${jaVotei ? (meuVoto === j.voto ? 'marcada' : 'apagada') : ''}`} disabled=${jaVotei} key=${i} onClick=${() => votar?.(j.voto)}>${conteudo}</button>`;
    }
    return html`<div class=${`imp-cel-linha ${j.eu ? 'eu' : ''} ${soRival && (votar || jaVotei) ? 'aliado' : ''}`} key=${i}>${conteudo}</div>`;
  };
  return html`<div class=${`imp-tabela ${voltas[0].length > 7 ? 'duas' : ''} v${voltas.length}`}>
    <div class="imp-cel-cab"><span></span>${voltas.map((_, k) => html`<span>Volta ${k + 1}</span>`)}</div>
    ${voltas[0].map(linha)}
  </div>`;
}

/** Jogo do Impostor: a palavra secreta (ou só o tema, para o impostor), as palavras e o voto. */
function ImpostorCel({ v }) {
  const m = v.impostor;
  const [txt, setTxt] = useState('');
  const [oculto, setOculto] = useState(false);
  const ref = useRef();
  useEffect(() => { setTxt(''); setOculto(false); }, [m.jogo, m.volta]);
  useEffect(() => { if (m.etapa === 'escrevendo' && !m.minhaPalavra) ref.current?.focus(); }, [m.jogo, m.volta, m.etapa]);
  const L = m.lados; // modo Equipes, da votação em diante: a equipe do impostor e a rival, que vota
  const cabecalho = html`<div class="rel-cel-topo"><b>🕵️ Jogo ${m.jogo} de ${m.totalJogos}</b><small>${v.fase === 'impostorVotando' ? 'hora de votar' : v.fase === 'impostorResultado' ? 'a revelação' : `volta ${m.volta} de 2`}</small></div>`;
  if (!m.participo) {
    return html`${cabecalho}<div class="aviso-cel olhe"><div class="olho">🕵️</div>${v.longe ? 'Jogo do Impostor em andamento…' : 'Olhe a TV'}<small>Você entra na próxima rodada!</small></div>
      ${v.longe ? html`<${PalavrasImpostor} voltas=${m.voltas} />` : ''}`;
  }
  const cartao = html`<div class=${`imp-cartao ${m.souImpostor ? 'impostor' : ''} ${oculto ? 'oculto' : ''}`} onClick=${() => setOculto(!oculto)}>
    ${oculto ? html`<b>👁 Toque para mostrar</b>`
      : m.souImpostor ? html`<small>Você é o IMPOSTOR 🕵️</small><b>Tema: ${m.tema}</b><span>Descubra a palavra pelas dicas dos outros e disfarce!</span>`
        : html`<small>A palavra secreta é</small><b>${m.palavra}</b><span>Um de vocês é o impostor. Não deixe ele descobrir!</span>`}
    ${oculto ? '' : html`<em>Toque para esconder</em>`}
  </div>`;
  const tabela = v.longe ? html`<${PalavrasImpostor} voltas=${m.voltas} />` : '';
  if (v.fase === 'impostorEscrevendo') {
    if (m.etapa === 'espera') {
      return html`${cabecalho}${cartao}<div class=${`aviso-cel olhe ${v.longe ? 'compacto' : ''}`}><b>Memorize e esconda a tela!</b>Já já abre para escrever.</div>${tabela}`;
    }
    if (m.minhaPalavra) {
      return html`${cabecalho}<div class="enviado"><div class="check">🕵️</div><b>Palavra enviada!</b><span>${m.minhaPalavra}</span><small>Aguarde os outros… (${m.prontos} de ${m.total})</small></div>${tabela}`;
    }
    const enviar = (e) => {
      e.preventDefault();
      const t = txt.trim();
      if (t.length < 2) return;
      if (acao('impostor', { valor: t })) vibrar(30);
    };
    return html`${cabecalho}${cartao}
      <form class="digitar imp-form" onSubmit=${enviar}>
        <div class="valendo">Escreva <b>uma palavra</b> que combine${m.souImpostor ? ' com o tema' : ' com a secreta'}</div>
        <input ref=${ref} type="text" value=${txt} maxlength="20" autocomplete="off" spellcheck="false"
          onInput=${(e) => setTxt(e.target.value)} placeholder="Sua palavra" />
        <button class="botao grande" type="submit" disabled=${txt.trim().length < 2}>Enviar</button>
        ${m.recusada ? html`<small class="aviso-erro">Essa é a palavra secreta! Escreva outra, mais discreta.</small>`
          : html`<small>${m.souImpostor ? 'Disfarce: escreva algo que pareça saber a palavra.' : 'Não vale a palavra secreta, nem uma que contenha ela.'}</small>`}
      </form>${tabela}`;
  }
  if (v.fase === 'impostorMostrando') {
    return html`${cabecalho}${cartao}<p class="imp-frase">🔎 <b>Analisem as palavras!</b> ${v.longe ? 'Quem está disfarçando?' : 'Olhe a TV: quem está disfarçando?'}</p>${tabela}`;
  }
  if (v.fase === 'impostorVotando') {
    const votar = (i) => { if (acao('impostor', { valor: i })) vibrar(30); };
    if (L && !L.voto) {
      return html`${cabecalho}<p class="imp-frase"><b>O impostor é da sua equipe${m.souImpostor ? ': é você!' : '!'}</b> Quem vota é ${nomeEquipe(L.rival)}. ${m.souImpostor ? 'Disfarce!' : 'Confunda a rival!'}${m.etapa === 'votando' ? html`<br />${m.prontos} de ${m.total} já votaram` : ''}</p>${tabela}`;
    }
    if (m.etapa === 'espera') {
      if (L) return html`${cabecalho}<p class="imp-frase">🗳️ <b>O impostor é de ${nomeEquipe(L.dele)}!</b> Só a sua equipe vota.</p>${tabela}`;
      return html`${cabecalho}<p class="imp-frase">🗳️ <b>Prepare-se para votar!</b> Quem é o impostor?</p>${tabela}`;
    }
    if (m.votei) {
      return html`${cabecalho}<p class="imp-frase">✔ <b>Você votou em ${m.candidatos?.[m.meuVoto]?.nome ?? ''}</b> · ${m.prontos} de ${m.total} já votaram</p>
        ${v.longe ? html`<${PalavrasImpostor} voltas=${m.voltas} meuVoto=${m.meuVoto} soRival=${Boolean(L)} />` : ''}`;
    }
    // a votação pela tabela precisa saber quem é quem; sem isso (TV numa versão antiga), a grade de rostos
    if (v.longe && m.voltas?.[0]?.some((j) => j.voto >= 0)) {
      return html`${cabecalho}<p class="imp-frase forte"><b>Quem é o impostor?</b> <span>${L ? html`Toque em alguém de ${nomeEquipe(L.dele)}` : 'Toque em quem você acha'}</span></p><${PalavrasImpostor} voltas=${m.voltas} votar=${votar} soRival=${Boolean(L)} />`;
    }
    return html`${cabecalho}<div class="votar-cel"><small><b>Quem é o impostor?</b>${L ? html` Ele é de ${nomeEquipe(L.dele)}` : ''}</small><${GradeGente} gente=${m.candidatos ?? []} aoEscolher=${votar} /></div>`;
  }
  // revelação
  const r = m.resultado;
  if (!r?.revelado) {
    if (v.longe && r?.votos.some((s) => s.eleitores)) {
      return html`${cabecalho}<div class="aviso-cel suspense imp-quem-cel"><${OlhoRufar} v=${v} /><b>Quem será o impostor?</b></div>
        <${SuspeitosCel} r=${r} voltas=${m.voltas} />`;
    }
    return html`${cabecalho}<div class="aviso-cel olhe suspense"><b>Votos encerrados!</b><${OlhoRufar} v=${v} />${v.longe ? 'E o impostor é…' : 'A revelação vai aparecer na TV'}</div>`;
  }
  return html`${cabecalho}<${ResultadoImpostor} v=${v} r=${r} voltas=${m.voltas} lados=${m.lados} />`;
}

/** Rostos para escolher alguém. `marcado`: a escolha já feita (os outros apagam). Cada um pode ter uma `nota` e estar `fora`. */
function GradeGente({ gente, aoEscolher, marcado = null }) {
  const travada = marcado != null;
  return html`<div class="alvos-roubo grade-gente" style=${estiloGrade(gente.length)}>${gente.map((c, i) => html`
    <button class=${`alvo ${travada ? (marcado === i ? 'marcada' : 'apagada') : ''}`} disabled=${travada || c.fora} key=${i} onClick=${() => aoEscolher(i, c)}>
      <${Avatar} id=${c.personagem} tamanho="14vw" /><span>${marcado === i ? '✔ ' : ''}${c.eu ? 'Eu' : c.nome}${c.nota ? html`<small>${c.nota}</small>` : ''}</span></button>`)}</div>`;
}

/** Quem Escreveu?: a pergunta, a minha resposta, as respostas dos outros (sem nome) e o voto de cada uma. */
function QuemEscreveuCel({ v }) {
  const m = v.qe;
  const [txt, setTxt] = useState('');
  const ref = useRef();
  useEffect(() => { setTxt(''); }, [m.jogo]);
  useEffect(() => { if (m.etapa === 'escrevendo' && !m.minhaResposta) ref.current?.focus(); }, [m.jogo, m.etapa]);
  const subtitulo = v.fase === 'qeVotando' ? `resposta ${m.item?.n} de ${m.item?.de}` : v.fase === 'qeRevelando' ? 'a revelação' : v.fase === 'qeVazio' ? 'poucas respostas' : 'responda';
  const cabecalho = html`<div class="rel-cel-topo"><b>💬 Pergunta ${m.jogo} de ${m.totalJogos}</b><small>${subtitulo}</small></div>`;
  const pergunta = html`<div class="qe-cel-pergunta">${m.texto}</div>`;
  const resposta = m.item ? html`<div class="qe-cel-resposta"><small>Resposta ${m.item.n} de ${m.item.de}</small><q>${m.item.texto}</q></div>` : '';
  if (!m.participo) {
    return html`${cabecalho}${pergunta}${resposta}<div class="aviso-cel olhe compacto"><div class="olho">💬</div>${v.longe ? 'Quem Escreveu? em andamento…' : 'Olhe a TV'}<small>Você entra na próxima rodada!</small></div>`;
  }
  if (v.fase === 'qeVazio') {
    return html`${cabecalho}${pergunta}<div class="aviso-cel olhe compacto"><div class="olho">🤷</div><b>Poucas respostas para adivinhar!</b>Vamos em frente.</div>`;
  }
  if (v.fase === 'qeEscrevendo') {
    if (m.etapa === 'espera') {
      return html`${cabecalho}${pergunta}<div class="aviso-cel olhe compacto"><b>Prepare-se!</b>Já já abre para você responder.</div>`;
    }
    if (m.minhaResposta) {
      return html`${cabecalho}${pergunta}<div class="enviado"><div class="check">💬</div><b>Resposta enviada!</b><span>${m.minhaResposta}</span><small>Aguarde os outros… (${m.prontos} de ${m.total})</small></div>`;
    }
    const enviar = (e) => {
      e.preventDefault();
      const t = txt.trim();
      if (!t) return;
      if (acao('quemescreveu', { valor: t })) vibrar(30);
    };
    return html`${cabecalho}${pergunta}
      <form class="digitar imp-form" onSubmit=${enviar}>
        <input ref=${ref} type="text" value=${txt} maxlength="60" autocomplete="off" spellcheck="false"
          onInput=${(e) => setTxt(e.target.value)} placeholder="Sua resposta" />
        <button class="botao grande" type="submit" disabled=${!txt.trim()}>Enviar</button>
        ${m.recusada ? html`<small class="aviso-erro">Escreva alguma coisa!</small>` : html`<small>Resposta curta. Vale imitar o jeito de ${v.equipes ? 'um aliado para enganar a equipe rival' : 'outra pessoa para enganar a turma'}!</small>`}
      </form>`;
  }
  if (v.fase === 'qeVotando') {
    const L = m.lados; // modo Equipes: de que equipe é a resposta e quem vota
    if (L && !L.voto && !m.souAutor) {
      return html`${cabecalho}${pergunta}${resposta}<div class="aviso-cel olhe compacto"><div class="olho">🤫</div><b>É de um aliado seu!</b>Quem vota é ${nomeEquipe(L.rival)}. Não entregue!${m.etapa === 'votando' ? html`<small>${m.prontos} de ${m.total} já votaram</small>` : ''}</div>`;
    }
    if (m.etapa === 'espera') {
      return html`${cabecalho}${pergunta}${resposta}<div class="aviso-cel olhe compacto"><div class="olho">🗳️</div><b>${L && !m.souAutor ? html`É de ${nomeEquipe(L.dele)}!` : 'Prepare-se para votar!'}</b>${L && m.souAutor ? 'A equipe rival vota.' : 'Quem escreveu?'}</div>`;
    }
    if (m.souAutor) {
      return html`${cabecalho}${pergunta}${resposta}<div class="enviado"><div class="check">🤫</div><b>Esta resposta é sua!</b><small>Disfarce a cara e veja ${L ? 'a equipe rival' : 'a turma'} chutar… (${m.prontos} de ${m.total} já votaram)</small></div>`;
    }
    return html`${cabecalho}${pergunta}${resposta}
      <div class="votar-cel"><small>${m.votei ? html`✔ <b>Voto enviado!</b> ${m.prontos} de ${m.total} já votaram` : html`<b>Quem escreveu esta resposta?</b>${L ? html` É de ${nomeEquipe(L.dele)}` : ''}`}</small>
        <${GradeGente} gente=${m.candidatos ?? []} marcado=${m.votei ? m.meuVoto : null} aoEscolher=${(i) => { if (acao('quemescreveu', { valor: i })) vibrar(30); }} /></div>`;
  }
  // revelação
  const r = m.resultado;
  if (!r?.revelado) {
    return html`${cabecalho}${pergunta}${resposta}<div class="aviso-cel olhe suspense compacto"><b>Votos encerrados!</b><${OlhoRufar} v=${v} />${v.longe ? 'E quem escreveu foi…' : 'A revelação vai aparecer na TV'}</div>`;
  }
  return html`<${ResultadoQE} v=${v} r=${r} pergunta=${m.texto} resposta=${m.item ?? { n: 1, de: 1, texto: '' }} lados=${m.lados} />`;
}

/** Com muita gente a lista não cabe na tela: ficam os primeiros e você (a lista toda está na TV). */
function resumoDaOrdem(ordem, cabem = 8) {
  if (ordem.length <= cabem) return ordem;
  const eu = ordem.findIndex((o) => o.eu);
  return eu < cabem ? ordem.slice(0, cabem) : [...ordem.slice(0, cabem - 1), ordem[eu]];
}

/** Fase do mini-game relâmpago entre as rodadas. */
function RelampagoCel({ v }) {
  const m = v.relampago;
  const info = INFO_RELAMPAGO[m.tipo];
  // a TV recarregou no meio? O mini-game recomeça da explicação, e a jogada antiga não vale mais
  const [enviar, mandou] = useReenvio('relampago', m.etapa === 'explicando', m.respondi || m.etapa === 'resultado');
  const mandar = (dados) => enviar({ dados });
  let corpo;
  if (m.etapa === 'explicando') {
    corpo = html`<div class="aviso-cel olhe"><div class="olho">${info.icone}</div><p>${comoRelampago(m.tipo, m)}</p><small>Prepare o dedo!</small></div>`;
  } else if (m.etapa === 'resultado') {
    corpo = html`<div class=${`rel-cel-fim ${m.ganhei ? 'ganhei' : ''}`}>
      <div class="olho">${m.ganhei ? '🏆' : '😅'}</div>
      <b>${m.ganhei ? `Você ganhou +${m.valor}!` : 'Não foi dessa vez'}</b>
      ${m.certo ? html`<p>${m.certo}</p>` : ''}
      <ol>${resumoDaOrdem(m.ordem).map((o) => html`<li class=${`${o.eu ? 'eu' : ''} ${o.ganhou ? 'ganhou' : ''} ${o.fora ? 'fora' : ''}`}>
        <${Avatar} id=${o.personagem} tamanho="9vw" /><span class="pc-nome">${o.lugar ? `${o.lugar}º ` : ''}${o.eu ? 'Você' : o.nome}</span><small>${o.rotulo}</small></li>`)}</ol>
    </div>${v.longe ? html`<${PlacarCel} v=${v} titulo="Placar" />` : ''}`;
  } else if (!m.participo) {
    corpo = html`<div class="aviso-cel olhe"><div class="olho">${info.icone}</div>${v.longe ? 'Mini-game em andamento…' : 'Olhe a TV'}<small>Você entra na próxima!</small></div>`;
  } else if (m.respondi && !mandou) {
    // já tinha respondido (o celular recarregou no meio): só espera
    corpo = html`<div class="aviso-cel olhe"><div class="olho">✅</div><b>Resposta enviada!</b>Aguarde os outros…</div>`;
  } else if (m.tipo === 'dedo') corpo = html`<${DedoCel} m=${m} mandar=${mandar} />`;
  else if (m.tipo === 'sinal') corpo = html`<${SinalCel} m=${m} mandar=${mandar} />`;
  else if (m.tipo === 'segura') corpo = html`<${SeguraCel} m=${m} mandar=${mandar} pausado=${v.pausado} />`;
  else if (m.tipo === 'bolinhas') corpo = html`<${BolinhasCel} m=${m} mandar=${mandar} pausado=${v.pausado} />`;
  else if (m.tipo === 'tinta') corpo = html`<${TintaCel} m=${m} mandar=${mandar} pausado=${v.pausado} />`;
  else corpo = html`<${GeniusCel} m=${m} mandar=${mandar} />`;
  return html`<div class="rel-cel">
    <div class="rel-cel-topo"><b>${info.icone} ${m.nome}</b><small>Vale +${m.valor} para quem ganhar</small></div>
    ${corpo}
  </div>`;
}

function VF({ aoResponder, marcada = null }) {
  const travada = marcada != null;
  const classe = (x) => (travada ? (marcada === x ? 'marcada' : 'apagada') : '');
  return html`<div class="vf-botoes [flex:1] tw-grid [grid-template-rows:1fr_1fr] [gap:16px]">
    <button class=${`resp verdadeiro ${classe(true)}`} disabled=${travada} onClick=${() => aoResponder(true, 'Verdadeiro')}>${marcada === true ? '✔ ' : ''}Verdadeiro</button>
    <button class=${`resp falso ${classe(false)}`} disabled=${travada} onClick=${() => aoResponder(false, 'Falso')}>${marcada === false ? '✔ ' : ''}Falso</button>
  </div>`;
}

/** Antes ou Depois: as duas coisas viram dois botões grandes. */
function DuasCartas({ opcoes, aoResponder, marcada = null }) {
  const travada = marcada != null;
  return html`<div class="botoes-ad">
    <small>O que veio primeiro?</small>
    ${opcoes.map((o, i) => html`<button class=${`resp ad c${i} ${travada ? (marcada === i ? 'marcada' : 'apagada') : ''}`} disabled=${travada} onClick=${() => aoResponder(i, o)}>${marcada === i ? '✔ ' : ''}${o}</button>`)}
  </div>`;
}

/** Mão na Campainha: o celular vira a campainha; quem tem a vez ganha os botões. */
function CampainhaCel({ v, aoResponder }) {
  const c = v.campainha;
  const [apertei, setApertei] = useState(false);
  useEffect(() => { setApertei(false); }, [v.pergunta.n]);
  if (c.minhaVez) {
    const p = v.pergunta;
    return html`<div class="vez-cel"><b>É a sua vez!</b><small>Responda antes do tempo acabar</small></div>
      <${CartaoPergunta} v=${{ ...v, pergunta: { ...p, alternativas: null } }} />
      <${Escolha} aoResponder=${aoResponder} alternativas=${p.alternativas} />`;
  }
  if (c.tentei) {
    return html`<div class="aviso-cel"><div class="olho">😬</div><b>Você já respondeu.</b>Agora é ver o resultado.</div>
      <${CartaoPergunta} v=${v} alternativas />`;
  }
  // errou a anterior: fica sem apertar nesta
  if (c.castigo && !c.vez) {
    return html`<div class="aviso-cel"><div class="olho">⛔</div><b>De castigo!</b>Você errou a pergunta anterior: nesta, não pode apertar.</div>
      <${CartaoPergunta} v=${v} alternativas />`;
  }
  // alguém apertou antes: a campainha trava para todo mundo
  if (c.vez || !c.podeApertar) {
    return html`<div class="aviso-cel"><div class="olho">✋</div>
      ${c.vez ? html`<b>${c.vez.nome}</b> apertou primeiro!<br />Só quem apertou responde.` : apertei ? html`<b>Já vai!</b>` : html`<b>Campainha travada.</b>`}</div>
      <${CartaoPergunta} v=${v} alternativas />`;
  }
  const apertar = () => { if (acao('apertar')) { vibrar(90); setApertei(true); } };
  // pergunta e alternativas em cima, bem juntas, e o botão ocupa toda a sobra: nada sai da tela
  return html`<div class="campainha-palco"><${CartaoPergunta} v=${v} alternativas />
    <button class="campainha-cel" onClick=${apertar}><span>APERTAR</span></button></div>`;
}

/** Code BOOM: dois dígitos lado a lado, verde (certo) ou vermelho (errado). */
function CodigoMostra({ c, cores }) {
  return html`<span class="boom-cod-cel">${c.map((d, i) => html`<i class=${cores ? (cores[i] === 'v' ? 'verde' : 'vermelho') : ''}>${d ?? '?'}</i>`)}</span>`;
}

/** Code BOOM: os chutes que já deram contra o alvo da vez (de todos). */
function HistoricoBoom({ b }) {
  if (!b.alvo) return null;
  if (!b.historico.length) return html`<p class="[opacity:.7] [font-size:14px]">Ninguém chutou em ${b.souAlvo ? 'você' : b.alvo.nome} ainda.</p>`;
  return html`<div class="boom-hist"><small>Chutes contra ${b.souAlvo ? 'você' : b.alvo.nome}</small>
    ${b.historico.slice().reverse().map((h) => html`<div class=${`boom-hist-l ${h.eu ? 'eu' : ''}`}><span>${h.eu ? 'Você' : h.nome}</span><${CodigoMostra} c=${h.codigo} cores=${h.cores} /></div>`)}</div>`;
}

/** Teclado do código: uma fileira de 0 a 9 por posição; no chute, a fileira mostra o que já se sabe. */
function TecladoBoom({ valor, setValor, pos }) {
  return html`<div class="tw-flex tw-flex-col [gap:10px] [width:100%]">${[0, 1].map((i) => html`<div class="boom-fileira"><small>${i + 1}º número</small>
    <div>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
      const p = pos?.[i];
      const cor = p ? (p.certo === d ? 'verde' : p.certo != null || p.fora.includes(d) ? 'vermelho' : '') : '';
      return html`<button class=${`${cor} ${valor[i] === d ? 'marcado' : ''}`} onClick=${() => { const n = valor.slice(); n[i] = d; setValor(n); vibrar(15); }}>${d}</button>`;
    })}</div></div>`)}</div>`;
}

/** Code BOOM no celular: esconder o código, ver o histórico do alvo, chutar e ver o resultado. */
function BoomCel({ v }) {
  const b = v.boom;
  const [valor, setValor] = useState([null, null]);
  const alvoId = b.alvo?.id ?? '';
  // novo alvo: começa do zero, já com os números verdes marcados
  useEffect(() => { setValor(b.possibilidades ? b.possibilidades.map((p) => p.certo) : [null, null]); }, [alvoId, b.turno, v.fase === 'escolhendoCodigo']);
  const completo = valor.every((d) => d != null);
  const meu = b.participo ? html`<div class=${`boom-meu ${b.souDestruido ? 'caiu' : ''}`}>${b.souDestruido ? '💥 Seu código caiu: ' : '🔒 Seu código: '}${b.meuCodigo ? html`<${CodigoMostra} c=${b.meuCodigo} />` : '—'}</div>` : null;
  if (v.fase === 'escolhendoCodigo') {
    if (!b.participo) return html`<div class="aviso-cel">Você entra na próxima rodada.</div>`;
    return html`<div class="boom-cel">
      <b class="[font-size:22px] tw-font-black [color:var(--ouro,_#ffd23f)]">${b.meuCodigo ? 'Código escondido!' : 'Esconda seu código'}</b>
      <small>${b.meuCodigo ? `Pode trocar até todos escolherem. ${b.faltamEscolher ? `Faltam ${b.faltamEscolher}.` : ''}` : '2 números de 0 a 9 (pode repetir). Não mostre para ninguém!'}</small>
      ${b.meuCodigo ? html`<div class="boom-meu">🔒 <${CodigoMostra} c=${b.meuCodigo} /></div>` : ''}
      <${TecladoBoom} valor=${valor} setValor=${setValor} />
      <button class="botao" disabled=${!completo} onClick=${() => { if (acao('codigoBoom', { codigo: valor })) vibrar(60); }}>${b.meuCodigo ? 'Trocar código' : 'Esconder código'}</button>
    </div>`;
  }
  if (v.fase === 'boomFinal') {
    const r = b.resultado;
    return html`<div class="boom-cel">${meu}
      <div class="olho">${r?.sobrevivi ? '🏆' : '💣'}</div>
      <b class="[font-size:22px] tw-font-black [color:var(--ouro,_#ffd23f)]">${r?.sobrevivi ? 'Você sobreviveu!' : r?.sobreviventes.length ? `Sobrou: ${r.sobreviventes.join(', ')}` : 'Ninguém sobrou!'}</b>
      ${r?.pontos && !v.secreto ? html`<div class="res-pontos">+${pontos(r.pontos)}</div>` : ''}
      <div class="boom-todos">${b.jogadores.map((j) => html`<span class=${j.vivo ? 'vivo' : 'caiu'}>${j.eu ? 'Você' : j.nome} ${j.codigo ? html`<${CodigoMostra} c=${j.codigo} />` : ''}</span>`)}</div>
    </div>`;
  }
  if (v.fase === 'revelandoBoom') {
    const r = b.resultado;
    const meuChute = b.historico.filter((h) => h.eu && h.turno === b.turno).pop();
    return html`<div class="boom-cel">${meu}
      <b class="[font-size:22px] tw-font-black [color:var(--ouro,_#ffd23f)]">${r?.destruido ? (b.souAlvo ? '💥 Descobriram seu código!' : r.acertei ? '💥 BOOM! Você descobriu!' : `💥 ${r.acertaram.join(' e ')} descobriu!`) : b.souAlvo ? 'Seu código resistiu!' : 'Código intacto'}</b>
      ${meuChute ? html`<p>Seu chute: <${CodigoMostra} c=${meuChute.codigo} cores=${meuChute.cores} /></p>` : ''}
      ${r?.pontos && !v.secreto ? html`<div class="res-pontos">+${pontos(r.pontos)}</div>` : ''}
      <${HistoricoBoom} b=${b} />
    </div>`;
  }
  // chutandoBoom
  if (b.souAlvo) {
    return html`<div class="boom-cel">${meu}
      <div class="olho">🎯</div><b class="[font-size:22px] tw-font-black [color:var(--ouro,_#ffd23f)]">Você é o alvo!</b>
      <small>${b.chutaram} de ${b.chutadores} já chutaram. Segura o código!</small>
      <${HistoricoBoom} b=${b} /></div>`;
  }
  if (b.meuChute || !b.possoChutar) {
    return html`<div class="boom-cel">${meu}
      <b class="[font-size:22px] tw-font-black [color:var(--ouro,_#ffd23f)]">Alvo: ${b.alvo?.nome}</b>
      ${b.meuChute ? html`<p>Seu chute: <${CodigoMostra} c=${b.meuChute} /></p>` : html`<small>${b.daMinhaEquipe ? 'É da sua equipe: só a equipe rival chuta.' : 'Prepare o chute: olhe o que já foi chutado.'}</small>`}
      <small>${b.chutaram} de ${b.chutadores} já chutaram.</small>
      <${HistoricoBoom} b=${b} /></div>`;
  }
  return html`<div class="boom-cel">${meu}
    <b class="[font-size:22px] tw-font-black [color:var(--ouro,_#ffd23f)]">Chute o código de ${b.alvo?.nome}</b>
    <small>Verde: já se sabe. Vermelho: já errado. Turno ${b.turno} de ${b.maxTurnos}.</small>
    <${TecladoBoom} valor=${valor} setValor=${setValor} pos=${b.possibilidades} />
    <button class="botao" disabled=${!completo} onClick=${() => { if (acao('chutarBoom', { codigo: valor })) vibrar(60); }}>Chutar ${completo ? valor.join(' ') : ''}</button>
    <${HistoricoBoom} b=${b} />
  </div>`;
}

/** Vem pro X1: quem desafia escolhe o adversário; os outros acompanham. */
function DesafioCel({ v }) {
  const x = v.x1;
  if (x.escolhido) {
    let texto;
    if (x.souDesafiante) texto = html`Você vai pro X1 contra <b>${x.escolhido.nome}</b>!`;
    else if (x.souEscolhido) texto = html`<b>${x.desafiante.nome}</b> chamou você pro X1!`;
    else texto = html`<b>${x.desafiante.nome}</b> × <b>${x.escolhido.nome}</b>`;
    return html`<div class=${`roubo-cel ${x.souDesafiante || x.souEscolhido ? 'ganhou' : ''}`}>
      <div class="olho">⚔️</div>
      ${x.repescagem ? html`<small>Repescagem: ninguém fica de fora</small>` : ''}
      <p>${texto}</p><small>Melhor de 3. Quem fizer 2 leva 500!</small></div>`;
  }
  if (x.souDesafiante && x.alvos) {
    return html`<div class="roubo-cel"><b>${x.repescagem ? 'Repescagem!' : 'Sua vez de chamar!'}</b><small>${x.repescagem ? 'Escolha qual dos perdedores você quer enfrentar.' : 'Quem vem pro X1 com você?'}</small></div>
      <div class="alvos-roubo grade-gente" style=${estiloGrade(x.alvos.length)}>${x.alvos.map((a, i) => html`<button class="alvo" onClick=${() => { if (acao('desafiar', { alvo: i })) vibrar(60); }}>
        <${Avatar} id=${a.personagem} tamanho="14vw" /><span>${a.nome}</span></button>`)}</div>`;
  }
  return html`<div class="aviso-cel olhe"><${Avatar} id=${x.desafiante.personagem} tamanho="24vw" />
    <b>${x.desafiante.nome}</b> está escolhendo quem vai pro X1…<small>${x.jaDuelei ? 'Você já duelou.' : 'Pode ser você!'}</small></div>`;
}

/** Vem pro X1 e Três Pistas: antes do duelo, quem está de fora vota em quem vai ganhar. */
function VotoDueloCel({ v }) {
  const pistas = v.fase === 'pistasVotando';
  const vo = (pistas ? v.duelo : v.x1)?.votacao;
  if (!vo) return html`<div class="aviso-cel olhe">Aguarde…</div>`;
  const [a, b] = vo.dupla;
  const tema = pistas && v.duelo.tema ? html`<p class="duelo-tema">Tema: <b>${v.duelo.tema}</b></p>` : '';
  if (!vo.souVotante) {
    const titulo = pistas ? (v.duelo.euJogo ? 'Você está no duelo!' : 'Duelo das pistas')
      : v.x1.souDesafiante || v.x1.souEscolhido ? 'Você vai pro X1!' : 'Vem pro X1';
    const ordem = pistas && v.duelo.euJogo ? (v.duelo.souPrimeiro ? 'Você começa: a 1ª pista é sua.' : `${a.nome} começa. Se errar, a 2ª pista é sua.`) : null;
    return html`<div class="aviso-cel olhe"><b>${titulo}</b>${tema}
      ${ordem ? html`<span>${ordem}</span>` : ''}
      <small>Quem está de fora está votando em quem vai ganhar: ${a.nome} ou ${b.nome}.</small>
      <small>Votos: ${vo.votos} de ${vo.total}</small></div>`;
  }
  return html`<div class="aviso-cel olhe"><b>${a.nome} × ${b.nome}</b>${tema}
    <small>${pistas ? `${a.nome} começa. Quem mata a charada? Vote: +${vo.premio} se a sua escolha ganhar o duelo.` : `Quem leva o X1? Vote: +${vo.premio} se a sua escolha vencer a melhor de 3.`}</small>
    <div class="palpite-duelo">${vo.dupla.map((d, i) => html`<button class=${vo.meuVoto === i ? 'marcado' : ''} disabled=${vo.meuVoto != null}
      onClick=${() => { if (acao('votarDuelo', { alvo: i })) vibrar(40); }}><${Avatar} id=${d.personagem} tamanho="16vw" />${marcaEquipe(v, d.nome)}${d.nome}</button>`)}</div>
    ${vo.meuVoto != null ? html`<small>Voto enviado! Votos: ${vo.votos} de ${vo.total}</small>` : ''}</div>`;
}

/** Ladrão de Pontos: quem rouba escolhe a vítima; os outros acompanham. */
function RouboCel({ v }) {
  const rb = v.roubo;
  if (rb.equipe) return html`<${RouboEquipesCel} v=${v} />`;
  if (rb.feito) {
    let texto;
    if (rb.escudo) texto = rb.souVitima ? html`Seu escudo segurou! <b>${rb.ladrao.nome}</b> não levou nada.` : html`O escudo de <b>${rb.vitima.nome}</b> segurou o roubo!`;
    else if (rb.souLadrao) texto = html`Você roubou <b>${pontos(rb.valor)}</b> de <b>${rb.vitima.nome}</b>!`;
    else if (rb.souVitima) texto = html`<b>${rb.ladrao.nome}</b> roubou <b>${pontos(rb.valor)}</b> pontos de você!`;
    else texto = html`<b>${rb.ladrao.nome}</b> roubou <b>${pontos(rb.valor)}</b> de <b>${rb.vitima.nome}</b>.`;
    return html`<div class=${`roubo-cel ${rb.escudo ? (rb.souVitima ? 'ganhou' : '') : rb.souLadrao ? 'ganhou' : rb.souVitima ? 'perdeu' : ''}`}>
      <div class="olho">${rb.escudo ? '🛡️' : rb.souVitima ? '😱' : '💰'}</div>
      <p>${texto}</p>
      ${rb.escudo ? '' : html`${rb.souLadrao && !v.secreto ? html`<div class="res-pontos">+${pontos(rb.valor)}</div>` : ''}
      ${rb.souVitima && !v.secreto ? html`<div class="res-pontos perda">−${pontos(rb.valor)}</div>` : ''}`}
    </div>`;
  }
  if (rb.souLadrao && rb.alvos) {
    return html`<div class="roubo-cel"><b>Você acertou mais rápido!</b><small>De quem você vai roubar?</small></div>
      <div class="alvos-roubo grade-gente" style=${estiloGrade(rb.alvos.length)}>${rb.alvos.map((a, i) => html`<button class="alvo" onClick=${() => { if (acao('roubar', { alvo: i })) vibrar(60); }}>
        <${Avatar} id=${a.personagem} tamanho="14vw" /><span>${a.nome}</span>${a.pontos != null ? html`<b>${pontos(a.pontos)}</b>` : ''}</button>`)}</div>`;
  }
  return html`<div class="aviso-cel olhe"><${Avatar} id=${rb.ladrao.personagem} tamanho="24vw" />
    <b>${rb.ladrao.nome}</b> vai roubar alguém…<small>Segure a carteira!</small></div>`;
}

/** Emojinário: os emojis, a dica quando abrir e até 3 chutes. */
function EmojiCel({ v }) {
  const p = v.pergunta;
  const [txt, setTxt] = useState('');
  const ref = useRef();
  useEffect(() => { setTxt(''); ref.current?.focus(); }, [p.n, p.chutes.length]);
  const topo = html`${p.tipoEmoji ? html`<small class="tw-block tw-text-center [font-size:13px] tw-font-extrabold tw-uppercase [letter-spacing:.05em] [opacity:.75]">É ${FEMININOS_EMOJI.has(p.tipoEmoji) ? 'uma' : 'um'} ${p.tipoEmoji.toLowerCase()}</small>` : ''}<div class="emoji-cel">${p.emojis}</div>
    ${p.dica ? html`<div class="emoji-dica-cel">Dica: <b class="letras">${p.dica}</b></div>` : ''}`;
  if (p.acertei) {
    return html`${topo}<div class="enviado"><div class="check">✔</div><b>Acertou!</b><small>Os pontos aparecem na revelação.</small></div>`;
  }
  const erros = p.chutes.length ? html`<ul class="chutes-cel">${p.chutes.map((c) => html`<li>✖ ${c}</li>`)}</ul>` : '';
  if (p.chances <= 0) {
    return html`${topo}<div class="aviso-cel"><div class="olho">😬</div><b>Acabaram suas chances.</b>Agora é torcer!</div>${erros}`;
  }
  const enviar = (e) => {
    e.preventDefault();
    const t = txt.trim();
    if (t && acao('responder', { valor: t })) vibrar(30);
  };
  return html`${topo}
    <form class="digitar" onSubmit=${enviar}>
      <div class="valendo">${p.chances === 1 ? 'Última chance!' : `${p.chances} chances`} · ${p.dica ? 'valendo 100' : 'valendo até 500'}</div>
      <input ref=${ref} value=${txt} maxlength="40" autocomplete="off" autocorrect="off" spellcheck="false"
        onInput=${(e) => setTxt(e.target.value)} placeholder="O que é?" />
      <button class="botao grande" type="submit" disabled=${!txt.trim()}>Enviar</button>
    </form>${erros}`;
}

/** Lorota: primeiro escreve a mentira; depois vota na definição verdadeira. */
function LorotaCel({ v }) {
  const p = v.pergunta;
  const [txt, setTxt] = useState('');
  const ref = useRef();
  useEffect(() => { setTxt(''); }, [p.n]);
  useEffect(() => { if (p.etapa === 'escrever') ref.current?.focus(); }, [p.n, p.etapa]);
  const topo = html`<div class="lorota-cel">O que significa <b>${p.palavra}?</b></div>`;
  if (p.etapa === 'escrever') {
    if (p.minhaMentira) {
      return html`${topo}<div class="enviado"><div class="check">🤥</div><b>Lorota enviada!</b><span>${p.minhaMentira}</span><small>Aguarde os outros…</small></div>`;
    }
    const enviar = (e) => {
      e.preventDefault();
      const t = txt.trim();
      if (t.length < 3) return;
      if (acao('responder', { valor: t })) vibrar(30);
    };
    return html`${topo}
      <form class="digitar lorota-form" onSubmit=${enviar}>
        <div class="valendo">Invente um significado <b>com cara de verdade</b></div>
        <textarea ref=${ref} value=${txt} maxlength=${LIMITES.definicao} rows="3" autocomplete="off" spellcheck="true"
          onInput=${(e) => setTxt(e.target.value.replace(/\n/g, ' '))} placeholder="Ex.: Espécie de peixe de água doce."></textarea>
        <small class="[align-self:flex-end] [opacity:.7]">${txt.length}/${LIMITES.definicao}</small>
        <button class="botao grande" type="submit" disabled=${txt.trim().length < 3}>Enviar lorota</button>
        ${p.recusada ? html`<small class="aviso-erro">Essa é a verdadeira! Invente outra.</small>` : html`<small>Se escrever a verdadeira, não vale: tem que inventar!</small>`}
      </form>`;
  }
  if (p.respondi) {
    return html`${topo}<div class="enviado"><div class="check">✔</div><b>Voto enviado!</b><span>${p.opcoes?.[p.meuVoto] ?? ''}</span><small>Aguarde os outros…</small></div>`;
  }
  // com muitas opções (sala cheia) o topo e as letras ficam mais enxutos, para caber tudo
  const qtd = p.opcoes?.length ?? 0;
  return html`<div class=${qtd > 5 ? 'lorota-cheia' : ''}>${topo}</div>
    <div class=${`lorota-votar ${qtd > 5 ? 'cheia' : ''} ${qtd > 7 ? 'lotada' : ''}`} style=${`--n:${qtd}`}><small>Qual é a <b>verdadeira</b>?</small>
      ${(p.opcoes ?? []).map((o, i) => html`<button class=${`resp lorota-op-cel ${i === p.minha ? 'minha' : ''}`} style=${`--cor:${CORES_9[i]}`}
        disabled=${i === p.minha} onClick=${() => { if (acao('responder', { valor: i })) vibrar(30); }}>
        <b>${LETRAS_9[i]}</b><span>${o}</span>${i === p.minha ? html`<small>sua lorota</small>` : ''}</button>`)}
    </div>`;
}

/** Onde Fica Isso?: a foto no celular (tocar aumenta), com o crédito. */
function FotoCel({ foto, pequena = false }) {
  const [grande, setGrande] = useState(false);
  const [erro, setErro] = useState(false);
  if (erro) return html`<div class="foto-cel erro">📷 A foto não carregou</div>`;
  return html`<figure class=${`foto-cel ${pequena && !grande ? 'pequena' : ''}`} onClick=${() => setGrande(!grande)}>
    <img src=${foto.src} alt="" decoding="async" onError=${() => setErro(true)} />
    <figcaption>${foto.credito}</figcaption>
  </figure>`;
}

/** Onde Fica?: o mapa para tocar, aproximar e confirmar. */
function LocalCel({ v }) {
  const p = v.pergunta;
  if (p.respondi) return html`<div class="enviado"><div class="check">📍</div><b>Pino no mapa!</b><small>Aguarde os outros…</small></div>`;
  return html`<div class="local-cel">Onde fica <b>${p.lugar}?</b></div>
    <${MapaCel} key=${p.n} mapa=${p.mapa} aoMarcar=${(valor) => acao('pino', { valor })}
      aoResponder=${(valor) => { if (acao('responder', { valor })) vibrar(30); }} />`;
}

const FOLGA_MAPA_CEL = 0.14;

/** Onde Fica?: na revelação, o lugar certo (estrela) e o pino de cada jogador, como na TV. */
function MapaResultadoCel({ mapa, limpo = false }) {
  if (!mapa?.pinos?.length) return null;
  const pinos = mapa.pinos.map((x) => ({
    // `limpo`: as distâncias de todos estão embaixo do mapa, então só o seu pino leva etiqueta
    id: x.id, lat: x.lat, lon: x.lon, km: x.km, nome: x.eu ? 'Você' : limpo ? null : x.nome,
    src: srcPersonagem(x.personagem, x.perto ? 'acertou' : null),
  }));
  const g = geometria(mapa.mapa);
  return html`<div class="mapa-resultado-cel" style=${`aspect-ratio:${g.largura}/${g.altura * (1 + FOLGA_MAPA_CEL * 1.4)}`}><${MapaTV} mapa=${mapa.mapa} certo=${mapa.certo} pinos=${pinos} escala=${mapa.mapa === 'mundo' ? 2.1 : 1.6} folga=${FOLGA_MAPA_CEL} /></div>`;
}

/** Rabisco: quem desenha ganha a prancheta; os outros chutam até acertar. */
function RabiscoCel({ v }) {
  const p = v.pergunta;
  const [txt, setTxt] = useState('');
  const ref = useRef();
  useEffect(() => { setTxt(''); ref.current?.focus(); }, [p.n, p.meusChutes?.length]);
  if (p.souDesenhista) {
    return html`<${Prancheta} key=${`${p.n}-${p.palavra}`} palavra=${p.palavra} aoAcao=${(dados) => acao('rabisco', { dados })} />
      <div class="rab-avisos">
        ${p.podeTrocar ? html`<button class="botao fino" onClick=${() => { if (acao('trocarPalavra')) vibrar(20); }}>🔄 Trocar a palavra (1 vez)</button>` : ''}
        <small>${p.acertaram ? `${p.acertaram} já ${p.acertaram === 1 ? 'acertou' : 'acertaram'}!` : 'Não escreva letras: só desenho!'}</small>
      </div>`;
  }
  if (p.assisto) {
    return html`<div class="rab-cel">${p.tracos ? html`<div class="rabisco-cel-quadro"><${QuadroDesenho} key=${p.n} tracos=${p.tracos} geracao=${p.geracao} /></div>` : ''}<div class="rab-lado">
      <div class="rab-quem">${p.desenhista ? html`<${Avatar} id=${p.desenhista.personagem} tamanho="40px" /><span><b>${marcaEquipe(v, p.desenhista.nome)}${p.desenhista.nome}</b> está desenhando</span>` : ''}</div>
      <div class="aviso-cel olhe compacto"><b>Vez da equipe rival</b>Só a equipe de quem desenha chuta. Não entregue a palavra!</div></div></div>`;
  }
  const quem = p.desenhista ? html`<div class="rab-quem"><${Avatar} id=${p.desenhista.personagem} tamanho="40px" /><span><b>${p.desenhista.nome}</b> está desenhando</span></div>` : '';
  const desenho = p.tracos ? html`<div class="rabisco-cel-quadro"><${QuadroDesenho} key=${p.n} tracos=${p.tracos} geracao=${p.geracao} /></div>` : '';
  const mascara = html`<div class=${`rab-mascara ${(p.mascara?.length ?? 0) > 22 ? 'longa' : ''}`}>${p.mascara}</div>`;
  if (p.acertei) {
    return html`<div class="rab-cel">${desenho}<div class="rab-lado">${quem}<div class="enviado"><div class="check">✔</div><b>Acertou!</b><small>Quanto mais cedo, mais pontos.</small></div></div></div>`;
  }
  const enviar = (e) => {
    e.preventDefault();
    const t = txt.trim();
    if (t && acao('responder', { valor: t })) vibrar(30);
  };
  const erros = p.meusChutes?.length ? html`<ul class="chutes-cel">${p.meusChutes.map((c) => html`<li>✖ ${c}</li>`)}</ul>` : '';
  // o quadro e o campo ficam juntos: com o teclado aberto dá para ver o desenho enquanto escreve
  return html`<div class="rab-cel">${desenho}<div class="rab-lado">${quem}${mascara}
    <form class="digitar rab-chute" onSubmit=${enviar}>
      <input ref=${ref} value=${txt} maxlength="40" autocomplete="off" autocorrect="off" spellcheck="false"
        onInput=${(e) => setTxt(e.target.value)} placeholder="O que é o desenho?" />
      <button class="botao" type="submit" disabled=${!txt.trim()}>Chutar</button>
    </form>${erros}
    <small class="rab-dica">Pode chutar quantas vezes quiser.${p.tracos ? '' : ' Olhe o desenho na TV!'}</small></div></div>`;
}

/** Quem é Mais Provável?: um botão para cada pessoa da sala (pode votar em si mesmo). */
function VotoCel({ candidatos, aoResponder }) {
  return html`<div class="votar-cel"><small>Vote em alguém da sala</small>
    <${GradeGente} gente=${candidatos} aoEscolher=${(i, c) => aoResponder(i, c.eu ? 'Você mesmo' : c.nome)} />
  </div>`;
}

function Texto({ aoResponder, pistaIdx, pensou = false }) {
  const [txt, setTxt] = useState('');
  const ref = useRef();
  useEffect(() => { ref.current?.focus(); }, []);
  return html`<form class="digitar" onSubmit=${(e) => { e.preventDefault(); if (txt.trim()) aoResponder(txt.trim(), txt.trim()); }}>
    ${pensou
      ? html`<div class="valendo">Escreva o que <b>a maioria</b> vai escrever</div>`
      : html`<div class="valendo">Pista ${pistaIdx + 1} de 3 · valendo <b>${PONTOS.pistas[pistaIdx]}</b></div>`}
    <input ref=${ref} value=${txt} maxlength="40" autocomplete="off" autocorrect="off" spellcheck="false"
      onInput=${(e) => setTxt(e.target.value)} placeholder=${pensou ? 'Sua resposta' : 'Seu palpite'} />
    <button class="botao grande" type="submit" disabled=${!txt.trim()}>${pensou ? 'Enviar' : 'Enviar palpite'}</button>
    <small>${pensou ? 'Pense rápido e simples: uma ou duas palavras.' : 'Uma chance nesta pista. Errou, a próxima vai para o outro.'}</small>
  </form>`;
}

/** Três Pistas: a dupla do duelo, com destaque para quem está na vez. */
function Dupla({ v, d }) {
  return html`<div class=${`dupla-cel ${d.vez != null ? 'tem-vez' : ''}`}>${d.jogadores.map((j, i) => html`
    ${i === 1 ? html`<b class="vs">×</b>` : ''}
    <span class=${`${d.vez === i ? 'na-vez' : ''} ${j.id === 'eu' ? 'eu' : ''}`}>
      <${Avatar} id=${j.personagem} tamanho="18vw" /><small>${marcaEquipe(v, j.nome)}${j.id === 'eu' ? 'Você' : j.nome}</small>
    </span>`)}</div>`;
}

function ErrosDuelo({ d }) {
  if (!d.erros.length) return null;
  return html`<ul class="erros-duelo">${d.erros.map((e) => html`
    <li><span>${e.nome}</span> ${e.valor == null ? html`<i>não respondeu</i>` : html`<s>${e.valor}</s>`}</li>`)}</ul>`;
}

/** Três Pistas: na sua vez você vê a pista e digita; senão acompanha o adversário. */
function DueloCel({ v, aoResponder }) {
  const d = v.duelo;
  const idx = Math.max(0, d.pistas.length - 1);
  const acompanhar = v.longe && d.pistas.length ? html`
    ${d.tema ? html`<p class="duelo-tema">Tema: <b>${d.tema}</b></p>` : ''}
    <ol class="pistas-cel">${d.pistas.map((t, i) => html`<li class=${i === idx ? 'atual' : ''}>${t}</li>`)}</ol>` : '';
  if (!d.euJogo) {
    return html`<div class="duelo-cel"><p class="[font-size:26px] tw-font-black [color:var(--ouro)]">Duelo das pistas</p><${Dupla} v=${v} d=${d} />
      ${d.meuVoto ? html`<p>Seu voto: <b>${d.meuVoto.nome}</b> (+${d.meuVoto.premio} se ganhar)</p>` : ''}
      ${acompanhar || html`<p>Assista na TV! Na próxima pergunta pode ser você.</p>`}<${ErrosDuelo} d=${d} /></div>`;
  }
  if (!d.minhaVez) {
    const outro = d.jogadores[d.vez]?.nome ?? 'O outro';
    return html`<div class="duelo-cel"><${Dupla} v=${v} d=${d} />
      <p><b>Vez de ${outro}.</b>${idx < 2 ? ' Se errar, a próxima pista é sua!' : d.ultimaChance ? ' É a última chance.' : ' Se errar, você tem uma última chance!'}</p>${acompanhar}<${ErrosDuelo} d=${d} /></div>`;
  }
  return html`<div class="duelo-cel minha-vez">
    <p class="[font-size:26px] tw-font-black [color:var(--ouro)]">${d.ultimaChance ? 'Última chance!' : 'Sua vez!'}</p>
    ${d.tema ? html`<p class="duelo-tema">Tema: <b>${d.tema}</b></p>` : ''}
    <ol class="pistas-cel">${d.pistas.map((t, i) => html`<li class=${i === idx ? 'atual' : ''}>${t}</li>`)}</ol>
    <${ErrosDuelo} d=${d} />
    <${Texto} key=${idx} aoResponder=${aoResponder} pistaIdx=${idx} />
  </div>`;
}

/** Balão-Bomba: quem está com o balão chuta; os outros acompanham (e o próximo se prepara). */
function BombaCel({ v }) {
  const b = v.bomba;
  const [txt, setTxt] = useState('');
  const ref = useRef();
  const ultimo = b.chutes[b.chutes.length - 1];
  useEffect(() => { if (b.souDono) { vibrar(ultimo ? 40 : [60, 40, 60]); ref.current?.focus(); } }, [b.souDono, b.chutes.length]);
  const lista = html`<div class="chutes-cel">${b.chutes.slice(-6).map((c) => html`
    <span class=${`chute-cel ${c.dica}`}>${numeroDaPergunta(b.pergunta, c.valor)} ${c.dica === 'mais' ? '▲' : '▼'}</span>`)}</div>`;
  if (!b.souDono) {
    return html`<div class="bomba-cel">
      ${b.souProximo ? html`<p class="bomba-aviso">Você é o próximo! Prepare-se…</p>` : ''}
      ${b.dono ? html`<div class="tw-flex tw-items-center tw-justify-center [gap:12px] [font-size:20px] [background:rgba(0,0,0,.25)] [border-radius:16px] [padding:10px]"><${Avatar} id=${b.dono.personagem} tamanho="16vw" /><span>O balão está com <b>${b.dono.nome}</b></span></div>` : ''}
      <p class="[font-size:21px] tw-font-extrabold [background:rgba(255,255,255,.95)] [color:#24104f] [border-radius:16px] [padding:12px_14px]">${b.pergunta.enunciado}</p>
      <p class="bomba-faixa">Entre <b>${numeroDaPergunta(b.pergunta, b.faixa[0])}</b> e <b>${numeroDaPergunta(b.pergunta, b.faixa[1])}</b></p>
      ${lista}
    </div>`;
  }
  const enviar = (e) => {
    e.preventDefault();
    if (!/\d/.test(txt)) return;
    if (acao('responder', { valor: txt.trim() })) vibrar(20);
    setTxt('');
    ref.current?.focus();
  };
  return html`<div class="bomba-cel minha">
    <p class="bomba-aviso">🎈 O balão está com você!</p>
    <p class="[font-size:21px] tw-font-extrabold [background:rgba(255,255,255,.95)] [color:#24104f] [border-radius:16px] [padding:12px_14px]">${b.pergunta.enunciado}</p>
    ${ultimo ? html`<div class=${`dica-bomba ${ultimo.dica}`} key=${b.chutes.length}>${numeroDaPergunta(b.pergunta, ultimo.valor)}? <b>${ultimo.dica === 'mais' ? '▲ MAIS' : '▼ MENOS'}</b></div>` : ''}
    <p class="bomba-faixa">Entre <b>${numeroDaPergunta(b.pergunta, b.faixa[0])}</b> e <b>${numeroDaPergunta(b.pergunta, b.faixa[1])}</b>${b.pergunta.unidade ? ` ${b.pergunta.unidade}` : ''}</p>
    <form class="digitar" onSubmit=${enviar}>
      <div class="numero-linha">
        <input ref=${ref} value=${txt} inputmode="numeric" maxlength="9" autocomplete="off"
          onInput=${(e) => setTxt(e.target.value.replace(/[^\d]/g, ''))} placeholder="?" />
      </div>
      <button class="botao grande" type="submit" disabled=${!/\d/.test(txt)}>Chutar</button>
    </form>
    ${lista}
  </div>`;
}

/** Cassino: as decisões de cada passo no celular (aposta mínima, ir, aposta da pergunta, pagar ou correr). */
function CassinoCel({ v }) {
  const c = v.cassino;
  const [enviado, setEnviado] = useState(null);
  useEffect(() => { setEnviado(null); }, [v.fase, c?.n]);
  if (!c) return html`<div class="aviso-cel olhe"><div class="olho">🎰</div>${v.longe ? 'Aguarde…' : 'Olhe para a TV'}</div>`;
  const decidir = (valor) => { if (acao('cassino', { valor })) { vibrar(30); setEnviado(valor); } };
  const escolhido = c.minhaDecisao ?? enviado;
  const rotuloEscolha = (x) => (x === 'ir' ? 'Você foi' : x === 'fora' ? 'Você ficou de fora' : x === 'pagar' ? 'Você pagou' : x === 'correr' ? 'Você correu' : `${pontos(x)}`);
  const cabeca = html`<div class="tw-flex tw-justify-between tw-items-center [gap:8px] [font-size:14px] [opacity:.95]">
    <span>Mão ${c.n} de ${c.total}</span>
    <b class="[font-size:20px] [color:var(--ouro)]">🪙 Pote ${pontos(c.pote)}</b>
    <span class="tw-font-bold">${v.equipes ? 'Equipe' : 'Você'}: ${pontos(c.saldo)}</span>
  </div>
  ${c.tema ? html`<p class="apostar-tema">Tema: <b>${c.tema}</b></p>` : ''}
  ${c.enunciado ? html`<div class="[background:rgba(0,0,0,.35)] [border-radius:14px] [padding:12px_14px] [font-size:20px] tw-font-bold tw-text-center">${c.enunciado}</div>` : ''}`;
  const botoesValor = (opcoes) => html`<div class="botoes-aposta cas-botoes">${opcoes.map((x, i) => html`
    <button class="resp aposta cassino" style=${`--cor:${CORES_RESPOSTA[i]}`} onClick=${() => decidir(x)}>${pontos(x)}</button>`)}</div>
    ${c.livre < Math.max(...opcoes) ? html`<small class="cas-cel-aviso">Você tem ${pontos(c.saldo)}: se perder, não perde mais do que isso.</small>` : ''}`;
  const espera = (texto) => html`<div class="enviado cas-espera"><div class="check">🎰</div><b>${texto}</b></div>`;
  const fora = html`<div class="aviso-cel cas-fora"><div class="olho">${c.correu ? '🏃' : '🙈'}</div><b>${c.correu ? 'Você correu!' : 'Você está fora desta pergunta'}</b>${c.correu ? `Perdeu ${pontos(c.meuPosto)} do tema.` : 'Não perdeu nada. Torça!'}</div>`;
  let corpo;
  if (c.etapa === 'espera' && !c.possoDecidir) {
    corpo = espera(v.fase === 'cassinoMinima' ? (c.souAbre ? 'Você abre a mesa!' : `${c.abre.nome} abre a mesa`) : 'Prepare-se…');
  } else if (v.fase === 'cassinoMinima') {
    if (c.possoDecidir) corpo = html`<p class="[margin:0] tw-text-center [font-size:16px] [opacity:.85]">Você abre a mesa! Escolha a <b>aposta mínima</b>: quem for, põe o mesmo valor.</p>${botoesValor(c.opcoes)}`;
    else if (c.souAbre) corpo = html`<div class="enviado"><div class="check">✔</div><b>Aposta mínima: ${pontos(c.minima ?? escolhido)}</b></div>`;
    else corpo = espera(`${c.abre.nome} está escolhendo a aposta mínima`);
  } else if (v.fase === 'cassinoIr') {
    if (c.souAbre) corpo = html`<div class="enviado"><div class="check">✔</div><b>Você abriu com ${pontos(c.minima)}</b><small>Os outros estão decidindo se vão…</small></div>`;
    else if (c.possoDecidir) {
      corpo = html`<p class="[margin:0] tw-text-center [font-size:16px] [opacity:.85]">Aposta mínima: <b>${pontos(c.minima)}</b>. Quem for põe esse valor no pote; quem não for, não perde nada.</p>
      <div class="[flex:1] tw-grid [grid-template-rows:1fr_1fr] [gap:16px]"><button class="resp verdadeiro" onClick=${() => decidir('ir')}>Ir (${pontos(c.minima)})</button>
      <button class="resp falso" onClick=${() => decidir('fora')}>Não ir</button></div>
      ${c.livre < c.minima ? html`<small class="cas-cel-aviso">Você tem ${pontos(c.saldo)}: se perder, não perde mais do que isso.</small>` : ''}`;
    } else if (c.decidi) corpo = html`<div class="enviado"><div class="check">✔</div><b>${rotuloEscolha(escolhido)}</b><small>Aguarde os outros…</small></div>`;
    else if (c.etapa === 'resultado') corpo = c.foi ? espera('Você está na mão!') : fora;
    else corpo = fora;
  } else if (v.fase === 'cassinoAposta') {
    if (!c.foi) corpo = fora;
    else if (c.possoDecidir) corpo = html`<p class="[margin:0] tw-text-center [font-size:16px] [opacity:.85]">Quanto você aposta nessa pergunta? A <b>maior aposta vira a mesa</b>.</p>${botoesValor(c.opcoes)}`;
    else if (c.decidi) corpo = html`<div class="enviado"><div class="check">✔</div><b>Aposta feita!</b><span>${pontos(escolhido)}</span><small>Aguarde os outros…</small></div>`;
    else if (c.etapa === 'resultado') corpo = espera(c.minhaAposta === c.mesa ? `Sua aposta fez a mesa: ${pontos(c.mesa)}!` : `A mesa é ${pontos(c.mesa)}`);
    else corpo = espera('Aguarde…');
  } else if (!c.foi) corpo = fora;
  else if (c.possoDecidir) {
    corpo = html`<p class="[margin:0] tw-text-center [font-size:16px] [opacity:.85]">A mesa é <b>${pontos(c.mesa)}</b> e você apostou ${pontos(c.minhaAposta)}. <b>Pague</b> para ver as alternativas ou <b>corra</b> (perde o que pôs no tema).</p>
      <div class="[flex:1] tw-grid [grid-template-rows:1fr_1fr] [gap:16px]"><button class="resp verdadeiro" onClick=${() => decidir('pagar')}>Pagar (${pontos(c.mesa)})</button>
      <button class="resp falso" onClick=${() => decidir('correr')}>Correr</button></div>
      ${c.livre < c.mesa ? html`<small class="cas-cel-aviso">Você tem ${pontos(c.saldo)}: se perder, não perde mais do que isso.</small>` : ''}`;
  } else if (c.decidi) corpo = html`<div class="enviado"><div class="check">✔</div><b>${rotuloEscolha(escolhido)}</b><small>Aguarde os outros…</small></div>`;
  else if (c.correu) corpo = fora;
  else corpo = espera(c.ficou ? 'Você está dentro! Aguarde os outros…' : 'Aguarde…');
  return html`<div class="[flex:1] tw-flex tw-flex-col [gap:12px]">${cabeca}${corpo}
    ${c.etapa === 'aberta' && c.totalDecidem > 1 ? html`<small class="cas-cel-prontos">${c.prontos}/${c.totalDecidem} decidiram</small>` : ''}</div>`;
}

/**
 * Quem não ficou na pergunta (não foi, ou correu): só assiste. A pergunta e as alternativas
 * aparecem aqui também (sem botão de resposta), para acompanhar quem ficou.
 */
function CassinoFora({ v }) {
  const c = v.cassino;
  const acompanha = Boolean(v.pergunta?.texto) && ['lendo', 'respondendo'].includes(v.fase);
  return html`<div class=${`aviso-cel cas-fora ${acompanha ? 'cas-acompanha' : ''}`}><div class="olho">${c?.correu ? '🏃' : '🙈'}</div>
    <b>${c?.correu ? 'Você correu!' : 'Você está fora desta pergunta'}</b>
    ${c ? html`<span>🪙 Pote ${pontos(c.pote)}</span>` : ''}
    ${acompanha ? html`<small>Acompanhe a pergunta:</small>` : v.longe ? '' : 'Assista na TV!'}</div>
    ${acompanha ? html`<${CartaoPergunta} v=${v} alternativas />` : ''}`;
}

/** Aposta (quanto arriscar) e Berlinda (vai acertar ou errar), antes da pergunta. */
function Apostar({ v }) {
  const a = v.aposta;
  const [enviado, setEnviado] = useState(null);
  const [mandar] = useReenvio('apostar', v.pergunta?.n, a?.minha != null);
  useEffect(() => { setEnviado(null); vibrar(50); }, [v.pergunta?.n]);
  if (!a) return html`<div class="aviso-cel olhe"><div class="olho">👀</div>${v.longe ? 'Aguarde…' : 'Olhe para a TV'}</div>`;
  if (a.souSorteado) {
    return html`<div class="aviso-cel olhe berlinda-eu"><b>Você está na berlinda!</b><div class="olho">🔦</div>
      Os outros estão apostando se você vai acertar. A pergunta vem já já!</div>`;
  }
  if (!a.participa && v.equipes && v.eu.ativo && a.sorteado) {
    return html`<div class="aviso-cel olhe"><${Avatar} id=${a.sorteado.personagem} tamanho="24vw" /><b>${a.sorteado.nome}</b> está na berlinda pela sua equipe!
      <small>Só a equipe rival aposta. Torça!</small></div>`;
  }
  if (!a.participa) return html`<div class="aviso-cel">Você entra na próxima rodada.${v.longe ? '' : ' Assista na TV!'}</div>`;
  const minha = a.minha ?? enviado;
  if (minha != null) {
    const rotulo = a.modo === 'aposta' ? `${pontos(minha)} pontos` : (minha ? 'Vai acertar' : 'Vai errar');
    return html`<div class="enviado"><div class="check">✔</div><b>Aposta feita!</b><span>${rotulo}</span><small>Aguarde os outros…</small></div>`;
  }
  const apostar = (valor) => { if (jogoParado()) return; mandar({ valor }); vibrar(30); setEnviado(valor); };
  if (a.modo === 'aposta') {
    return html`<div class="apostar">
      ${a.categoria ? html`<p class="apostar-tema">Tema: <b>${a.categoria}</b></p>` : ''}
      <p class="[margin:0] tw-text-center [font-size:16px] [opacity:.85]">Quanto você aposta? Acertou, <b>ganha</b> o que apostou. Errou, <b>perde</b> a aposta.</p>
      <div class="botoes-aposta">${(a.opcoes ?? []).map((x, i) => html`
        <button class="resp aposta" style=${`--cor:${CORES_RESPOSTA[i]}`} onClick=${() => apostar(x)}>
          ${pontos(x)}</button>`)}</div>
    </div>`;
  }
  return html`<div class="apostar">
    ${a.sorteado ? html`<div class="tw-flex tw-items-center tw-justify-center [gap:12px] [font-size:20px] [background:rgba(0,0,0,.25)] [border-radius:16px] [padding:10px]"><${Avatar} id=${a.sorteado.personagem} tamanho="16vw" /><span><b>${a.sorteado.nome}</b> está na berlinda</span></div>` : ''}
    ${a.categoria ? html`<p class="apostar-tema">Tema: <b>${a.categoria}</b></p>` : ''}
    <div class="[flex:1] tw-grid [grid-template-rows:1fr_1fr] [gap:16px]">
      <button class="resp verdadeiro" onClick=${() => apostar(true)}>Vai acertar</button>
      <button class="resp falso" onClick=${() => apostar(false)}>Vai errar</button>
    </div>
  </div>`;
}

/** O que você apostou, para lembrar enquanto a pergunta corre. */
function MinhaAposta({ v }) {
  const a = v.aposta;
  if (!a || a.souSorteado || a.minha == null) return null;
  return html`<div class="minha-aposta">Sua aposta: <b>${a.modo === 'aposta' ? `${pontos(a.minha)} pontos` : (a.minha ? 'vai acertar' : 'vai errar')}</b></div>`;
}

function NumeroDigitado({ aoResponder, unidade }) {
  const [txt, setTxt] = useState('');
  const ref = useRef();
  useEffect(() => { ref.current?.focus(); }, []);
  return html`<form class="digitar" onSubmit=${(e) => { e.preventDefault(); if (txt.trim()) aoResponder(txt.trim(), `${txt.trim()} ${unidade}`); }}>
    <p class="[margin:0] tw-text-center [font-size:18px] [opacity:.85]">Digite o número${unidade ? ` (em ${unidade})` : ''} e envie</p>
    <div class="numero-linha">
      <input ref=${ref} value=${txt} inputmode="decimal" maxlength="15" autocomplete="off"
        onInput=${(e) => setTxt(e.target.value.replace(/[^\d.,\s-]/g, ''))} placeholder="0" />
      ${unidade ? html`<span>${unidade}</span>` : ''}
    </div>
    <button class="botao grande" type="submit" disabled=${!/\d/.test(txt)}>Enviar</button>
  </form>`;
}

function Ordenar({ itens, aoResponder }) {
  const [ordem, setOrdem] = useState([]);
  const tocar = (k) => {
    vibrar(20);
    setOrdem(ordem.includes(k) ? ordem.filter((x) => x !== k) : [...ordem, k]);
  };
  return html`<div class="ordenar-cel">
    <p>Toque na ordem certa (toque de novo para desfazer)</p>
    ${itens.map((it, k) => {
      const n = ordem.indexOf(k);
      return html`<button class=${`item-ord ${n >= 0 ? 'marcado' : ''}`} style=${`--cor:${CORES_RESPOSTA[k]}`} onClick=${() => tocar(k)}>
        <b>${n >= 0 ? `${n + 1}º` : LETRAS[k]}</b><span>${it}</span></button>`;
    })}
    <button class="botao grande" disabled=${ordem.length !== itens.length}
      onClick=${() => aoResponder(ordem, ordem.map((k) => itens[k]).join(' → '))}>Enviar ordem</button>
  </div>`;
}

function Responder({ v }) {
  const p = v.pergunta;
  const [enviado, setEnviado] = useState(null);
  const [mandar] = useReenvio('responder', p.n, p.respondi);
  useEffect(() => { setEnviado(null); vibrar(50); }, [p.n]);
  const responder = (valor, rotulo) => {
    if (jogoParado()) return; // na pausa a TV não recebe resposta
    mandar({ valor });
    vibrar(30);
    setEnviado({ valor, rotulo });
  };
  if (v.bomba) return html`<${BombaCel} v=${v} />`;
  // Três Pistas: o duelo tem várias vezes na mesma pergunta, cada uma com sua chance
  if (p.tipo === 'pistas' && v.duelo) {
    return html`<${DueloCel} v=${v} aoResponder=${(valor) => { if (acao('responder', { valor })) vibrar(30); }} />`;
  }
  if (!p.participa && v.cassino && v.rodada?.tipo === 'cassino') return html`<${CassinoFora} v=${v} />`;
  if (!p.participa && v.aposta?.sorteado) {
    return html`<div class="assiste"><${Avatar} id=${v.aposta.sorteado.personagem} tamanho="52px" figura />
      <span><b>${v.aposta.sorteado.nome}</b> está respondendo…<${MinhaAposta} v=${v} /></span></div><${CartaoPergunta} v=${v} alternativas />`;
  }
  if (!p.participa && v.ultimo && !v.ultimo.vivo) {
    return html`<div class="aviso-cel"><div class="olho">🪦</div><b>Você caiu!</b>Torça (ou seque) quem ainda está de pé.</div>
      <${CartaoPergunta} v=${v} alternativas />`;
  }
  if (!p.participa && v.x1?.duelo) {
    const [a, b] = v.x1.duelo;
    return html`<div class="aviso-cel olhe"><small>Vem pro X1</small><b>${a.nome} ${a.placar} × ${b.placar} ${b.nome}</b>
      ${v.x1.meuVoto ? html`Seu voto: <b>${v.x1.meuVoto.nome}</b> (+${v.x1.meuVoto.premio} se vencer)<br />` : ''}${v.x1.jaDuelei ? 'Você já duelou. Torça!' : 'Aguarde: você ainda vai duelar.'}</div><${CartaoPergunta} v=${v} alternativas />`;
  }
  if (!p.participa && p.tipo === 'rabisco' && p.assisto) return html`<${RabiscoCel} v=${v} />`;
  if (!p.participa && p.mini?.tipo === 'dueloSurpresa') return html`<${PalpiteCel} v=${v} /><${CartaoPergunta} v=${v} alternativas />`;
  if (!p.participa) {
    if (v.longe) return html`<p class="[margin:0] tw-text-center tw-font-extrabold [opacity:.85]">${v.desempate ? 'Desempate entre os líderes' : 'Você entra na próxima rodada'}</p><${CartaoPergunta} v=${v} alternativas />`;
    return html`<div class="aviso-cel">${v.desempate ? 'Desempate entre os líderes. Assista na TV!' : 'Você entra na próxima rodada. Assista na TV!'}</div><${CartaoPergunta} v=${v} alternativas />`;
  }
  if (v.campainha) return html`<${CampainhaCel} v=${v} aoResponder=${(valor) => { if (acao('responder', { valor })) vibrar(30); }} />`;
  if (p.tipo === 'emoji') return html`<${EmojiCel} v=${v} />`;
  if (p.tipo === 'lorota') return html`<${LorotaCel} v=${v} />`;
  if (p.tipo === 'local') return html`<${LocalCel} v=${v} />`;
  if (p.tipo === 'rabisco') return html`<${RabiscoCel} v=${v} />`;
  // depois de responder, a tela não muda: os mesmos botões, com a sua escolha acesa (como na TV)
  const marcada = p.minha ?? enviado?.valor ?? null;
  if ((p.respondi || enviado != null) && v.longe && COM_BOTOES.includes(p.tipo) && marcada != null) {
    return html`<${CartaoPergunta} v=${{ ...v, pergunta: { ...p, alternativas: null } }} />
      ${botoesDeResposta(p, () => {}, Boolean(p.alternativas), marcada)}`;
  }
  if (p.respondi || enviado != null) {
    return html`<div class="enviado"><div class="check">✔</div><b>Resposta enviada!</b>${enviado != null ? html`<span>${enviado.rotulo}</span>` : ''}<small>Aguarde os outros…</small></div>
      ${!['multipla', 'logica', 'memoria', 'ditado', 'maioria'].includes(p.tipo) ? html`<${CartaoPergunta} v=${v} />` : ''}`;
  }
  // pergunta e alternativas escritas no celular
  const comTexto = Boolean(p.alternativas);
  const cartao = !comTexto ? html`<${CartaoPergunta} v=${v} />` : html`<${CartaoPergunta} v=${{ ...v, pergunta: { ...p, alternativas: null } }} />`;
  // o objetivo, que a TV escreve embaixo das opções
  const objetivo = p.tipo === 'maioria' ? html`<p class="[margin:0] tw-text-center [font-size:15px] [opacity:.85]">Escolha o que <b>pouca gente</b> vai escolher</p>` : '';
  return html`${cartao}${objetivo}${botoesDeResposta(p, responder, comTexto)}`;
}

const COM_BOTOES = ['multipla', 'logica', 'memoria', 'ditado', 'maioria', 'vf', 'antesdepois'];

function botoesDeResposta(p, responder, comTexto, marcada = null) {
  switch (p.tipo) {
    case 'multipla': case 'logica': case 'memoria': case 'ditado': return html`<${Escolha} aoResponder=${responder} alternativas=${comTexto ? p.alternativas : null} sumidas=${p.mini?.sumidas ?? []} marcada=${marcada} />`;
    // opinião: as opções vão sempre escritas (são 2 a 4, curtas)
    case 'maioria': return html`<${Escolha} aoResponder=${responder} alternativas=${p.alternativas} marcada=${marcada} />`;
    case 'provavel': return html`<${VotoCel} candidatos=${p.candidatos} aoResponder=${responder} />`;
    case 'vf': return html`<${VF} aoResponder=${responder} marcada=${marcada} />`;
    case 'antesdepois': return html`<${DuasCartas} opcoes=${p.opcoes} aoResponder=${responder} marcada=${marcada} />`;
    case 'pistas': return html`<${Texto} aoResponder=${responder} pistaIdx=${p.pistaIdx ?? 0} />`;
    case 'pensou': return html`<${Texto} aoResponder=${responder} pensou />`;
    case 'ordenar': return html`<${Ordenar} itens=${p.itens} aoResponder=${responder} />`;
    default: return html`<${NumeroDigitado} aoResponder=${responder} unidade=${p.unidade ?? ''} />`;
  }
}

function Relogio({ v }) {
  const [, setN] = useState(0);
  const estado = useRef({ n: null, v: null, total: 1, fim: 0 });
  const p = v.pergunta;
  // na campainha o relógio recomeça a cada vez; no roubo, conta o tempo do ladrão
  const ms = v.fase === 'equipesNome' ? v.equipes?.nome?.restanteMs : v.fase === 'roubando' ? v.roubo?.restanteMs : (v.fase === 'desafiando' || v.fase === 'x1Votando') ? v.x1?.restanteMs : v.fase === 'pistasVotando' ? v.duelo?.restanteMs : v.fase === 'coringa' ? v.coringa?.restanteMs
    : ['escolhendoCodigo', 'chutandoBoom'].includes(v.fase) ? v.boom?.restanteMs
      : ['presenteEntregando', 'presenteDecidindo'].includes(v.fase) ? v.presente?.restanteMs
      : ['impostorEscrevendo', 'impostorVotando'].includes(v.fase) ? v.impostor?.restanteMs
        : ['qeEscrevendo', 'qeVotando'].includes(v.fase) ? v.qe?.restanteMs
          : ['cassinoMinima', 'cassinoIr', 'cassinoAposta', 'cassinoPaga'].includes(v.fase) ? v.cassino?.restanteMs : p?.restanteMs;
  if (ms != null) {
    const e = estado.current;
    const vez = `${p?.n}-${v.fase}-${v.campainha?.vez?.nome ?? ''}-${v.campainha?.erros.length ?? ''}-${v.impostor?.jogo ?? ''}-${v.impostor?.volta ?? ''}-${v.qe?.jogo ?? ''}-${v.qe?.item?.n ?? ''}-${v.cassino?.n ?? ''}-${v.presente?.n ?? ''}`;
    if (e.n !== vez) { e.n = vez; e.total = Math.max(1, ms); }
    if (e.v !== v.v) { e.v = v.v; e.fim = Date.now() + ms; }
  }
  useEffect(() => {
    const t = setInterval(() => setN((n) => n + 1), 200);
    return () => clearInterval(t);
  }, []);
  if (!['equipesNome', 'respondendo', 'apostando', 'roubando', 'desafiando', ...FASES_VOTO_DUELO, 'presenteEntregando', 'presenteDecidindo', 'coringa', 'escolhendoCodigo', 'chutandoBoom', 'impostorEscrevendo', 'impostorVotando', 'qeEscrevendo', 'qeVotando', 'cassinoMinima', 'cassinoIr', 'cassinoAposta', 'cassinoPaga'].includes(v.fase) || ms == null) return null;
  const e = estado.current;
  const resta = v.pausado ? ms : Math.max(0, e.fim - Date.now());
  return html`<div class=${`relogio-cel ${resta <= 5000 && !v.pausado ? 'urgente' : ''}`}><div style=${`width:${Math.min(100, (resta / e.total) * 100)}%`}></div><span>${Math.ceil(resta / 1000)}</span></div>`;
}

/** Chuva de confete quando você acerta (só enfeite, some sozinha). */
function Confete() {
  const cores = ['#ffd23f', '#ff3d7f', '#06d6a0', '#4cc9f0', '#b388ff'];
  return html`<div class="confete" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => html`
    <i style=${`left:${(i * 47) % 100}%;background:${cores[i % cores.length]};animation-delay:${((i * 7) % 11) * 0.06}s;--giro:${((i * 53) % 360) - 180}deg`}></i>`)}</div>`;
}

function Resultado({ v }) {
  const r = v.resultado;
  const feliz = r && (r.bomba ? !r.bomba.estourouComigo : (r.acertou || r.pontos > 0));
  // o celular vibra no resultado: curtinho duas vezes no acerto, longo no erro
  useEffect(() => { if (r?.respondeu || r?.bomba) vibrar(feliz ? [60, 50, 60] : 250); }, [v.pergunta?.n]);
  if (!r) return html`<div class="aviso-cel">${v.longe ? 'Aguarde…' : 'Olhe a TV…'}</div>`;
  const caiuAntes = Boolean(v.ultimo && !v.ultimo.vivo && !r.eliminado);
  // Berlinda em equipes: os colegas de quem está na berlinda só torcem
  const torceu = Boolean(v.equipes && v.aposta?.modo === 'berlinda' && !v.aposta.souSorteado && !v.aposta.participa);
  const assistiu = torceu || r.rabisco?.assisti || (v.duelo && !v.duelo.euJogo) || (r.x1 && !v.x1?.duelo?.some((j) => j.eu)) || (r.bomba && !r.bomba.estourouComigo && !r.bomba.passes) || caiuAntes;
  const classe = r.cassino ? (r.pontos > 0 ? 'acertou' : r.pontos < 0 ? 'errou' : 'nao') : assistiu ? (r.voto?.acertou ? 'acertou' : 'nao') : feliz ? 'acertou' : r.respondeu ? 'errou' : 'nao';
  const tipo = v.pergunta?.tipo;
  let titulo = r.acertou ? 'Acertou!' : !r.respondeu ? 'Não respondeu' : (tipo === 'estimativa' && r.pontos ? 'Chegou perto!' : 'Errou!');
  // a própria resposta só aparece quando é diferente da certa
  let linha = html`${r.minha && !r.acertou ? html`Sua resposta: <b>${r.minha}</b><br />` : ''}Resposta: <b>${r.certo}</b>`;
  if (r.cassino) {
    const rc = r.cassino;
    titulo = rc.semPergunta
      ? (rc.ganhei ? (v.equipes ? 'A rival correu: o pote é da sua equipe!' : 'Todos correram: o pote é seu!') : rc.correu ? 'Você correu!' : rc.fora || !rc.posto ? 'Você ficou de fora'
        : rc.motivo !== 'sozinho' ? 'Sem aposta: você recuperou o que pôs' : v.equipes ? 'A rival correu: o pote é da sua equipe!' : 'Quem apostou mais levou o pote')
      : rc.ganhei ? (rc.ganhadores.length > 1 ? 'Você levou parte do pote!' : 'Você levou o pote inteiro!') : rc.correu ? 'Você correu!' : rc.fora || !rc.jogou ? 'Você ficou de fora' : rc.nenhumAcertou ? 'Ninguém acertou: o pote sumiu!' : 'Errou!';
    const nomes = rc.ganhadores.map((x) => (x.eu ? 'você' : x.nome)).join(' e ');
    if (rc.semPergunta && rc.motivo !== 'sozinho') linha = v.equipes && rc.todos.filter((x) => x.posto).length > 1 ? 'Só uma equipe quis ir: sem rival na mesa, não tem aposta.' : 'Ninguém topou: quem abriu recuperou a aposta.';
    else linha = html`${r.certo ? html`Resposta: <b>${r.certo}</b><br />` : ''}Pote: <b>${pontos(rc.pote)}</b>${nomes ? html`<br />Levou: <b>${nomes}</b>` : ''}${rc.posto ? html`<br />Você pôs ${pontos(rc.posto)}${rc.parte ? ` e recebeu ${pontos(rc.parte)}` : ''}` : ''}`;
  } else if (torceu) {
    titulo = `${v.aposta.sorteado?.nome ?? 'A berlinda'} ${r.sorteadoAcertou ? 'acertou!' : 'não acertou!'}`;
    linha = html`${!r.sorteadoAcertou && r.respostaSorteado ? html`Respondeu <b>${r.respostaSorteado}</b><br />` : ''}Resposta: <b>${r.certo}</b>`;
  } else if (r.apostador) {
    titulo = r.acertou ? 'Acertou a aposta!' : r.respondeu ? 'Errou a aposta!' : 'Não apostou';
    const nome = v.aposta?.sorteado?.nome ?? 'Quem estava na berlinda';
    linha = html`${nome} ${r.sorteadoAcertou ? 'acertou' : r.respostaSorteado ? html`respondeu <b>${r.respostaSorteado}</b>` : 'não respondeu'}<br />Resposta: <b>${r.certo}</b>`;
  } else if (r.bomba) {
    const bb = r.bomba;
    titulo = bb.estourouComigo ? '💥 Estourou na sua mão!' : bb.passes ? `Passou o balão ${bb.passes === 1 ? '1 vez' : `${bb.passes} vezes`}!` : bb.quem ? 'Ufa, escapou!' : 'Balão guardado';
    linha = html`${bb.quem && !bb.estourouComigo ? html`Estourou com <b>${bb.quem}</b><br />` : ''}${r.certo ? html`Resposta: <b>${r.certo}</b>` : ''}`;
  } else if (v.duelo && !v.duelo.euJogo) {
    const nomes = v.duelo.jogadores.map((j) => j.nome).join(' × ');
    const { vencedor } = r.duelo ?? {};
    titulo = vencedor ? `${vencedor} matou a charada!` : 'Ninguém matou a charada';
    linha = html`${nomes}<br />Resposta: <b>${r.certo}</b>`;
  } else if (caiuAntes) {
    titulo = 'Você está fora desta rodada';
  } else if (r.campeaoUltimo) {
    titulo = 'Ficou de pé até o fim!';
  } else if (v.pergunta?.mini?.tipo === 'dueloSurpresa' && !v.pergunta.mini.souDuelista) {
    const { vencedor } = v.pergunta.mini;
    titulo = !r.palpiteiro ? 'Você ficou sem palpite' : r.acertou ? 'Acertou o palpite!' : 'Errou o palpite';
    linha = html`${vencedor ? html`<b>${vencedor}</b> venceu o duelo` : 'Nenhum dos dois acertou'}<br />Resposta: <b>${r.certo}</b>`;
  } else if (r.x1) {
    const x = r.x1;
    const placar = x.placar.map((j) => `${j.nome} ${j.n}`).join(' × ');
    const euJogo = v.x1?.duelo?.some((j) => j.eu);
    if (x.fim) titulo = x.souVencedor ? '⚔️ Você venceu o X1!' : x.vencedor ? (euJogo ? 'Perdeu o X1!' : `${x.vencedor} venceu o X1`) : 'X1 empatado: ninguém leva';
    else titulo = x.souPonto ? 'Ponto seu!' : x.ponto ? `Ponto de ${x.ponto}` : 'Ninguém marcou';
    linha = html`${placar}<br />Resposta: <b>${r.certo}</b>`;
  } else if (r.primeiroLeva) {
    const pl = r.primeiroLeva;
    titulo = pl.souEu ? '⚡ Acertou primeiro e levou!' : pl.vencedor ? `⚡ ${pl.vencedor} acertou primeiro` : 'Ninguém acertou!';
    linha = html`Resposta: <b>${r.certo}</b>`;
  } else if (r.campainhaRodada) {
    titulo = r.acertou ? 'Apertou e acertou!' : !r.apertou ? 'Não apertou' : !r.respondeu ? 'Demorou!' : 'Errou!';
  } else if (r.fuja) {
    const f = r.fuja;
    titulo = r.acertou ? (f.sozinho ? 'Sozinho! Fugiu de todo mundo!' : 'Fugiu da maioria!')
      : !r.respondeu ? 'Não respondeu' : f.empate ? 'Ninguém conseguiu fugir!' : 'Ficou com a maioria!';
    linha = html`${r.minha ? html`Você escolheu: <b>${r.minha}</b><br />` : ''}${f.opcoes.map((o, i) => html`${i ? ' · ' : ''}${o.texto} <b>${o.n}</b>`)}`;
  } else if (r.provavel) {
    const pv = r.provavel;
    const topo = pv.votos.filter((x) => x.n === pv.votos[0]?.n);
    titulo = r.acertou ? 'Votou com a turma!' : !r.respondeu ? 'Não votou' : pv.ninguem ? 'Cada um votou num diferente!' : 'A turma pensou diferente!';
    linha = html`${r.minha ? html`Você votou em: <b>${r.minha}</b><br />` : ''}${pv.ninguem ? 'Ninguém recebeu mais de um voto'
      : html`${pv.empate ? 'Empate: ' : 'Mais votado: '}<b>${topo.map((x) => (x.eu ? 'você' : x.nome)).join(' e ')}</b> (${topo[0].n} votos)`}`;
  } else if (r.lorota) {
    const lo = r.lorota;
    titulo = r.acertou && lo.enganou ? 'Acertou e ainda enganou!' : r.acertou ? 'Achou a verdadeira!' : lo.enganou ? 'Sua lorota colou!' : !r.respondeu ? 'Não votou' : 'Caiu na lorota!';
    linha = html`${lo.enganou ? html`${lo.enganou === 1 ? 'Caiu' : 'Caíram'} na sua lorota: <b>${lo.enganados?.length ? lo.enganados.map((x) => x.nome).join(', ') : lo.enganou}</b><br />` : ''}${!r.acertou && r.respondeu
      ? html`Você caiu ${lo.caiNaCasa ? 'numa lorota da casa' : html`na lorota de <b>${lo.autoresDoMeuVoto.join(' e ')}</b>`}<br />` : ''}Verdade: <b>${r.certo}</b>`;
  } else if (r.rabisco) {
    const rb = r.rabisco;
    if (rb.souDesenhista) {
      titulo = rb.acertaram ? `${rb.acertaram} ${rb.acertaram === 1 ? 'pessoa acertou' : 'pessoas acertaram'} seu desenho!` : 'Ninguém acertou seu desenho!';
      linha = html`A palavra era <b>${r.certo}</b>`;
    } else if (rb.assisti) {
      titulo = rb.acertaram ? `${rb.acertaram} da equipe rival ${rb.acertaram === 1 ? 'acertou' : 'acertaram'}` : 'A equipe rival não acertou!';
      linha = html`Desenho de <b>${rb.desenhista}</b><br />A palavra era <b>${r.certo}</b>`;
    } else {
      titulo = r.acertou ? (rb.posicao === 1 ? 'Acertou primeiro!' : 'Acertou!') : !r.respondeu ? 'Não chutou' : 'Não acertou!';
      linha = html`Desenho de <b>${rb.desenhista}</b><br />A palavra era <b>${r.certo}</b>`;
    }
  } else if (tipo === 'local') {
    titulo = r.pontos >= 900 ? 'Na mosca!' : r.pontos >= 500 ? 'Pertinho!' : r.pontos > 0 ? 'Chegou perto!' : !r.respondeu ? 'Não respondeu' : 'Longe demais!';
    linha = html`${r.minha ? html`Seu pino ficou a <b>${r.minha}</b><br />` : ''}Fica em: <b>${r.certo}</b>`;
  } else if (tipo === 'emoji') {
    titulo = r.acertou ? (r.comDica ? 'Acertou com a dica!' : 'Acertou antes da dica!') : !r.respondeu ? 'Não respondeu' : 'Errou!';
  } else if (tipo === 'pensou') {
    titulo = !r.respondeu ? 'Não respondeu' : r.iguais ? `Pensou igual a mais ${r.iguais === 1 ? '1 pessoa' : `${r.iguais} pessoas`}!` : 'Ninguém pensou igual a você!';
    linha = html`Você escreveu: <b>${r.valor ?? '—'}</b>${r.certo ? html`<br />A mais escrita: <b>${r.certo}</b>` : ''}`;
  }
  // no celular, a revelação é a cena da TV: pergunta, resposta certa acesa e quem marcou o quê
  if (v.longe && r.quadro) {
    const especial = torceu || r.rabisco?.assisti || r.apostador || r.palpiteiro || r.x1 || r.campeaoUltimo || caiuAntes || (v.duelo && !v.duelo.euJogo)
      || (v.pergunta?.mini?.tipo === 'dueloSurpresa' && !v.pergunta.mini.souDuelista);
    const lo = r.lorota;
    const curta = especial && !r.x1 ? linha
      : r.x1 ? r.x1.placar.map((j) => `${j.nome} ${j.n}`).join(' × ')
        : lo ? (r.acertou ? null : !r.respondeu ? null : html`Você caiu ${lo.caiNaCasa ? 'numa lorota da casa' : html`na lorota de <b>${lo.autoresDoMeuVoto.join(' e ')}</b>`}`)
          : tipo === 'local' ? (r.minha ? html`Seu pino ficou a <b>${r.minha}</b>` : null)
            : r.rabisco ? (r.rabisco.souDesenhista ? null : html`Desenho de <b>${r.rabisco.desenhista}</b>`)
              : tipo === 'pensou' ? (r.valor ? html`Você escreveu <b>${r.valor}</b>` : null)
                : ['maioria', 'provavel', 'ordenar'].includes(tipo) ? null
                  : r.acertou || !r.minha || r.quadro.tipo === 'opcoes' || r.quadro.tipo === 'vf' || r.quadro.tipo === 'cartas' ? null : html`Você respondeu <b>${r.minha}</b>`;
    const selos = [
      r.aposta ? `Aposta: ${pontos(r.aposta)}` : null,
      r.maisPerto ? 'Mais perto de todos!' : null,
      r.escudo ? '🛡️ O escudo segurou seus pontos' : null,
      r.sequencia >= 2 && r.acertou && !r.apostador && !['pensou', 'maioria', 'provavel', 'rabisco'].includes(tipo) && !r.aposta && !r.campainhaRodada && !v.ultimo ? `🔥 ${r.sequencia} seguidas` : null,
      r.provavel?.souMaisVotado ? '😅 A turma escolheu você!' : null,
      r.campeaoUltimo ? `🏆 Bônus: +${pontos(r.bonus)}` : null,
      r.eliminado ? 'Você caiu da rodada' : null,
      v.ultimo?.vivo && !r.campeaoUltimo ? (r.acertou ? 'Continua de pé!' : 'Todos erraram: ninguém caiu!') : null,
      r.voto ? (r.voto.acertou ? `Seu voto acertou! +${pontos(r.voto.pontos)}` : 'Seu voto não deu certo') : null,
    ].filter(Boolean);
    return html`<${Revelacao} v=${v} ver=${{ classe, titulo, linha: curta, feliz, assistiu, selos }}
      confete=${classe === 'acertou' && !v.secreto ? html`<${Confete} />` : null}
      mapa=${r.mapa ? html`<${MapaResultadoCel} mapa=${r.mapa} limpo />` : null}
      imagem=${r.cena ? html`<${ImagemCel} src=${r.cena.src} marcas=${r.cena.marcas} credito=${r.cena.credito} estavam=${/NÃO/.test(v.pergunta?.texto ?? '')} />`
        : v.pergunta?.foto ? html`<${FotoCel} foto=${v.pergunta.foto} key=${v.pergunta.n} pequena />` : null} />`;
  }
  return html`<div class=${`resultado ${classe} ${v.longe || r.mapa ? 'compacto' : ''}`}>
    ${classe === 'acertou' && !v.secreto ? html`<${Confete} />` : ''}
    ${v.eu?.personagem && !assistiu ? html`<img class="reacao" src=${srcPersonagem(v.eu.personagem, feliz ? 'acertou' : 'errou')} alt="" draggable="false" />` : ''}
    <div class="res-titulo">${titulo}</div>
    ${r.pontos > 0 && !v.secreto ? html`<div class="res-pontos">+${pontos(r.pontos)}</div>` : ''}
    ${r.pontos < 0 && !v.secreto ? html`<div class="res-pontos perda">−${pontos(-r.pontos)}</div>` : ''}
    ${r.escudo ? html`<div class="selo tw-inline-block tw-bg-ouro tw-text-[#3a2400] tw-font-extrabold tw-rounded-full tw-px-[.8em] tw-py-[.2em]">🛡️ Seu escudo segurou: você não perdeu pontos!</div>` : ''}
    ${r.aposta ? html`<div class="selo tw-inline-block tw-bg-ouro tw-text-[#3a2400] tw-font-extrabold tw-rounded-full tw-px-[.8em] tw-py-[.2em]">Aposta: ${pontos(r.aposta)}</div>` : ''}
    ${r.maisPerto ? html`<div class="selo tw-inline-block tw-bg-ouro tw-text-[#3a2400] tw-font-extrabold tw-rounded-full tw-px-[.8em] tw-py-[.2em]">Mais perto de todos!</div>` : ''}
    ${r.sequencia >= 2 && r.acertou && !r.apostador && !['pensou', 'maioria', 'provavel', 'rabisco'].includes(tipo) && !r.aposta && !r.campainhaRodada && !v.ultimo ? html`<div class="selo tw-inline-block tw-bg-ouro tw-text-[#3a2400] tw-font-extrabold tw-rounded-full tw-px-[.8em] tw-py-[.2em]">🔥 ${r.sequencia} seguidas</div>` : ''}
    ${r.provavel?.souMaisVotado ? html`<div class="selo tw-inline-block tw-bg-ouro tw-text-[#3a2400] tw-font-extrabold tw-rounded-full tw-px-[.8em] tw-py-[.2em]">😅 A turma escolheu você!</div>` : ''}
    ${r.campeaoUltimo ? html`<div class="selo tw-inline-block tw-bg-ouro tw-text-[#3a2400] tw-font-extrabold tw-rounded-full tw-px-[.8em] tw-py-[.2em]">🏆 Bônus de quem ficou de pé: +${pontos(r.bonus)}</div>` : ''}
    ${r.eliminado ? html`<div class="selo perda tw-inline-block tw-bg-ouro tw-text-[#3a2400] tw-font-extrabold tw-rounded-full tw-px-[.8em] tw-py-[.2em]">Você caiu da rodada</div>` : ''}
    ${v.ultimo?.vivo && !r.campeaoUltimo ? html`<div class="selo tw-inline-block tw-bg-ouro tw-text-[#3a2400] tw-font-extrabold tw-rounded-full tw-px-[.8em] tw-py-[.2em]">${r.acertou ? 'Continua de pé!' : 'Todos erraram: ninguém caiu!'}</div>` : ''}
    <div class="[font-size:19px]">${linha}${r.voto ? html`<br />${r.voto.acertou ? html`Seu voto em <b>${r.voto.nome}</b> acertou! +${pontos(r.voto.pontos)}` : html`Seu voto em <b>${r.voto.nome}</b> não deu certo`}` : ''}</div>
    ${v.longe && v.pergunta?.texto && !r.bomba ? html`<p class="[margin:0] [font-size:15px] [opacity:.8]">${v.pergunta.texto}</p>` : ''}
    ${v.longe && r.extra ? html`<p class="[margin:0] [font-size:16px] [background:rgba(0,0,0,.25)] [border-radius:12px] [padding:8px_12px]">${r.extra}</p>` : ''}
  </div>${r.cena ? html`<${ImagemCel} src=${r.cena.src} marcas=${r.cena.marcas} credito=${r.cena.credito} estavam=${/NÃO/.test(v.pergunta?.texto ?? '')} />` : ''}${r.mapa ? html`<${MapaResultadoCel} mapa=${r.mapa} />` : ''}${v.longe ? html`<${RespostasDeTodos} r=${r} />` : ''}`;
}

/** Emotes e frases prontas que aparecem saindo do seu personagem na TV. */
function BarraReacoes({ v }) {
  const [ate, setAte] = useState(0);
  const [frases, setFrases] = useState(false);
  useEffect(() => {
    if (!ate) return undefined;
    const t = setTimeout(() => setAte(0), Math.max(0, ate - Date.now()));
    return () => clearTimeout(t);
  }, [ate]);
  // sem personagem não há quem mostrar na TV; quem desenha no Rabisco precisa da tela inteira
  if (!v.eu?.personagem) return null;
  if (v.pergunta?.souDesenhista && ['lendo', 'respondendo'].includes(v.fase)) return null;
  const espera = ate > Date.now();
  const mandar = (nome, dados, ms) => {
    if (espera) return;
    if (acao(nome, dados)) { vibrar(15); setAte(Date.now() + ms); setFrases(false); }
  };
  return html`<div class="reacoes-cel">
    ${frases ? html`<div class="frases-cel">${FRASES.map((f, i) => html`
      <button disabled=${espera} onClick=${() => mandar('frase', { i }, 2500)}>${f}</button>`)}</div>` : ''}
    <div class=${`emotes-cel ${espera ? 'espera' : ''}`}>
      ${EMOTES.map((e) => html`<button disabled=${espera} onClick=${() => mandar('reagir', { emoji: e }, 1500)}>${e}</button>`)}
      <button class=${`btn-frases ${frases ? 'aberto' : ''}`} aria-label="Frases" onClick=${() => setFrases(!frases)}>💬</button>
    </div>
  </div>`;
}

/** Placar entre rodadas: cada toque faz o seu personagem girar ou pular na TV. Quem joga
 *  longe vê a dancinha ali mesmo no celular (e a TV também mostra, para quem está na sala). */
function Dancar({ v }) {
  const [n, setN] = useState(0);
  const [passo, setPasso] = useState(null); // { k, giro }
  const fim = useRef(null);
  useEffect(() => () => clearTimeout(fim.current), []);
  const dancar = () => {
    if (!acao('dancar')) return;
    vibrar(20);
    setN(n + 1);
    if (v.longe) {
      setPasso((p) => ({ k: (p?.k ?? 0) + 1, giro: !(p?.giro ?? true) }));
      clearTimeout(fim.current);
      fim.current = setTimeout(() => setPasso(null), 2200);
    }
  };
  return html`<div class="danca-linha">${v.longe && v.eu?.personagem ? html`<div class=${`danca-cel ${passo ? (passo.giro ? 'vira' : 'rebola') : 'parado'}`} key=${passo?.k ?? 0}>
      <${Avatar} id=${v.eu.personagem} tamanho="76px" figura />
      ${passo ? html`<i class="notas"><b>♪</b><b>♫</b><b>♪</b></i>` : ''}
    </div>` : ''}
    <button class="botao-dancar" key=${n} onClick=${dancar}>
    💃 Dançar!<small>${v.longe ? 'Toque e veja seu personagem dançar (e na TV também)' : 'Toque e veja seu personagem na TV'}</small></button></div>`;
}

function Posicao({ v }) {
  if (v.secreto) {
    return html`<div class="posicao secreta"><div class="pos-num">🔒</div><div class="[font-size:24px] tw-font-bold">Placar secreto: só no pódio!</div></div>`;
  }
  return html`<div class="posicao">
    <div class="pos-num">${v.eu.posicao ? ordinal(v.eu.posicao) : '–'}<small> de ${v.eu.total}</small></div>
    <div class="[font-size:24px] tw-font-bold">${pontos(v.eu.pontos)} pontos</div>
  </div>`;
}

// ------------------------------------------------------------ jogo

function Diretor({ v }) {
  const [confirmar, setConfirmar] = useState(false);
  useEffect(() => { if (confirmar) { const t = setTimeout(() => setConfirmar(false), 3000); return () => clearTimeout(t); } return undefined; }, [confirmar]);
  if (!v.souDiretor || v.fase === 'lobby') return null;
  if (v.fase === 'podio') {
    return html`<div class="barra-diretor"><button class="botao" onClick=${() => acao('novaPartida')}>Nova partida</button></div>`;
  }
  const caidos = v.sala?.filter((j) => j.estado === 'caiu').length ?? 0;
  return html`<div class="barra-diretor">
    ${v.pausado
      ? html`<button class="botao" onClick=${() => acao('continuar')}>▶ Continuar</button>`
      : html`<button class="botao" onClick=${() => acao('pausar')}>⏸ Pausar</button>`}
    <button class="botao" onClick=${() => acao('pular')}>⏭ Pular</button>
    <button class=${`botao ${confirmar ? 'perigo' : ''}`} onClick=${() => (confirmar ? acao('encerrar') : setConfirmar(true))}>
      ${confirmar ? 'Toque de novo' : '⏹ Encerrar'}</button>
    <button class=${`botao abre-sala ${caidos ? 'tem-caido' : ''}`} aria-label=${caidos ? `Jogadores: ${caidos} sem conexão` : 'Jogadores'} title="Jogadores" onClick=${v.abrirSala}>👥${caidos ? html`<i>${caidos}</i>` : ''}</button>
  </div>`;
}

/** Quadro no ar, para o celular usar as mesmas cores da TV. */
function quadroDoCelular(v) {
  if (v.fase === 'lobby') return 'lobby';
  if (v.fase === 'podio') return 'podio';
  if (FASES_EQUIPES.includes(v.fase)) return 'equipes';
  if (v.desempate) return 'desempate';
  if (v.fase === 'relampago') return 'relampago';
  return v.rodada?.tipo ?? 'lobby';
}

/** Jogo da Memória: baixa antes as imagens da rodada (no computador a lista não vem). */
const imagensPedidas = new Set();
function baixarAntes(lista = []) {
  for (const src of lista) {
    if (imagensPedidas.has(src)) continue;
    imagensPedidas.add(src);
    new Image().src = src;
  }
}

/** As horas em que não há nada para tocar: o Zé fica em pé no palco, com o balão, como na TV. */
function zeEmCena(v) {
  if (v.fase === 'revelando') return Boolean((!v.tv || v.tv.revelado) && v.resultado?.quadro);
  if (['qeRevelando', 'impostorResultado'].includes(v.fase)) return Boolean((v.qe ?? v.impostor)?.resultado?.revelado);
  if (['aberturaRodada', 'qeVazio'].includes(v.fase)) return true;
  if (v.fase === 'qeEscrevendo') return v.qe?.etapa === 'espera';
  if (['presenteEntregando', 'presenteDecidindo', 'presenteAbrindo'].includes(v.fase)) return Boolean(v.presente && !v.presente.escolho);
  if (v.fase !== 'lendo') return false;
  const p = v.pergunta;
  if (p?.foto || decorandoCegas(p) || (p?.imagem && p.imagem.etapa === 'mostrando') || p?.mini?.tipo === 'dueloSurpresa') return false;
  return !(v.cassino && !p?.participa);
}

/** O rufar na mesma tela da pergunta: as alternativas ficam no lugar até a certa acender. */
function suspenseNaTela(v) {
  const p = v.pergunta;
  if (!v.longe || !p?.texto || !v.resultado?.quadro || !['opcoes', 'vf', 'cartas'].includes(v.resultado.quadro.tipo) || (p.alternativas && !p.alternativas.every(Boolean))) return null;
  return html`<div class="rufar"><div class="rufar-ze"><${Apresentador} humor="suspense" /></div><b>E a resposta certa é…</b></div>
    <${CartaoPergunta} v=${{ ...v, pergunta: { ...p, alternativas: null } }} />
    ${botoesDeResposta(p, () => {}, Boolean(p.alternativas), p.minha ?? -1)}`;
}

function Jogo({ v: vista }) {
  pausarRelogio(Boolean(vista.pausado)); // antes de desenhar: os mini-games contam por ele
  const [salaAberta, setSalaAberta] = useState(false);
  const v = { ...vista, abrirSala: () => setSalaAberta(true) };
  baixarAntes(v.baixar);
  useEffect(() => { window.scrollTo(0, 0); }, [v.fase, v.pergunta?.n]);
  let corpo;
  switch (v.fase) {
    case 'lobby': corpo = html`<${Lobby} v=${v} />`; break;
    case 'equipesSorteio': case 'equipesNome': case 'equipesProntas':
      corpo = html`<${Relogio} v=${v} /><${EquipesCel} v=${v} acao=${acao} vibrar=${vibrar} />`; break;
    case 'aberturaRodada':
      corpo = html`<div class="cel-rodada">
        <small>Rodada ${v.rodada.idx + 1} de ${v.rodada.total}</small>
        <${LogoQuadro} q=${v.rodada.tipo} />
        ${v.rodada.dobro && v.rodada.total > 1 ? html`<div class="selo-dobro tw-inline-block tw-bg-ouro tw-text-[#3a2400] tw-font-black tw-uppercase tw-rounded-[10px] tw-px-[.6em] tw-py-[.1em] tw-text-[length:.8em]">Vale dobro!</div>` : ''}
        <p>${comoJogar(v.rodada.tipo, v.longe, Boolean(v.equipes))}</p>
      </div>`;
      break;
    case 'apostando': corpo = html`<${Relogio} v=${v} /><${Apostar} v=${v} />`; break;
    case 'cassinoMinima': case 'cassinoIr': case 'cassinoAposta': case 'cassinoPaga':
      corpo = html`<${Relogio} v=${v} /><${CassinoCel} v=${v} />`; break;
    case 'lendo':
      if (v.cassino && v.rodada?.tipo === 'cassino') {
        corpo = v.pergunta?.participa
          ? html`<div class="aviso-cel olhe"><div class="olho">🎰</div><b>Você está na mão!</b>Olhe a pergunta${v.longe ? ' aqui' : ' na TV'}.</div>`
          : html`<${CassinoFora} v=${v} />`;
        break;
      }
      if (v.bomba) {
        corpo = html`<div class="aviso-cel olhe">
          <small>Balão ${v.rodada?.pergunta} de ${v.rodada?.perguntas}</small>
          <div class="olho">🎈</div>
          ${v.bomba.souDono ? html`<b>O balão começa com você!</b>` : html`<span>Balão novo! Começa com <b>${v.bomba.dono?.nome}</b></span>`}
        </div>`;
        break;
      }
      // Duelo Surpresa: quem está de fora já palpita enquanto o Zé lê
      if (v.pergunta?.mini?.tipo === 'dueloSurpresa' && !v.pergunta.mini.souDuelista) {
        corpo = html`<${PalpiteCel} v=${v} />`;
        break;
      }
      if (v.x1?.duelo) {
        const [a, b] = v.x1.duelo;
        const euJogo = a.eu || b.eu;
        corpo = html`<div class="aviso-cel olhe duelo-cel">
          <p class="[font-size:26px] tw-font-black [color:var(--ouro)]">${euJogo ? 'Você está no X1!' : 'Vem pro X1'}</p>
          <p><b>${a.nome}</b> ${a.placar} × ${b.placar} <b>${b.nome}</b></p>
          <p>${euJogo ? 'Quem acertar primeiro marca o ponto. Faça 2 e leve 500!' : v.longe ? 'Acompanhe a pergunta aqui.' : 'Olhe para a TV'}</p>
          ${v.x1.meuVoto && !euJogo ? html`<p>Seu voto: <b>${v.x1.meuVoto.nome}</b> (+${v.x1.meuVoto.premio} se vencer)</p>` : ''}
        </div>`;
        break;
      }
      if (v.duelo) {
        const d = v.duelo;
        corpo = html`<div class="aviso-cel olhe duelo-cel">
          <small>Pergunta ${v.rodada?.pergunta}</small>
          <p class="[font-size:26px] tw-font-black [color:var(--ouro)]">${d.euJogo ? 'Você está no duelo!' : 'Duelo das pistas'}</p>
          <${Dupla} v=${v} d=${d} />
          ${v.longe && d.tema ? html`<p class="duelo-tema">Tema: <b>${d.tema}</b></p>` : ''}
          <p>${d.euJogo ? (d.souPrimeiro ? 'Você começa: a 1ª pista é sua.' : `${d.jogadores[0].nome} começa. Se errar, a 2ª pista é sua.`)
            : d.meuVoto ? html`Seu voto: <b>${d.meuVoto.nome}</b> (+${d.meuVoto.premio} se ganhar)` : v.longe ? 'Acompanhe as pistas aqui.' : 'Olhe para a TV'}</p>
        </div>`;
        break;
      }
      if (v.pergunta?.tipo === 'rabisco') {
        const p = v.pergunta;
        corpo = p.souDesenhista
          ? html`<div class="aviso-cel olhe"><small>Sua vez de desenhar!</small><div class="olho">✏️</div>A palavra é<b class="tw-block [margin:6px_0] [font-family:var(--fonte-forte)] [font-size:40px] [color:var(--ouro)] tw-uppercase">${p.palavra}</b>Prepare o dedo!</div>`
          : html`<div class="aviso-cel olhe"><small>Rabisco</small><${Avatar} id=${p.desenhista?.personagem} tamanho="22vw" /><b>${p.desenhista?.nome ?? ''}</b> vai desenhar. Prepare os chutes!</div>`;
        break;
      }
      if (v.pergunta?.imagem && v.pergunta.imagem.etapa !== 'depois') {
        corpo = html`<${OlharImagem} v=${v} />`;
        break;
      }
      // a pergunta escrita aparece no celular de todos (perto da TV também ajuda a ler)
      if (v.longe || v.pergunta?.texto || decorandoCegas(v.pergunta)) {
        corpo = html`<div class="cel-lendo">
          ${v.desempate ? html`<b>Desempate!</b>` : html`<small>Pergunta ${v.rodada?.pergunta} de ${v.rodada?.perguntas}</small>`}
          ${v.aposta?.souSorteado ? html`<b>Você está na berlinda!</b>` : ''}
          <${MinhaAposta} v=${v} />
          ${v.pergunta?.tipo === 'memoria' ? html`<${Memorizar} v=${v} />` : html`<${CartaoPergunta} v=${v} />`}
          <p class="lendo-dica">${decorandoCegas(v.pergunta) ? 'Decore bem: daqui a pouco elas somem!' : v.rodada?.tipo === 'campainha' && !v.longe ? 'Prepare o dedo: já vai valer!' : 'Prepare-se: já vai valer!'}</p>
        </div>`;
        break;
      }
      corpo = html`<div class="aviso-cel olhe">
        ${v.desempate ? html`<b>Desempate!</b>` : html`<small>Pergunta ${v.rodada?.pergunta}</small>`}
        <div class="olho">${v.aposta?.souSorteado ? '🔦' : v.rodada?.tipo === 'campainha' ? '🔔' : '👀'}</div>${v.aposta?.souSorteado ? 'Você está na berlinda! Olhe a pergunta na TV'
          : v.rodada?.tipo === 'campainha' ? 'Leia a pergunta na TV e prepare o dedo!' : 'Olhe para a TV'}
        <${MinhaAposta} v=${v} />
      </div>`;
      break;
    case 'respondendo': corpo = html`<${Relogio} v=${v} />${v.pergunta?.participa ? html`<${MinhaAposta} v=${v} />` : ''}<${Responder} v=${v} />
      ${v.longe || v.pergunta?.respondi || !v.pergunta?.participa ? html`<${QuemRespondeu} v=${v} />` : ''}`; break;
    case 'coringa': corpo = v.coringa ? html`${v.coringa.temas ? html`<${Relogio} v=${v} />` : ''}<${CoringaCel} v=${v} />` : html`<div class="aviso-cel olhe">Aguarde…</div>`; break;
    case 'relampago': corpo = v.relampago ? html`<${RelampagoCel} key=${`rel-${v.rodada?.idx}`} v=${v} />` : html`<div class="aviso-cel olhe">Aguarde…</div>`; break;
    case 'geniusJogando': case 'geniusResultado':
      corpo = v.genius ? html`<${GeniusRodadaCel} v=${v} />` : html`<div class="aviso-cel olhe">Aguarde…</div>`; break;
    case 'impostorEscrevendo': case 'impostorMostrando': case 'impostorVotando': case 'impostorResultado':
      corpo = v.impostor ? html`${['impostorEscrevendo', 'impostorVotando'].includes(v.fase) ? html`<${Relogio} v=${v} />` : ''}<${ImpostorCel} v=${v} />` : html`<div class="aviso-cel olhe">Aguarde…</div>`; break;
    case 'qeEscrevendo': case 'qeVotando': case 'qeRevelando': case 'qeVazio':
      corpo = v.qe ? html`${['qeEscrevendo', 'qeVotando'].includes(v.fase) ? html`<${Relogio} v=${v} />` : ''}<${QuemEscreveuCel} v=${v} />` : html`<div class="aviso-cel olhe">Aguarde…</div>`; break;
    case 'escolhendoCodigo': case 'chutandoBoom': case 'revelandoBoom': case 'boomFinal':
      corpo = v.boom ? html`<${Relogio} v=${v} /><${BoomCel} v=${v} />` : html`<div class="aviso-cel olhe">Aguarde…</div>`; break;
    case 'presenteEntregando': case 'presenteDecidindo': case 'presenteAbrindo':
      corpo = v.presente ? html`${v.presente.escolho ? html`<${Relogio} v=${v} />` : ''}<${PresenteCel} v=${v} vibrar=${vibrar}
        escolher=${(valor) => { if (acao('presente', { valor })) vibrar(60); }} grade=${(gente, aoEscolher) => html`<${GradeGente} gente=${gente} aoEscolher=${aoEscolher} />`} />` : html`<div class="aviso-cel olhe">Aguarde…</div>`; break;
    case 'timesSorteio': case 'timesResultado': corpo = v.times ? html`<${TimesCel} v=${v} />` : html`<div class="aviso-cel olhe">Aguarde…</div>`; break;
    case 'desafiando': corpo = v.x1 ? html`${v.x1.alvos ? html`<${Relogio} v=${v} />` : ''}<${DesafioCel} v=${v} />` : html`<div class="aviso-cel olhe">Aguarde…</div>`; break;
    case 'x1Votando': case 'pistasVotando': corpo = html`<${Relogio} v=${v} /><${VotoDueloCel} v=${v} />`; break;
    case 'roubando': corpo = v.roubo ? html`${v.roubo.souLadrao && !v.roubo.feito ? html`<${Relogio} v=${v} />` : ''}<${RouboCel} v=${v} />` : html`<div class="aviso-cel olhe">Aguarde…</div>`; break;
    case 'revelando':
      corpo = v.tv && !v.tv.revelado
        ? suspenseNaTela(v) ?? html`<div class="aviso-cel olhe suspense"><b>Respostas encerradas!</b><${OlhoRufar} v=${v} />${v.longe ? 'E a resposta certa é…' : 'A resposta vai aparecer na TV'}</div>`
        : html`<${Resultado} v=${v} />${v.equipes && !v.resultado?.quadro ? html`<${PlacarEquipesCel} v=${v} />` : v.longe && !v.resultado?.quadro ? html`<${PlacarCel} v=${v} titulo="Placar" />` : ''}`;
      break;
    case 'ranking': case 'fimRodada':
      if (v.equipes) {
        corpo = html`<${PlacarEquipesCel} v=${v} titulo=${v.fase === 'fimRodada' ? `Fim da rodada ${(v.rodada?.idx ?? 0) + 1}` : 'Placar das equipes'} /><${Dancar} v=${v} />`;
        break;
      }
      corpo = v.longe && v.placar?.length
        ? html`<${PlacarPalco} v=${v} titulo=${v.fase === 'fimRodada' ? `Fim da rodada ${(v.rodada?.idx ?? 0) + 1}` : 'Placar'} /><${Dancar} v=${v} />`
        : html`<${Posicao} v=${v} /><${Dancar} v=${v} />`;
      break;
    case 'podio':
      if (!v.longe && v.tv && !v.tv.podioRevelado) {
        corpo = html`<div class="aviso-cel olhe suspense"><${LogoQuadro} q="podio" /><${OlhoRufar} v=${v} />Olhe para a TV!</div>`;
        break;
      }
      if (v.equipes) { corpo = html`<${PodioEquipesCel} v=${v} confete=${html`<${Confete} />`} />`; break; }
      corpo = html`<${PodioCel} v=${v} confete=${v.eu?.posicao && v.eu.posicao <= 3 ? html`<${Confete} />` : null} />`;
      break;
    default: corpo = html`<div class="aviso-cel">Reconectando…</div>`;
  }
  // pontos e posição no topo só mudam quando a TV mostra a resposta (sem estragar a surpresa)
  const suspense = v.fase === 'revelando' && !v.tv?.revelado;
  const minhaEquipe = v.equipes?.minha != null ? v.equipes.times[v.equipes.minha] : null;
  const ptsTopo = minhaEquipe ? (suspense && !v.bomba ? minhaEquipe.antes : minhaEquipe.pontos) ?? 0 : (v.eu?.pontos ?? 0) - (suspense && !v.bomba ? (v.resultado?.pontos ?? 0) + (v.resultado?.voto?.pontos ?? 0) : 0);
  const mostraPos = v.eu?.posicao && v.eu.total > 1 && !suspense && !['lobby', 'podio'].includes(v.fase);
  // durante a partida a tela não rola: o miolo se ajusta ao espaço (lobby e pódio rolam)
  const fixa = !['lobby', 'podio', 'fora'].includes(v.fase);
  marcarTroca(`${v.fase}|${v.pergunta?.n ?? ''}|${v.pergunta?.etapa ?? v.pergunta?.imagem?.etapa ?? v.relampago?.etapa ?? ''}|${v.pergunta?.respondi ? 1 : 0}|${v.presente?.n ?? ''}`);
  const dicaTeclado = v.pc && TECLAS_FASES.has(v.fase);
  const comZe = v.longe && zeEmCena(v);
  // os personagens ficam no mesmo lugar: esperam na leitura e reagem na revelação
  const mostrouResposta = v.fase === 'revelando' && Boolean(!v.tv || v.tv.revelado) && v.resultado?.quadro;
  const fila = !v.longe ? '' : v.fase === 'lendo' ? html`<${QuemRespondeu} v=${v} />`
    : mostrouResposta && !COM_PALPITES.includes(v.resultado.quadro.tipo) ? html`<${FilaDaRevelacao} todos=${v.resultado.todos} />` : '';
  return html`<div class=${`cel-jogo ${fixa ? 'tela-fixa' : ''} ${comZe ? 'com-ze' : ''} ${v.longe ? 'no-palco' : ''}`} data-fase=${v.fase} style=${coresQuadro(quadroDoCelular(v))}>
    ${v.longe ? html`<${CenarioCel} q=${quadroDoCelular(v)} />` : ''}
    <header class="cel-topo">
      <${Avatar} id=${v.eu?.personagem} tamanho="min(10vw, 40px)" />
      <span class="[flex:1] tw-font-extrabold [font-size:18px] tw-overflow-hidden tw-text-ellipsis tw-whitespace-nowrap">${v.eu?.nome}${v.souDiretor ? ' 👑' : ''}${minhaEquipe ? html`<small class="topo-equipe">${minhaEquipe.icone} ${minhaEquipe.nome}</small>` : ''}</span>
      <b class="[color:var(--ouro)] [font-size:20px]">${v.secreto || suspenseDoPodio(v) ? html`<span title="Placar secreto até o pódio">🔒</span>` : pontos(ptsTopo)}${mostraPos ? html`<small class="[margin-left:8px] [padding:1px_8px] [border-radius:999px] [background:rgba(255,255,255,.15)] [color:#fff] [font-size:15px]">${ordinal(v.eu.posicao)}</small>` : ''}</b>
      ${v.fase !== 'lobby' && !v.pc ? html`<button class="cel-onde" title=${v.somCel ? 'Desligar a voz e o som do jogo' : 'Ligar a voz e o som do jogo'}
        onClick=${() => v.mudarSomCel(!v.somCel)}>${v.somCel ? '🔊' : '🔇'}</button>` : ''}
      ${window.innerWidth >= 1000 ? html`<button class="cel-onde" title=${v.pc ? 'Voltar para a tela de celular' : 'Ver a tela da TV aqui no computador'}
        onClick=${() => v.mudarPc(!v.pc)}>${v.pc ? '📱' : '💻'}</button>` : ''}
    </header>
    <main class="cel-corpo" style=${v.pausado ? 'pointer-events:none' : null}><${FalaZe} v=${v} /><${ReacoesCel} lista=${v.longe ? v.reacoes : null} />${v.escudo ? html`<div class="tw-fixed [top:8px] [left:50%] [transform:translateX(-50%)] [font-size:13px] tw-font-extrabold [background:rgba(6,214,160,.9)] [color:#053] [border-radius:999px] [padding:2px_10px] [z-index:20]">🛡️ Escudo ativo</div>` : ''}<${EsperaEquipe} v=${v} /><${FaixaMiniCel} v=${v} /><${FaixaTimeCel} v=${v} />${v.x1?.duelo && v.x1.duelo.some((j) => j.eu) && v.fase === 'respondendo' ? html`<div class="faixa-mini">⚔️ X1: ${v.x1.duelo.map((j) => `${j.eu ? 'Você' : j.nome} ${j.placar}`).join(' × ')}</div>` : ''}${corpo}${comZe ? html`<${ZeNoPalco} v=${v} />` : ''}${fila}</main>
    <footer class="cel-rodape">
      ${dicaTeclado ? html`<p class="dica-teclado">Pelo teclado: <kbd>A</kbd><kbd>B</kbd><kbd>C</kbd><kbd>D</kbd> ou <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd> escolhem a opção</p>` : ''}
      ${v.fase === 'lobby' && v.souDiretor ? html`<button class="botao grande comecar" disabled=${Boolean(v.lobby.config.equipes && faltamParaEquipes(quemEstaNaSala(v)))} onClick=${() => { if (folhaAcabouDeFechar()) return; vibrar(60); acao('iniciar'); }}>Começar o jogo!</button>` : ''}
      <${BarraReacoes} v=${v} />
      <${Diretor} v=${v} />
    </footer>
    ${v.pausado && !(v.voltando && v.pc) ? html`<div class=${`cel-pausa ${v.voltando ? 'voltando' : ''}`}>${v.voltando ? html`<span>A TV voltou!<small>O jogo já continua de onde parou.</small></span>` : 'Jogo pausado'}</div>` : ''}
    ${salaAberta && v.sala ? html`<${FolhaJogadores} sala=${v.sala} aoFechar=${() => setSalaAberta(false)}
      tirar=${(nome) => { vibrar(40); acao('tirar', { nome }); }} />` : ''}
  </div>`;
}

/** Computador: a tela da TV (o mesmo desenho), que recebe cada estado novo da partida. */
function TelaEspelho({ estado }) {
  const ref = useRef(null);
  const atualizar = useRef(null);
  const ultimo = useRef(estado);
  ultimo.current = estado;
  useEffect(() => {
    let vivo = true;
    import('../tv/app.js').then((m) => {
      if (!vivo || !ref.current) return;
      atualizar.current = m.iniciarEspelho(ref.current, {
        id: idDoAparelho(SUFIXO),
        responder: (valor) => { acao('responder', { valor }); },
      });
      if (ultimo.current) atualizar.current(ultimo.current);
    });
    return () => { vivo = false; };
  }, []);
  useEffect(() => { if (estado && atualizar.current) atualizar.current(estado); }, [estado]);
  return html`<div class="pc-tv" ref=${ref}></div>`;
}

const MENSAGENS = {
  conectando: 'Conectando na TV…',
  'sem-sala': 'Sala não encontrada. Confira o código na TV.',
  'sem-servidor': 'Este celular não alcançou o servidor do jogo. Confira a internet ou troque o Wi-Fi pelos dados móveis. Tentando de novo…',
  'sem-caminho': 'Achamos a TV, mas o Wi-Fi não deixa este celular falar com ela. Desligue o Wi-Fi e use os dados móveis. Tentando de novo…',
  recusado: 'A TV recusou a entrada.',
};
// no meio do jogo o código está certo: é a TV que saiu do ar (recarregou, reiniciou)
const TV_SUMIU = 'A TV saiu do ar. Esperando ela voltar: seu lugar e seus pontos estão guardados.';

/** Quem dirige tirou esta pessoa: o celular para de tentar entrar até ela querer voltar. */
function ForaDaPartida({ aoVoltar }) {
  return html`<div class="aviso-cel fora-partida">
    <div class="olho">👋</div>
    <b>Quem dirige tirou você da partida</b>
    <p>Seus pontos ficam guardados até esta partida acabar.</p>
    <button class="botao grande" onClick=${aoVoltar}>Voltar para a partida</button>
  </div>`;
}

// a tela do celular não apaga no meio do jogo; o navegador solta a trava quando o
// celular troca de app, então pede de novo na volta
let travaTela = null;
function manterTelaAcesa() {
  try {
    if (document.visibilityState !== 'visible' || (travaTela && !travaTela.released)) return;
    navigator.wakeLock?.request('screen').then((t) => { travaTela = t; }).catch(() => {});
  } catch { /* sem suporte */ }
}
document.addEventListener('visibilitychange', () => { if (rede) manterTelaAcesa(); });
// com o teclado aberto a fileira de emotes some (não cobre o campo de resposta)
document.addEventListener('focusin', (e) => { if (e.target.matches?.('input, textarea')) document.body.classList.add('digitando'); });
document.addEventListener('focusout', () => document.body.classList.remove('digitando'));

// ------------------------------------------------------------ toque sem querer e teclado

// Arrastou a tela e soltou em cima de um botão? Esse toque não vale. Também não vale o toque
// que cai num botão que acabou de aparecer (a tela trocou embaixo do dedo).
const FOLGA_ROLAGEM_MS = 350;
const FOLGA_TROCA_MS = 300;
let ultimaRolagem = -1e9;
let ultimaTroca = -1e9;
let chaveTroca = '';
function marcarTroca(chave) {
  if (chave !== chaveTroca) { chaveTroca = chave; ultimaTroca = performance.now(); }
}
document.addEventListener('scroll', () => { ultimaRolagem = performance.now(); }, { capture: true, passive: true });
document.addEventListener('click', (e) => {
  if (!e.isTrusted || !e.target?.closest) return;
  const botao = e.target.closest('.cel-corpo button');
  // no menu da partida nada é definitivo: rolar a lista de jogos e tocar logo em seguida vale
  if (!botao || botao.closest('.menu-partida')) return;
  const agora = performance.now();
  if (agora - ultimaRolagem < FOLGA_ROLAGEM_MS || agora - ultimaTroca < FOLGA_TROCA_MS) {
    e.preventDefault();
    e.stopPropagation();
  }
}, true);

// No computador, as teclas escolhem: A/B/C/D… ou 1/2/3/4… (na ordem dos botões da tela);
// no Verdadeiro ou Falso, V e F também valem.
const TECLAS_FASES = new Set(['respondendo', 'desafiando', 'roubando', 'presenteEntregando', 'presenteDecidindo']);
const SELETOR_OPCOES = '.cel-corpo .resp:not(:disabled):not(.sumiu), .cel-corpo .alvo:not(:disabled), .cel-corpo .item-ord';
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target?.closest?.('input, textarea, select, [contenteditable]')) return;
  const k = e.key.toLowerCase();
  let alvo = null;
  if (k === 'v') alvo = document.querySelector('.cel-corpo .resp.verdadeiro');
  else if (k === 'f' && document.querySelector('.cel-corpo .resp.falso')) alvo = document.querySelector('.cel-corpo .resp.falso');
  if (!alvo) {
    const i = /^[1-9]$/.test(k) ? Number(k) - 1 : /^[a-i]$/.test(k) ? k.charCodeAt(0) - 97 : -1;
    if (i < 0) return;
    alvo = document.querySelectorAll(SELETOR_OPCOES)[i] ?? null;
  }
  if (!alvo) return;
  e.preventDefault();
  alvo.classList.add('tecla');
  setTimeout(() => alvo.classList.remove('tecla'), 140);
  alvo.click();
});

// ------------------------------------------------------------ som no celular

// Com o som ligado, o Zé também fala no celular: a TV manda qual fala está tocando (chave do mp3 e o
// texto) e o celular toca o mesmo áudio. O navegador do celular só deixa tocar som depois de
// um toque: o primeiro toque na tela "destrava" um único elemento de áudio, reaproveitado.
// Na sala o som sai só pela TV (vários celulares tocando junto dariam eco): quem entra pelo código
// da TV começa sem som, e quem entra pelo convite de longe, com som. A escolha vale só para esta
// sala: o mesmo celular pode estar em casa hoje e longe amanhã.
const CHAVE_SOM = `qss-som-cel${SUFIXO ? `-${SUFIXO}` : ''}`;
function lerSomCel(sala) {
  if (PELO_CONVITE) return true;
  try { const g = JSON.parse(localStorage.getItem(CHAVE_SOM)); return g?.sala === sala && g.ligado === true; } catch { return false; }
}
function guardarSomCel(sala, ligado) {
  try { localStorage.setItem(CHAVE_SOM, JSON.stringify({ sala, ligado })); } catch { /* sem armazenamento */ }
}
const SILENCIO = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let audioCel = null;
function destravarAudioCel() {
  if (audioCel) return;
  audioCel = new Audio();
  // a música abaixa enquanto o Zé fala
  audioCel.addEventListener('ended', () => abaixarMusica(false));
  audioCel.addEventListener('pause', () => abaixarMusica(false));
  audioCel.src = SILENCIO;
  audioCel.play().catch(() => {});
}
document.addEventListener('pointerdown', destravarAudioCel, { capture: true, passive: true });
// a música do jogo (a da TV, mais baixinha) só toca com o som ligado e depois do primeiro toque
let musicaDaTv = null;
let somLigado = false;
function aplicarMusica() {
  if (somLigado) { volumeMusica(0.07); tocarMusica(musicaDaTv); } else tocarMusica(null);
}
document.addEventListener('pointerdown', () => { if (somLigado) { iniciarEfeitos(); aplicarMusica(); } }, { capture: true, passive: true });
let vozDoSistema = null; // a fala do sistema que está tocando (para a música voltar na hora certa)
function falarNoCelular(voz) {
  if (!voz) return;
  if (!voz.chave && !voz.texto) { calarCelular(); return; } // a TV cortou a fala no meio
  vozDoSistema = null;
  try { window.speechSynthesis?.cancel(); } catch { /* sem voz do sistema */ }
  const doSistema = () => {
    abaixarMusica(false);
    if (!voz.texto || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
    const u = new SpeechSynthesisUtterance(voz.texto);
    u.lang = 'pt-BR';
    // a música também abaixa com a voz do sistema e volta quando ela termina ou falha
    // (só a fala mais recente mexe na música: a anterior, cancelada, avisa tarde)
    const voltar = () => { if (vozDoSistema === u) { vozDoSistema = null; abaixarMusica(false); } };
    u.onend = voltar;
    u.onerror = voltar;
    vozDoSistema = u;
    try { window.speechSynthesis.speak(u); abaixarMusica(true); } catch { voltar(); }
  };
  if (!voz.chave || voz.chave === '-' || !audioCel) { doSistema(); return; }
  audioCel.onerror = doSistema;
  audioCel.src = `audio/${voz.chave}.mp3`;
  audioCel.play().then(() => abaixarMusica(true)).catch(() => {});
}
function calarCelular() {
  vozDoSistema = null;
  abaixarMusica(false);
  try { audioCel?.pause(); } catch { /* nada */ }
  try { window.speechSynthesis?.cancel(); } catch { /* nada */ }
}

/** Toca no celular a fala que a TV está tocando (só com o som ligado). */
function useVozDaTv(vista, ligado) {
  const ultima = useRef(null);
  const k = vista?.tv?.voz?.k ?? null;
  useEffect(() => {
    if (k == null || k === ultima.current) return;
    const primeira = ultima.current == null;
    ultima.current = k;
    // ao conectar no meio de uma fala, não começa do nada
    if (!ligado || primeira) return;
    falarNoCelular(vista.tv.voz);
  }, [k, ligado]);
  useEffect(() => { if (!ligado || vista?.pausado) calarCelular(); }, [ligado, vista?.pausado]);
}

function App({ codigoInicial }) {
  const [entrou, setEntrou] = useState(null);
  useEffect(() => {
    const nome = localStorage.getItem(CHAVE_NOME);
    if (codigoInicial && nome && sessionStorage.getItem(CHAVE_SALA) === codigoInicial) entrar(codigoInicial, nome);
  }, []);
  const [vista, setVista] = useState(null);
  const [status, setStatus] = useState(null);
  const [pc, setPc] = useState(lerPc);
  const [espelho, setEspelho] = useState(null);
  const [somCel, setSomCel] = useState(false); // decidido ao entrar na sala
  const [reacoes, setReacoes] = useState([]);
  // o que a rede precisa ler na hora (a conexão é aberta uma vez só)
  const agora = useRef({});
  const comSom = somCel && !pc; // no computador, a TV-espelho já fala
  agora.current = { pc, comSom };
  const ultimoSom = useRef({});
  const mudarSomCel = (sim) => {
    setSomCel(sim);
    if (sim) iniciarEfeitos(); // o navegador só libera o som dentro do toque
    else calarCelular();
    guardarSomCel(entrou.codigo, sim);
    vibrar(20);
  };
  useVozDaTv(vista, comSom);
  // a TV só manda os efeitos e a música para o celular que está com o som ligado
  useEffect(() => { somLigado = comSom; aplicarMusica(); acao('som', { ligado: comSom }); }, [comSom]);
  // o diretor pausou: a música e os efeitos também param no celular
  useEffect(() => { pausarSom(Boolean(vista?.pausado)); }, [vista?.pausado]);
  const mudarPc = (sim) => {
    setPc(sim);
    acao('pc', { pc: sim });
    try { localStorage.setItem(CHAVE_PC, sim ? '1' : '0'); } catch { /* sem armazenamento */ }
  };

  const entrar = (codigo, nome) => {
    setEntrou({ codigo, nome });
    const som = lerSomCel(codigo);
    setSomCel(som);
    if (som) iniciarEfeitos();
    guardarSomCel(codigo, som); // o endereço perde o &longe=1 logo abaixo: recarregar mantém a escolha
    let vistaEmDia = false; // depois de uma queda, os traços só valem em cima de uma vista nova
    sessionStorage.setItem(CHAVE_SALA, codigo);
    manterTelaAcesa();
    rede = conectar(codigo, {
      id: idDoAparelho(SUFIXO),
      nome: () => nome,
      aoVista: (v) => { vistaEmDia = true; setVista(v); },
      aoEspelho: (e) => { acertarRelogio(e.agora); setEspelho(e); },
      aoVistas: guardarVistas,
      aoSom: (nome) => {
        const a = agora.current;
        const t = performance.now();
        if (!a.comSom || t - (ultimoSom.current[nome] ?? -999) < 70) return;
        ultimoSom.current[nome] = t;
        iniciarEfeitos();
        tocarEfeito(nome);
      },
      aoMusica: (nome) => { musicaDaTv = nome; aplicarMusica(); },
      // Rabisco: cada traço novo chega sozinho (o desenho inteiro vem na vista)
      aoDesenho: (m) => {
        if (!vistaEmDia) return;
        setVista((v) => (v?.pergunta?.tracos
          ? { ...v, pergunta: { ...v.pergunta, tracos: aplicarAcao(v.pergunta.tracos, m.acao), geracao: m.geracao } } : v));
      },
      // emotes e frases dos outros: aparecem subindo na tela
      aoReacao: (m) => {
        if (agora.current.pc) return;
        const k = (seqReacao += 1);
        const r = { k, emoji: m.emoji, frase: Number.isInteger(m.frase) ? FRASES[m.frase] : null, personagem: m.personagem,
          nome: m.de === idDoAparelho(SUFIXO) ? 'Você' : m.nome, x: 6 + ((k * 37) % 62) };
        if (!r.emoji && !r.frase) return;
        setReacoes((l) => [...l.slice(-5), r]);
        setTimeout(() => setReacoes((l) => l.filter((x) => x.k !== k)), 2800);
      },
      aoStatus: (s, detalhe) => {
        setStatus({ s, detalhe });
        // fora da partida a TV não manda mais nada: a tela, a voz e a música param aqui
        if (s === 'tirado') { setVista(null); calarCelular(); musicaDaTv = null; aplicarMusica(); }
        if (s !== 'conectado') return;
        vistaEmDia = false;
        acao('pc', { pc: lerPc() });
        acao('som', { ligado: agora.current.comSom });
        // TV aberta desde antes desta versão: só manda o jogo inteiro a quem avisa que está longe
        acao('longe', { longe: true });
        const vistas = lerVistas();
        if (vistas.length) acao('vistas', { ids: vistas });
      },
    });
    history.replaceState(null, '', `?s=${codigo}${SUFIXO ? `&j=${SUFIXO}` : ''}`);
  };

  if (!entrou) return html`<${Entrada} codigoInicial=${codigoInicial} aoEntrar=${entrar} />`;
  if (status?.s === 'tirado') return html`<${ForaDaPartida} aoVoltar=${() => { vibrar(); setStatus({ s: 'conectando' }); rede.voltar(); }} />`;
  const faixa = status && status.s !== 'conectado'
    ? html`<div class=${`faixa-status ${status.s}`}>${status.detalhe || (vista && status.s === 'sem-sala' ? TV_SUMIU : MENSAGENS[status.s])}
        ${status.s === 'recusado' || status.s === 'sem-sala' ? html` <button class="botao fino" onClick=${() => { sessionStorage.removeItem(CHAVE_SALA); location.assign(location.pathname); }}>${vista ? 'Sair da sala' : 'Voltar'}</button>` : ''}</div>`
    : null;
  if (!vista) return html`${faixa}<div class="aviso-cel">Conectando na sala ${entrou.codigo}…</div>`;
  // no computador o painel é o mesmo do celular, sem repetir o que a tela da TV ao lado já mostra
  const v = { ...vista, longe: !pc, codigo: entrou.codigo, pc, mudarPc, somCel, mudarSomCel, reacoes };
  if (pc && vista.fase !== 'lobby' && vista.fase !== 'fora') {
    return html`${faixa}<div class="pc-grade" style=${coresQuadro(quadroDoCelular(v))}><${TelaEspelho} estado=${espelho} /><aside class="pc-lado"><${Jogo} v=${v} /></aside></div>`;
  }
  return html`${faixa}<div class=${pc ? 'pc-lobby' : ''}><${Jogo} v=${v} /></div>`;
}

export function iniciarCelular(raiz, codigo) {
  document.body.classList.add('modo-celular');
  raiz.innerHTML = ''; // tira o "Carregando…" (ou a tela inicial), que o Preact deixaria embaixo
  render(html`<${App} codigoInicial=${codigo} />`, raiz);
}
