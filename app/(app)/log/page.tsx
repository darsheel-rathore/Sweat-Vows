import { gate } from '@/lib/auth';
import { loadAll } from '@/lib/db';
import { MEASURES } from '@/lib/measures';
import { fmtDate, todayIST } from '@/lib/stats';
import { deleteCheckin, saveCheckin } from '@/app/actions';
import { ActionForm } from '@/components/ActionForm';
import { SubmitButton } from '@/components/SubmitButton';

export const dynamic = 'force-dynamic';
const ERR: Record<string, string> = { date: 'Pick a valid date, not in the future.', weight: 'Enter a weight between 20 and 400 kg.', save: 'Could not save. Try again.' };

export default async function Log({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const me = await gate();
  const { people, checkins } = await loadAll();
  const mine = checkins.filter((c) => c.clerk_id === me.id);
  const last = mine[mine.length - 1];
  const lastMeasure = (k: string) => [...mine].reverse().find((c) => c.measures[k] != null)?.measures[k];

  return (
    <>
      <h1>Log</h1>
      {e && <div className="err">{ERR[e] ?? 'Something went wrong.'}</div>}
      <ActionForm action={saveCheckin} className="card">
        {me.role === 'admin' && (
          <>
            <label htmlFor="forId">For</label>
            <select id="forId" name="forId" defaultValue={me.id}>
              {people.map((p) => <option key={p.clerk_id} value={p.clerk_id}>{p.name}</option>)}
            </select>
          </>
        )}
        <div className="grid2">
          <div>
            <label htmlFor="date">Date</label>
            <input id="date" name="date" type="date" defaultValue={todayIST()} max={todayIST()} required />
          </div>
          <div>
            <label htmlFor="weight">Weight (kg)</label>
            <input id="weight" name="weight" type="number" inputMode="decimal" step="0.1" min="20" max="400" placeholder={last ? String(last.weight_kg) : ''} required />
          </div>
        </div>
        <details>
          <summary>Weekly measurements (cm), optional</summary>
          <div className="grid2">
            {MEASURES.map((m) => (
              <div key={m.key}>
                <label htmlFor={m.key}>{m.label}</label>
                <input id={m.key} name={m.key} type="number" inputMode="decimal" step="0.1" min="5" max="300" placeholder={lastMeasure(m.key) != null ? String(lastMeasure(m.key)) : ''} />
              </div>
            ))}
          </div>
        </details>
        <SubmitButton>Save check-in</SubmitButton>
      </ActionForm>

      <div className="card">
        <h2>Your recent entries</h2>
        {mine.length === 0 && <p className="muted">Nothing yet.</p>}
        <div className="list">
          {[...mine].reverse().slice(0, 10).map((c) => (
            <div key={c.id}>
              <span>{fmtDate(c.on_date)} · <b>{c.weight_kg} kg</b>{Object.keys(c.measures).length > 0 && <span className="muted"> · +{Object.keys(c.measures).length} measures</span>}</span>
              <ActionForm action={deleteCheckin}>
                <input type="hidden" name="id" value={c.id} />
                <SubmitButton className="btn small" busy="Deleting…" aria-label={`Delete entry for ${c.on_date}`}>Delete</SubmitButton>
              </ActionForm>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
