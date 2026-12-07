import { DIAS_SEMANA_CURTOS, MESES_CURTOS, partes } from '@/lib/calendario';
import { cn } from '@/lib/cn';
import { dataPilula } from '@/lib/formato';
import type { MapaCalor } from '@/lib/mapa-calor';

/** Linhas do mapa: 0 = segunda ... 6 = domingo (DIAS_SEMANA_CURTOS começa no domingo). */
const ROTULO_LINHA = (d: number) => DIAS_SEMANA_CURTOS[(d + 1) % 7];

/** "2 comparecimentos, 1 falta", "nenhum atendimento". */
function balaoDia(n: number, faltas: number) {
  const itens = [];
  if (n) itens.push(`${n} ${n === 1 ? 'comparecimento' : 'comparecimentos'}`);
  if (faltas) itens.push(`${faltas} ${faltas === 1 ? 'falta' : 'faltas'}`);
  return itens.length ? itens.join(', ') : 'nenhum atendimento';
}

/**
 * Mapa de calor dos atendimentos (referência "tarefas concluídas"): semanas em
 * colunas, dias da semana em linhas, cinco tons do vazio ao cheio. Dias que
 * ainda não chegaram ficam em contorno tracejado. As células surgem coluna por
 * coluna; no hover, as outras esmaecem e o balão mostra o dia.
 */
export function MapaDeCalor({ mapa, hoje }: { mapa: MapaCalor; hoje: string }) {
  const ano = Number(hoje.slice(0, 4));
  const colunas = mapa.semanas.length;
  // Rótulo do mês embaixo da primeira semana que começa nele.
  const meses = mapa.semanas.map((dias, i) => {
    const mes = partes(dias[0].iso)!.mes;
    const anterior = i > 0 ? partes(mapa.semanas[i - 1][0].iso)!.mes : -1;
    return mes !== anterior ? MESES_CURTOS[mes] : '';
  });
  return (
    <div>
      <p className="sr-only">
        {mapa.total} comparecimentos nas últimas {colunas} semanas.
      </p>
      <div className="flex gap-2">
        {/* Dias da semana à esquerda */}
        <div className="grid shrink-0 gap-1 pr-1" style={{ gridTemplateRows: `repeat(${mapa.linhas.length}, 16px)` }} aria-hidden="true">
          {mapa.linhas.map(d => (
            <span key={d} className="text-[11px] leading-4 text-tinta-nav">
              {ROTULO_LINHA(d)}
            </span>
          ))}
        </div>
        <div className="mapa-calor min-w-0 flex-1" aria-hidden="true">
          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${mapa.linhas.length}, 16px)`, gridAutoFlow: 'column' }}
          >
            {mapa.semanas.map((dias, s) =>
              mapa.linhas.map(d => {
                const dia = dias[d];
                return (
                  <span key={dia.iso} className="alvo relative">
                    <span
                      className={cn(
                        'celula celula-surge block h-4 rounded-pilula',
                        dia.futuro ? 'calor-futuro' : `calor-${dia.nivel}`,
                        dia.iso === hoje && 'ring-2 ring-tinta ring-offset-2 ring-offset-superficie',
                      )}
                      style={{ animationDelay: `${s * 28}ms` }}
                    />
                    <span className="balao">
                      {dia.iso === hoje ? 'hoje' : dataPilula(dia.iso, ano)}
                      {dia.futuro
                        ? ' - ainda não chegou'
                        : ` - ${balaoDia(dia.n, dia.faltas)}`}
                    </span>
                  </span>
                );
              }),
            )}
          </div>
          <div className="mt-2 grid gap-1" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}>
            {meses.map((m, i) => (
              <span key={i} className="text-[11px] whitespace-nowrap text-tinta-nav">
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Legenda "menos / mais" da referência. */
export function LegendaCalor() {
  return (
    <span className="flex items-center gap-2" aria-hidden="true">
      <span className="text-[12px] text-tinta-nav">menos</span>
      <span className="inline-flex gap-0.5">
        {/* Dia com atendimento começa no nível 2 (lib/mapa-calor.ts): a legenda mostra os tons que aparecem. */}
        {[0, 2, 3, 4].map(n => (
          <span key={n} className={cn('h-3 w-2 rounded-[4px]', `calor-${n}`)} />
        ))}
      </span>
      <span className="text-[12px] text-tinta-nav">mais</span>
    </span>
  );
}
