import { describe, expect, it } from 'vitest';
import { descreverAgenda, proximosVencimentos, proximoVencimento, vencimentosEntre } from './agenda';

describe('agenda semanal', () => {
  const agenda = { frequencia: 'semanal' as const, dia: 3, inicio: '2026-11-01' }; // quarta

  it('vence na próxima quarta, ou no próprio dia se já for quarta', () => {
    expect(proximoVencimento(agenda, '2026-11-22')).toBe('2026-11-25');
    expect(proximoVencimento(agenda, '2026-11-25')).toBe('2026-11-25');
  });

  it('gera uma cobrança por semana no intervalo', () => {
    expect(vencimentosEntre(agenda, '2026-11-01', '2026-11-30')).toEqual(['2026-11-04', '2026-11-11', '2026-11-18', '2026-11-25']);
  });

  it('nunca vence antes do início', () => {
    expect(proximoVencimento({ ...agenda, inicio: '2026-12-01' }, '2026-11-01')).toBe('2026-12-02');
  });
});

describe('agenda quinzenal', () => {
  const agenda = { frequencia: 'quinzenal' as const, dia: null, inicio: '2026-11-06' };

  it('a âncora já é um vencimento e os outros vêm de 14 em 14 dias', () => {
    expect(vencimentosEntre(agenda, '2026-11-01', '2026-12-31')).toEqual(['2026-11-06', '2026-11-20', '2026-12-04', '2026-12-18']);
  });

  it('acha o próximo no meio do ciclo', () => {
    expect(proximoVencimento(agenda, '2026-11-21')).toBe('2026-12-04');
  });
});

describe('agenda mensal', () => {
  it('vence no dia escolhido; se já passou no mês, no mês seguinte', () => {
    const agenda = { frequencia: 'mensal' as const, dia: 10, inicio: '2026-11-01' };
    expect(proximoVencimento(agenda, '2026-11-05')).toBe('2026-11-10');
    expect(proximoVencimento(agenda, '2026-11-11')).toBe('2026-12-10');
  });

  it('dia 31 cai no último dia dos meses curtos e volta ao 31', () => {
    const agenda = { frequencia: 'mensal' as const, dia: 31, inicio: '2027-01-01' };
    expect(proximosVencimentos(agenda, '2027-01-01', 4)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  });

  it('em ano bissexto, fevereiro vai até 29', () => {
    const agenda = { frequencia: 'mensal' as const, dia: 30, inicio: '2028-02-01' };
    expect(proximoVencimento(agenda, '2028-02-01')).toBe('2028-02-29');
  });
});

describe('descrição da agenda', () => {
  it('fala como gente', () => {
    expect(descreverAgenda({ frequencia: 'mensal', dia: 5, inicio: '2026-11-01' })).toBe('todo dia 5');
    expect(descreverAgenda({ frequencia: 'semanal', dia: 1, inicio: '2026-11-01' })).toBe('toda segunda-feira');
    expect(descreverAgenda({ frequencia: 'semanal', dia: 6, inicio: '2026-11-01' })).toBe('todo sábado');
    expect(descreverAgenda({ frequencia: 'quinzenal', dia: null, inicio: '2026-11-01' })).toBe('a cada 2 semanas');
  });
});
