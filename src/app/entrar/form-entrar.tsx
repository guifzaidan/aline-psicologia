'use client';

import { use, useActionState } from 'react';
import { entrar } from '@/app/acoes';
import { estiloBotao } from '@/components/ui/botao';
import { cn } from '@/lib/cn';

export function FormEntrar({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { voltar } = use(searchParams);
  const [estado, acao, enviando] = useActionState(entrar, { erro: null, tentativa: 0 });
  return (
    <form action={acao} className="mt-8 flex flex-col gap-3">
      <input type="hidden" name="voltar" value={typeof voltar === 'string' ? voltar : '/'} />
      <label className="sr-only" htmlFor="senha">
        Senha
      </label>
      <input
        id="senha"
        name="senha"
        type="password"
        required
        autoFocus
        autoComplete="current-password"
        placeholder="Senha"
        aria-invalid={!!estado.erro}
        aria-describedby={estado.erro ? 'erro-senha' : undefined}
        className={cn('campo h-[52px] !px-5', estado.erro && 'treme-campo !border-tinta')}
        key={estado.tentativa}
      />
      {estado.erro && (
        <p id="erro-senha" role="alert" className="entra px-2 text-[13.5px] font-medium">
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={enviando} className={cn(estiloBotao({ variante: 'primario', tamanho: 'lg' }), 'mt-1 w-full')}>
        {enviando ? <span className="spinner sm claro" /> : 'Entrar'}
      </button>
    </form>
  );
}
