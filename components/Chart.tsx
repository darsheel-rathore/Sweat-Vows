import { dayNum, fmtDate } from '@/lib/stats';

export type Series = { name: string; color: string; points: { date: string; y: number }[] };

// Dependency-free SVG line chart. Server-rendered, no JS shipped to the phone.
export function Chart({ series, unit = '', goalY, xMaxDate }: { series: Series[]; unit?: string; goalY?: number; xMaxDate?: string | null }) {
  const all = series.flatMap((s) => s.points);
  if (all.length === 0) return <p className="muted">No entries yet.</p>;

  const W = 340, H = 190, L = 38, R = 10, T = 10, B = 24;
  const xs = all.map((p) => dayNum(p.date));
  const x0 = Math.min(...xs);
  const x1 = Math.max(Math.max(...xs), xMaxDate ? dayNum(xMaxDate) : -Infinity, x0 + 1);
  const ys = [...all.map((p) => p.y), ...(goalY != null ? [goalY] : [])];
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (y1 - y0 < 1) { y0 -= 0.5; y1 += 0.5; }
  const pad = (y1 - y0) * 0.1; y0 -= pad; y1 += pad;

  const X = (d: string) => L + ((dayNum(d) - x0) / (x1 - x0)) * (W - L - R);
  const Y = (v: number) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const ticks = [0, 1, 2, 3].map((i) => y0 + ((y1 - y0) * i) / 3);
  const lastDate = new Date(x1 * 864e5).toISOString().slice(0, 10);
  const firstDate = new Date(x0 * 864e5).toISOString().slice(0, 10);

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Line chart" style={{ width: '100%', height: 'auto' }}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} stroke="#e8e0d6" />
            <text x={L - 5} y={Y(t) + 3} textAnchor="end" fontSize="9" fill="#8a8178">{Math.round(t * 10) / 10}</text>
          </g>
        ))}
        {goalY != null && <line x1={L} x2={W - R} y1={Y(goalY)} y2={Y(goalY)} stroke="#5b5148" strokeDasharray="4 3" />}
        {series.map((s) => (
          <g key={s.name}>
            {s.points.length > 1 && (
              <polyline fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={s.points.map((p) => `${X(p.date)},${Y(p.y)}`).join(' ')} />
            )}
            {s.points.map((p, i) => (
              <circle key={i} cx={X(p.date)} cy={Y(p.y)} r={i === s.points.length - 1 ? 4 : 2} fill={s.color} />
            ))}
          </g>
        ))}
        <text x={L} y={H - 7} fontSize="9" fill="#8a8178">{fmtDate(firstDate)}</text>
        <text x={W - R} y={H - 7} fontSize="9" fill="#8a8178" textAnchor="end">{fmtDate(lastDate)}</text>
      </svg>
      <div className="legend">
        {series.map((s) => (
          <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>
        ))}
        {goalY != null && <span><i style={{ background: '#5b5148' }} />Goal</span>}
        {unit && <span className="muted">{unit}</span>}
      </div>
    </div>
  );
}
