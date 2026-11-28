// Contas de data sempre em AAAA-MM-DD e sem fuso: a data é só dia, mês e ano
// (Date em UTC só para somar dias sem pular por horário de verão).

export const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];
export const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
/** Semana começa no domingo, como no calendário brasileiro de parede. */
export const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
export const DIAS_SEMANA_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const DIAS_SEMANA_LONGOS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

/** O consultório fica no Brasil: "hoje" é sempre o de São Paulo, também no servidor (que roda em UTC). */
export const FUSO = 'America/Sao_Paulo';

const p2 = (n: number) => String(n).padStart(2, '0');

/** Mês de 0 a 11. */
export function isoDe(ano: number, mes: number, dia: number): string {
  const d = new Date(Date.UTC(ano, mes, dia));
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
}

export function partes(iso: string): { ano: number; mes: number; dia: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  return isoDe(ano, mes, dia) === iso ? { ano, mes, dia } : null;
}

export function somarDias(iso: string, n: number): string {
  const p = partes(iso)!;
  return isoDe(p.ano, p.mes, p.dia + n);
}

/** Soma meses mantendo o dia quando dá (31/01 + 1 mês = 28 ou 29/02). */
export function somarMeses(iso: string, n: number): string {
  const p = partes(iso)!;
  const ultimo = ultimoDia(p.ano, p.mes + n);
  return isoDe(p.ano, p.mes + n, Math.min(p.dia, ultimo));
}

/** Último dia do mês (mês de 0 a 11; aceita mês fora da faixa, como o Date). */
export function ultimoDia(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
}

export function diaDaSemana(iso: string): number {
  const p = partes(iso)!;
  return new Date(Date.UTC(p.ano, p.mes, p.dia)).getUTCDay();
}

export function diasEntre(de: string, ate: string): number {
  const a = partes(de)!;
  const b = partes(ate)!;
  return Math.round((Date.UTC(b.ano, b.mes, b.dia) - Date.UTC(a.ano, a.mes, a.dia)) / 86_400_000);
}

/** "2026-11" do dia. */
export function mesDe(iso: string): string {
  return iso.slice(0, 7);
}

export function inicioDoMes(mes: string): string {
  return `${mes}-01`;
}

export function fimDoMes(mes: string): string {
  const [a, m] = mes.split('-').map(Number);
  return isoDe(a, m - 1, ultimoDia(a, m - 1));
}

export function somarMesesAoMes(mes: string, n: number): string {
  return mesDe(somarMeses(inicioDoMes(mes), n));
}

export function mesValido(mes: string | undefined | null): mes is string {
  return !!mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes);
}

export interface DiaGrade {
  iso: string;
  dia: number;
  doMes: boolean;
}

/** Seis semanas (42 dias) para a grade não mudar de altura entre meses. */
export function gradeDoMes(ano: number, mes: number): DiaGrade[] {
  const primeiro = isoDe(ano, mes, 1);
  const inicio = somarDias(primeiro, -diaDaSemana(primeiro));
  return Array.from({ length: 42 }, (_, i) => {
    const iso = somarDias(inicio, i);
    const p = partes(iso)!;
    return { iso, dia: p.dia, doMes: p.mes === mes };
  });
}

/** Hoje no fuso do consultório. */
export function hoje(agora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora);
}

/** Hora (0 a 23) no fuso do consultório, para a saudação. */
export function horaAgora(agora = new Date()): number {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: FUSO, hour: '2-digit', hourCycle: 'h23' }).format(agora));
}

/** "Hoje", "Amanhã", "Ontem" ou nada, para dar contexto ao lado da data. */
export function relativo(iso: string, hojeIso: string): string | null {
  if (iso === hojeIso) return 'Hoje';
  if (iso === somarDias(hojeIso, 1)) return 'Amanhã';
  if (iso === somarDias(hojeIso, -1)) return 'Ontem';
  return null;
}
