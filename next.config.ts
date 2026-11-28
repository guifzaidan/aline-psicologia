import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // As telas leem a sessão e o banco a cada pedido (atrás de <Suspense>).
    // A validação de navegação instantânea fica só para quem declarar `instant`.
    instantInsights: { validationLevel: 'manual-warning' },
  },
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ];
  },
  // Tailwind entra pelo PostCSS (postcss.config.mjs), no pipeline de CSS do próprio Next.
  // O loader `@tailwindcss/turbopack` deixava o `next dev` servindo o globals.css antigo
  // depois de editar (só reiniciando o servidor).
};

export default nextConfig;
