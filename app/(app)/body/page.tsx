import Link from 'next/link';
import { gate } from '@/lib/auth';
import { loadAll } from '@/lib/db';
import { MEASURES } from '@/lib/measures';
import { Chart } from '@/components/Chart';

export const dynamic = 'force-dynamic';
const COLORS = ['#e0634d', '#1f8a8a'];

export default async function Body({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  await gate();
  const { people, checkins } = await loadAll();
  const sel = MEASURES.find((x) => x.key === m) ?? MEASURES[0];

  // first -> latest value of one measure for one person
  const span = (id: string, key: string) => {
    const vals = checkins.filter((c) => c.clerk_id === id && c.measures[key] != null).map((c) => c.measures[key]);
    return vals.length ? { first: vals[0], last: vals[vals.length - 1] } : null;
  };

  const series = people.map((p, i) => ({
    name: p.name,
    color: COLORS[i % 2],
    points: checkins.filter((c) => c.clerk_id === p.clerk_id && c.measures[sel.key] != null).map((c) => ({ date: c.on_date, y: c.measures[sel.key] })),
  }));

  return (
    <>
      <h1>Body</h1>
      <div className="chips">
        {MEASURES.map((m) => (
          <Link key={m.key} href={`/body?m=${m.key}`} className={m.key === sel.key ? 'on' : ''}>{m.label}</Link>
        ))}
      </div>
      <div className="card">
        <h2>{sel.label}</h2>
        <Chart series={series} unit="cm" />
      </div>

      <div className="card">
        <h2>Change since the first entry</h2>
        <div className="list">
          {MEASURES.map((m) => (
            <Link key={m.key} href={`/body?m=${m.key}`} className="row-link">
              <div>
                <span>{m.label}</span>
                <span style={{ display: 'flex', gap: 14 }}>
                  {people.map((p, i) => {
                    const s = span(p.clerk_id, m.key);
                    if (!s) return <span key={p.clerk_id} className="muted">{p.name}: –</span>;
                    const d = Math.round((s.last - s.first) * 10) / 10;
                    const cls = d === 0 || m.want === 'any' ? '' : (m.want === 'down') === (d < 0) ? 'good' : 'bad';
                    return <span key={p.clerk_id} className={cls} style={cls ? undefined : { color: COLORS[i % 2] }}>{p.name}: {d > 0 ? '+' : ''}{d}</span>;
                  })}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
