'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { ComponentProps } from 'react';

const curva = [0.2, 0.8, 0.2, 1] as const;

/**
 * Item de lista que nasce crescendo e sai encolhendo, empurrando o resto com
 * suavidade (do sheep-mapeamento). Use dentro de `AnimatePresence initial={false}`:
 * o que já estava na tela não anima, só o que entra e sai depois (ex.: a
 * cobrança que foi paga sai da lista "cobrar agora").
 */
export function ItemVivo({ children, ...resto }: ComponentProps<typeof motion.li>) {
  const reduzido = useReducedMotion();
  return (
    <motion.li
      initial={{ height: 0, opacity: 0, overflow: 'hidden' }}
      animate={{ height: 'auto', opacity: 1, transitionEnd: { overflow: 'visible' } }}
      exit={{ height: 0, opacity: 0, overflow: 'hidden' }}
      transition={reduzido ? { duration: 0 } : { height: { duration: 0.36, ease: curva }, opacity: { duration: 0.24, ease: 'easeOut' } }}
      {...resto}
    >
      {children}
    </motion.li>
  );
}
