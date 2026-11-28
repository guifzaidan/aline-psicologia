import type { Metadata } from 'next';
import { CobrancasDoMes } from '@/components/cobrancas/cobrancas-do-mes';
import { EsqueletoCobrancas } from '@/components/esqueletos';
import { CarregarPagina } from '@/components/transicao';
import { lerCobrancasDoMes } from '@/lib/servidor/dados';

export const metadata: Metadata = { title: 'Cobranças' };

export default function PaginaCobrancas({ searchParams }: PageProps<'/cobrancas'>) {
  return (
    <CarregarPagina esqueleto={<EsqueletoCobrancas />}>
      <Conteudo searchParams={searchParams} />
    </CarregarPagina>
  );
}

async function Conteudo({ searchParams }: { searchParams: PageProps<'/cobrancas'>['searchParams'] }) {
  const { mes: pedido } = await searchParams;
  // O mês padrão (o de hoje) se resolve junto com os dados: ler o relógio aqui tiraria a
  // tela do pré-carregamento. Os links para cá levam `prefetch`, porque `?mes=` é dado da URL.
  const dados = await lerCobrancasDoMes(typeof pedido === 'string' ? pedido : undefined);
  // Trocar de mês desliza o conteúdo na direção do mês (os links ‹ › levam o tipo).
  return <CobrancasDoMes {...dados} />;
}
