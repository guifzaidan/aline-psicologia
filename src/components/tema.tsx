'use client';

import { useSyncExternalStore } from 'react';
import { IconLua, IconSol } from '@/components/icons';
import { assinarTema, definirTema, lerTema, type Tema } from '@/lib/tema';

/** Tema atual. No servidor (e na hidratação) é 'claro'; logo depois vem o do aparelho. */
export function useTema(): Tema {
  return useSyncExternalStore(assinarTema, lerTema, () => 'claro');
}

export { definirTema };

/** Botão redondo que alterna claro/escuro: lua no claro, sol no escuro (o ícone gira ao trocar). */
export function BotaoTema({ className }: { className?: string }) {
  const tema = useTema();
  const escuro = tema === 'escuro';
  const rotulo = escuro ? 'Usar tema claro' : 'Usar tema escuro';
  return (
    <button
      type="button"
      onClick={() => definirTema(escuro ? 'claro' : 'escuro')}
      aria-label={rotulo}
      title={rotulo}
      className={className}
    >
      <span key={tema} className="troca-icone grid place-items-center">
        {escuro ? <IconSol size={18} /> : <IconLua size={18} />}
      </span>
    </button>
  );
}
