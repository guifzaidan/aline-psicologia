import type { ComponentType, ReactNode } from 'react';
import type { LucideProps } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * Estado vazio da casa: ilustração monocromática animada (anel tracejado que
 * gira devagar, disco cinza, ícone num círculo branco, pontinhos que flutuam),
 * título, texto e, se fizer sentido, uma ação. `compacto` para dentro de
 * cartões e seções; o normal para a página inteira.
 */
export function Vazio({
  Icone,
  titulo,
  texto,
  acao,
  compacto,
  className,
}: {
  Icone: ComponentType<LucideProps>;
  titulo: string;
  texto?: ReactNode;
  acao?: ReactNode;
  compacto?: boolean;
  className?: string;
}) {
  const tamanho = compacto ? 92 : 128;
  return (
    <div className={cn('entra flex flex-col items-center text-center', compacto ? 'px-4 py-6' : 'px-6 py-12', className)}>
      <div className="relative grid shrink-0 place-items-center" style={{ width: tamanho, height: tamanho }} aria-hidden="true">
        <span className="vazio-anel absolute inset-0 rounded-pilula border-[1.5px] border-dashed border-borda-forte" />
        <span className="absolute rounded-pilula bg-sutil" style={{ inset: compacto ? 12 : 16 }} />
        <span
          className="vazio-icone relative grid place-items-center rounded-pilula bg-superficie text-tinta shadow-card"
          style={{ width: compacto ? 44 : 60, height: compacto ? 44 : 60 }}
        >
          <Icone size={compacto ? 20 : 26} strokeWidth={1.7} />
        </span>
        <span className="vazio-ponto absolute top-[10%] right-[6%] size-2 rounded-pilula bg-tinta" />
        <span className="vazio-ponto b absolute bottom-[14%] left-[4%] size-1.5 rounded-pilula bg-calor-3" />
        <span className="vazio-ponto c absolute top-[22%] left-[10%] size-1 rounded-pilula bg-calor-2" />
      </div>
      <p className={cn('font-semibold tracking-tight', compacto ? 'mt-4 text-[15px]' : 'mt-6 text-[19px]')}>{titulo}</p>
      {texto && <p className={cn('max-w-sm leading-relaxed text-tinta-2', compacto ? 'mt-1 text-[13px]' : 'mt-2 text-[15px]')}>{texto}</p>}
      {acao && <div className={compacto ? 'mt-4' : 'mt-6'}>{acao}</div>}
    </div>
  );
}
