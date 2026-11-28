// Modelo do consultório: paciente com valor e agenda de cobrança próprios, e as
// cobranças geradas dessa agenda (uma por vencimento).

export type Frequencia = 'semanal' | 'quinzenal' | 'mensal';

export const FREQUENCIAS: { valor: Frequencia; rotulo: string }[] = [
  { valor: 'semanal', rotulo: 'Semanal' },
  { valor: 'quinzenal', rotulo: 'Quinzenal' },
  { valor: 'mensal', rotulo: 'Mensal' },
];

export type Sexo = 'F' | 'M';

export const SEXOS: { valor: Sexo; rotulo: string }[] = [
  { valor: 'F', rotulo: 'Feminino' },
  { valor: 'M', rotulo: 'Masculino' },
];

/**
 * Endereço da foto do paciente. A foto não viaja nas listas (pesaria em cada
 * linha): vai só a versão (data da última edição), e o navegador guarda a imagem
 * em cache até a versão mudar. Sem foto, null (o avatar mostra as iniciais).
 */
export function urlFoto(id: string, versao: number | null | undefined): string | null {
  return versao ? `/api/pacientes/${id}/foto?v=${versao}` : null;
}

export type FormaPagamento = 'pix' | 'dinheiro' | 'cartao' | 'transferencia';

export const FORMAS: { valor: FormaPagamento; rotulo: string }[] = [
  { valor: 'pix', rotulo: 'Pix' },
  { valor: 'dinheiro', rotulo: 'Dinheiro' },
  { valor: 'cartao', rotulo: 'Cartão' },
  { valor: 'transferencia', rotulo: 'TED' },
];

export interface Endereco {
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
}

export interface Paciente extends Endereco {
  id: string;
  nome: string;
  /** AAAA-MM-DD */
  nascimento: string | null;
  cpf: string | null;
  telefone: string | null;
  sexo: Sexo | null;
  /** Versão da foto (ver `urlFoto`); null sem foto. */
  fotoVersao: number | null;
  /** Valor de cada cobrança (por sessão, por semana ou por mês, conforme a frequência). */
  valor: number;
  frequencia: Frequencia;
  /** Mensal: dia do mês (1 a 31). Semanal: dia da semana (0 = domingo). Quinzenal: não usa. */
  dia: number | null;
  /** Primeiro vencimento possível (AAAA-MM-DD). Na quinzenal é a data-âncora da agenda. */
  inicio: string;
  observacoes: string | null;
  ativo: boolean;
  criadoEm: number;
}

export type Situacao = 'paga' | 'dispensada' | 'atrasada' | 'hoje' | 'aberta';

export interface Cobranca {
  id: string;
  pacienteId: string;
  pacienteNome: string;
  /** Versão da foto do paciente (ver `urlFoto`). */
  fotoVersao: number | null;
  telefone: string | null;
  frequencia: Frequencia;
  vencimento: string;
  valor: number;
  pagoEm: string | null;
  valorPago: number | null;
  forma: FormaPagamento | null;
  /** Sem sessão nesse período (falta combinada, férias): não é cobrada. */
  dispensada: boolean;
}

export function situacao(c: Pick<Cobranca, 'pagoEm' | 'dispensada' | 'vencimento'>, hojeIso: string): Situacao {
  if (c.pagoEm) return 'paga';
  if (c.dispensada) return 'dispensada';
  if (c.vencimento < hojeIso) return 'atrasada';
  if (c.vencimento === hojeIso) return 'hoje';
  return 'aberta';
}

export interface Configuracoes {
  nome: string;
  chavePix: string | null;
  mensagem: string;
}

export const MENSAGEM_PADRAO =
  'Olá, {nome}! Tudo bem? Passando para lembrar do pagamento de {valor}, com vencimento em {vencimento}. {pix}Qualquer dúvida, é só me chamar. Obrigada!';

export const CONFIG_PADRAO: Configuracoes = { nome: 'Aline', chavePix: null, mensagem: MENSAGEM_PADRAO };
