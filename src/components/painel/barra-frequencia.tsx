import type { Frequencia } from '@/lib/dominio';

const TRECHOS: { chave: Frequencia; rotulo: string; cor: string }[] = [
  { chave: 'semanal', rotulo: 'semanais', cor: 'bg-tinta' },
  { chave: 'quinzenal', rotulo: 'quinzenais', cor: 'bg-calor-3' },
  { chave: 'mensal', rotulo: 'mensais', cor: 'bg-calor-1' },
];

/** Pacientes ativos por frequência: barra segmentada em tons de cinza, com legenda e números. */
export function BarraFrequencia({ porFrequencia }: { porFrequencia: Record<Frequencia, number> }) {
  const total = TRECHOS.reduce((s, t) => s + porFrequencia[t.chave], 0) || 1;
  return (
    <div>
      <div
        className="flex h-3.5 gap-1 overflow-hidden rounded-pilula"
        role="img"
        aria-label={TRECHOS.map(t => `${porFrequencia[t.chave]} ${t.rotulo}`).join(', ')}
      >
        {TRECHOS.filter(t => porFrequencia[t.chave] > 0).map((t, i) => (
          <span
            key={t.chave}
            className={`segmento h-full rounded-pilula ${t.cor}`}
            style={{ width: `${(porFrequencia[t.chave] / total) * 100}%`, animationDelay: `${i * 90}ms` }}
          />
        ))}
      </div>
      <ul className="mt-4 flex flex-col gap-2.5">
        {TRECHOS.map(t => (
          <li key={t.chave} className="flex items-center gap-2.5 text-[13px]">
            <span className={`size-2.5 rounded-pilula ${t.cor}`} aria-hidden="true" />
            <span className="text-tinta-2">{t.rotulo}</span>
            <span className="ml-auto font-semibold tabular-nums">{porFrequencia[t.chave]}</span>
            <span className="w-10 text-right text-[12px] text-tinta-nav tabular-nums">{Math.round((porFrequencia[t.chave] / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
