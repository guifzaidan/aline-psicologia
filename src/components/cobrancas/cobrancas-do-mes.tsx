'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { useState } from 'react';
import { CabecalhoPagina } from '@/components/casca/casca';
import { IconAnterior, IconCalendario, IconCheckCirculo, IconCobrancas, IconSeta } from '@/components/icons';
import { Vazio } from '@/components/ui/vazio';
import { MESES, mesDe, somarMesesAoMes } from '@/lib/calendario';
import { cn } from '@/lib/cn';
import { situacao, type Cobranca, type Configuracoes } from '@/lib/dominio';
import { reais } from '@/lib/formato';
import type { ResumoMes } from '@/lib/servidor/dados';
import { NumeroAnimado } from '@/components/ui/numero-animado';
import { ListaCobrancas } from './lista-cobrancas';

type Filtro = 'abertas' | 'pagas' | 'todas';

const TITULOS: Record<Filtro, string> = { abertas: 'em aberto', pagas: 'pagas', todas: 'todas as cobranças' };

const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: 'abertas', rotulo: 'em aberto' },
  { valor: 'pagas', rotulo: 'pagas' },
  { valor: 'todas', rotulo: 'todas' },
];

function nomeMes(mes: string) {
  const [a, m] = mes.split('-').map(Number);
  return `${MESES[m - 1]} ${a}`;
}

export function CobrancasDoMes({
  mes,
  hoje,
  config,
  cobrancas,
  resumo,
}: {
  mes: string;
  hoje: string;
  config: Configuracoes;
  cobrancas: Cobranca[];
  resumo: ResumoMes;
}) {
  const [filtro, setFiltro] = useState<Filtro>('abertas');
  const aberta = (c: Cobranca) => !c.pagoEm && !c.dispensada;
  const contagem = {
    abertas: cobrancas.filter(aberta).length,
    pagas: cobrancas.filter(c => c.pagoEm).length,
    todas: cobrancas.length,
  };
  const visiveis = cobrancas.filter(c => (filtro === 'abertas' ? aberta(c) : filtro === 'pagas' ? !!c.pagoEm : true));

  const atrasadasNoMes = cobrancas.filter(c => situacao(c, hoje) === 'atrasada').length;
  const pct = resumo.previsto ? Math.min(resumo.recebido / resumo.previsto, 1) : 0;
  const ehMesAtual = mes === mesDe(hoje);

  const seletor = (
    <div className="flex h-11 items-center gap-0.5 rounded-pilula bg-superficie p-1">
      <Link
        href={`/cobrancas?mes=${somarMesesAoMes(mes, -1)}`}
        prefetch
        transitionTypes={['nav-volta']}
        aria-label="Mês anterior"
        className="foco grid size-9 place-items-center rounded-pilula transition-colors hover:bg-sutil"
      >
        <IconAnterior size={18} />
      </Link>
      <span className="min-w-[132px] px-1 text-center text-[14px] font-semibold">{nomeMes(mes)}</span>
      <Link
        href={`/cobrancas?mes=${somarMesesAoMes(mes, 1)}`}
        prefetch
        transitionTypes={['nav-avanca']}
        aria-label="Próximo mês"
        className="foco grid size-9 place-items-center rounded-pilula transition-colors hover:bg-sutil"
      >
        <IconSeta size={18} />
      </Link>
    </div>
  );

  return (
    <div className="pb-4">
      <CabecalhoPagina titulo="Cobranças" ferramentas={seletor} />
      <div className="mb-4 flex items-center justify-between gap-3 desktop:hidden">
        {seletor}
        {!ehMesAtual && (
          <Link
            href="/cobrancas"
            prefetch
            transitionTypes={[mes > mesDe(hoje) ? 'nav-volta' : 'nav-avanca']}
            className="foco rounded text-[13px] font-semibold hover:underline"
          >
            mês atual
          </Link>
        )}
      </div>

      {/* Resumo do mês */}
      <div className="entra grid grid-cols-2 gap-3 tablet:grid-cols-[1.4fr_1fr_1fr] desktop:gap-3.5">
        <div className="card-vivo col-span-2 flex flex-col gap-1.5 rounded-card bg-superficie px-[22px] py-5 shadow-card tablet:col-span-1">
          <div className="flex items-center">
            <span className="text-[13px] text-tinta-2">recebido</span>
            <span className="ml-auto text-[13px] text-tinta-2 tabular-nums">de {reais(resumo.previsto, true)} previstos</span>
          </div>
          <span className="numero-grande">
            <NumeroAnimado valor={resumo.recebido} formato="reais" />
          </span>
          <div className="flex items-center gap-2.5">
            <span className="barra flex-1" aria-hidden="true">
              <span style={{ width: `${pct * 100}%` }} />
            </span>
            <span className="text-[13px] font-semibold tabular-nums">{Math.round(pct * 100)}%</span>
          </div>
        </div>
        <div className="card-vivo flex flex-col gap-1.5 rounded-card bg-superficie px-[22px] py-5 shadow-card">
          <span className="text-[13px] text-tinta-2">em aberto</span>
          <span className="truncate text-[24px] font-bold tracking-[-0.02em] tabular-nums tablet:text-[32px]">
            <NumeroAnimado valor={resumo.aberto} formato="reais" />
          </span>
          <span className="text-[12px] text-tinta-2">{contagem.abertas} {contagem.abertas === 1 ? 'cobrança' : 'cobranças'}</span>
        </div>
        <div className="card-vivo escuro flex flex-col gap-1.5 rounded-card bg-tinta px-[22px] py-5 text-sobre-tinta shadow-escuro">
          <span className="text-[13px] text-tinta-escura-2">atrasadas no mês</span>
          <span className="text-[24px] font-bold tracking-[-0.02em] tabular-nums tablet:text-[32px]">
            <NumeroAnimado valor={atrasadasNoMes} />
          </span>
          <span className="text-[12px] text-tinta-escura-2">{atrasadasNoMes ? 'cobre pelo WhatsApp' : 'nada atrasado'}</span>
        </div>
      </div>

      {/* Filtro com o pontinho da referência */}
      <div role="tablist" aria-label="Filtrar cobranças" className="mt-6 mb-3 flex items-start gap-8 px-1">
        {FILTROS.map(f => (
          <button
            key={f.valor}
            type="button"
            role="tab"
            aria-selected={filtro === f.valor}
            onClick={() => setFiltro(f.valor)}
            className={cn('foco flex flex-col items-center gap-[5px] rounded text-[15px]', filtro === f.valor ? 'font-bold text-tinta' : 'font-medium text-tinta-nav')}
          >
            <span>
              {f.rotulo} <span className="tabular-nums">{contagem[f.valor]}</span>
            </span>
            <span className="relative size-[5px]">
              {filtro === f.valor && <motion.span layoutId="ponto-filtro-cobrancas" className="absolute inset-0 rounded-pilula bg-tinta" />}
            </span>
          </button>
        ))}
      </div>

      {/* Um cartão só, como "cobrar agora" do painel: cada linha com a data em pílula. */}
      <section className="secao-viva rounded-card bg-superficie px-5 pt-5 pb-2 shadow-card tablet:px-6">
        <div className="flex items-center gap-2 pb-1">
          <h2 className="text-[15px] font-semibold">{TITULOS[filtro]}</h2>
          {visiveis.length > 0 && (
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-pilula bg-fundo px-[7px] text-[12px] font-semibold tabular-nums">
              {visiveis.length}
            </span>
          )}
          {visiveis.length > 0 && <span className="ml-auto text-[13px] font-semibold tabular-nums">{reais(visiveis.reduce((s, c) => s + c.valor, 0))}</span>}
        </div>
        {visiveis.length ? (
          <div key={filtro} className="entra">
            <ListaCobrancas cobrancas={visiveis} hoje={hoje} config={config} />
          </div>
        ) : (
          <Vazio
            compacto
            Icone={filtro === 'pagas' ? IconCobrancas : filtro === 'abertas' && cobrancas.length ? IconCheckCirculo : IconCalendario}
            titulo={
              filtro === 'abertas'
                ? cobrancas.length
                  ? 'Tudo pago neste mês'
                  : 'Nada em aberto neste mês'
                : filtro === 'pagas'
                  ? 'Nenhum pagamento registrado'
                  : 'Nenhuma cobrança neste mês'
            }
            texto={
              filtro === 'abertas' && cobrancas.length
                ? 'Todas as cobranças do mês foram pagas ou dispensadas.'
                : filtro === 'pagas'
                  ? 'Quando você marcar uma cobrança como recebida, ela aparece aqui.'
                  : 'As cobranças nascem da agenda de cada paciente.'
            }
          />
        )}
      </section>
    </div>
  );
}
