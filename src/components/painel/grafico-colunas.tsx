import { cn } from '@/lib/cn';

export interface ColunaGrafico {
  chave: string;
  /** Rótulo embaixo da coluna ("nov", "seg"). */
  rotulo: string;
  valor: number;
  /** Texto do balão e do leitor de tela ("R$ 2.720,00 recebidos em novembro"). */
  descricao: string;
  balao: string;
  /** Texto curto dentro da coluna em destaque ("2,7 mil"). */
  dentro?: string;
}

/**
 * Colunas em pílula da referência ("horas apontadas"): a coluna em destaque em
 * preto com o valor dentro, as outras em cinza. Sobem em cascata com mola; no
 * hover ou foco, a coluna escurece, as outras esmaecem e o balão mostra o valor
 * (regras `.grafico` em globals.css).
 */
export function GraficoColunas({ colunas, destaque, altura = 132 }: { colunas: ColunaGrafico[]; destaque?: string; altura?: number }) {
  const maximo = Math.max(...colunas.map(c => c.valor), 1);
  return (
    <div>
      <div className="grafico flex items-end gap-2" style={{ height: altura }}>
        {colunas.map(c => {
          const ativo = c.chave === destaque;
          const h = Math.max(Math.round((c.valor / maximo) * altura), 14);
          return (
            <div
              key={c.chave}
              tabIndex={0}
              aria-label={c.descricao}
              className="alvo foco relative flex h-full flex-1 items-end justify-center rounded-2xl outline-none"
            >
              <span className="balao" aria-hidden="true">
                {c.balao}
              </span>
              <div
                className={cn('coluna flex w-full max-w-10 items-center justify-center rounded-pilula', ativo ? 'ativa bg-tinta' : 'bg-trilho')}
                style={{ height: h }}
              >
                {ativo && c.dentro && h >= 26 && (
                  <span className="text-[10px] font-bold whitespace-nowrap text-sobre-tinta tabular-nums">{c.dentro}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2" aria-hidden="true">
        {colunas.map(c => (
          <span
            key={c.chave}
            className={cn(
              'flex-1 rounded-pilula py-[3px] text-center text-[12px]',
              c.chave === destaque ? 'bg-sutil font-bold text-tinta' : 'text-tinta-nav',
            )}
          >
            {c.rotulo}
          </span>
        ))}
      </div>
    </div>
  );
}
