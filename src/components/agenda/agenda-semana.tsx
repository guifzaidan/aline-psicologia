'use client';

import Link from 'next/link';
import { CabecalhoPagina } from '@/components/casca/casca';
import { IconAgenda, IconAnterior, IconSeta } from '@/components/icons';
import { NumeroAnimado } from '@/components/ui/numero-animado';
import { Pilula } from '@/components/ui/selo';
import { Vazio } from '@/components/ui/vazio';
import { DIAS_SEMANA_LONGOS, diaDaSemana, somarDias } from '@/lib/calendario';
import { cn } from '@/lib/cn';
import { dataPilula } from '@/lib/formato';
import { segundaDaSemana } from '@/lib/mapa-calor';
import { diasDaSemana, resumirPresenca, rotuloSemana } from '@/lib/presenca';
import type { DadosAgenda } from '@/lib/servidor/dados';
import { LinhaSessao } from './linha-sessao';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/**
 * Agenda de atendimento da semana: o resumo da presença e, dia a dia, as sessões
 * com os botões de compareceu e faltou. As sessões nascem da agenda de
 * atendimento de cada paciente (ficha > Atendimento).
 */
export function AgendaSemana({ semana, hoje, sessoes }: DadosAgenda) {
  const ano = Number(hoje.slice(0, 4));
  const r = resumirPresenca(sessoes, hoje);
  const dias = diasDaSemana(sessoes, semana).filter(d => d.sessoes.length);
  const semanaAtual = segundaDaSemana(hoje);
  const ehSemanaAtual = semana === semanaAtual;
  const pct = r.taxa ?? 0;

  const seletor = (
    <div className="flex h-11 items-center gap-0.5 rounded-pilula bg-superficie p-1">
      <Link
        href={`/agenda?semana=${somarDias(semana, -7)}`}
        prefetch
        transitionTypes={['nav-volta']}
        aria-label="Semana anterior"
        className="foco grid size-9 place-items-center rounded-pilula transition-colors hover:bg-sutil"
      >
        <IconAnterior size={18} />
      </Link>
      <span className="min-w-[132px] px-1 text-center text-[14px] font-semibold">{rotuloSemana(semana, ano)}</span>
      <Link
        href={`/agenda?semana=${somarDias(semana, 7)}`}
        prefetch
        transitionTypes={['nav-avanca']}
        aria-label="Próxima semana"
        className="foco grid size-9 place-items-center rounded-pilula transition-colors hover:bg-sutil"
      >
        <IconSeta size={18} />
      </Link>
    </div>
  );

  return (
    <div className="pb-4">
      <CabecalhoPagina titulo="Agenda" ferramentas={seletor} />
      <div className="mb-4 flex items-center justify-between gap-3 desktop:hidden">
        {seletor}
        {!ehSemanaAtual && (
          <Link
            href="/agenda"
            prefetch
            transitionTypes={[semana > semanaAtual ? 'nav-volta' : 'nav-avanca']}
            className="foco rounded text-[13px] font-semibold hover:underline"
          >
            semana atual
          </Link>
        )}
      </div>

      {/* Resumo da presença na semana */}
      <div className="entra grid grid-cols-2 gap-3 tablet:grid-cols-[1.4fr_1fr_1fr] desktop:gap-3.5">
        <div className="card-vivo col-span-2 flex flex-col gap-1.5 rounded-card bg-superficie px-[22px] py-5 shadow-card tablet:col-span-1">
          <div className="flex items-center">
            <span className="text-[13px] text-tinta-2">comparecimento</span>
            <span className="ml-auto text-[13px] text-tinta-2 tabular-nums">{plural(r.sessoes, 'sessão', 'sessões')} na semana</span>
          </div>
          <span className="numero-grande">
            {r.taxa != null ? (
              <>
                <NumeroAnimado valor={Math.round(r.taxa * 100)} />%
              </>
            ) : (
              '-'
            )}
          </span>
          <div className="flex items-center gap-2.5">
            <span className="barra flex-1" aria-hidden="true">
              <span style={{ width: `${pct * 100}%` }} />
            </span>
            <span className="text-[13px] font-semibold tabular-nums">
              {r.compareceu} de {r.compareceu + r.faltou}
            </span>
          </div>
        </div>
        <div className="card-vivo flex flex-col gap-1.5 rounded-card bg-superficie px-[22px] py-5 shadow-card">
          <span className="text-[13px] text-tinta-2">faltas</span>
          <span className="text-[24px] font-bold tracking-[-0.02em] tabular-nums tablet:text-[32px]">
            <NumeroAnimado valor={r.faltou} />
          </span>
          <span className="text-[12px] text-tinta-2">{r.desmarcou ? plural(r.desmarcou, 'desmarcada', 'desmarcadas') : 'nenhuma desmarcada'}</span>
        </div>
        <div className="card-vivo escuro flex flex-col gap-1.5 rounded-card bg-tinta px-[22px] py-5 text-sobre-tinta shadow-escuro">
          <span className="text-[13px] text-tinta-escura-2">a marcar</span>
          <span className="text-[24px] font-bold tracking-[-0.02em] tabular-nums tablet:text-[32px]">
            <NumeroAnimado valor={r.aMarcar} />
          </span>
          <span className="text-[12px] text-tinta-escura-2">
            {r.aMarcar ? 'marque a presença abaixo' : r.agendadas ? `${plural(r.agendadas, 'sessão', 'sessões')} por vir` : 'tudo marcado'}
          </span>
        </div>
      </div>

      {/* Um cartão por dia com sessão, na ordem da semana */}
      {dias.length ? (
        <div key={semana} className="mt-6 flex flex-col gap-3.5">
          {dias.map(dia => (
            <section key={dia.iso} className="secao-viva rounded-card bg-superficie px-5 pt-5 pb-2 shadow-card tablet:px-6">
              <div className="flex items-center gap-2 pb-1">
                <h2 className={cn('text-[15px] font-semibold', dia.iso < hoje && 'text-tinta-2')}>
                  {DIAS_SEMANA_LONGOS[diaDaSemana(dia.iso)]}
                </h2>
                <span className="text-[13px] text-tinta-nav tabular-nums">{dataPilula(dia.iso, ano)}</span>
                {dia.iso === hoje && <Pilula tom="atencao">hoje</Pilula>}
                <span className="ml-auto inline-flex h-6 min-w-6 items-center justify-center rounded-pilula bg-fundo px-[7px] text-[12px] font-semibold tabular-nums">
                  {dia.sessoes.length}
                </span>
              </div>
              <ul>
                {dia.sessoes.map(s => (
                  <li key={s.id} className="border-t border-borda first:border-t-0">
                    <LinhaSessao sessao={s} hoje={hoje} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <section className="secao-viva mt-6 rounded-card bg-superficie shadow-card">
          <Vazio
            Icone={IconAgenda}
            titulo="Nenhuma sessão nesta semana"
            texto="As sessões nascem da agenda de atendimento de cada paciente: frequência, dia e horário, na ficha."
          />
        </section>
      )}
    </div>
  );
}
