import type { Metadata, Viewport } from 'next';
import { Hanken_Grotesk } from 'next/font/google';
import { RegistrarSW } from '@/components/registrar-sw';
import { CHAVE_MENU, NOME_COMPLETO } from '@/lib/marca';
import { COR_BARRA, SCRIPT_TEMA } from '@/lib/tema';
import './globals.css';

const hanken = Hanken_Grotesk({ variable: '--font-hanken', subsets: ['latin'], weight: ['400', '500', '600', '700', '800'] });

export const metadata: Metadata = {
  // Sistema particular: fora dos buscadores.
  robots: { index: false, follow: false },
  title: { default: NOME_COMPLETO, template: `%s | ${NOME_COMPLETO}` },
  description: 'Pacientes, vencimentos e cobranças do consultório.',
  applicationName: NOME_COMPLETO,
  appleWebApp: { capable: true, title: NOME_COMPLETO, statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // Sem escolha no aparelho, segue o sistema; com escolha, o script do tema troca as duas.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: COR_BARRA.claro },
    { media: '(prefers-color-scheme: dark)', color: COR_BARRA.escuro },
  ],
};

const SCRIPT_MENU = `try{if(localStorage.getItem('${CHAVE_MENU}')==='fixado')document.documentElement.dataset.menu='fixado'}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={hanken.variable} suppressHydrationWarning>
      <head>
        {/* Menu lateral fixado (escolha do aparelho) antes da primeira pintura: não pisca retraído. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_MENU }} />
        {/* Tema claro/escuro antes da primeira pintura: não pisca claro no escuro. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-dvh antialiased">
        {children}
        <RegistrarSW />
      </body>
    </html>
  );
}
