import { Suspense } from 'react';
import { ProvedorAcoes } from '@/components/acoes-app';
import { Casca } from '@/components/casca/casca';
import { ContagemServidor, ContaServidor, SinoServidor } from '@/components/casca/servidor';
import { IconNotificacao } from '@/components/icons';

function SinoEsperando() {
  return (
    <span className="grid size-[var(--toque)] place-items-center rounded-pilula bg-superficie text-tinta-3" aria-hidden="true">
      <IconNotificacao size={19} />
    </span>
  );
}

// A casca (menu, barra de baixo) é estática; o que lê a sessão e o banco
// (sino, contagem, conta) entra por trás de <Suspense>.
export default function LayoutApp({ children }: LayoutProps<'/'>) {
  return (
    <ProvedorAcoes>
      <Casca
        sino={
          <Suspense fallback={<SinoEsperando />}>
            <SinoServidor />
          </Suspense>
        }
        contagem={
          <Suspense fallback={null}>
            <ContagemServidor />
          </Suspense>
        }
        conta={
          <Suspense fallback={<span aria-hidden="true" className="esqueleto sobre-fundo ml-[3px] block size-[38px]" />}>
            <ContaServidor />
          </Suspense>
        }
      >
        {children}
      </Casca>
    </ProvedorAcoes>
  );
}
