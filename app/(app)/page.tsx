import Link from 'next/link';
import { gate } from '@/lib/auth';
import { loadAll } from '@/lib/db';
import { dayNum, fmtDate, progressPct, project, todayIST } from '@/lib/stats';
import { Chart, type Series } from '@/components/Chart';

export const dynamic = 'force-dynamic';
const COLORS = ['#e0634d', '#1f8a8a'];
const kg = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

export default async function Home({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const me = await gate();
  const { people, checkins, wedding } = await loadAll();
  const today = todayIST();

  const rows = people
    .map((p, i) => {
      const mine = checkins.filter((c) => c.clerk_id === p.clerk_id);
      if (!mine.length) return { p, color: COLORS[i % 2], mine, empty: true as const };
      const start = p.start_kg ?? mine[0].weight_kg;
      const cur = mine[mine.length - 1].weight_kg;
      const goal = p.target_kg;
      const pct = goal == null ? null : progressPct(start, cur, goal);
      const proj = goal == null ? null : project(mine, goal, wedding, today);
      // pace as % of the whole journey per week, so different body sizes compare fairly
      const pace = proj?.ratePerWeek != null && goal != null && start !== goal ? (-proj.ratePerWeek / (start - goal)) * 100 : null;
      return { p, color: COLORS[i % 2], mine, empty: false as const, start, cur, goal, pct, proj, pace };
    })
    .sort((a, b) => Number(b.p.clerk_id === me.id) - Number(a.p.clerk_id === me.id));

  const full = rows.filter((r) => !r.empty);
  const ranked = full.filter((r) => r.pct != null).sort((a, b) => b.pct! - a.pct!);
  const paced = full.filter((r) => r.pace != null).sort((a, b) => b.pace! - a.pace!);
  const daysLeft = wedding ? Math.round(dayNum(wedding) - dayNum(today)) : null;

  const series: Series[] = full
    .filter((r) => r.goal != null)
    .map((r) => ({ name: r.p.name, color: r.color, points: r.mine.map((c) => ({ date: c.on_date, y: progressPct(r.start!, c.weight_kg, r.goal!) })) }));

  return (
    <>
      <div className="row">
        <h1>Sweat &amp; Vows</h1>
        {daysLeft != null && <span className="muted">{daysLeft > 0 ? `${daysLeft} days to go` : daysLeft === 0 ? 'Today!' : 'Married!'}</span>}
      </div>
      {saved && <div className="ok">Saved.</div>}
      {wedding == null && <p className="muted"><Link href="/settings">Set the wedding date</Link> to see pace targets.</p>}

      {ranked.length > 1 && (
        <div className="card">
          <div><b>Ahead:</b> {ranked[0].p.name} ({Math.max(0, Math.round(ranked[0].pct!))}% vs {Math.max(0, Math.round(ranked[1].pct!))}%)</div>
          {paced.length > 1 && (
            <div><b>Faster lately:</b> {paced[0].p.name} ({paced[0].pace!.toFixed(1)}% vs {paced[1].pace!.toFixed(1)}% of the journey per week)</div>
          )}
        </div>
      )}

      <div className="twocol" style={{ marginBottom: 12 }}>
        {rows.map((r) =>
          r.empty ? (
            <div className="card" key={r.p.clerk_id}>
              <h2>{r.p.name}</h2>
              <p className="muted">No weigh-ins yet. <Link href="/log">Log the first one.</Link></p>
            </div>
          ) : (
            <div className="card" key={r.p.clerk_id}>
              <div className="row">
                <h2 style={{ color: r.color }}>{r.p.name}</h2>
                <span className="muted">{fmtDate(r.mine[r.mine.length - 1].on_date)}</span>
              </div>
              <div className="big">{kg(r.cur)} kg</div>
              {r.goal == null ? (
                <p className="muted"><Link href="/settings">Set a target weight</Link> to see progress.</p>
              ) : (
                <>
                  <div className="bar"><i style={{ width: `${Math.max(0, Math.min(100, r.pct!))}%`, background: r.color }} /></div>
                  <div className="row muted">
                    <span>{kg(r.start)} â†’ {kg(r.goal)} kg</span>
                    <span>{Math.max(0, Math.round(r.pct!))}%</span>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    {r.proj!.reached ? (
                      <b className="good">Target reached ðŸŽ‰</b>
                    ) : (
                      <>
                        <div>{kg(r.cur - r.goal)} kg to go</div>
                        <div className="muted">
                          Pace: {r.proj!.ratePerWeek == null ? 'need 1+ week of data' : `${kg(Math.abs(r.proj!.ratePerWeek))} kg/week ${r.proj!.ratePerWeek < 0 ? 'down' : 'UP'}`}
                          {r.proj!.neededPerWeek != null && ` (need ${kg(r.proj!.neededPerWeek)})`}
                        </div>
                        {r.proj!.eta && <div className="muted">At this pace: {fmtDate(r.proj!.eta)}</div>}
                        {r.proj!.onTrack != null && (
                          <b className={r.proj!.onTrack ? 'good' : 'bad'}>{r.proj!.onTrack ? 'On track for the wedding' : 'Behind for the wedding'}</b>
                        )}
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          ),
        )}
      </div>

      <div className="card">
        <h2>Progress to target</h2>
        <Chart series={series} unit="% of the way" goalY={100} xMaxDate={wedding} />
      </div>
    </>
  );
}
