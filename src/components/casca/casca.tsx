'use client';

import { MotionConfig, motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';
import { useAcoesApp } from '@/components/acoes-app';
import { BotaoNovoPaciente } from '@/components/botoes-app';
import { TransicaoConteudo, type DirecaoNavegacao } from '@/components/transicao';
import { IconAdicionar, IconAgenda, IconAjustes, IconAnterior, IconCobrancas, IconPacientes, IconPainel, IconSeta, MarcaCerebro } from '@/components/icons';
import { BotaoIcone, estiloBotao } from '@/components/ui/botao';
import { cn } from '@/lib/cn';
import { CHAVE_MENU, NOME_APP } from '@/lib/marca';

const ABAS = [
  { href: '/', rotulo: 'painel', Icone: IconPainel },
  { href: '/pacientes', rotulo: 'pacientes', Icone: IconPacientes },
  { href: '/agenda', rotulo: 'agenda', Icone: IconAgenda },
  { href: '/cobrancas', rotulo: 'cobranças', Icone: IconCobrancas },
] as const;

const ContextoCasca = createContext<{ sino: ReactNode }>({ sino: null });

/** O sino com a contagem, para o cabeçalho das páginas no desktop. */
export const useSino = () => useContext(ContextoCasca).sino;

function ativa(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}

/**
 * Direção da transição de página: as seções ficam em fila (painel, pacientes,
 * agenda, cobranças); ir para uma à direita avança, para uma à esquerda volta.
 */
function direcao(pathname: string, href: string): DirecaoNavegacao[] | undefined {
  const de = ABAS.findIndex(a => ativa(pathname, a.href));
  const para = ABAS.findIndex(a => a.href === href);
  if (de < 0 || para < 0 || de === para) return undefined;
  return [para > de ? 'nav-avanca' : 'nav-volta'];
}

const EVENTO_MENU = 'aline-menu';

function assinarMenu(aviso: () => void) {
  window.addEventListener(EVENTO_MENU, aviso);
  return () => window.removeEventListener(EVENTO_MENU, aviso);
}

/** Seta do menu lateral: fixa aberto (empurra o conteúdo) ou volta a abrir só com o mouse. */
function BotaoFixarMenu() {
  const fixado = useSyncExternalStore(
    assinarMenu,
    () => document.documentElement.dataset.menu === 'fixado',
    () => false,
  );
  const alternar = () => {
    const novo = !fixado;
    if (novo) document.documentElement.dataset.menu = 'fixado';
    else delete document.documentElement.dataset.menu;
    try {
      if (novo) localStorage.setItem(CHAVE_MENU, 'fixado');
      else localStorage.removeItem(CHAVE_MENU);
    } catch {}
    window.dispatchEvent(new Event(EVENTO_MENU));
  };
  return (
    <button
      type="button"
      onClick={alternar}
      aria-pressed={fixado}
      aria-label={fixado ? 'Soltar menu' : 'Fixar menu aberto'}
      title={fixado ? 'Soltar menu' : 'Fixar menu aberto'}
      className="foco pointer-events-none ml-auto grid size-9 shrink-0 place-items-center rounded-pilula text-tinta-2 opacity-0 transition-[opacity,background-color,color] duration-200 hover:bg-superficie hover:text-tinta menu-aberto:pointer-events-auto menu-aberto:opacity-100"
    >
      {/* Fixado: seta para a esquerda (recolher). Solto: para a direita (fixar aberto). */}
      {fixado ? <IconAnterior size={18} /> : <IconSeta size={18} />}
    </button>
  );
}

/**
 * As telas vêm prontas no pré-carregamento padrão (App Shell). Agenda e cobranças leem a URL
 * (`?semana=`, `?mes=`), que fica fora dele: o link pede o pré-carregamento próprio (`prefetch`)
 * para chegar com os dados.
 */
function prefetchDe(href: string): true | undefined {
  return href === '/cobrancas' || href === '/agenda' ? true : undefined;
}

/** Seção na barra de baixo do celular: só o ícone, com o pontinho embaixo da ativa (referência). */
function AbaIcone({
  href,
  rotulo,
  Icone,
  atual,
  selo,
  tipos,
}: (typeof ABAS)[number] & { atual: boolean; selo?: ReactNode; tipos?: DirecaoNavegacao[] }) {
  return (
    <Link
      href={href}
      prefetch={prefetchDe(href)}
      transitionTypes={tipos}
      aria-label={rotulo}
      aria-current={atual ? 'page' : undefined}
      className={cn(
        'foco flex h-full flex-col items-center justify-center gap-1 rounded-pilula pt-1.5 transition-colors',
        atual ? 'text-tinta' : 'text-tinta-nav hover:text-tinta',
      )}
    >
      <span className="relative">
        <Icone size={22} strokeWidth={atual ? 2.2 : 1.8} />
        {selo && <span className="absolute -top-2 -right-3 origin-bottom-left scale-[0.82]">{selo}</span>}
      </span>
      <span className="relative size-[5px]">
        {atual && (
          <motion.span
            layoutId="barra-ativa"
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="absolute inset-0 rounded-pilula bg-tinta"
          />
        )}
      </span>
    </Link>
  );
}

/**
 * Casca do app (uma árvore só; o layout muda por CSS).
 * - Desktop (>= 960px): janela arredondada sobre o cenário cinza, menu lateral
 *   com a marca, as seções e a conta embaixo (referência Dashboard/Tarefas).
 * - Celular e tablet: marca e ícones no topo; seções numa pílula branca
 *   flutuante embaixo, com o botão preto de novo paciente (referência suave).
 */
export function Casca({
  children,
  conta,
  contagem,
  sino,
}: {
  children: ReactNode;
  /** Bloco da conta (nome), vem do servidor. */
  conta: ReactNode;
  /** Selo com quantas cobranças pedem atenção, vem do servidor. */
  contagem: ReactNode;
  sino: ReactNode;
}) {
  const pathname = usePathname();
  const { abrirPaciente, abrirAjustes } = useAcoesApp();

  return (
    // Movimento reduzido no sistema: o motion também reduz (deslizes viram troca direta).
    <MotionConfig reducedMotion="user">
      <ContextoCasca.Provider value={{ sino }}>
        <div className="flex min-h-dvh flex-col desktop:fixed desktop:inset-5 desktop:min-h-0 desktop:flex-row desktop:overflow-hidden desktop:rounded-janela desktop:bg-fundo desktop:shadow-janela">
          {/* Menu lateral (desktop): retraído em ícones, abre com o mouse, fixa no alfinete (globals.css). */}
          <div className="menu-espaco hidden desktop:block">
            <aside aria-label="Menu" className="menu flex flex-col gap-9 px-4 pt-8 pb-6" style={{ viewTransitionName: 'menu-lateral' }}>
              <div className="relative flex h-11 items-center">
                <Link href="/" transitionTypes={direcao(pathname, '/')} aria-label={NOME_APP} className="foco marca relative flex h-11 min-w-11 items-center rounded-2xl">
                  {/* O cérebro fica parado no lugar do ícone; o nome aparece ao lado quando o menu abre. */}
                  <span className="absolute inset-y-0 left-0 grid w-11 place-items-center">
                    <MarcaCerebro size={30} />
                  </span>
                  <span className="pl-[50px] whitespace-nowrap opacity-0 transition-opacity duration-200 menu-aberto:opacity-100">{NOME_APP}</span>
                </Link>
                <BotaoFixarMenu />
              </div>
              <nav aria-label="Menu principal" className="flex flex-col gap-1">
                {ABAS.map(({ href, rotulo, Icone }) => {
                  const atual = ativa(pathname, href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      prefetch={prefetchDe(href)}
                      transitionTypes={direcao(pathname, href)}
                      aria-label={rotulo}
                      aria-current={atual ? 'page' : undefined}
                      className={cn(
                        'foco relative isolate flex h-11 items-center gap-3 rounded-pilula px-[13px] text-[15px] whitespace-nowrap transition-[background-color,color] duration-200',
                        atual ? 'font-bold text-tinta' : 'font-medium text-tinta-2 hover:bg-superficie/60 hover:text-tinta',
                      )}
                    >
                      {/* A pílula branca da seção ativa desliza de um item para o outro. */}
                      {atual && (
                        <motion.span
                          layoutId="menu-ativo"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-0 -z-10 rounded-pilula bg-superficie shadow-ativo"
                        />
                      )}
                      <Icone size={18} strokeWidth={atual ? 2.1 : 1.8} className="shrink-0" />
                      <span className="opacity-0 transition-opacity duration-200 menu-aberto:opacity-100">{rotulo}</span>
                      {href === '/cobrancas' && (
                        <>
                          {/* Retraído: contagem pequena no canto do ícone; aberto: no fim da linha. */}
                          <span className="absolute top-0.5 left-[22px] origin-bottom-left scale-[0.78] transition-opacity duration-200 menu-aberto:opacity-0">
                            {contagem}
                          </span>
                          <span className="ml-auto opacity-0 transition-opacity duration-200 menu-aberto:opacity-100">{contagem}</span>
                        </>
                      )}
                    </Link>
                  );
                })}
              </nav>
              <div className="mt-auto flex flex-col gap-3.5">
                <button
                  type="button"
                  onClick={() => abrirPaciente()}
                  aria-label="Novo paciente"
                  className={cn(estiloBotao({ variante: 'tracejado', tamanho: 'md' }), 'justify-start gap-3 !px-[12px]')}
                >
                  <IconAdicionar size={17} className="shrink-0" />
                  <span className="opacity-0 transition-opacity duration-200 menu-aberto:opacity-100">Novo paciente</span>
                </button>
                {conta}
              </div>
            </aside>
          </div>

          {/* Topo (celular e tablet) */}
          <header className="mx-auto flex w-full max-w-[760px] items-center gap-2 px-4 pt-[calc(14px+env(safe-area-inset-top))] tablet:px-6 desktop:hidden">
            <Link href="/" transitionTypes={direcao(pathname, '/')} className="foco marca flex items-center gap-2 rounded-2xl">
              <MarcaCerebro size={28} />
              {NOME_APP}
            </Link>
            {/* Ajustes sobe para cá: a barra de baixo ficou com as quatro seções e o "+". */}
            <div className="ml-auto flex items-center gap-2">
              {sino}
              <BotaoIcone rotulo="Ajustes" claro onClick={abrirAjustes}>
                <IconAjustes size={19} />
              </BotaoIcone>
            </div>
          </header>

          <TransicaoConteudo>
            {/* scrollbar-gutter: o espaço da barra de rolagem fica sempre reservado, então página curta
                (sem barra) e página longa têm a mesma largura e o cabeçalho não anda de lado. */}
            <main className="mx-auto w-full max-w-[760px] min-w-0 flex-1 px-4 pb-[calc(112px+env(safe-area-inset-bottom))] tablet:px-6 desktop:mx-0 desktop:max-w-none desktop:overflow-y-auto desktop:[scrollbar-gutter:stable] desktop:pt-8 desktop:pr-7 desktop:pb-8 desktop:pl-2">
              {children}
            </main>
          </TransicaoConteudo>

          {/* Barra de baixo (celular e tablet) */}
          <div
            className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] desktop:hidden"
            style={{ viewTransitionName: 'barra-baixo' }}
          >
            {/* Pílula com ícones: duas seções de cada lado (na ordem da fila) e o "+" preto no meio. */}
            <nav
              aria-label="Seções"
              className="mx-auto grid h-16 max-w-[420px] grid-cols-5 items-center rounded-pilula bg-superficie px-2 shadow-[0_6px_24px_rgba(0,0,0,0.08)]"
            >
              {ABAS.slice(0, 2).map(aba => (
                <AbaIcone key={aba.href} {...aba} atual={ativa(pathname, aba.href)} tipos={direcao(pathname, aba.href)} />
              ))}
              <button
                type="button"
                onClick={() => abrirPaciente()}
                aria-label="Novo paciente"
                className="foco aperta mx-auto grid size-[52px] place-items-center rounded-pilula bg-tinta text-sobre-tinta shadow-escuro"
              >
                <IconAdicionar size={24} />
              </button>
              <AbaIcone {...ABAS[2]} atual={ativa(pathname, ABAS[2].href)} tipos={direcao(pathname, ABAS[2].href)} />
              <AbaIcone {...ABAS[3]} atual={ativa(pathname, ABAS[3].href)} tipos={direcao(pathname, ABAS[3].href)} selo={contagem} />
            </nav>
          </div>
        </div>

      </ContextoCasca.Provider>
    </MotionConfig>
  );
}

/**
 * Cabeçalho das páginas: título grande e apoio à esquerda. No desktop, à direita,
 * as ferramentas da página (busca, mês) e depois, sempre no mesmo canto, o sino
 * e o "Novo paciente" (no celular o sino fica no topo e o "+" embaixo).
 * Os controles alinham pelo topo, na linha do título: com ou sem apoio, e com
 * ou sem ferramentas, sino e botão não saem do lugar ao trocar de página.
 */
export function CabecalhoPagina({ titulo, apoio, ferramentas }: { titulo: ReactNode; apoio?: ReactNode; ferramentas?: ReactNode }) {
  const sino = useSino();
  return (
    <header className="entra flex items-start gap-3.5 pt-6 pb-5 desktop:pt-0 desktop:pb-6">
      <div className="min-w-0 flex-1">
        {/* Linha do título com a altura dos controles (44px): o título fica na mesma altura em toda página. */}
        <div className="flex items-center desktop:min-h-[var(--toque)]">
          <h1 className="titulo-pagina">{titulo}</h1>
        </div>
        {apoio && <p className="mt-1.5 text-[14px] text-tinta-2">{apoio}</p>}
      </div>
      <div className="hidden shrink-0 items-center gap-3.5 desktop:flex">
        {ferramentas}
        {sino}
        <BotaoNovoPaciente />
      </div>
    </header>
  );
}
