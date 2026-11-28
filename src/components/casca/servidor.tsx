import 'server-only';
// Pedaços da casca que leem o banco (ficam atrás de <Suspense> no layout).
import { IconCheckCirculo } from '@/components/icons';
import { Vazio } from '@/components/ui/vazio';
import { ListaCobrancas } from '@/components/cobrancas/lista-cobrancas';
import { resumoCasca } from '@/lib/servidor/casca';
import { BotaoConta, BotaoSino, Contagem } from './sino';

export async function SinoServidor({ claro = true }: { claro?: boolean }) {
  const r = await resumoCasca();
  if (!r) return null;
  const atrasadas = r.cobrarAgora.filter(c => c.vencimento < r.hoje);
  const deHoje = r.cobrarAgora.filter(c => c.vencimento === r.hoje);
  return (
    <BotaoSino n={r.cobrarAgora.length} claro={claro}>
      {r.cobrarAgora.length === 0 ? (
        <div className="mt-2 rounded-card bg-superficie shadow-card">
          <Vazio Icone={IconCheckCirculo} titulo="Tudo em dia" texto="Nenhuma cobrança atrasada ou vencendo hoje. Quando houver, o aviso chega aqui e no celular às 8h." />
        </div>
      ) : (
        [
          { titulo: 'Vencem hoje', lista: deHoje },
          { titulo: 'Em atraso', lista: atrasadas },
        ]
          .filter(g => g.lista.length)
          .map(g => (
            <section key={g.titulo} className="mt-4 first:mt-2">
              <h3 className="mb-2 px-2 text-[13px] font-semibold text-tinta-2">
                {g.titulo} ({g.lista.length})
              </h3>
              <div className="rounded-cartao bg-superficie px-4 shadow-card">
                <ListaCobrancas cobrancas={g.lista} hoje={r.hoje} config={r.config} />
              </div>
            </section>
          ))
      )}
    </BotaoSino>
  );
}

export async function ContagemServidor() {
  const r = await resumoCasca();
  return r ? <Contagem n={r.cobrarAgora.length} /> : null;
}

export async function ContaServidor() {
  const r = await resumoCasca();
  return r ? <BotaoConta nome={r.config.nome} /> : null;
}
