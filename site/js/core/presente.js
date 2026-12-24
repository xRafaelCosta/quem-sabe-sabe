// Presente de Grego (rodada): a 1ª pessoa vê o que tem no presente e é obrigada a passar; a 2ª não vê
// e escolhe ficar ou passar; se passar, a 3ª é obrigada a ficar. O presente abre na mão de quem ficou.
// Módulo puro (sem DOM): a TV, o celular e os testes usam o mesmo código.

export const PRESENTE_MIN_JOGADORES = 3;
/** Segundos para escolher (multiplicados pelo tempo escolhido): 1ª demorou, o jogo sorteia; 2ª demorou, fica. */
export const TEMPO_PRESENTE = 15;
/** Metade das vezes é bomba. Cada presente é sorteado sozinho: contar os que já saíram não ajuda. */
export const CHANCE_BOMBA_PRESENTE = 0.5;

/** O celular da 2ª pessoa manda isto para ficar, ou o número de alguém para passar. */
export const FICAR = 'ficar';

export const FASES_PRESENTE = ['presenteEntregando', 'presenteDecidindo', 'presenteAbrindo'];
