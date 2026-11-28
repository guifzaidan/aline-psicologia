import 'server-only';
import { cacheLife } from 'next/cache';
import { hoje } from '@/lib/calendario';
import type { Cobranca, Configuracoes } from '@/lib/dominio';
import { banco } from './banco';
import { cobrarAgoraSemSessao, garantirCobrancas, horizontePadrao, lerConfigSemSessao } from './dados';
import { logado } from './sessao';

/**
 * Dados da casca (nome da profissional e o que cobrar agora: atrasadas + hoje).
 * `'use cache: private'` faz uma leitura só por pedido (o sino e a contagem leem em vários
 * lugares) e deixa o resultado ir junto no pré-carregamento dos links, como as telas.
 */
export async function resumoCasca(): Promise<{ hoje: string; config: Configuracoes; cobrarAgora: Cobranca[] } | null> {
  'use cache: private';
  cacheLife('minutes');
  if (!(await logado())) return null;
  const db = await banco();
  const hojeIso = hoje();
  await garantirCobrancas(db, horizontePadrao(hojeIso));
  const [config, cobrarAgora] = await Promise.all([lerConfigSemSessao(db), cobrarAgoraSemSessao(db, hojeIso)]);
  return { hoje: hojeIso, config, cobrarAgora };
}
