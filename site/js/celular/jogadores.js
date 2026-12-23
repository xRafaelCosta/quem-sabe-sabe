// Quem está na sala, para quem dirige: mostra quem caiu e tira alguém da partida.
import { html, useState, useEffect } from '../../vendor/preact-htm.js';
import { Avatar } from '../comum/visual.js';
import { Folha, Fechar } from './menu.js';

const SITUACAO = {
  dentro: 'Na partida',
  caiu: 'Caiu. Sai sozinho em alguns segundos',
  saiu: 'Caiu e saiu. Se voltar, continua com os pontos',
  tirado: 'Você tirou. Pode voltar pelo celular',
};

/** `sala` vem da TV; `tirar(nome)` pede para ela tirar. O botão pede um segundo toque. */
export function FolhaJogadores({ sala, tirar, aoFechar }) {
  const [certeza, setCerteza] = useState(null); // nome esperando o segundo toque
  useEffect(() => {
    if (!certeza) return undefined;
    const t = setTimeout(() => setCerteza(null), 3000);
    return () => clearTimeout(t);
  }, [certeza]);
  const dentro = sala.filter((j) => j.estado === 'dentro' || j.estado === 'caiu');
  const fora = sala.filter((j) => j.estado === 'saiu' || j.estado === 'tirado');
  const tocar = (nome) => {
    if (certeza !== nome) { setCerteza(nome); return; }
    setCerteza(null);
    tirar(nome);
  };
  const linha = (j) => html`<li class=${j.estado} key=${j.nome}>
    ${j.personagem ? html`<${Avatar} id=${j.personagem} tamanho="42px" />` : html`<span class="na-sala-vazio">?</span>`}
    <span class="sala-nome"><b>${j.nome}</b><small>${j.eu ? 'Você, quem dirige 👑' : certeza === j.nome ? 'Toque de novo' : SITUACAO[j.estado]}</small></span>
    ${!j.eu && (j.estado === 'dentro' || j.estado === 'caiu') ? html`<button type="button" class=${`sala-tirar ${certeza === j.nome ? 'perigo' : ''}`}
      aria-label=${certeza === j.nome ? `Toque de novo para tirar ${j.nome}` : `Tirar ${j.nome} da partida`} onClick=${() => tocar(j.nome)}>${certeza === j.nome ? 'Tirar?' : 'Tirar'}</button>` : ''}
  </li>`;
  return html`<${Folha} rotulo="Jogadores" classe="folha-sala" aoFechar=${aoFechar}>
    <header><h2>Jogadores <em>${dentro.length}</em></h2><${Fechar} aoFechar=${aoFechar} /></header>
    <div class="folha-miolo">
      <ul class="sala-lista">${dentro.map(linha)}</ul>
      ${fora.length ? html`<h3>Fora da partida</h3><ul class="sala-lista">${fora.map(linha)}</ul>` : ''}
      <p class="sala-dica">Quem cai sai da partida sozinho depois de 30 segundos.</p>
    </div>
  </${Folha}>`;
}
