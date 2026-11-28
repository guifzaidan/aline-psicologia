import 'server-only';
import { cache } from 'react';
import { hoje } from '@/lib/calendario';
import type { Cobranca, Configuracoes } from '@/lib/dominio';
import { banco } from './banco';
import { cobrarAgoraSemSessao, horizontePadrao, lerConfigSemSessao, sincronizarCobrancas } from './dados';
import { logado } from './sessao';

/**
 * Dados da casca (nome da profissional e o que cobrar agora: atrasadas + hoje).
 * `cache` faz uma leitura só por pedido, mesmo com o sino e a contagem em vários lugares.
 */
export const resumoCasca = cache(async (): Promise<{ hoje: string; config: Configuracoes; cobrarAgora: Cobranca[] } | null> => {
  if (!(await logado())) return null;
  const db = await banco();
  const hojeIso = hoje();
  await sincronizarCobrancas(db, horizontePadrao(hojeIso));
  const [config, cobrarAgora] = await Promise.all([lerConfigSemSessao(db), cobrarAgoraSemSessao(db, hojeIso)]);
  return { hoje: hojeIso, config, cobrarAgora };
});
