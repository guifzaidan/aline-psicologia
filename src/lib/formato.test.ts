import { describe, expect, it } from 'vitest';
import { cpfValido, horaValida, idade, iniciais, lerDataBr, lerNumero, mascaraCep, mascaraCpf, mascaraHora, mascaraMoeda, mascaraTelefone, moedaParaCampo, reais } from './formato';
import { linkWhatsapp, montarMensagem } from './mensagem';
import { situacao } from './dominio';

describe('CPF', () => {
  it('mascara enquanto digita', () => {
    expect(mascaraCpf('529')).toBe('529');
    expect(mascaraCpf('5299822')).toBe('529.982.2');
    expect(mascaraCpf('52998224725')).toBe('529.982.247-25');
  });

  it('confere os dígitos verificadores', () => {
    expect(cpfValido('529.982.247-25')).toBe(true);
    expect(cpfValido('529.982.247-24')).toBe(false);
    expect(cpfValido('111.111.111-11')).toBe(false);
    expect(cpfValido('123')).toBe(false);
  });
});

describe('máscaras', () => {
  it('telefone fixo e celular', () => {
    expect(mascaraTelefone('4430297781')).toBe('(44) 3029-7781');
    expect(mascaraTelefone('44998124410')).toBe('(44) 99812-4410');
  });

  it('CEP', () => {
    expect(mascaraCep('87020025')).toBe('87020-025');
  });

  it('data digitada', () => {
    expect(lerDataBr('14/03/1991')).toBe('1991-03-14');
    expect(lerDataBr('31/02/1991')).toBeNull();
  });
});

describe('máscara de moeda', () => {
  it('põe o separador de milhar enquanto digita', () => {
    expect(mascaraMoeda('12000')).toEqual({ texto: '12.000', valor: 12000 });
    expect(mascaraMoeda('1234567')).toEqual({ texto: '1.234.567', valor: 1234567 });
    expect(mascaraMoeda('250')).toEqual({ texto: '250', valor: 250 });
  });

  it('aceita vírgula e até dois centavos', () => {
    expect(mascaraMoeda('12000,')).toEqual({ texto: '12.000,', valor: 12000 });
    expect(mascaraMoeda('12000,5')).toEqual({ texto: '12.000,5', valor: 12000.5 });
    expect(mascaraMoeda('12.000,509')).toEqual({ texto: '12.000,50', valor: 12000.5 });
    expect(mascaraMoeda(',5')).toEqual({ texto: '0,5', valor: 0.5 });
  });

  it('reformata quando o campo já tinha pontos (edição no meio)', () => {
    expect(mascaraMoeda('1.2500')).toEqual({ texto: '12.500', valor: 12500 });
    expect(mascaraMoeda('007')).toEqual({ texto: '7', valor: 7 });
    expect(mascaraMoeda('abc')).toEqual({ texto: '', valor: null });
  });

  it('ao sair do campo, mostra sempre os centavos', () => {
    expect(moedaParaCampo(12000)).toBe('12.000,00');
    expect(moedaParaCampo(250.5)).toBe('250,50');
    expect(moedaParaCampo(null)).toBe('');
  });
});

describe('números e nomes', () => {
  it('lê valor em pt-BR', () => {
    expect(lerNumero('1.250,50')).toBe(1250.5);
    expect(lerNumero('250')).toBe(250);
    expect(lerNumero('')).toBeNull();
  });

  it('formata reais', () => {
    expect(reais(250)).toBe('R$ 250,00');
    expect(reais(250, true)).toBe('R$ 250');
  });

  it('iniciais ignoram preposições', () => {
    expect(iniciais('Marina da Costa')).toBe('MC');
    expect(iniciais('Beatriz')).toBe('B');
  });

  it('idade só completa no aniversário', () => {
    expect(idade('1991-11-23', '2026-11-22')).toBe(34);
    expect(idade('1991-11-22', '2026-11-22')).toBe(35);
  });
});

describe('situação da cobrança', () => {
  const base = { pagoEm: null, dispensada: false };
  it('separa atrasada, hoje e aberta', () => {
    expect(situacao({ ...base, vencimento: '2026-11-20' }, '2026-11-22')).toBe('atrasada');
    expect(situacao({ ...base, vencimento: '2026-11-22' }, '2026-11-22')).toBe('hoje');
    expect(situacao({ ...base, vencimento: '2026-11-25' }, '2026-11-22')).toBe('aberta');
    expect(situacao({ pagoEm: '2026-11-19', dispensada: false, vencimento: '2026-11-20' }, '2026-11-22')).toBe('paga');
  });
});

describe('mensagem de cobrança', () => {
  it('preenche o modelo e o link do WhatsApp', () => {
    const texto = montarMensagem(
      'Oi, {nome}! {valor} vence em {vencimento}. {pix}Obrigada!',
      { nome: 'Marina Costa', valor: 250, vencimento: '2026-11-25' },
      { chavePix: 'aline@exemplo.com' },
    );
    expect(texto).toBe('Oi, Marina! R$ 250,00 vence em 25/11/2026. Chave Pix: aline@exemplo.com. Obrigada!');
    expect(linkWhatsapp('(44) 99812-4410', 'oi')).toBe('https://wa.me/5544998124410?text=oi');
    expect(linkWhatsapp(null, 'oi')).toBeNull();
  });

  it('sem chave Pix não sobra espaço duplo', () => {
    expect(montarMensagem('Oi {nome}. {pix}Obrigada', { nome: 'Ana', valor: 1, vencimento: '2026-01-01' }, { chavePix: null })).toBe(
      'Oi Ana. Obrigada',
    );
  });
});

describe('horário da sessão', () => {
  it('mascara HH:MM enquanto digita e só aceita horário possível', () => {
    expect(mascaraHora('9')).toBe('9');
    expect(mascaraHora('14')).toBe('14');
    expect(mascaraHora('143')).toBe('14:3');
    expect(mascaraHora('14:305')).toBe('14:30');
    expect(horaValida('14:30')).toBe(true);
    expect(horaValida('09:00')).toBe(true);
    expect(horaValida('24:00')).toBe(false);
    expect(horaValida('9:00')).toBe(false);
    expect(horaValida('14:3')).toBe(false);
  });
});
