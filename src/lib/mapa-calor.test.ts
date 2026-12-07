import { describe, expect, it } from 'vitest';
import { montarMapaCalor, segundaDaSemana } from './mapa-calor';

describe('mapa de calor', () => {
  it('a semana começa na segunda', () => {
    expect(segundaDaSemana('2026-11-22')).toBe('2026-11-16'); // domingo
    expect(segundaDaSemana('2026-11-16')).toBe('2026-11-16');
  });

  it('monta 16 semanas até a atual, com níveis relativos ao dia mais cheio', () => {
    const contagens = new Map([
      ['2026-11-18', { n: 4, faltas: 1 }], // quarta
      ['2026-11-17', { n: 1, faltas: 0 }], // terça
      ['2026-11-25', { n: 3, faltas: 0 }], // depois de hoje: não conta
    ]);
    const m = montarMapaCalor(contagens, '2026-11-22');
    expect(m.semanas).toHaveLength(16);
    expect(m.semanas[0][0].iso).toBe('2026-08-03');
    const atual = m.semanas[15];
    expect(atual[2]).toMatchObject({ iso: '2026-11-18', n: 4, faltas: 1, nivel: 4, futuro: false });
    // 1 de 4 já fica no cinza médio: dia com atendimento não some no fundo.
    expect(atual[1].nivel).toBe(2);
    expect(m.total).toBe(5);
    expect(m.porDiaSemana).toEqual([0, 1, 4, 0, 0, 0, 0]);
  });

  it('sábado e domingo só aparecem se tiverem atendimento', () => {
    expect(montarMapaCalor(new Map(), '2026-11-22').linhas).toEqual([0, 1, 2, 3, 4]);
    expect(montarMapaCalor(new Map([['2026-11-21', { n: 1, faltas: 0 }]]), '2026-11-22').linhas).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('dias futuros da semana atual ficam marcados e sem contagem', () => {
    const m = montarMapaCalor(new Map(), '2026-11-18');
    const atual = m.semanas[15];
    expect(atual[2].futuro).toBe(false);
    expect(atual[3].futuro).toBe(true);
  });
});
