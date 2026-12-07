import { describe, expect, it } from 'vitest';
import { estadoSessao } from './dominio';
import { diasDaSemana, ordenarSessoes, resumirPresenca, rotuloSemana } from './presenca';

const s = (data: string, presenca: 'compareceu' | 'faltou' | 'desmarcou' | null = null, hora: string | null = null, pacienteNome = 'Ana') => ({
  data,
  presenca,
  hora,
  pacienteNome,
});

describe('presença nas sessões', () => {
  it('sem marcação: a marcar quando o dia chegou, agendada antes', () => {
    expect(estadoSessao(s('2026-12-07'), '2026-12-07')).toBe('marcar');
    expect(estadoSessao(s('2026-12-01'), '2026-12-07')).toBe('marcar');
    expect(estadoSessao(s('2026-12-08'), '2026-12-07')).toBe('agendada');
    expect(estadoSessao(s('2026-12-08', 'desmarcou'), '2026-12-07')).toBe('desmarcou');
  });

  it('a taxa é compareceu sobre compareceu + faltou (desmarcada e a marcar ficam de fora)', () => {
    const r = resumirPresenca(
      [
        s('2026-12-01', 'compareceu'),
        s('2026-12-02', 'compareceu'),
        s('2026-12-03', 'compareceu'),
        s('2026-12-04', 'faltou'),
        s('2026-12-05', 'desmarcou'),
        s('2026-12-06'),
        s('2026-12-09'),
      ],
      '2026-12-07',
    );
    expect(r).toEqual({ sessoes: 7, compareceu: 3, faltou: 1, desmarcou: 1, aMarcar: 1, agendadas: 1, taxa: 0.75 });
  });

  it('sem presença nem falta, não há taxa', () => {
    expect(resumirPresenca([s('2026-12-05', 'desmarcou'), s('2026-12-09')], '2026-12-07').taxa).toBeNull();
    expect(resumirPresenca([], '2026-12-07').taxa).toBeNull();
  });

  it('ordena o dia pelo horário, sem horário por último, e depois pelo nome', () => {
    const ordem = ordenarSessoes([s('2026-12-07', null, null, 'Bia'), s('2026-12-07', null, '14:00', 'Caio'), s('2026-12-07', null, '09:30', 'Davi'), s('2026-12-07', null, null, 'Ana')]);
    expect(ordem.map(x => x.pacienteNome)).toEqual(['Davi', 'Caio', 'Ana', 'Bia']);
  });

  it('monta os 7 dias da semana a partir da segunda', () => {
    const dias = diasDaSemana([s('2026-12-09', null, null, 'Ana'), s('2026-12-07', null, null, 'Bia')], '2026-12-07');
    expect(dias.map(d => d.iso)).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']);
    expect(dias[0].sessoes.map(x => x.pacienteNome)).toEqual(['Bia']);
    expect(dias[2].sessoes.map(x => x.pacienteNome)).toEqual(['Ana']);
    expect(dias[1].sessoes).toEqual([]);
  });

  it('nomeia a semana pelo primeiro e o último dia', () => {
    expect(rotuloSemana('2026-12-07', 2026)).toBe('7 a 13 dez');
    expect(rotuloSemana('2026-11-30', 2026)).toBe('30 nov a 6 dez');
    expect(rotuloSemana('2026-12-28', 2026)).toBe('28 dez a 3 jan 2027');
  });
});
