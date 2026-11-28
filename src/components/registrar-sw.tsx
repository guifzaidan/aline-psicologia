'use client';

import { useEffect } from 'react';
import { registrarSW } from '@/lib/notificacoes';

/** Registra o service worker (instalar o app e receber notificações). Fora do modo de desenvolvimento. */
export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    registrarSW().catch(() => {});
  }, []);
  return null;
}
