'use client';

// Uma sessão da agenda com a presença: na tela da agenda (linha completa, com
// avatar e os botões "Faltou" e "Compareceu") e na ficha do paciente (só data,
// selo e menu). A marcação aparece na hora (`useOptimistic`) e o servidor
// confirma por trás; o `refresh()` da ação traz o resto da tela em dia.
import { DropdownMenu } from 'radix-ui';
import { useOptimistic, useState, useTransition } from 'react';
import { marcarPresenca } from '@/app/acoes';
import { useAcoesApp } from '@/components/acoes-app';
import { IconCalendario, IconCheck, IconDesfazer, IconFechar, IconMais, IconPessoa } from '@/components/icons';
import { Avatar } from '@/components/ui/avatar';
import { estiloBotao } from '@/components/ui/botao';
import { SeloPresenca } from '@/components/ui/selo';
import { DIAS_SEMANA_CURTOS, diaDaSemana } from '@/lib/calendario';
import { cn } from '@/lib/cn';
import { estadoSessao, urlFoto, type Presenca, type Sessao } from '@/lib/dominio';
import { dataCurta } from '@/lib/formato';

/** Presença da sessão com a marcação otimista e qual escolha está a caminho. */
function usePresenca(sessao: Sessao, aoMarcar?: (id: string, presenca: Presenca | null) => void) {
  const [presenca, setPresenca] = useOptimistic(sessao.presenca);
  const [ocupado, iniciar] = useTransition();
  const [pedido, setPedido] = useState<Presenca | null>(null);
  const marcar = (nova: Presenca | null) => {
    setPedido(nova);
    iniciar(async () => {
      setPresenca(nova);
      const r = await marcarPresenca({ id: sessao.id, presenca: nova });
      if (r.ok) aoMarcar?.(sessao.id, nova);
    });
  };
  return { presenca, ocupado, pedido, marcar };
}

function MenuSessao({
  sessao,
  presenca,
  hoje,
  ocupado,
  marcar,
  comFicha,
}: {
  sessao: Sessao;
  presenca: Presenca | null;
  hoje: string;
  ocupado: boolean;
  marcar: (p: Presenca | null) => void;
  comFicha: boolean;
}) {
  const { abrirPaciente } = useAcoesApp();
  const chegou = sessao.data <= hoje;
  const item =
    'flex min-h-[var(--toque)] cursor-pointer items-center gap-2.5 rounded-2xl px-3 text-[14px] font-medium outline-none data-[highlighted]:bg-sutil';
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={`Presença na sessão de ${sessao.pacienteNome} em ${dataCurta(sessao.data)}`}
        className="foco grid size-[34px] shrink-0 place-items-center rounded-pilula text-tinta-2 transition-colors hover:bg-sutil hover:text-tinta data-[state=open]:bg-sutil"
      >
        {ocupado ? <span className="spinner sm" /> : <IconMais size={18} />}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="pop-surge z-[60] min-w-60 rounded-[22px] bg-superficie p-1.5 shadow-painel">
          {comFicha && (
            <DropdownMenu.Item className={item} onSelect={() => abrirPaciente(sessao.pacienteId)}>
              <IconPessoa size={18} /> Abrir ficha do paciente
            </DropdownMenu.Item>
          )}
          {chegou && presenca !== 'compareceu' && (
            <DropdownMenu.Item className={item} onSelect={() => marcar('compareceu')}>
              <IconCheck size={18} /> Compareceu
            </DropdownMenu.Item>
          )}
          {chegou && presenca !== 'faltou' && (
            <DropdownMenu.Item className={item} onSelect={() => marcar('faltou')}>
              <IconFechar size={18} /> Faltou
            </DropdownMenu.Item>
          )}
          {presenca !== 'desmarcou' && (
            <DropdownMenu.Item className={item} onSelect={() => marcar('desmarcou')}>
              <IconCalendario size={18} />
              <span>
                Desmarcou
                <span className="block text-[12px] font-normal text-tinta-2">avisou antes, não conta como falta</span>
              </span>
            </DropdownMenu.Item>
          )}
          {presenca && (
            <DropdownMenu.Item className={item} onSelect={() => marcar(null)}>
              <IconDesfazer size={18} /> Tirar a marcação
            </DropdownMenu.Item>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/**
 * Sessão na agenda: horário, paciente e a presença. No celular, horário e nome em
 * cima e a presença embaixo; com espaço (container >= 560px), tudo numa linha.
 */
export function LinhaSessao({ sessao, hoje }: { sessao: Sessao; hoje: string }) {
  const { abrirPaciente } = useAcoesApp();
  const { presenca, ocupado, pedido, marcar } = usePresenca(sessao);
  const estado = estadoSessao({ ...sessao, presenca }, hoje);
  return (
    <div className={cn('@container', estado === 'desmarcou' && 'opacity-60')}>
      <div className="-mx-3 flex flex-wrap items-center gap-x-3 gap-y-3 rounded-[18px] px-3 py-3.5 transition-colors duration-200 hover:bg-fundo/70 @min-[560px]:flex-nowrap @min-[560px]:gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className={cn('w-[46px] shrink-0 text-[14px] font-semibold tabular-nums', !sessao.hora && 'text-tinta-nav')}>
            {sessao.hora ?? '--:--'}
          </span>
          <Avatar nome={sessao.pacienteNome} foto={urlFoto(sessao.pacienteId, sessao.fotoVersao)} tamanho={40} />
          <span className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => abrirPaciente(sessao.pacienteId)}
              className="foco block max-w-full truncate rounded text-left text-[15px] font-semibold hover:underline"
            >
              {sessao.pacienteNome}
            </button>
            <span className="block truncate text-[12.5px] text-tinta-2">sessão {sessao.frequencia}</span>
          </span>
        </div>

        <div className="flex w-full items-center gap-2 @min-[560px]:ml-auto @min-[560px]:w-auto">
          <span key={estado} className="pop mr-auto inline-flex @min-[560px]:mr-0">
            <SeloPresenca estado={estado} />
          </span>
          {estado === 'marcar' && (
            <>
              <button type="button" onClick={() => marcar('faltou')} disabled={ocupado} className={estiloBotao({ variante: 'secundario', tamanho: 'sm' })}>
                {ocupado && pedido === 'faltou' ? <span className="spinner sm" /> : <IconFechar size={16} />} Faltou
              </button>
              <button type="button" onClick={() => marcar('compareceu')} disabled={ocupado} className={estiloBotao({ variante: 'primario', tamanho: 'sm' })}>
                {ocupado && pedido === 'compareceu' ? <span className="spinner sm" /> : <IconCheck size={16} strokeWidth={2.2} />} Compareceu
              </button>
            </>
          )}
          <MenuSessao sessao={sessao} presenca={presenca} hoje={hoje} ocupado={ocupado} marcar={marcar} comFicha />
        </div>
      </div>
    </div>
  );
}

/** Sessão no histórico da ficha: data, horário e a presença (a marcação pelo menu). */
export function LinhaSessaoFicha({
  sessao,
  hoje,
  aoMarcar,
}: {
  sessao: Sessao;
  hoje: string;
  aoMarcar: (id: string, presenca: Presenca | null) => void;
}) {
  const { presenca, ocupado, marcar } = usePresenca(sessao, aoMarcar);
  const estado = estadoSessao({ ...sessao, presenca }, hoje);
  return (
    <div className="flex min-h-[54px] items-center gap-3 px-4 py-2">
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium tabular-nums">{dataCurta(sessao.data)}</span>
        <span className="block text-[12.5px] text-tinta-2">
          {DIAS_SEMANA_CURTOS[diaDaSemana(sessao.data)]}
          {sessao.hora ? `, ${sessao.hora}` : ''}
        </span>
      </span>
      <span key={estado} className="pop inline-flex">
        <SeloPresenca estado={estado} />
      </span>
      <MenuSessao sessao={sessao} presenca={presenca} hoje={hoje} ocupado={ocupado} marcar={marcar} comFicha={false} />
    </div>
  );
}
