import type { Metadata } from 'next';
import { ListaPacientes } from '@/components/pacientes/lista-pacientes';
import { EsqueletoPacientes } from '@/components/esqueletos';
import { CarregarPagina } from '@/components/transicao';
import { lerPacientes } from '@/lib/servidor/dados';

export const metadata: Metadata = { title: 'Pacientes' };

export default function PaginaPacientes() {
  return (
    <CarregarPagina esqueleto={<EsqueletoPacientes />}>
      <Conteudo />
    </CarregarPagina>
  );
}

async function Conteudo() {
  const { hoje, pacientes } = await lerPacientes();
  return <ListaPacientes hoje={hoje} pacientes={pacientes} />;
}
