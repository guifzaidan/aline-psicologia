// Mensagem de cobrança pelo WhatsApp, montada do modelo dos Ajustes.
import type { Configuracoes } from './dominio';
import { dataCurta, primeiroNome, reais, soDigitos } from './formato';

export const VARIAVEIS_MENSAGEM = ['{nome}', '{valor}', '{vencimento}', '{pix}'];

export function montarMensagem(
  modelo: string,
  dados: { nome: string; valor: number; vencimento: string },
  config: Pick<Configuracoes, 'chavePix'>,
): string {
  const pix = config.chavePix ? `Chave Pix: ${config.chavePix}. ` : '';
  return modelo
    .replaceAll('{nome}', primeiroNome(dados.nome))
    .replaceAll('{valor}', reais(dados.valor))
    .replaceAll('{vencimento}', dataCurta(dados.vencimento))
    .replaceAll('{pix}', pix)
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/** Link do WhatsApp com a mensagem pronta. Telefone sem DDI ganha o 55 do Brasil. */
export function linkWhatsapp(telefone: string | null, mensagem: string): string | null {
  const d = telefone ? soDigitos(telefone) : '';
  if (d.length < 10) return null;
  const numero = d.length <= 11 ? `55${d}` : d;
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
}
