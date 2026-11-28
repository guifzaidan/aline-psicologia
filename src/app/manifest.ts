import type { MetadataRoute } from 'next';
import { NOME_COMPLETO } from '@/lib/marca';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: NOME_COMPLETO,
    short_name: NOME_COMPLETO,
    description: 'Pacientes, vencimentos e cobranças do consultório.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f2f2f2',
    theme_color: '#f2f2f2',
    lang: 'pt-BR',
    icons: [
      { src: '/icones/192', sizes: '192x192', type: 'image/png' },
      { src: '/icones/512', sizes: '512x512', type: 'image/png' },
      { src: '/icones/512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
