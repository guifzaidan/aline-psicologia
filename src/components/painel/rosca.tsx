import type { ReactNode } from 'react';

export interface FatiaRosca {
  chave: string;
  rotulo: string;
  valor: number;
  /** Classe de cor do traço (stroke-*). */
  cor: string;
}

/**
 * Rosca monocromática (sexo dos pacientes): cada fatia se desenha em sequência
 * (`.rosca-fatia` em globals.css), com um respiro entre elas e o total no meio.
 */
export function Rosca({ fatias, centro, tamanho = 148 }: { fatias: FatiaRosca[]; centro: ReactNode; tamanho?: number }) {
  const raio = 52;
  const espessura = 16;
  const volta = 2 * Math.PI * raio;
  const total = fatias.reduce((s, f) => s + f.valor, 0) || 1;
  const visiveis = fatias.filter(f => f.valor > 0);
  const respiro = visiveis.length > 1 ? 4 : 0;
  // Onde cada fatia começa: a soma das anteriores.
  const pedacos = visiveis.map((f, i) => {
    const tam = (f.valor / total) * volta;
    const inicio = visiveis.slice(0, i).reduce((s, a) => s + (a.valor / total) * volta, 0);
    return { ...f, tam, inicio };
  });
  return (
    <div className="relative shrink-0" style={{ width: tamanho, height: tamanho }}>
      <svg
        viewBox="0 0 128 128"
        width={tamanho}
        height={tamanho}
        className="-rotate-90"
        role="img"
        aria-label={fatias.map(f => `${f.valor} ${f.rotulo}`).join(', ')}
      >
        <circle cx="64" cy="64" r={raio} fill="none" strokeWidth={espessura} className="stroke-trilho" />
        {pedacos.map(({ tam, inicio, ...f }, i) => {
          return (
            <circle
              key={f.chave}
              cx="64"
              cy="64"
              r={raio}
              fill="none"
              strokeWidth={espessura}
              strokeLinecap="butt"
              className={`rosca-fatia ${f.cor}`}
              strokeDasharray={`${Math.max(tam - respiro, 0.01)} ${volta}`}
              strokeDashoffset={-inicio}
              style={{ animationDelay: `${i * 220}ms`, ['--volta' as string]: volta }}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{centro}</div>
    </div>
  );
}
