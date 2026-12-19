import { ImageResponse } from 'next/og';

// Edge runtime: the Node build of @vercel/og builds a broken font path on Windows.
export const runtime = 'edge';

// Two interlocking rings. Only 3 sizes are served.
export async function GET(_: Request, { params }: { params: Promise<{ size: string }> }) {
  const px = Number((await params).size);
  if (![180, 192, 512].includes(px)) return new Response('Not found', { status: 404 });
  const r = px * 0.3, ring = px * 0.05;
  const circle = (left: number, color: string) => (
    <div style={{ position: 'absolute', top: px / 2 - r, left, width: r * 2, height: r * 2, borderRadius: r, border: `${ring}px solid ${color}` }} />
  );
  return new ImageResponse(
    (
      <div style={{ width: px, height: px, display: 'flex', position: 'relative', background: '#fbf7f2' }}>
        {circle(px * 0.5 - r * 1.35, '#e0634d')}
        {circle(px * 0.5 - r * 0.65, '#1f8a8a')}
      </div>
    ),
    { width: px, height: px },
  );
}
