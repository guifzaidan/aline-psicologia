import type { ReactNode } from 'react';
import { IconCheck } from '@/components/icons';
import { cn } from '@/lib/cn';
import type { EstadoSessao, Situacao } from '@/lib/dominio';

// Pílulas de estado como nas referências: neutro em cinza, atenção em
// contorno tracejado, urgente em preto. Sem cor: o contraste é a mensagem.
export type TomPilula = 'neutro' | 'contorno' | 'atencao' | 'urgente' | 'apagado';

const tons: Record<TomPilula, string> = {
  neutro: 'bg-trilho text-tinta-selo font-semibold',
  contorno: 'border border-borda-forte text-tinta font-medium',
  atencao: 'border-[1.5px] border-dashed border-tinta text-tinta font-semibold',
  urgente: 'bg-tinta text-sobre-tinta font-semibold',
  apagado: 'border border-dashed border-borda-forte text-tinta-2 font-medium',
};

export function Pilula({ tom = 'contorno', children, className }: { tom?: TomPilula; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-[26px] shrink-0 items-center gap-1.5 rounded-pilula px-[11px] text-[12px] whitespace-nowrap',
        tons[tom],
        className,
      )}
    >
      {children}
    </span>
  );
}

const SITUACOES: Record<Situacao, { tom: TomPilula; rotulo: string }> = {
  atrasada: { tom: 'urgente', rotulo: 'atrasada' },
  hoje: { tom: 'atencao', rotulo: 'vence hoje' },
  aberta: { tom: 'neutro', rotulo: 'a vencer' },
  paga: { tom: 'contorno', rotulo: 'paga' },
  dispensada: { tom: 'apagado', rotulo: 'sem cobrança' },
};

export function SeloSituacao({ situacao, className }: { situacao: Situacao; className?: string }) {
  const s = SITUACOES[situacao];
  return (
    <Pilula tom={s.tom} className={className}>
      {situacao === 'paga' && <IconCheck size={13} strokeWidth={2.4} />}
      {s.rotulo}
    </Pilula>
  );
}

// Presença na sessão, pelo mesmo contraste: falta em preto (pede atenção), "a marcar"
// tracejado (o dia chegou e falta marcar), agendada em cinza, desmarcada apagada.
const PRESENCAS_SELO: Record<EstadoSessao, { tom: TomPilula; rotulo: string }> = {
  compareceu: { tom: 'contorno', rotulo: 'compareceu' },
  faltou: { tom: 'urgente', rotulo: 'faltou' },
  desmarcou: { tom: 'apagado', rotulo: 'desmarcou' },
  marcar: { tom: 'atencao', rotulo: 'a marcar' },
  agendada: { tom: 'neutro', rotulo: 'agendada' },
};

export function SeloPresenca({ estado, className }: { estado: EstadoSessao; className?: string }) {
  const s = PRESENCAS_SELO[estado];
  return (
    <Pilula tom={s.tom} className={className}>
      {estado === 'compareceu' && <IconCheck size={13} strokeWidth={2.4} />}
      {s.rotulo}
    </Pilula>
  );
}
