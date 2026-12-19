import Link from 'next/link';
import type { Checkin, Person } from '@/lib/db';
import { COLORS, dayNum, fmtDate, progressPct, project } from '@/lib/stats';
import { Chart, type Series } from '@/components/Chart';

const kg = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
const pctText = (n: number) => `${Math.max(0, Math.round(n))}%`;

type Props = { meId: string; people: Person[]; checkins: Checkin[]; wedding: string | null; today: string; saved?: boolean };

export function HomeView({ meId, people, checkins, wedding, today, saved }: Props) {
  const rows = people
    .map((p, i) => {
      const mine = checkins.filter((c) => c.clerk_id === p.clerk_id);
      const start = p.start_kg ?? mine[0]?.weight_kg ?? null;
      const cur = mine[mine.length - 1]?.weight_kg ?? start; // before the first weigh-in, the start weight from Settings
      const goal = p.target_kg;
      const pct = start == null || cur == null || goal == null ? null : progressPct(start, cur, goal);
      const proj = goal == null || !mine.length ? null : project(mine, goal, wedding, today);
      // pace as % of the whole journey per week, so different body sizes compare fairly
      const pace = proj?.ratePerWeek != null && start != null && goal != null && start !== goal ? (-proj.ratePerWeek / (start - goal)) * 100 : null;
      return { p, color: COLORS[i % 2], mine, start, cur, goal, pct, proj, pace };
    })
    .sort((a, b) => Number(b.p.clerk_id === meId) - Number(a.p.clerk_id === meId));

  const ranked = rows.filter((r) => r.mine.length && r.pct != null).sort((a, b) => b.pct! - a.pct!);
  const paced = rows.filter((r) => r.pace != null).sort((a, b) => b.pace! - a.pace!);
  const daysLeft = wedding ? Math.round(dayNum(wedding) - dayNum(today)) : null;
  const tied = ranked.length > 1 && pctText(ranked[0].pct!) === pctText(ranked[1].pct!);

  const series: Series[] = rows
    .filter((r) => r.mine.length && r.goal != null)
    .map((r) => ({ name: r.p.name, color: r.color, points: r.mine.map((c) => ({ date: c.on_date, y: progressPct(r.start!, c.weight_kg, r.goal!) })) }));

  return (
    <>
      <div className="row">
        <h1>Sweat &amp; Vows</h1>
        {daysLeft != null && <span className="muted">{daysLeft > 0 ? `${daysLeft} days to go` : daysLeft === 0 ? 'Today!' : 'Married!'}</span>}
      </div>
      {saved && <div className="ok">Saved.</div>}
      {wedding == null && <p className="muted"><Link href="/settings">Set the wedding date</Link> to see the pace you need.</p>}

      {ranked.length > 1 && (
        <div className="card">
          <div>{tied ? <b>Neck and neck at {pctText(ranked[0].pct!)}</b> : <><b>{ranked[0].p.name} is ahead</b>, {pctText(ranked[0].pct!)} vs {pctText(ranked[1].pct!)}</>}</div>
          {paced.length > 1 && (
            <div className="muted">Faster in the last 4 weeks: {paced[0].p.name}, {paced[0].pace!.toFixed(1)}% of the way per week vs {paced[1].pace!.toFixed(1)}%</div>
          )}
        </div>
      )}

      <div className="twocol" style={{ marginBottom: 12 }}>
        {rows.map((r) => (
          <div className="card" key={r.p.clerk_id}>
            <div className="row">
              <h2><i className="dot" style={{ background: r.color }} />{r.p.name}</h2>
              <span className="muted">{r.mine.length ? fmtDate(r.mine[r.mine.length - 1].on_date) : r.cur != null ? 'start weight' : ''}</span>
            </div>
            {r.cur != null && <div className="big">{kg(r.cur)} kg</div>}
            {r.pct != null && (
              <>
                <div className="bar"><i style={{ width: `${Math.max(0, Math.min(100, r.pct))}%`, background: r.color }} /></div>
                <div className="row muted">
                  <span>{kg(r.start!)} → {kg(r.goal!)} kg</span>
                  <span>{pctText(r.pct)} there</span>
                </div>
              </>
            )}
            {r.cur != null && r.goal == null && <p className="muted"><Link href="/settings">Set a target weight</Link> to see progress.</p>}
            {r.proj && (
              <div className="stat">
                {r.proj.reached ? (
                  <b className="good">Target reached 🎉</b>
                ) : (
                  <>
                    <div><b>{kg(r.cur! - r.goal!)} kg to go</b></div>
                    <div className="muted">
                      {r.proj.ratePerWeek == null ? 'Pace shows after a week of weigh-ins' : `${r.proj.ratePerWeek <= 0 ? 'Losing' : 'Gaining'} ${kg(Math.abs(r.proj.ratePerWeek))} kg a week`}
                      {r.proj.neededPerWeek != null && `, need ${kg(r.proj.neededPerWeek)} kg a week`}
                    </div>
                    {r.proj.eta && <div className="muted">Target by {fmtDate(r.proj.eta)} at this pace</div>}
                    {r.proj.onTrack != null && (
                      <b className={r.proj.onTrack ? 'good' : 'bad'}>{r.proj.onTrack ? '✓ On track for the wedding' : '! Behind for the wedding'}</b>
                    )}
                  </>
                )}
              </div>
            )}
            {r.mine.length > 1 && (
              <div style={{ marginTop: 12 }}>
                <Chart series={[{ name: 'Weight', color: r.color, points: r.mine.map((c) => ({ date: c.on_date, y: c.weight_kg })) }]} unit="kg" goal={r.goal ?? undefined} height={150} />
              </div>
            )}
            {!r.mine.length && (r.p.clerk_id === meId
              ? <p className="muted"><Link href="/log">Log your first weigh-in</Link> to start the chart.</p>
              : <p className="muted">No weigh-ins yet.</p>)}
          </div>
        ))}
        {people.length < 2 && (
          <div className="card"><h2>Your partner</h2><p className="muted">Their card appears here after they sign in for the first time.</p></div>
        )}
      </div>

      <div className="card">
        <h2>Who is closer to their target</h2>
        <p className="muted" style={{ margin: '0 0 8px' }}>0% is the starting weight, 100% is the target. The higher line is ahead.</p>
        {series.length ? <Chart series={series} unit="%" goal={100} zero /> : <p className="muted">Needs a target weight and at least one weigh-in.</p>}
      </div>
    </>
  );
}
