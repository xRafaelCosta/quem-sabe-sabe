// O relógio dos mini-games no celular: conta no próprio aparelho (a rede atrasa) e para junto com a
// pausa, como o da TV. Sem isso, a pausa comia o tempo de quem estava jogando.
let parado = 0; // quanto tempo o jogo já ficou pausado
let desde = null; // quando a pausa de agora começou (null: o jogo está andando)

/** O jogo pausou ou voltou. Chamar de novo com o mesmo valor não muda nada. */
export function pausarRelogio(pausado, agora = performance.now()) {
  if (pausado && desde == null) desde = agora;
  else if (!pausado && desde != null) { parado += agora - desde; desde = null; }
}

/** A hora do jogo em ms: não anda durante a pausa. */
export const horaDoJogo = (agora = performance.now()) => (desde ?? agora) - parado;

export const jogoParado = () => desde != null;
