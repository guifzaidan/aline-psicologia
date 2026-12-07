import { describe, expect, it } from 'vitest';
import { resumoErros, validarPaciente } from './validacao-paciente';

const valido = {
  nome: 'Ana Souza',
  nascimento: '',
  cpf: '',
  telefone: '',
  valor: 250,
  frequencia: 'semanal' as const,
  dia: 3,
  inicio: '2026-11-22',
  sessaoFrequencia: 'semanal' as const,
  sessaoDia: 3,
  sessaoInicio: '2026-11-22',
  sessaoHora: '',
};

describe('validação do paciente', () => {
  it('cadastro mínimo completo passa', () => {
    expect(validarPaciente(valido)).toEqual({});
  });

  it('aponta cada campo que falta', () => {
    const erros = validarPaciente({ ...valido, nome: ' ', valor: null, dia: null });
    expect(Object.keys(erros)).toEqual(['nome', 'valor', 'dia']);
    expect(erros.dia).toBe('Escolha o dia da semana.');
  });

  it('mensal pede o dia do vencimento; quinzenal não pede dia', () => {
    expect(validarPaciente({ ...valido, frequencia: 'mensal', dia: null }).dia).toBe('Escolha o dia do vencimento.');
    expect(validarPaciente({ ...valido, frequencia: 'quinzenal', dia: null }).dia).toBeUndefined();
  });

  it('a agenda de atendimento pede o dia da sessão e aceita horário vazio ou completo', () => {
    const erros = validarPaciente({ ...valido, sessaoDia: null, sessaoHora: '25:00' });
    expect(Object.keys(erros)).toEqual(['sessaoDia', 'sessaoHora']);
    expect(erros.sessaoDia).toBe('Escolha o dia da semana da sessão.');
    expect(validarPaciente({ ...valido, sessaoFrequencia: 'quinzenal', sessaoDia: null, sessaoHora: '14:30' })).toEqual({});
    expect(resumoErros({ valor: 'x', sessaoHora: 'y' })).toBe('Confira os campos em vermelho: Horário e Valor.');
  });

  it('campos opcionais só dão erro se preenchidos errado', () => {
    const erros = validarPaciente({ ...valido, nascimento: '31/02/1990', cpf: '111.111.111-11', telefone: '(44) 9981' });
    expect(Object.keys(erros)).toEqual(['nascimento', 'cpf', 'telefone']);
    expect(validarPaciente({ ...valido, cpf: '529.982.247-25', telefone: '(44) 99812-4410' })).toEqual({});
  });

  it('resume os campos na ordem da ficha', () => {
    expect(resumoErros({ valor: 'x', nome: 'y' })).toBe('Confira os campos em vermelho: Nome e Valor.');
    expect(resumoErros({ dia: 'x' })).toBe('Confira o campo em vermelho: Dia do vencimento.');
    expect(resumoErros({})).toBeNull();
  });
});
