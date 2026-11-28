import { CHAVE_TEMA } from './marca';

/**
 * Tema claro ou escuro, escolha do aparelho (localStorage). Sem escolha, segue
 * o sistema. Fica em <html data-tema>, aplicado por script antes da primeira
 * pintura (layout raiz), então a tela não pisca clara no escuro. As cores são
 * os mesmos tokens de `globals.css`, redefinidos em `html[data-tema="escuro"]`.
 */
export type Tema = 'claro' | 'escuro';

/** Cor da barra do navegador/sistema em cada tema (a mesma do `--fundo`). */
export const COR_BARRA: Record<Tema, string> = { claro: '#f2f2f2', escuro: '#141414' };

const EVENTO_TEMA = 'aline-tema';

/** Script do <head>: aplica o tema antes da pintura e segue o sistema enquanto não houver escolha. */
export const SCRIPT_TEMA = `(function(){var h=document.documentElement,t=null,q;try{t=localStorage.getItem('${CHAVE_TEMA}')}catch(e){}if(t!=='claro'&&t!=='escuro')t=null;function cor(v){document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.content=v==='escuro'?'${COR_BARRA.escuro}':'${COR_BARRA.claro}'})}try{q=matchMedia('(prefers-color-scheme: dark)')}catch(e){}var v=t||(q&&q.matches?'escuro':'claro');h.dataset.tema=v;if(t)document.addEventListener('DOMContentLoaded',function(){cor(v)});if(q&&q.addEventListener)q.addEventListener('change',function(e){var s=null;try{s=localStorage.getItem('${CHAVE_TEMA}')}catch(x){}if(s==='claro'||s==='escuro')return;h.dataset.tema=e.matches?'escuro':'claro';window.dispatchEvent(new Event('${EVENTO_TEMA}'))})})()`;

export function assinarTema(aviso: () => void) {
  window.addEventListener(EVENTO_TEMA, aviso);
  return () => window.removeEventListener(EVENTO_TEMA, aviso);
}

export const lerTema = (): Tema => (document.documentElement.dataset.tema === 'escuro' ? 'escuro' : 'claro');

/**
 * Troca o tema e guarda a escolha. Durante a troca, `trocando-tema` faz as cores
 * passarem suavemente (globals.css), em vez de piscarem de uma vez.
 */
export function definirTema(tema: Tema) {
  const html = document.documentElement;
  html.classList.add('trocando-tema');
  html.dataset.tema = tema;
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach(m => (m.content = COR_BARRA[tema]));
  try {
    localStorage.setItem(CHAVE_TEMA, tema);
  } catch {}
  window.dispatchEvent(new Event(EVENTO_TEMA));
  window.setTimeout(() => html.classList.remove('trocando-tema'), 450);
}
