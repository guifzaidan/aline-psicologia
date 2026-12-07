// Modelo do consultório: paciente com valor e duas agendas próprias, a de
// atendimento (as sessões, com a presença de cada uma) e a de cobrança (as
// cobranças, uma por vencimento).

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
  /**
   * Agenda de atendimento (as sessões), mesma regra da de cobrança: o dia é o da semana
   * (semanal) ou o do mês (mensal), e o início é a âncora da quinzenal. Paciente de antes
   * dessa agenda segue a de cobrança até ser editado.
   */
  sessaoFrequencia: Frequencia;
  sessaoDia: number | null;
  sessaoInicio: string;
  /** Horário da sessão (HH:MM), opcional: ordena o dia na agenda. */
  sessaoHora: string | null;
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

export type Presenca = 'compareceu' | 'faltou' | 'desmarcou';

export const PRESENCAS: { valor: Presenca; rotulo: string }[] = [
  { valor: 'compareceu', rotulo: 'Compareceu' },
  { valor: 'faltou', rotulo: 'Faltou' },
  { valor: 'desmarcou', rotulo: 'Desmarcou' },
];

/** Uma sessão da agenda de atendimento do paciente, com a presença marcada (ou não). */
export interface Sessao {
  id: string;
  pacienteId: string;
  pacienteNome: string;
  /** Versão da foto do paciente (ver `urlFoto`). */
  fotoVersao: number | null;
  data: string;
  /** Horário da agenda do paciente (HH:MM), se houver. */
  hora: string | null;
  frequencia: Frequencia;
  /** null: ainda não marcada. */
  presenca: Presenca | null;
}

/** Presença marcada; sem marcação, "a marcar" (já chegou o dia) ou "agendada" (ainda não). */
export type EstadoSessao = Presenca | 'marcar' | 'agendada';

export function estadoSessao(s: Pick<Sessao, 'presenca' | 'data'>, hojeIso: string): EstadoSessao {
  if (s.presenca) return s.presenca;
  return s.data <= hojeIso ? 'marcar' : 'agendada';
}

export interface Configuracoes {
  nome: string;
  chavePix: string | null;
  mensagem: string;
}

export const MENSAGEM_PADRAO =
  'Olá, {nome}! Tudo bem? Passando para lembrar do pagamento de {valor}, com vencimento em {vencimento}. {pix}Qualquer dúvida, é só me chamar. Obrigada!';

export const CONFIG_PADRAO: Configuracoes = { nome: 'Aline', chavePix: null, mensagem: MENSAGEM_PADRAO };
