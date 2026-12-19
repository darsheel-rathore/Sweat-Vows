import { UserButton } from '@clerk/nextjs';
import { gate } from '@/lib/auth';
import { loadAll } from '@/lib/db';
import { saveProfile, saveWedding } from '@/app/actions';
import { ActionForm } from '@/components/ActionForm';
import { SubmitButton } from '@/components/SubmitButton';

export const dynamic = 'force-dynamic';

export default async function Settings({ searchParams }: { searchParams: Promise<{ saved?: string; e?: string }> }) {
  const sp = await searchParams;
  const me = await gate();
  const { people, wedding } = await loadAll();
  const editable = people.filter((p) => me.role === 'admin' || p.clerk_id === me.id);

  return (
    <>
      <div className="row">
        <h1>Settings</h1>
        <UserButton />
      </div>
      {sp.saved && <div className="ok">Saved.</div>}
      {sp.e && <div className="err">Check the name and weights (20–400 kg).</div>}

      <ActionForm action={saveWedding} className="card">
        <h2>Wedding date</h2>
        {me.role === 'admin' ? (
          <>
            <input name="wedding" type="date" defaultValue={wedding ?? ''} aria-label="Wedding date" />
            <SubmitButton>Save date</SubmitButton>
          </>
        ) : (
          <p className="muted">{wedding ?? 'Not set'} (only the admin can change this)</p>
        )}
      </ActionForm>

      {editable.map((p) => (
        <ActionForm action={saveProfile} className="card" key={p.clerk_id}>
          <input type="hidden" name="forId" value={p.clerk_id} />
          <h2>{p.clerk_id === me.id ? 'You' : p.name}</h2>
          <label htmlFor={`n-${p.clerk_id}`}>Display name</label>
          <input id={`n-${p.clerk_id}`} name="name" defaultValue={p.name} required maxLength={40} />
          <div className="grid2">
            <div>
              <label htmlFor={`s-${p.clerk_id}`}>Start weight (kg)</label>
              <input id={`s-${p.clerk_id}`} name="start" type="number" inputMode="decimal" step="0.1" defaultValue={p.start_kg ?? ''} placeholder="first weigh-in" />
            </div>
            <div>
              <label htmlFor={`g-${p.clerk_id}`}>Target weight (kg)</label>
              <input id={`g-${p.clerk_id}`} name="goal" type="number" inputMode="decimal" step="0.1" defaultValue={p.target_kg ?? ''} />
            </div>
          </div>
          <SubmitButton>Save</SubmitButton>
        </ActionForm>
      ))}
    </>
  );
}
