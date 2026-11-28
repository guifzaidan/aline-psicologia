// Transições entre páginas com a View Transitions API (React <ViewTransition>,
// guia "view-transitions" do Next 16). As animações ficam em globals.css.
// Sem suporte no navegador, tudo funciona normal, só sem animar.
import { Suspense, ViewTransition, type ReactNode } from 'react';

/** Tipos de navegação: para uma seção (ou mês) à direita avança, à esquerda volta. */
export type DirecaoNavegacao = 'nav-avanca' | 'nav-volta';

/**
 * Área de conteúdo que desliza na direção da navegação. Fica em volta do
 * `<main>` na casca (a área de rolagem, recortada pela janela): o conteúdo
 * desliza dentro dela, sem vazar por cima do menu nem pela borda da janela.
 * Mudança sem tipo (voltar do navegador, refresh depois de salvar) não anima.
 */
export function TransicaoConteudo({ children }: { children: ReactNode }) {
  return (
    <ViewTransition update={{ 'nav-avanca': 'nav-avanca', 'nav-volta': 'nav-volta', default: 'none' }} default="none">
      {children}
    </ViewTransition>
  );
}

/**
 * Suspense da página: enquanto os dados vêm, o esqueleto da própria tela
 * (components/esqueletos.tsx, com brilho); quando chegam, o esqueleto sai rápido
 * e o conteúdo sobe com um leve desfoque.
 */
export function CarregarPagina({ esqueleto, children }: { esqueleto: ReactNode; children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <ViewTransition exit="espera-sai" default="none">
          {esqueleto}
        </ViewTransition>
      }
    >
      <ViewTransition enter="conteudo-chega" default="none">
        {children}
      </ViewTransition>
    </Suspense>
  );
}
