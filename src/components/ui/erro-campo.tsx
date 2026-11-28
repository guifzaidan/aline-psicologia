import { IconAviso } from '@/components/icons';

/**
 * Linha com erro (campo obrigatório faltando ou inválido): fundo vermelho claro e
 * barra vermelha à esquerda, rótulo em vermelho e a mensagem embaixo, como nos
 * sistemas em geral. `data-erro` deixa a ficha achar o primeiro e levar o foco até ele.
 */
export const classeErro = 'bg-risco-fundo shadow-[inset_3px_0_0_var(--risco)]';

/** Mensagem do erro embaixo da linha, ligada ao campo por aria-describedby. */
export function MensagemErro({ id, erro }: { id: string; erro?: string | null }) {
  if (!erro) return null;
  return (
    <p id={id} className="entra flex items-center gap-1.5 px-4 pb-3 text-[12.5px] font-medium text-risco">
      <IconAviso size={14} strokeWidth={2} className="shrink-0" />
      {erro}
    </p>
  );
}
