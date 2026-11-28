import { ImageResponse } from 'next/og';
import { CEREBRO } from './marca';

/** Ícone do app: o cérebro da marca em branco sobre preto. Fora da página, então cor fixa. */
export function desenharIcone(tamanho: number, raio = 0) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#111111',
          color: '#ffffff',
          borderRadius: raio,
        }}
      >
        {/* 66% do quadrado: sobra a margem que o ícone "maskable" do Android pode cortar. */}
        <svg
          width={Math.round(tamanho * 0.66)}
          height={Math.round(tamanho * 0.66)}
          viewBox="0 0 32 32"
          fill="none"
          stroke="#ffffff"
          strokeWidth={tamanho <= 64 ? 2.6 : 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {CEREBRO.map(d => (
            <path key={d} d={d} />
          ))}
        </svg>
      </div>
    ),
    { width: tamanho, height: tamanho },
  );
}
