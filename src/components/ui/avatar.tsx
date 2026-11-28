import { cn } from '@/lib/cn';
import { iniciais } from '@/lib/formato';

/**
 * Avatar redondo: a foto do paciente quando houver (`foto`: endereço de
 * `urlFoto` ou data URL de uma foto recém-escolhida); senão, as iniciais num
 * círculo cinza (a "sigla" das referências).
 */
export function Avatar({ nome, foto, tamanho = 40, className }: { nome: string; foto?: string | null; tamanho?: number; className?: string }) {
  if (foto)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- foto pequena de rota privada (com sessão): o otimizador do Next não ajuda aqui.
      <img
        src={foto}
        alt=""
        aria-hidden="true"
        width={tamanho}
        height={tamanho}
        loading="lazy"
        decoding="async"
        className={cn('shrink-0 rounded-pilula bg-sutil object-cover', className)}
        style={{ width: tamanho, height: tamanho }}
      />
    );
  const texto = iniciais(nome);
  return (
    <span
      aria-hidden="true"
      className={cn('inline-flex shrink-0 items-center justify-center rounded-pilula bg-sutil font-extrabold text-tinta', className)}
      style={{ width: tamanho, height: tamanho, fontSize: Math.round(tamanho * (texto.length > 1 ? 0.36 : 0.42)) }}
    >
      {texto}
    </span>
  );
}
