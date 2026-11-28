import type { Metadata } from 'next';
import { connection } from 'next/server';
import { CobrancasDoMes } from '@/components/cobrancas/cobrancas-do-mes';
import { EsqueletoCobrancas } from '@/components/esqueletos';
import { CarregarPagina } from '@/components/transicao';
import { hoje, mesDe, mesValido } from '@/lib/calendario';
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
  await connection();
  const { mes: pedido } = await searchParams;
  const mes = typeof pedido === 'string' && mesValido(pedido) ? pedido : mesDe(hoje());
  const dados = await lerCobrancasDoMes(mes);
  // Trocar de mês desliza o conteúdo na direção do mês (os links ‹ › levam o tipo).
  return <CobrancasDoMes mes={mes} {...dados} />;
}
