'use client';

import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useAcoesApp } from '@/components/acoes-app';
import { BotaoNovoPaciente } from '@/components/botoes-app';
import { CabecalhoPagina } from '@/components/casca/casca';
import { IconBusca, IconFechar, IconPacientes, IconPessoa, IconSeta } from '@/components/icons';
import { Vazio } from '@/components/ui/vazio';
import { Avatar } from '@/components/ui/avatar';
import { Pilula } from '@/components/ui/selo';
import { descreverAgenda } from '@/lib/agenda';
import { cn } from '@/lib/cn';
import { urlFoto } from '@/lib/dominio';
import { dataPilula, reais, soDigitos } from '@/lib/formato';
import type { PacienteNaLista } from '@/lib/servidor/dados';

type Aba = 'ativos' | 'inativos';

/** Sem acento e em minúsculas, para a busca achar "Lúcia" digitando "lucia". */
const normal = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

function CartaoPaciente({ p, hoje }: { p: PacienteNaLista; hoje: string }) {
  const { abrirPaciente } = useAcoesApp();
  const ano = Number(hoje.slice(0, 4));
  return (
    <article className="card card-clicavel relative flex flex-col px-6 pt-6">
      <div className="flex items-start gap-3.5">
        <Avatar nome={p.nome} foto={urlFoto(p.id, p.fotoVersao)} tamanho={40} />
        <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <h2 className="truncate text-[16px] font-semibold">{p.nome}</h2>
          <span className="truncate text-[13px] text-tinta-nav">
            {reais(p.valor)} {descreverAgenda(p)}
          </span>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Pilula tom="contorno" className="h-[30px] px-3.5">
          {p.frequencia}
        </Pilula>
        {p.ativo && p.proximoVencimento && (
          <Pilula tom={p.proximoVencimento === hoje ? 'atencao' : 'contorno'} className="h-[30px] px-3.5">
            {p.proximoVencimento === hoje ? 'vence hoje' : `próximo ${dataPilula(p.proximoVencimento, ano)}`}
          </Pilula>
        )}
        {p.emAtraso > 0 && (
          <Pilula tom="urgente" className="h-[30px] px-3.5">
            {p.emAtraso === 1 ? '1 atrasada' : `${p.emAtraso} atrasadas`} - {reais(p.valorEmAtraso, true)}
          </Pilula>
        )}
        {!p.ativo && (
          <Pilula tom="apagado" className="h-[30px] px-3.5">
            inativo
          </Pilula>
        )}
      </div>
      <div className="mt-5 border-t border-borda">
        {/* Link esticado: o cartão inteiro abre a ficha. */}
        <button
          type="button"
          onClick={() => abrirPaciente(p.id)}
          className="foco flex h-[58px] w-full items-center justify-center gap-1.5 text-[15px] font-semibold after:absolute after:inset-0 after:rounded-card"
        >
          Abrir ficha <IconSeta size={16} />
        </button>
      </div>
    </article>
  );
}

export function ListaPacientes({ hoje, pacientes }: { hoje: string; pacientes: PacienteNaLista[] }) {
  const [busca, setBusca] = useState('');
  const [aba, setAba] = useState<Aba>('ativos');
  const contagem = { ativos: pacientes.filter(p => p.ativo).length, inativos: pacientes.filter(p => !p.ativo).length };

  const visiveis = useMemo(() => {
    const t = normal(busca.trim());
    const digitos = soDigitos(busca);
    return pacientes.filter(p => {
      if (aba === 'ativos' ? !p.ativo : p.ativo) return false;
      if (!t) return true;
      return normal(p.nome).includes(t) || (digitos.length >= 3 && ((p.cpf ?? '').includes(digitos) || soDigitos(p.telefone ?? '').includes(digitos)));
    });
  }, [pacientes, busca, aba]);

  const campoBusca = (
    <label className="flex h-11 w-full items-center gap-2.5 rounded-pilula bg-superficie px-4 text-tinta-nav desktop:w-[280px]">
      <IconBusca size={16} />
      <input
        type="search"
        value={busca}
        onChange={e => setBusca(e.target.value)}
        placeholder="Buscar por nome, CPF ou telefone"
        aria-label="Buscar paciente"
        className="min-w-0 flex-1 bg-transparent text-[14px] text-tinta outline-none placeholder:text-tinta-nav [&::-webkit-search-cancel-button]:appearance-none"
      />
      {/* Limpar da casa (o "x" nativo do navegador é azul e foge do monocromático). */}
      {busca && (
        <button
          type="button"
          onClick={() => setBusca('')}
          aria-label="Limpar busca"
          className="foco entra -mr-2 grid size-7 shrink-0 place-items-center rounded-pilula text-tinta-2 transition-colors hover:bg-sutil hover:text-tinta"
        >
          <IconFechar size={15} />
        </button>
      )}
    </label>
  );

  return (
    <div className="pb-4">
      <CabecalhoPagina
        titulo={
          <>
            Pacientes
            <sup className="ml-1.5 align-super text-[15px] font-medium tracking-normal tabular-nums">({contagem.ativos})</sup>
          </>
        }
        ferramentas={campoBusca}
      />
      <div className="mb-4 desktop:hidden">{campoBusca}</div>

      {/* Abas com o pontinho embaixo da ativa (referência). */}
      <div role="tablist" aria-label="Situação" className="mb-5 flex items-start gap-8 px-1">
        {(['ativos', 'inativos'] as const).map(a => (
          <button
            key={a}
            type="button"
            role="tab"
            aria-selected={aba === a}
            onClick={() => setAba(a)}
            className={cn('foco flex flex-col items-center gap-[5px] rounded text-[15px]', aba === a ? 'font-bold text-tinta' : 'font-medium text-tinta-nav')}
          >
            <span>
              {a} <span className="tabular-nums">{contagem[a]}</span>
            </span>
            <span className="relative size-[5px]">
              {aba === a && <motion.span layoutId="ponto-aba-pacientes" className="absolute inset-0 rounded-pilula bg-tinta" />}
            </span>
          </button>
        ))}
      </div>

      {visiveis.length ? (
        <div key={`${aba}-${busca}`} className="cascata grid gap-3.5 tablet:grid-cols-2 desktop:grid-cols-[repeat(auto-fill,minmax(320px,1fr))]">
          {visiveis.map(p => (
            <CartaoPaciente key={p.id} p={p} hoje={hoje} />
          ))}
        </div>
      ) : (
        <div key={`${aba}-${busca ? 'busca' : ''}`} className="rounded-card bg-superficie shadow-card">
          <Vazio
            Icone={busca ? IconBusca : aba === 'ativos' ? IconPacientes : IconPessoa}
            titulo={busca ? 'Nenhum paciente encontrado' : aba === 'ativos' ? 'Nenhum paciente ativo' : 'Nenhum paciente inativo'}
            texto={
              busca
                ? `Nada com "${busca.trim()}". Confira a grafia ou busque pelo CPF ou telefone.`
                : aba === 'ativos'
                  ? 'Cadastre o primeiro paciente com o valor e o dia de pagamento para começar a acompanhar.'
                  : 'Quando um paciente parar de vir, deixe-o inativo na ficha: ele aparece aqui e não gera cobranças novas.'
            }
            acao={!busca && aba === 'ativos' ? <BotaoNovoPaciente tamanho="lg" /> : undefined}
          />
        </div>
      )}
    </div>
  );
}
