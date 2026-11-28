import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type Variante = 'primario' | 'secundario' | 'tracejado' | 'fantasma' | 'branco' | 'perigo';
type Tamanho = 'sm' | 'md' | 'lg';

// Botões em pílula: primário preto, secundário em contorno, tracejado para a
// ação de apoio (como o "Reportar um chamado" da referência), branco sobre a janela cinza.
const variantes: Record<Variante, string> = {
  primario: 'bg-tinta text-sobre-tinta hover:-translate-y-px hover:shadow-escuro active:translate-y-0',
  secundario: 'border border-borda-forte bg-superficie text-tinta hover:-translate-y-px hover:border-tinta-3 hover:shadow-ativo active:translate-y-0',
  tracejado: 'border-[1.5px] border-dashed border-tinta bg-transparent text-tinta hover:-translate-y-px hover:bg-superficie hover:shadow-ativo active:translate-y-0',
  fantasma: 'text-tinta hover:bg-superficie',
  branco: 'bg-superficie text-tinta hover:-translate-y-px hover:shadow-ativo active:translate-y-0',
  perigo: 'bg-risco text-white hover:-translate-y-px hover:brightness-110 active:translate-y-0',
};

const tamanhos: Record<Tamanho, string> = {
  sm: 'min-h-[34px] px-3.5 text-[13px] gap-1.5',
  md: 'min-h-[var(--toque)] px-[22px] text-[14px] gap-2',
  lg: 'min-h-[52px] px-6 text-[15px] gap-2',
};

/** Classes do botão da casa, para usar também em `<Link>` e `<a>`. */
export function estiloBotao({ variante = 'secundario', tamanho = 'md' }: { variante?: Variante; tamanho?: Tamanho } = {}) {
  return cn(
    'foco inline-flex select-none items-center justify-center rounded-pilula font-semibold whitespace-nowrap',
    'transition-[translate,scale,box-shadow,background-color,border-color,filter] duration-200 ease-mono active:scale-[0.97]',
    'disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40',
    tamanhos[tamanho],
    variantes[variante],
  );
}

export interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamanho?: Tamanho;
}

export const Botao = forwardRef<HTMLButtonElement, BotaoProps>(function Botao(
  { variante, tamanho, className, type = 'button', ...resto },
  ref,
) {
  return <button ref={ref} type={type} className={cn(estiloBotao({ variante, tamanho }), className)} {...resto} />;
});

/** Botão redondo só com ícone, branco sobre a janela (sino, ajustes). */
export const BotaoIcone = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { rotulo: string; claro?: boolean }>(
  function BotaoIcone({ rotulo, claro = true, className, type = 'button', ...resto }, ref) {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={rotulo}
        title={rotulo}
        className={cn(
          'foco relative grid size-[var(--toque)] shrink-0 place-items-center rounded-pilula text-tinta transition-[background-color,box-shadow,scale] duration-150 active:scale-90',
          claro ? 'bg-superficie hover:shadow-ativo' : 'hover:bg-superficie',
          className,
        )}
        {...resto}
      />
    );
  },
);
