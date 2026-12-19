'use client';

import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { dayNum, fmtDate, niceTicks } from '@/lib/stats';

export type Series = { name: string; color: string; points: { date: string; y: number }[] };

const W = 340, L = 34, R = 12, T = 16, B = 22;
const round1 = (n: number) => Math.round(n * 10) / 10;

// Dependency-free SVG line chart. Touch or hover to read any day; values show in the legend
// so a finger never covers them.
export function Chart({ series, unit = '', goal, zero, height = 200 }: { series: Series[]; unit?: string; goal?: number; zero?: boolean; height?: number }) {
  const [day, setDay] = useState<string | null>(null);
  const all = series.flatMap((s) => s.points);
  if (all.length === 0) return <p className="muted">No entries yet.</p>;

  const H = height;
  const dates = [...new Set(all.map((p) => p.date))].sort();
  const x0 = dayNum(dates[0]);
  const x1 = Math.max(dayNum(dates[dates.length - 1]), x0 + 7);
  const ys = all.map((p) => p.y).concat(goal ?? [], zero ? 0 : []);
  const ticks = niceTicks(Math.min(...ys), Math.max(...ys));
  const y0 = ticks[0], y1 = ticks[ticks.length - 1];

  const X = (d: string) => L + ((dayNum(d) - x0) / (x1 - x0)) * (W - L - R);
  const Y = (v: number) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const val = (n: number) => `${round1(n)}${unit === '%' ? '%' : unit && ` ${unit}`}`;
  // The entry on the chosen day, or the latest one before it.
  const at = (s: Series) => [...s.points].reverse().find((p) => !day || p.date <= day);

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * W;
    setDay(dates.reduce((a, b) => (Math.abs(X(b) - x) < Math.abs(X(a) - x) ? b : a)));
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = day ? dates.indexOf(day) : dates.length - 1;
    setDay(dates[Math.max(0, Math.min(dates.length - 1, i + step))]);
  };
  const label = series.map((s) => { const p = at(s); return p ? `${s.name} ${val(p.y)} on ${fmtDate(p.date)}` : `${s.name} no entries`; }).join(', ');

  return (
    <div>
      <svg className="plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Line chart. ${label}`} tabIndex={0}
        onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setDay(null)} onKeyDown={onKey} onBlur={() => setDay(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} stroke="#eee7de" />
            <text x={L - 6} y={Y(t) + 4} textAnchor="end">{t}</text>
          </g>
        ))}
        {goal != null && (
          <>
            <line x1={L} x2={W - R} y1={Y(goal)} y2={Y(goal)} stroke="#6f665d" strokeWidth="1.5" strokeDasharray="6 4" />
            <text x={W - R} y={Y(goal) - 5} textAnchor="end">Target {val(goal)}</text>
          </>
        )}
        {day && <line x1={X(day)} x2={X(day)} y1={T} y2={H - B} stroke="#8a8178" />}
        {series.map((s, i) => s.points.length > 0 && (
          <g key={i}>
            {s.points.length > 1 && (
              <>
                {series.length === 1 && (
                  <polygon fill={s.color} opacity="0.1" points={`${X(s.points[0].date)},${H - B} ${s.points.map((p) => `${X(p.date)},${Y(p.y)}`).join(' ')} ${X(s.points[s.points.length - 1].date)},${H - B}`} />
                )}
                <polyline fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" points={s.points.map((p) => `${X(p.date)},${Y(p.y)}`).join(' ')} />
              </>
            )}
            {[at(s)].map((p) => p && <circle key="dot" cx={X(p.date)} cy={Y(p.y)} r="5" fill={s.color} stroke="#fff" strokeWidth="2" />)}
          </g>
        ))}
        <text x={L} y={H - 5}>{fmtDate(dates[0])}</text>
        {dates.length > 1 && dayNum(dates[dates.length - 1]) - x0 >= (x1 - x0) * 0.6 && (
          <text x={X(dates[dates.length - 1])} y={H - 5} textAnchor="end">{fmtDate(dates[dates.length - 1])}</text>
        )}
      </svg>
      <div className="legend">
        {series.map((s, i) => {
          const p = at(s);
          return <span key={i}><i style={{ background: s.color }} />{s.name}<b>{p ? val(p.y) : '–'}</b></span>;
        })}
        <span className="muted">{day ? fmtDate(day) : 'latest'}</span>
      </div>
    </div>
  );
}
