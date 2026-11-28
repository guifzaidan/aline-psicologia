import { describe, expect, it } from 'vitest';
import { montarPerfil } from './perfil';

describe('perfil dos pacientes', () => {
  const hoje = '2026-11-22';

  it('conta sexo, faixas e idade média', () => {
    const p = montarPerfil(
      [
        { sexo: 'F', nascimento: '1991-03-14' }, // 35
        { sexo: 'F', nascimento: '2010-05-01' }, // 16
        { sexo: 'M', nascimento: '1965-01-01' }, // 61
        { sexo: null, nascimento: null },
      ],
      hoje,
    );
    expect(p.total).toBe(4);
    expect(p.sexo).toEqual({ F: 2, M: 1, semInfo: 1 });
    expect(p.faixas.map(f => f.n)).toEqual([1, 0, 1, 0, 0, 1]);
    expect(p.semIdade).toBe(1);
    expect(p.idadeMedia).toBe(37);
  });

  it('limites das faixas: 29 fica em 18-29, 30 vai para 30-39', () => {
    const p = montarPerfil(
      [
        { sexo: 'F', nascimento: '1997-11-22' }, // 29 completos hoje
        { sexo: 'F', nascimento: '1996-11-22' }, // 30 completos hoje
      ],
      hoje,
    );
    expect(p.faixas[1].n).toBe(1);
    expect(p.faixas[2].n).toBe(1);
  });

  it('sem ninguém, idade média vazia', () => {
    expect(montarPerfil([], hoje).idadeMedia).toBeNull();
  });
});
