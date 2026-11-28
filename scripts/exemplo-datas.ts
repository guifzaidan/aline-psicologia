import { fimDoMes, hoje as hojeSP, mesDe, somarMesesAoMes } from '../src/lib/calendario';

export const hoje = hojeSP();
/** Igual ao horizonte do app: o fim do mês que vem. */
export const horizonte = fimDoMes(somarMesesAoMes(mesDe(hoje), 1));
