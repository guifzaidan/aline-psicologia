// Agenda de um paciente: de onde saem os vencimentos das cobranças e as datas das
// sessões (as duas agendas seguem a mesma regra).
// - Semanal: toda semana no dia da semana escolhido.
// - Quinzenal: a cada 14 dias a partir da data-âncora (`inicio`).
// - Mensal: todo mês no dia escolhido; em mês mais curto, no último dia
//   (dia 31 vence 28 ou 29/02 e volta a 31/03).
import { DIAS_SEMANA_LONGOS, diaDaSemana, diasEntre, isoDe, partes, somarDias, ultimoDia } from './calendario';
import type { Frequencia } from './dominio';

export interface Agenda {
  frequencia: Frequencia;
  dia: number | null;
  inicio: string;
}

function diaDoMes(ano: number, mes: number, dia: number): string {
  return isoDe(ano, mes, Math.min(dia, ultimoDia(ano, mes)));
}

/** Primeiro vencimento no dia `data` ou depois (nunca antes do início da agenda). */
export function proximoVencimento(agenda: Agenda, data: string): string {
  const desde = data < agenda.inicio ? agenda.inicio : data;
  switch (agenda.frequencia) {
    case 'semanal': {
      const alvo = agenda.dia ?? diaDaSemana(agenda.inicio);
      return somarDias(desde, (alvo - diaDaSemana(desde) + 7) % 7);
    }
    case 'quinzenal': {
      const resto = diasEntre(agenda.inicio, desde) % 14;
      return resto === 0 ? desde : somarDias(desde, 14 - resto);
    }
    case 'mensal': {
      const p = partes(desde)!;
      const dia = agenda.dia ?? partes(agenda.inicio)!.dia;
      const neste = diaDoMes(p.ano, p.mes, dia);
      return neste >= desde ? neste : diaDoMes(p.ano, p.mes + 1, dia);
    }
  }
}

/** Vencimento seguinte a um vencimento da agenda. */
function seguinte(agenda: Agenda, vencimento: string): string {
  switch (agenda.frequencia) {
    case 'semanal':
      return somarDias(vencimento, 7);
    case 'quinzenal':
      return somarDias(vencimento, 14);
    case 'mensal': {
      const p = partes(vencimento)!;
      const dia = agenda.dia ?? partes(agenda.inicio)!.dia;
      return diaDoMes(p.ano, p.mes + 1, dia);
    }
  }
}

/** Todos os vencimentos de `de` até `ate` (inclusive). */
export function vencimentosEntre(agenda: Agenda, de: string, ate: string): string[] {
  const lista: string[] = [];
  for (let v = proximoVencimento(agenda, de); v <= ate; v = seguinte(agenda, v)) {
    lista.push(v);
    if (lista.length > 1000) break;
  }
  return lista;
}

/** Os próximos `n` vencimentos a partir de `data`. */
export function proximosVencimentos(agenda: Agenda, data: string, n: number): string[] {
  const lista = [proximoVencimento(agenda, data)];
  while (lista.length < n) lista.push(seguinte(agenda, lista[lista.length - 1]));
  return lista;
}

/** "todo dia 10", "toda quarta-feira", "a cada 2 semanas". */
export function descreverAgenda(agenda: Agenda): string {
  switch (agenda.frequencia) {
    case 'semanal': {
      const d = agenda.dia ?? diaDaSemana(agenda.inicio);
      return `${d === 0 || d === 6 ? 'todo' : 'toda'} ${DIAS_SEMANA_LONGOS[d]}`;
    }
    case 'quinzenal':
      return 'a cada 2 semanas';
    case 'mensal':
      return `todo dia ${agenda.dia ?? partes(agenda.inicio)!.dia}`;
  }
}

/** "toda quarta-feira às 14:00", "a cada 2 semanas", "todo dia 10". */
export function descreverSessoes(agenda: Agenda, hora: string | null): string {
  return hora ? `${descreverAgenda(agenda)} às ${hora}` : descreverAgenda(agenda);
}
