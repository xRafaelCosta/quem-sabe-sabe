// Presente de Grego no celular: quem recebeu vê o que tem dentro e escolhe para quem vai; a 2ª pessoa
// fica ou passa; os outros acompanham a mesma cena da TV.
import { html, useEffect } from '../../vendor/preact-htm.js';
import { pontos } from '../comum/visual.js';
import { CenaPresente } from '../comum/presente.js';
import { marcaEquipe } from './equipes.js';

const conteudo = (m) => (m.bomba ? html`💣 uma <b>BOMBA</b>` : html`⭐ <b>${pontos(m.valor)} PONTOS</b>`);

/** `escolher(valor)`: o número da pessoa, ou "ficar". `grade(gente, aoEscolher)`: os rostos para tocar. */
export function PresenteCel({ v, escolher, grade, vibrar }) {
  const m = v.equipes ? { ...v.presente, caminho: v.presente.caminho.map((x) => ({ ...x, cena: x.eu ? null : marcaEquipe(v, x.nome) + x.nome })) } : v.presente;
  const r = m.resultado;
  const dono = m.caminho.at(-1);
  const [a, b] = m.caminho;
  const voltou = m.caminho.length === 3 && a.nome === dono.nome;
  // o celular vibra quando é a sua vez e quando o presente abre na sua mão
  useEffect(() => { if (m.escolho) vibrar(80); }, [m.n, m.escolho]);
  useEffect(() => { if (r && m.souDono) vibrar(m.bomba && !r.escudo ? 350 : [60, 50, 60]); }, [m.n, Boolean(r)]);
  const topo = html`<div class="rel-cel-topo"><b>🎁 Presente ${m.n} de ${m.total}</b><small>vale ${pontos(m.valor)}</small></div>`;

  if (m.escolho && m.alvos) {
    const gente = m.alvos.map((x) => ({ ...x, nota: x.fora ? 'sem conexão' : x.devolve ? 'devolver' : null }));
    if (v.fase === 'presenteEntregando') {
      return html`${topo}
        <div class="gr-segredo"><small>Só você sabe: no presente tem</small><p>${conteudo(m)}</p><small>Não mostre a tela para ninguém!</small></div>
        <p class="gr-pergunta">Para quem vai o presente?</p>${grade(gente, escolher)}`;
    }
    return html`${topo}
      <p class="gr-pergunta"><b>${a.nome}</b> te mandou este presente: ${pontos(m.valor)} pontos ou uma bomba?</p>
      <button class="alvo gr-ficar" onClick=${() => escolher('ficar')}>🎁 Ficar com o presente</button>
      <p class="gr-ou">ou passe (a pessoa é obrigada a ficar):</p>${grade(gente, escolher)}`;
  }

  const estado = v.fase !== 'presenteAbrindo' ? 'fechado' : m.revelado && r ? 'aberto' : 'abrindo';
  const cena = html`<${CenaPresente} caminho=${m.caminho} decisao=${m.decisao} estado=${estado} bomba=${Boolean(m.revelado && m.bomba)} valor=${m.valor}
    salvo=${Boolean(r?.escudo)} conta=${estado !== 'aberto' ? null : r.escudo ? '🛡️' : !m.bomba ? `+${pontos(m.valor)}` : r.pontos === 0 ? '0' : `−${pontos(r.pontos == null ? m.valor : -r.pontos)}`}
    decidindo=${v.fase === 'presenteDecidindo' && !m.decisao} />`;
  let titulo;
  let texto = null;
  if (v.fase === 'presenteEntregando') {
    titulo = !m.decisao ? html`<b>${a.nome}</b> está escolhendo para quem vai…` : m.souDono ? (m.automatico ? 'O presente vai para você!' : html`<b>${a.nome}</b> mandou o presente para você!`) : html`O presente vai para <b>${dono.nome}</b>!`;
    texto = !m.decisao ? (m.podeSerMeu === false ? `${a.nome} é da sua equipe: o presente vai para a rival.` : 'Pode ser você!') : m.automatico ? `${a.eu ? 'Você' : a.nome} demorou, e o Zé sorteou.` : null;
  } else if (v.fase === 'presenteDecidindo') {
    if (!m.decisao) titulo = html`<b>${b.nome}</b> vai ficar ou passar?`;
    else if (m.decisao === 'ficou') titulo = m.souDono ? 'Você ficou com o presente!' : html`<b>${b.nome}</b> ficou com o presente!`;
    else if (m.souDono) titulo = html`<b>${b.nome}</b> ${voltou ? 'devolveu' : 'passou'} para você!`;
    else titulo = html`<b>${b.eu ? 'Você' : b.nome}</b> ${voltou ? 'devolveu' : 'passou'} para <b>${dono.nome}</b>!`;
    texto = !m.decisao ? (m.souPrimeiro ? null : 'Se passar, quem receber é obrigado a ficar.') : m.decisao === 'passou' && m.souDono ? 'Agora você é obrigado a ficar.' : null;
  } else if (estado === 'abrindo') {
    titulo = m.souDono ? 'O presente vai abrir na sua mão…' : html`O presente vai abrir na mão de <b>${dono.nome}</b>…`;
  } else if (r.escudo) {
    titulo = 'Era uma bomba!';
    texto = m.souDono ? '🛡️ Seu escudo segurou: você não perdeu nada.' : `🛡️ O escudo de ${dono.nome} segurou.`;
  } else {
    titulo = m.bomba ? 'Era uma bomba!' : 'Eram pontos!';
    const time = v.equipes?.times.find((t) => t.membros.some((x) => x.nome === dono.nome)); // em equipes os pontos são dela
    const quem = time ? `${time.icone} ${time.nome}` : m.souDono ? 'Você' : dono.nome;
    texto = !m.bomba ? `${quem} ganhou ${pontos(m.valor)} pontos.` : r.pontos === 0 ? `${quem} não tinha pontos para perder.` : `${quem} perdeu ${pontos(r.pontos == null ? m.valor : -r.pontos)} pontos.`;
  }
  // quem viu o conteúdo tem um motivo para falar: convencer a 2ª pessoa
  const segredo = m.souPrimeiro && !m.revelado && !(m.souDono && v.fase === 'presenteEntregando')
    ? html`<div class="gr-segredo mini"><small>Só você sabe: tem</small><p>${conteudo(m)}</p>${v.fase === 'presenteDecidindo' && !m.decisao ? html`<small>${m.bomba ? `Convença ${b.nome} a ficar!` : `Convença ${b.nome} a ${v.equipes ? 'passar de volta' : 'devolver para você'}!`}</small>` : ''}</div>` : '';
  return html`${topo}<div class=${`gr-cel ${estado === 'aberto' ? (m.bomba && !r.escudo ? 'bum' : 'bom') : ''} ${m.souDono ? 'meu' : ''}`}>
    <p class="gr-titulo">${titulo}</p>${cena}${texto ? html`<p class="gr-texto">${texto}</p>` : ''}${segredo}</div>`;
}
