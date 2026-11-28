'use client';

import { useState, useTransition } from 'react';
import { registrarPagamento } from '@/app/acoes';
import { Avatar } from '@/components/ui/avatar';
import { Grupo, LinhaData, LinhaNumero, Segmentado } from '@/components/ui/linhas';
import { ErroFormulario, Painel, RodapePainel } from '@/components/ui/painel';
import { hoje } from '@/lib/calendario';
import { FORMAS, urlFoto, type Cobranca, type FormaPagamento } from '@/lib/dominio';
import { dataCurta, reais } from '@/lib/formato';

/** Registrar o recebimento de uma cobrança: valor, data e forma. */
export function PainelPagamento({ aberto, cobranca, aoFechar }: { aberto: boolean; cobranca: Cobranca | null; aoFechar: () => void }) {
  const [valor, setValor] = useState<number | null>(null);
  const [data, setData] = useState(hoje());
  const [forma, setForma] = useState<FormaPagamento>('pix');
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [salvando, iniciar] = useTransition();

  // Cada cobrança aberta começa com o valor dela e a data de hoje.
  const [vista, setVista] = useState<string | null>(null);
  if (aberto && cobranca && cobranca.id !== vista) {
    setVista(cobranca.id);
    setValor(cobranca.valor);
    setData(hoje());
    setForma(cobranca.forma ?? 'pix');
    setErro(null);
  }
  if (!aberto && vista) setVista(null);

  const confirmar = () => {
    if (!cobranca) return;
    iniciar(async () => {
      const r = await registrarPagamento({ id: cobranca.id, data, valor: valor ?? Number.NaN, forma });
      if (r.ok) aoFechar();
      else {
        setErro(r.erro);
        setTentativa(t => t + 1);
      }
    });
  };

  return (
    <Painel
      aberto={aberto}
      aoFechar={aoFechar}
      titulo="Registrar pagamento"
      rodape={
        <RodapePainel secundario={{ rotulo: 'Cancelar', acao: aoFechar }} primario={{ rotulo: 'Confirmar recebimento', acao: confirmar, ocupado: salvando }} />
      }
    >
      {cobranca && (
        <>
          <div className="mt-2 flex items-center gap-3.5 rounded-cartao bg-superficie p-4 shadow-card">
            <Avatar nome={cobranca.pacienteNome} foto={urlFoto(cobranca.pacienteId, cobranca.fotoVersao)} tamanho={44} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-semibold">{cobranca.pacienteNome}</p>
              <p className="text-[13px] text-tinta-2">
                vence em {dataCurta(cobranca.vencimento)} - {reais(cobranca.valor)}
              </p>
            </div>
          </div>
          <ErroFormulario erro={erro} tentativa={tentativa} />
          <Grupo titulo="Recebimento">
            <LinhaNumero rotulo="Valor recebido" valor={valor} aoMudar={setValor} prefixo="R$" moeda />
            <LinhaData rotulo="Recebido em" valor={data} aoMudar={v => v && setData(v)} />
            <Segmentado rotulo="Forma de pagamento" opcoes={FORMAS} valor={forma} aoMudar={setForma} />
          </Grupo>
        </>
      )}
    </Painel>
  );
}
