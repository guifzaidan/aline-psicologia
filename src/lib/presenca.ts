// Presença nas sessões: o resumo de um período (semana da agenda, ficha, painel)
// e a taxa de comparecimento. A taxa conta só o que aconteceu ou devia ter
// acontecido: compareceu sobre compareceu + faltou. Desmarcar com antecedência
// não pesa contra, e sessão ainda não marcada fica de fora.
import { MESES_CURTOS, partes, somarDias } from './calendario';
import { estadoSessao, type Sessao } from './dominio';

export interface ResumoPresenca {
  sessoes: number;
  compareceu: number;
  faltou: number;
  desmarcou: number;
  /** Já chegou o dia e ninguém marcou. */
  aMarcar: number;
  /** Ainda não chegou o dia. */
  agendadas: number;
  /** 0 a 1; null sem nenhuma presença ou falta marcada. */
  taxa: number | null;
}

export function resumirPresenca(sessoes: Pick<Sessao, 'presenca' | 'data'>[], hojeIso: string): ResumoPresenca {
  const r = { sessoes: sessoes.length, compareceu: 0, faltou: 0, desmarcou: 0, aMarcar: 0, agendadas: 0 };
  for (const s of sessoes) {
    const e = estadoSessao(s, hojeIso);
    if (e === 'marcar') r.aMarcar++;
    else if (e === 'agendada') r.agendadas++;
    else r[e]++;
  }
  const contadas = r.compareceu + r.faltou;
  return { ...r, taxa: contadas ? r.compareceu / contadas : null };
}

/** Ordem do dia: pelo horário (sem horário por último) e depois pelo nome. */
export function ordenarSessoes<T extends Pick<Sessao, 'data' | 'hora' | 'pacienteNome'>>(sessoes: T[]): T[] {
  return [...sessoes].sort(
    (a, b) =>
      a.data.localeCompare(b.data) ||
      (a.hora ?? '99:99').localeCompare(b.hora ?? '99:99') ||
      a.pacienteNome.localeCompare(b.pacienteNome, 'pt-BR'),
  );
}

/** Os 7 dias da semana que começa em `segunda`, cada um com as suas sessões em ordem. */
export function diasDaSemana<T extends Pick<Sessao, 'data' | 'hora' | 'pacienteNome'>>(sessoes: T[], segunda: string): { iso: string; sessoes: T[] }[] {
  const ordenadas = ordenarSessoes(sessoes);
  return Array.from({ length: 7 }, (_, i) => {
    const iso = somarDias(segunda, i);
    return { iso, sessoes: ordenadas.filter(s => s.data === iso) };
  });
}

/** "7 a 13 dez", "29 dez a 4 jan" (com o ano quando não é o de `anoReferencia`). */
export function rotuloSemana(segunda: string, anoReferencia: number): string {
  const a = partes(segunda)!;
  const b = partes(somarDias(segunda, 6))!;
  const ano = b.ano !== anoReferencia ? ` ${b.ano}` : '';
  if (a.mes === b.mes) return `${a.dia} a ${b.dia} ${MESES_CURTOS[b.mes]}${ano}`;
  return `${a.dia} ${MESES_CURTOS[a.mes]} a ${b.dia} ${MESES_CURTOS[b.mes]}${ano}`;
}
