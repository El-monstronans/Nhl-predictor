import { ImageResponse } from 'next/og';

export const config = {
  runtime: 'edge',
};

export default function handler(req) {
  const { searchParams } = new URL(req.url);
  const size = Number(searchParams.get('size')) || 512;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#080e1a',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: size * 0.2,
          border: `${Math.round(size * 0.04)}px solid #38bdf8`,
          color: '#f8fafc',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: size * 0.28, fontWeight: 900, color: '#38bdf8', letterSpacing: '-2px' }}>
          NHL
        </div>
        <div style={{ fontSize: size * 0.11, fontWeight: 700, color: '#94a3b8', marginTop: size * 0.02 }}>
          DÉCISIFS
        </div>
      </div>
    ),
    { width: size, height: size }
  );
}
