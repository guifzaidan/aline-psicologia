'use client';

import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { reais } from '@/lib/formato';

const FORMATOS = {
  /** R$ 2.990 (sem centavos quando inteiro). */
  reais: (n: number) => reais(Math.round(n * 100) / 100, true),
  inteiro: (n: number) => String(Math.round(n)),
} as const;

/**
 * Número que corre até o valor (do sheep-mapeamento). Nasce do zero na primeira
 * aparição e, quando o valor muda (pagamento registrado), corre do antigo ao
 * novo. Com movimento reduzido, troca direto. O formato vem por nome porque o
 * componente é usado direto de Server Components.
 */
export function NumeroAnimado({
  valor,
  formato = 'inteiro',
  duracao = 0.9,
}: {
  valor: number;
  formato?: keyof typeof FORMATOS;
  duracao?: number;
}) {
  const reduzido = useReducedMotion();
  const [mostrado, setMostrado] = useState(0);
  const atual = useRef(0);
  const formatar = FORMATOS[formato];

  // O Next guarda a página ao sair dela (Activity: esconde, não desmonta) e só
  // mostra de volta. Quando ela é escondida, os efeitos são desfeitos: aí o número
  // volta a zero, para correr de novo toda vez que a página aparece.
  useEffect(
    () => () => {
      atual.current = 0;
      setMostrado(0);
    },
    [],
  );

  useEffect(() => {
    if (reduzido) {
      atual.current = valor;
      return;
    }
    const controle = animate(atual.current, valor, {
      duration: duracao,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: v => {
        atual.current = v;
        setMostrado(v);
      },
    });
    return () => controle.stop();
  }, [valor, reduzido, duracao]);

  // Valores fracionados no meio da corrida: centavos só no fim, se houver.
  const texto = reduzido ? formatar(valor) : formato === 'reais' && mostrado !== valor ? FORMATOS.reais(Math.round(mostrado)) : formatar(mostrado);
  return (
    <span aria-label={formatar(valor)}>
      <span aria-hidden="true">{texto}</span>
    </span>
  );
}
