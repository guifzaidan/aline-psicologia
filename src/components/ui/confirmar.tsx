'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertDialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Confirmação centralizada. Nunca window.confirm. Excluir é o único lugar com
 * vermelho; com `neutro`, o botão é preto (ação que não apaga nada).
 */
export function Confirmar({
  aberto,
  aoFechar,
  titulo,
  texto,
  rotuloConfirmar = 'Excluir',
  aoConfirmar,
  neutro,
}: {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  texto: ReactNode;
  rotuloConfirmar?: string;
  aoConfirmar: () => void;
  neutro?: boolean;
}) {
  const reduzido = useReducedMotion();
  return (
    <AlertDialog.Root open={aberto} onOpenChange={a => !a && aoFechar()}>
      <AnimatePresence>
        {aberto && (
          <AlertDialog.Portal forceMount>
            <AlertDialog.Overlay asChild forceMount>
              <motion.div
                className="veu fixed inset-0 z-[60]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduzido ? 0 : 0.16 }}
              />
            </AlertDialog.Overlay>
            <AlertDialog.Content asChild forceMount>
              <motion.div
                initial={reduzido ? false : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduzido ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
                className="fixed top-1/2 left-1/2 z-[60] w-[min(400px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[30px] bg-superficie p-6 shadow-painel"
              >
                <AlertDialog.Title className="text-[19px] font-semibold tracking-tight">{titulo}</AlertDialog.Title>
                <AlertDialog.Description className="mt-2 text-[15px] leading-relaxed text-tinta-2">{texto}</AlertDialog.Description>
                <div className="mt-6 flex gap-2">
                  <AlertDialog.Cancel className="foco min-h-12 flex-1 rounded-pilula border border-borda-forte text-[14px] font-semibold transition-colors hover:bg-sutil">
                    Cancelar
                  </AlertDialog.Cancel>
                  <AlertDialog.Action
                    onClick={aoConfirmar}
                    className={cn(
                      'foco min-h-12 flex-1 rounded-pilula text-[14px] font-semibold transition-[filter,transform] hover:-translate-y-px active:scale-[0.97]',
                      neutro ? 'bg-tinta text-sobre-tinta' : 'bg-risco text-white hover:brightness-110',
                    )}
                  >
                    {rotuloConfirmar}
                  </AlertDialog.Action>
                </div>
              </motion.div>
            </AlertDialog.Content>
          </AlertDialog.Portal>
        )}
      </AnimatePresence>
    </AlertDialog.Root>
  );
}
