'use client';

import { useAcoesApp } from '@/components/acoes-app';
import { IconAdicionar } from '@/components/icons';
import { estiloBotao } from '@/components/ui/botao';
import { cn } from '@/lib/cn';
import type { ReactNode } from 'react';

/** Linha (ou qualquer área) que abre a ficha do paciente; o resto do conteúdo vem do servidor. */
export function BotaoFicha({ id, children, className, rotulo }: { id: string; children: ReactNode; className?: string; rotulo: string }) {
  const { abrirPaciente } = useAcoesApp();
  return (
    <button type="button" aria-label={rotulo} onClick={() => abrirPaciente(id)} className={cn('foco text-left', className)}>
      {children}
    </button>
  );
}

/** "Nova paciente" preto, para os cabeçalhos e estados vazios. */
export function BotaoNovoPaciente({ className, tamanho = 'md' }: { className?: string; tamanho?: 'sm' | 'md' | 'lg' }) {
  const { abrirPaciente } = useAcoesApp();
  return (
    <button type="button" onClick={() => abrirPaciente()} className={cn(estiloBotao({ variante: 'primario', tamanho }), className)}>
      <IconAdicionar size={16} strokeWidth={2.2} /> Novo paciente
    </button>
  );
}
