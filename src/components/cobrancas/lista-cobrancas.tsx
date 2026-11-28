'use client';

import { AnimatePresence } from 'motion/react';
import { ItemVivo } from '@/components/ui/vivo';
import type { Cobranca, Configuracoes } from '@/lib/dominio';
import { LinhaCobranca } from './linha-cobranca';

/**
 * Lista de cobranças com entrada e saída animadas: a que foi paga (ou não vai
 * ser cobrada) sai encolhendo e as de baixo sobem, em vez de sumir de estalo.
 */
export function ListaCobrancas({ cobrancas, hoje, config }: { cobrancas: Cobranca[]; hoje: string; config: Configuracoes }) {
  return (
    <ul>
      <AnimatePresence initial={false}>
        {cobrancas.map(c => (
          <ItemVivo key={c.id} className="border-t border-borda first:border-t-0">
            <LinhaCobranca cobranca={c} hoje={hoje} config={config} />
          </ItemVivo>
        ))}
      </AnimatePresence>
    </ul>
  );
}
