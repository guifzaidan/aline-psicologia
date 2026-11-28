import { ImageResponse } from 'next/og';

/** Ícone do app: "A." branco sobre preto, no estilo da marca. */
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
          fontSize: Math.round(tamanho * 0.5),
          fontWeight: 800,
          letterSpacing: '-0.04em',
        }}
      >
        A.
      </div>
    ),
    { width: tamanho, height: tamanho },
  );
}
