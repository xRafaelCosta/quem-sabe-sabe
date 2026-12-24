// Presente de Grego na TV: o presente vai de mão em mão e abre com quem ficou. A TV nunca mostra o que
// tem dentro antes de `revelado`.
import { html } from '../../vendor/preact-htm.js';
import { pontos } from '../comum/visual.js';
import { CenaPresente } from '../comum/presente.js';
import { PONTOS } from '../core/pontuacao.js';
import { TIMES } from '../core/times.js';

export function TelaPresente({ partida, relogio }) {
  const P = partida.grego;
  if (!P?.caminho.length) return null;
  const secreto = partida.placarSecreto;
  const pessoa = (id) => {
    const j = partida.jogador(id);
    // em equipes o total é da equipe: no lugar dos pontos, a cor dela na frente do nome
    const lado = partida.ladoDe(id);
    return { nome: `${lado == null ? '' : `${TIMES[lado].icone} `}${j?.nome ?? ''}`, personagem: j?.personagem, pontos: secreto || partida.equipes ? null : j?.pontos ?? 0 };
  };
  const caminho = P.caminho.map(pessoa);
  const [a, b] = caminho;
  const dono = caminho.at(-1);
  const voltou = P.caminho.length === 3 && P.caminho[2] === P.caminho[0];
  const valor = PONTOS.presente * (partida.rodada?.dobro ? 2 : 1);
  const r = partida.resultado?.presente;
  const abrindo = partida.fase === 'presenteAbrindo';
  const aberto = abrindo && P.revelado && Boolean(r);
  let titulo;
  let dica;
  if (partida.fase === 'presenteEntregando') {
    titulo = P.decisao ? html`O presente vai para <b>${dono.nome}</b>!` : html`<b>${a.nome}</b>, para quem vai o presente?`;
    dica = P.automatico ? `${a.nome} demorou, e o Zé sorteou para quem vai.` : `Só ${a.nome} sabe o que tem dentro: ${pontos(valor)} pontos ou uma bomba.`;
  } else if (partida.fase === 'presenteDecidindo') {
    titulo = !P.decisao ? html`<b>${b.nome}</b>, vai ficar ou passar?`
      : P.decisao === 'ficou' ? html`<b>${b.nome}</b> ficou com o presente!`
        : voltou ? html`<b>${b.nome}</b> devolveu para <b>${dono.nome}</b>!` : html`<b>${b.nome}</b> passou para <b>${dono.nome}</b>!`;
    dica = !P.decisao ? 'Se passar, quem receber é obrigado a ficar.' : P.automatico ? 'O tempo acabou: fica com o presente.' : P.decisao === 'passou' ? 'Agora não tem mais escolha!' : 'Coragem!';
  } else if (!aberto) {
    titulo = html`O que será que tem dentro?`;
    dica = `O presente vai abrir na mão de ${dono.nome}.`;
  } else {
    titulo = r.escudo ? '🛡️ Era bomba, mas o escudo segurou!' : r.bomba ? 'Era uma bomba!' : 'Eram pontos!';
    dica = voltou && r.bomba ? 'A bomba voltou para quem mandou!' : `${a.nome} já sabia de tudo!`;
  }
  // placar secreto: o que saiu de verdade entregaria os pontos de quem ficou
  const conta = !aberto ? null : r.escudo ? '🛡️' : r.bomba ? (secreto ? `−${pontos(valor)}` : r.pontos ? `−${pontos(-r.pontos)}` : '0') : `+${pontos(valor)}`;
  return html`<div class=${`tela-grego ${aberto ? (r.bomba ? 'bum' : 'bom') : ''}`}>
    ${relogio}
    <h1 class="titulo">${titulo}</h1>
    <${CenaPresente} caminho=${caminho} decisao=${P.decisao} estado=${aberto ? 'aberto' : abrindo ? 'abrindo' : 'fechado'}
      bomba=${aberto && r.bomba} valor=${valor} conta=${conta} salvo=${aberto && r.escudo} decidindo=${partida.fase === 'presenteDecidindo' && !P.decisao} />
    <p class="roubo-dica">${dica}</p>
  </div>`;
}
