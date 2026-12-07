// Validação do cadastro do paciente no aparelho, antes de enviar: devolve o erro
// de cada campo para a ficha destacar em vermelho. As mesmas regras valem no
// servidor (esquema em app/acoes.ts), que também devolve o campo com erro.
import { partes } from './calendario';
import type { Frequencia } from './dominio';
import { cpfValido, horaValida, lerDataBr, soDigitos } from './formato';

export type CampoPaciente =
  | 'nome'
  | 'nascimento'
  | 'cpf'
  | 'telefone'
  | 'sessaoDia'
  | 'sessaoInicio'
  | 'sessaoHora'
  | 'valor'
  | 'dia'
  | 'inicio'
  | 'foto';

export type ErrosPaciente = Partial<Record<CampoPaciente, string>>;

/** Nome do campo como aparece na ficha (para o resumo no topo). */
export const ROTULOS_CAMPOS: Record<CampoPaciente, string> = {
  nome: 'Nome',
  nascimento: 'Nascimento',
  cpf: 'CPF',
  telefone: 'WhatsApp',
  sessaoDia: 'Dia da sessão',
  sessaoInicio: 'Primeira sessão',
  sessaoHora: 'Horário',
  valor: 'Valor',
  dia: 'Dia do vencimento',
  inicio: 'Data de início',
  foto: 'Foto',
};

/** Ordem em que aparecem na ficha: o primeiro com erro recebe o foco. */
export const ORDEM_CAMPOS: CampoPaciente[] = [
  'foto',
  'nome',
  'nascimento',
  'cpf',
  'telefone',
  'sessaoDia',
  'sessaoInicio',
  'sessaoHora',
  'valor',
  'dia',
  'inicio',
];

export function validarPaciente(f: {
  nome: string;
  nascimento: string;
  cpf: string;
  telefone: string;
  valor: number | null;
  frequencia: Frequencia;
  dia: number | null;
  inicio: string;
  sessaoFrequencia: Frequencia;
  sessaoDia: number | null;
  sessaoInicio: string;
  sessaoHora: string;
}): ErrosPaciente {
  const erros: ErrosPaciente = {};
  if (f.nome.trim().length < 2) erros.nome = 'Informe o nome do paciente.';
  if (f.nascimento && !lerDataBr(f.nascimento)) erros.nascimento = 'Data inválida. Use DD/MM/AAAA.';
  if (soDigitos(f.cpf) && !cpfValido(f.cpf)) erros.cpf = 'CPF inválido. Confira os números.';
  const tel = soDigitos(f.telefone);
  if (tel && tel.length < 10) erros.telefone = 'Número incompleto. Inclua o DDD.';
  if (f.sessaoFrequencia === 'mensal' && f.sessaoDia == null) erros.sessaoDia = 'Escolha o dia da sessão.';
  if (f.sessaoFrequencia === 'semanal' && f.sessaoDia == null) erros.sessaoDia = 'Escolha o dia da semana da sessão.';
  if (!partes(f.sessaoInicio)) erros.sessaoInicio = 'Escolha a data.';
  if (f.sessaoHora && !horaValida(f.sessaoHora)) erros.sessaoHora = 'Horário inválido. Use HH:MM.';
  if (f.valor == null || !(f.valor > 0)) erros.valor = 'Informe o valor da cobrança.';
  if (f.frequencia === 'mensal' && f.dia == null) erros.dia = 'Escolha o dia do vencimento.';
  if (f.frequencia === 'semanal' && f.dia == null) erros.dia = 'Escolha o dia da semana.';
  if (!partes(f.inicio)) erros.inicio = 'Escolha a data.';
  return erros;
}

/** "Confira os campos em vermelho: Nome e Valor." */
export function resumoErros(erros: ErrosPaciente): string | null {
  const campos = ORDEM_CAMPOS.filter(c => erros[c]).map(c => ROTULOS_CAMPOS[c]);
  if (!campos.length) return null;
  if (campos.length === 1) return `Confira o campo em vermelho: ${campos[0]}.`;
  return `Confira os campos em vermelho: ${campos.slice(0, -1).join(', ')} e ${campos[campos.length - 1]}.`;
}
