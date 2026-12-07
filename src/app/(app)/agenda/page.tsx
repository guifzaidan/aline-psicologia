import type { Metadata } from 'next';
import { AgendaSemana } from '@/components/agenda/agenda-semana';
import { EsqueletoAgenda } from '@/components/esqueletos';
import { CarregarPagina } from '@/components/transicao';
import { lerAgenda } from '@/lib/servidor/dados';

export const metadata: Metadata = { title: 'Agenda' };

export default function PaginaAgenda({ searchParams }: PageProps<'/agenda'>) {
  return (
    <CarregarPagina esqueleto={<EsqueletoAgenda />}>
      <Conteudo searchParams={searchParams} />
    </CarregarPagina>
  );
}

async function Conteudo({ searchParams }: { searchParams: PageProps<'/agenda'>['searchParams'] }) {
  const { semana: pedido } = await searchParams;
  // A semana padrão (a de hoje) se resolve junto com os dados: ler o relógio aqui tiraria a
  // tela do pré-carregamento. Os links para cá levam `prefetch`, porque `?semana=` é dado da URL.
  const dados = await lerAgenda(typeof pedido === 'string' ? pedido : undefined);
  return <AgendaSemana {...dados} />;
}
