'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { sair } from '@/app/acoes';
import { useAcoesApp } from '@/components/acoes-app';
import { IconNotificacao, IconSair } from '@/components/icons';
import { BotaoTema } from '@/components/tema';
import { Avatar } from '@/components/ui/avatar';
import { BotaoIcone, estiloBotao } from '@/components/ui/botao';
import { Painel } from '@/components/ui/painel';
import { cn } from '@/lib/cn';

/** Selo preto com a contagem (como o "5" dos chamados na referência). */
export function Contagem({ n, className }: { n: number; className?: string }) {
  if (!n) return null;
  return (
    <span
      // A chave muda com o número: a contagem dá um pulinho quando sobe ou desce.
      key={n}
      className={cn(
        'pop inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-pilula bg-tinta px-1.5 text-[11px] font-bold text-sobre-tinta tabular-nums',
        className,
      )}
    >
      {n > 99 ? '99+' : n}
    </span>
  );
}

/**
 * Sino: mostra quantas cobranças pedem atenção e abre a lista "Cobrar agora".
 * A lista vem pronta do servidor (`children`), então atualiza sozinha depois de
 * registrar um pagamento.
 */
export function BotaoSino({ n, claro = true, children }: { n: number; claro?: boolean; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <BotaoIcone
        rotulo={n ? `${n} ${n === 1 ? 'cobrança pede' : 'cobranças pedem'} atenção` : 'Nada para cobrar agora'}
        claro={claro}
        onClick={() => setAberto(true)}
      >
        <IconNotificacao size={19} />
        {n > 0 && (
          <span className="absolute -top-0.5 -right-0.5">
            <Contagem n={n} className="h-[18px] min-w-[18px] px-1 text-[10px] ring-2 ring-fundo" />
          </span>
        )}
      </BotaoIcone>
      <Painel aberto={aberto} aoFechar={() => setAberto(false)} titulo="Cobrar agora" descricao="Cobranças atrasadas e que vencem hoje">
        {children}
        <Link href="/cobrancas" prefetch onClick={() => setAberto(false)} className={cn(estiloBotao({ variante: 'fantasma' }), 'mt-4 w-full')}>
          Ver todas as cobranças do mês
        </Link>
      </Painel>
    </>
  );
}

const BOTAO_CONTA =
  'foco aperta grid size-9 shrink-0 place-items-center rounded-pilula text-tinta-2 transition-colors hover:bg-sutil hover:text-tinta disabled:opacity-60';

function EnviarSair() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-label="Sair" title="Sair" className={BOTAO_CONTA}>
      {pending ? <span className="spinner sm" /> : <IconSair size={18} />}
    </button>
  );
}

/**
 * Conta no pé do menu lateral. Aberto: pílula com avatar e nome (abre os Ajustes),
 * tema claro/escuro e sair. Retraído: só o avatar (menu-aberto: globals.css).
 * Largura fixa (menu aberto menos o respiro): retraído, o resto fica recortado.
 */
export function BotaoConta({ nome }: { nome: string }) {
  const { abrirAjustes } = useAcoesApp();
  return (
    <div className="flex w-[204px] shrink-0 items-center gap-0.5 rounded-pilula p-[3px] transition-[background-color,box-shadow] duration-200 menu-aberto:bg-superficie menu-aberto:shadow-card">
      <button
        type="button"
        onClick={abrirAjustes}
        aria-label={`${nome} - ajustes`}
        title="Ajustes"
        className="foco flex min-w-0 flex-1 items-center gap-2.5 rounded-pilula pr-2 text-left whitespace-nowrap transition-colors menu-aberto:hover:bg-sutil"
      >
        <Avatar nome={nome} tamanho={38} className="shrink-0 bg-superficie text-[13px] transition-colors duration-200 menu-aberto:bg-sutil" />
        <span className="flex min-w-0 flex-col leading-tight opacity-0 transition-opacity duration-200 menu-aberto:opacity-100">
          <span className="truncate text-[14px] font-semibold">{nome}</span>
          <span className="truncate text-[12px] text-tinta-nav">ajustes</span>
        </span>
      </button>
      <div className="pointer-events-none flex shrink-0 items-center opacity-0 transition-opacity duration-200 menu-aberto:pointer-events-auto menu-aberto:opacity-100">
        <BotaoTema className={BOTAO_CONTA} />
        <form action={sair}>
          <EnviarSair />
        </form>
      </div>
    </div>
  );
}
