// Formatação no padrão pt-BR e máscaras dos campos do cadastro.
import { MESES_CURTOS, partes } from './calendario';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brlInteiro = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

export const VAZIO = '-';

/** R$ 250,00 (ou R$ 250 com `curto` quando não há centavos). */
export function reais(v: number | null | undefined, curto = false): string {
  if (v == null || !Number.isFinite(v)) return VAZIO;
  if (curto && Number.isInteger(v)) return brlInteiro.format(v);
  return brl.format(v);
}

/** Lê número digitado em pt-BR ("1.234,5", "12,5", "300"). Vazio vira null. */
export function lerNumero(texto: string): number | null {
  const t = texto.trim();
  if (!t) return null;
  let normal: string;
  if (t.includes(',')) normal = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) normal = t.replace(/\./g, '');
  else normal = t;
  const n = Number(normal);
  return Number.isFinite(n) ? n : null;
}

const milhar = (inteiro: string) => inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/**
 * Máscara de moeda enquanto digita: separador de milhar automático e vírgula
 * para os centavos (até 2 casas). "12000" vira "12.000"; "12000,5" vira
 * "12.000,5". Ponto digitado é ignorado (em pt-BR ele é o milhar, que a máscara
 * já põe). Devolve o texto do campo e o valor (null se vazio).
 */
export function mascaraMoeda(digitado: string): { texto: string; valor: number | null } {
  const limpo = digitado.replace(/[^\d,]/g, '');
  const virgula = limpo.indexOf(',');
  const temVirgula = virgula >= 0;
  const inteiroBruto = (temVirgula ? limpo.slice(0, virgula) : limpo).replace(/,/g, '');
  const centavos = temVirgula ? limpo.slice(virgula + 1).replace(/,/g, '').slice(0, 2) : '';
  // Zeros à esquerda saem ("007" vira "7"), mas "0,50" continua com o zero.
  const inteiro = inteiroBruto.replace(/^0+(?=\d)/, '');
  if (!inteiro && !temVirgula) return { texto: '', valor: null };
  const texto = `${milhar(inteiro || '0')}${temVirgula ? `,${centavos}` : ''}`;
  return { texto, valor: Number(`${inteiro || '0'}.${centavos || '0'}`) };
}

/** Valor em moeda para o campo, sempre com os centavos: 12000 vira "12.000,00". */
export function moedaParaCampo(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return '';
  const [inteiro, centavos] = v.toFixed(2).split('.');
  return `${milhar(inteiro)},${centavos}`;
}

export function numeroParaCampo(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return '';
  return String(v).replace('.', ',');
}

/** 25/11/2026 */
export function dataCurta(iso: string | null | undefined): string {
  const p = iso ? partes(iso.slice(0, 10)) : null;
  if (!p) return VAZIO;
  return `${String(p.dia).padStart(2, '0')}/${String(p.mes + 1).padStart(2, '0')}/${p.ano}`;
}

/** 25 nov (com o ano só quando não é o ano de referência). */
export function dataPilula(iso: string, anoReferencia?: number): string {
  const p = partes(iso);
  if (!p) return VAZIO;
  const base = `${p.dia} ${MESES_CURTOS[p.mes]}`;
  return anoReferencia && p.ano !== anoReferencia ? `${base} ${p.ano}` : base;
}

/** Idade completa em anos numa data. */
export function idade(nascimento: string, hojeIso: string): number | null {
  const n = partes(nascimento);
  const h = partes(hojeIso);
  if (!n || !h) return null;
  let anos = h.ano - n.ano;
  if (h.mes < n.mes || (h.mes === n.mes && h.dia < n.dia)) anos--;
  return anos;
}

/** Iniciais para o avatar: "Marina Costa" -> "MC". */
export function iniciais(nome: string): string {
  const partesNome = nome.trim().split(/\s+/).filter(p => p.length > 2 || /^[A-ZÀ-Ú]/.test(p));
  if (!partesNome.length) return '?';
  const primeira = partesNome[0][0];
  const ultima = partesNome.length > 1 ? partesNome[partesNome.length - 1][0] : '';
  return (primeira + ultima).toUpperCase();
}

export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome;
}

export const soDigitos = (t: string) => t.replace(/\D/g, '');

/** 123.456.789-09 */
export function mascaraCpf(t: string): string {
  const d = soDigitos(t).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
}

/** Confere os dois dígitos verificadores do CPF. */
export function cpfValido(t: string): boolean {
  const d = soDigitos(t);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digito = (n: number) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10]);
}

/** (44) 99812-4410 ou (44) 3029-7781 */
export function mascaraTelefone(t: string): string {
  const d = soDigitos(t).slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** 87020-025 */
export function mascaraCep(t: string): string {
  const d = soDigitos(t).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

/** DD/MM/AAAA enquanto digita. */
export function mascaraData(t: string): string {
  const d = soDigitos(t).slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
}

/** HH:MM enquanto digita (horário da sessão). */
export function mascaraHora(t: string): string {
  const d = soDigitos(t).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
}

/** Horário completo e possível (00:00 a 23:59). */
export function horaValida(t: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
}

/** DD/MM/AAAA digitado vira AAAA-MM-DD; data incompleta ou impossível vira null. */
export function lerDataBr(t: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  return partes(iso) ? iso : null;
}

export function dataParaCampo(iso: string | null | undefined): string {
  return iso && partes(iso) ? dataCurta(iso) : '';
}
