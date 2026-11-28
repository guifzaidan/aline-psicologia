'use client';

import { DropdownMenu } from 'radix-ui';
import { useTransition } from 'react';
import { desfazerPagamento, dispensarCobranca } from '@/app/acoes';
import { useAcoesApp } from '@/components/acoes-app';
import { IconCheck, IconDesfazer, IconMais, IconPessoa, IconWhatsapp } from '@/components/icons';
import { Avatar } from '@/components/ui/avatar';
import { estiloBotao } from '@/components/ui/botao';
import { Pilula, SeloSituacao } from '@/components/ui/selo';
import { relativo } from '@/lib/calendario';
import { cn } from '@/lib/cn';
import { FORMAS, situacao, urlFoto, type Cobranca, type Configuracoes } from '@/lib/dominio';
import { dataCurta, dataPilula, reais } from '@/lib/formato';
import { linkWhatsapp, montarMensagem } from '@/lib/mensagem';

const ROTULO_FREQUENCIA = { semanal: 'semanal', quinzenal: 'quinzenal', mensal: 'mensal' } as const;

function MenuCobranca({ cobranca, pendente }: { cobranca: Cobranca; pendente: boolean }) {
  const { abrirPaciente } = useAcoesApp();
  const [ocupado, iniciar] = useTransition();
  const item =
    'flex min-h-[var(--toque)] cursor-pointer items-center gap-2.5 rounded-2xl px-3 text-[14px] font-medium outline-none data-[highlighted]:bg-sutil';
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={`Mais ações da cobrança de ${cobranca.pacienteNome}`}
        className="foco grid size-[34px] shrink-0 place-items-center rounded-pilula text-tinta-2 transition-colors hover:bg-sutil hover:text-tinta data-[state=open]:bg-sutil"
      >
        {ocupado ? <span className="spinner sm" /> : <IconMais size={18} />}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="pop-surge z-[45] min-w-60 rounded-[22px] bg-superficie p-1.5 shadow-painel">
          <DropdownMenu.Item className={item} onSelect={() => abrirPaciente(cobranca.pacienteId)}>
            <IconPessoa size={18} /> Abrir ficha do paciente
          </DropdownMenu.Item>
          {cobranca.pagoEm ? (
            <DropdownMenu.Item className={item} onSelect={() => iniciar(async () => void (await desfazerPagamento(cobranca.id)))}>
              <IconDesfazer size={18} /> Desfazer pagamento
            </DropdownMenu.Item>
          ) : pendente ? (
            <DropdownMenu.Item className={item} onSelect={() => iniciar(async () => void (await dispensarCobranca(cobranca.id, true)))}>
              <IconDesfazer size={18} />
              <span>
                Não cobrar esta
                <span className="block text-[12px] font-normal text-tinta-2">sem sessão, falta combinada, férias</span>
              </span>
            </DropdownMenu.Item>
          ) : (
            <DropdownMenu.Item className={item} onSelect={() => iniciar(async () => void (await dispensarCobranca(cobranca.id, false)))}>
              <IconDesfazer size={18} /> Voltar a cobrar
            </DropdownMenu.Item>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/**
 * Uma cobrança numa lista. No celular, nome e situação em cima e as ações
 * embaixo; com espaço (container >= 640px), tudo numa linha como a tabela da referência.
 */
export function LinhaCobranca({ cobranca, hoje, config }: { cobranca: Cobranca; hoje: string; config: Configuracoes }) {
  const { abrirPagamento, abrirPaciente } = useAcoesApp();
  const s = situacao(cobranca, hoje);
  const pendente = s === 'atrasada' || s === 'hoje' || s === 'aberta';
  const ano = Number(hoje.slice(0, 4));
  const link = linkWhatsapp(
    cobranca.telefone,
    montarMensagem(config.mensagem, { nome: cobranca.pacienteNome, valor: cobranca.valor, vencimento: cobranca.vencimento }, config),
  );
  const forma = FORMAS.find(f => f.valor === cobranca.forma)?.rotulo;
  const rel = relativo(cobranca.vencimento, hoje);
  const atraso = s === 'atrasada' ? Math.round((Date.parse(hoje) - Date.parse(cobranca.vencimento)) / 86_400_000) : 0;

  const apoio = cobranca.pagoEm
    ? `pago em ${dataCurta(cobranca.pagoEm)}${forma ? ` - ${forma}` : ''}`
    : s === 'atrasada'
      ? `venceu há ${atraso} ${atraso === 1 ? 'dia' : 'dias'}`
      : `${ROTULO_FREQUENCIA[cobranca.frequencia]} - ${rel ? rel.toLowerCase() : dataPilula(cobranca.vencimento, ano)}`;

  return (
    <div className={cn('@container', s === 'dispensada' && 'opacity-60')}>
      <div className="-mx-3 flex flex-wrap items-center gap-x-3 gap-y-3 rounded-[18px] px-3 py-3.5 transition-colors duration-200 hover:bg-fundo/70 @min-[640px]:flex-nowrap @min-[640px]:gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3 @min-[640px]:basis-[40%]">
          <Avatar nome={cobranca.pacienteNome} foto={urlFoto(cobranca.pacienteId, cobranca.fotoVersao)} tamanho={40} />
          <span className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => abrirPaciente(cobranca.pacienteId)}
              className="foco block max-w-full truncate rounded text-left text-[15px] font-semibold hover:underline"
            >
              {cobranca.pacienteNome}
            </button>
            <span className="block truncate text-[12.5px] text-tinta-2">{apoio}</span>
          </span>
        </div>

        <span className="hidden @min-[640px]:inline-flex">
          <Pilula tom="contorno">{dataPilula(cobranca.vencimento, ano)}</Pilula>
        </span>
        <span className="shrink-0 text-right text-[15px] font-semibold tabular-nums @min-[640px]:w-[96px]">
          {reais(cobranca.pagoEm ? (cobranca.valorPago ?? cobranca.valor) : cobranca.valor)}
        </span>
        <span className="hidden @min-[640px]:inline-flex @min-[640px]:w-[104px]">
          <SeloSituacao situacao={s} />
        </span>

        {/* Ações: no celular ocupam a linha de baixo inteira. */}
        <div className="flex w-full items-center gap-2 @min-[640px]:ml-auto @min-[640px]:w-auto">
          <span className="mr-auto inline-flex @min-[640px]:hidden">
            <SeloSituacao situacao={s} />
          </span>
          {pendente && (
            <>
              {link ? (
                <a href={link} target="_blank" rel="noopener noreferrer" className={estiloBotao({ variante: 'secundario', tamanho: 'sm' })}>
                  <IconWhatsapp size={16} /> Cobrar
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => abrirPaciente(cobranca.pacienteId)}
                  title="Cadastre o WhatsApp do paciente para cobrar"
                  className={estiloBotao({ variante: 'secundario', tamanho: 'sm' })}
                >
                  <IconWhatsapp size={16} /> Cobrar
                </button>
              )}
              <button type="button" onClick={() => abrirPagamento(cobranca)} className={estiloBotao({ variante: 'primario', tamanho: 'sm' })}>
                <IconCheck size={16} strokeWidth={2.2} /> Recebido
              </button>
            </>
          )}
          <MenuCobranca cobranca={cobranca} pendente={pendente} />
        </div>
      </div>
    </div>
  );
}
