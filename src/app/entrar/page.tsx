import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MarcaCerebro } from '@/components/icons';
import { NOME_APP } from '@/lib/marca';
import { FormEntrar } from './form-entrar';

export const metadata: Metadata = { title: 'Entrar' };

export default function PaginaEntrar({ searchParams }: PageProps<'/entrar'>) {
  const senhaDev = process.env.NODE_ENV !== 'production' && !process.env.SENHA_ACESSO;
  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <main className="entra w-full max-w-[400px] rounded-[44px] bg-fundo px-8 pt-10 pb-8 desktop:shadow-janela">
        <span className="marca flex items-center gap-2">
          <MarcaCerebro size={30} />
          {NOME_APP}
        </span>
        <h1 className="saudacao mt-12 !text-[36px]">Olá de novo</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-tinta-2">Entre para ver os vencimentos e as cobranças dos pacientes.</p>
        <Suspense fallback={<div className="mt-8 h-[124px]" />}>
          <FormEntrar searchParams={searchParams} />
        </Suspense>
        {senhaDev && <p className="mt-5 text-center text-[12.5px] text-tinta-2">Desenvolvimento: a senha é 1234 (defina SENHA_ACESSO).</p>}
      </main>
    </div>
  );
}
