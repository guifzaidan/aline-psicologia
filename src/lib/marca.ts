/** Marca do app (no estilo "Sheep." das referências). Troque aqui para mudar em todo o sistema. */
export const NOME_APP = 'Psique.';
export const NOME_COMPLETO = 'Psique';

/**
 * Símbolo da marca: cérebro em traço, visto de cima (viewBox 32, traço arredondado). Desenho
 * único para o logo da casca (`MarcaCerebro` em `icons.tsx`) e para os ícones do app (`lib/icone.tsx`).
 * Contorno dos dois hemisférios, a fissura do meio e duas dobras de cada lado, espelhadas.
 */
export const CEREBRO = [
  'M16 6.2C14.7 4.6 12.1 4.3 10.5 5.6C8.3 5.3 6.3 7 6.4 9.2C4.5 10.1 3.8 12.5 4.8 14.3C3.5 15.9 3.7 18.4 5.3 19.7C5.1 22 6.9 23.9 9.2 23.8C10.2 25.7 12.7 26.5 14.6 25.4C15.1 26 15.6 26.4 16 26.6C16.4 26.4 16.9 26 17.4 25.4C19.3 26.5 21.8 25.7 22.8 23.8C25.1 23.9 26.9 22 26.7 19.7C28.3 18.4 28.5 15.9 27.2 14.3C28.2 12.5 27.5 10.1 25.6 9.2C25.7 7 23.7 5.3 21.5 5.6C19.9 4.3 17.3 4.6 16 6.2Z',
  'M16 6.2V26.6',
  'M6.4 9.2C7.6 11 10.3 11.2 11.6 9.6M4.8 14.3C7 15.6 10.3 14.6 10.9 12.4M9.2 23.8C9.3 21.4 11.2 19.8 13.2 20.2M5.3 19.7C7.4 19.9 9 18.6 9.4 16.8',
  'M25.6 9.2C24.4 11 21.7 11.2 20.4 9.6M27.2 14.3C25 15.6 21.7 14.6 21.1 12.4M22.8 23.8C22.7 21.4 20.8 19.8 18.8 20.2M26.7 19.7C24.6 19.9 23 18.6 22.6 16.8',
];

/** localStorage: o menu lateral fica fixado aberto neste aparelho (preferência de tela, não dado).
 *  A chave guarda o nome antigo de propósito: trocar perderia a escolha já feita nos aparelhos. */
export const CHAVE_MENU = 'aline_menu';

/** localStorage: tema escolhido neste aparelho ('claro' | 'escuro'); sem escolha, segue o sistema. */
export const CHAVE_TEMA = 'aline_tema';
