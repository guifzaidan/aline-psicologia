'use client';

import { useEffect, useState, useTransition } from 'react';
import { chavePublicaPush, inscreverPush, lerAjustes, removerPush, sair, salvarAjustes, testarPush } from '@/app/acoes';
import { IconNotificacao, IconSair } from '@/components/icons';
import { Grupo, LinhaTexto, LinhaTextoLongo, Segmentado } from '@/components/ui/linhas';
import { definirTema, useTema } from '@/components/tema';
import { ErroFormulario, Painel, RodapePainel } from '@/components/ui/painel';
import { estiloBotao } from '@/components/ui/botao';
import type { Configuracoes } from '@/lib/dominio';
import { montarMensagem, VARIAVEIS_MENSAGEM } from '@/lib/mensagem';
import { desligarPush, estadoPush, ligarPush, type EstadoPush } from '@/lib/notificacoes';
import { cn } from '@/lib/cn';
import { EsqueletoFormulario } from '@/components/esqueletos';

const TEXTO_ESTADO: Record<EstadoPush, string> = {
  'sem-suporte': 'Este navegador não recebe notificações.',
  'precisa-instalar': 'No iPhone, adicione o app à Tela de Início (Compartilhar > Adicionar à Tela de Início) e abra por lá para ativar.',
  bloqueado: 'As notificações estão bloqueadas para este site. Libere nas configurações do navegador.',
  desligado: 'Receba às 8h um aviso de quem cobrar no dia.',
  ligado: 'Ligadas neste aparelho. O aviso chega às 8h quando houver cobrança.',
};

function BlocoNotificacoes() {
  const [estado, setEstado] = useState<EstadoPush | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();

  useEffect(() => {
    estadoPush().then(setEstado);
  }, []);

  const ligar = () =>
    iniciar(async () => {
      setMensagem(null);
      const chave = await chavePublicaPush();
      const inscricao = await ligarPush(chave);
      if (!inscricao) {
        setEstado(await estadoPush());
        return;
      }
      const r = await inscreverPush(inscricao);
      if (!r.ok) setMensagem(r.erro);
      setEstado(await estadoPush());
    });

  const desligar = () =>
    iniciar(async () => {
      const endpoint = await desligarPush();
      if (endpoint) await removerPush(endpoint);
      setMensagem(null);
      setEstado(await estadoPush());
    });

  const testar = () =>
    iniciar(async () => {
      const r = await testarPush();
      setMensagem(r.ok ? 'Enviado. Deve chegar em alguns segundos.' : r.erro);
    });

  return (
    <Grupo titulo="Notificações" rodape={mensagem}>
      <div className="flex items-start gap-3 px-4 py-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-pilula bg-sutil">
          <IconNotificacao size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium">Aviso diário de cobrança</p>
          <p className="mt-0.5 text-[13px] leading-relaxed text-tinta-2">{estado ? TEXTO_ESTADO[estado] : ' '}</p>
          {(estado === 'desligado' || estado === 'ligado') && (
            <div className="mt-3 flex flex-wrap gap-2">
              {estado === 'desligado' ? (
                <button type="button" onClick={ligar} disabled={ocupado} className={estiloBotao({ variante: 'primario', tamanho: 'sm' })}>
                  {ocupado ? <span className="spinner sm claro" /> : 'Ativar neste aparelho'}
                </button>
              ) : (
                <>
                  <button type="button" onClick={testar} disabled={ocupado} className={estiloBotao({ variante: 'primario', tamanho: 'sm' })}>
                    {ocupado ? <span className="spinner sm claro" /> : 'Enviar um teste'}
                  </button>
                  <button type="button" onClick={desligar} disabled={ocupado} className={estiloBotao({ variante: 'secundario', tamanho: 'sm' })}>
                    Desligar
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </Grupo>
  );
}

/** Tema claro/escuro: vale na hora (não espera o Salvar) e só neste aparelho. */
function BlocoTema() {
  const tema = useTema();
  return (
    <Grupo titulo="Aparência" rodape="Vale para este aparelho.">
      <Segmentado
        rotulo="Tema"
        opcoes={[
          { valor: 'claro', rotulo: 'Claro' },
          { valor: 'escuro', rotulo: 'Escuro' },
        ]}
        valor={tema}
        aoMudar={definirTema}
      />
    </Grupo>
  );
}

export function PainelAjustes({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const [config, setConfig] = useState<Configuracoes | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [salvando, iniciar] = useTransition();

  useEffect(() => {
    if (!aberto) return;
    let vivo = true;
    lerAjustes().then(c => vivo && setConfig(c));
    return () => {
      vivo = false;
    };
  }, [aberto]);

  const salvar = () => {
    if (!config) return;
    iniciar(async () => {
      const r = await salvarAjustes(config);
      if (r.ok) aoFechar();
      else {
        setErro(r.erro);
        setTentativa(t => t + 1);
      }
    });
  };

  const exemplo = config ? montarMensagem(config.mensagem, { nome: 'Marina Costa', valor: 250, vencimento: '2026-11-25' }, config) : '';

  return (
    <Painel
      aberto={aberto}
      aoFechar={aoFechar}
      titulo="Ajustes"
      rodape={config ? <RodapePainel secundario={{ rotulo: 'Cancelar', acao: aoFechar }} primario={{ rotulo: 'Salvar', acao: salvar, ocupado: salvando }} /> : undefined}
    >
      {!config ? (
        <EsqueletoFormulario grupos={[1, 2, 1]} />
      ) : (
        <>
          <ErroFormulario erro={erro} tentativa={tentativa} />
          <Grupo titulo="Você">
            <LinhaTexto rotulo="Seu nome" valor={config.nome} aoMudar={v => setConfig({ ...config, nome: v })} placeholder="Como aparece na saudação" />
          </Grupo>
          <Grupo
            titulo="Mensagem de cobrança"
            rodape={
              <>
                Use {VARIAVEIS_MENSAGEM.join(', ')}. A chave Pix só entra na mensagem se estiver preenchida.
                <span className="mt-2 block rounded-2xl bg-superficie p-3 text-[13px] leading-relaxed text-tinta shadow-card">{exemplo}</span>
              </>
            }
          >
            <LinhaTexto rotulo="Chave Pix" valor={config.chavePix} aoMudar={v => setConfig({ ...config, chavePix: v })} placeholder="E-mail, CPF ou telefone" />
            <LinhaTextoLongo rotulo="Mensagem do WhatsApp" valor={config.mensagem} aoMudar={v => setConfig({ ...config, mensagem: v })} linhas={4} />
          </Grupo>
          <BlocoTema />
          <BlocoNotificacoes />
          <form action={sair} className="mt-5">
            <button type="submit" className={cn(estiloBotao({ variante: 'fantasma' }), 'w-full')}>
              <IconSair size={18} /> Sair
            </button>
          </form>
        </>
      )}
    </Painel>
  );
}
