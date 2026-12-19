import { createClient } from '@supabase/supabase-js';

export type Person = { clerk_id: string; name: string; start_kg: number | null; target_kg: number | null; created_at: string };
export type Checkin = { id: string; clerk_id: string; on_date: string; weight_kg: number; measures: Record<string, number> };

// No generated DB types: rows are cast to Person/Checkin in loadAll().
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Client = ReturnType<typeof createClient<any>>;
let client: Client | null = null;

// Service-role client: server only. no-store so Next never serves a stale read.
export function db() {
  if (!client) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    client = createClient<any>(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false },
      global: { fetch: (u, i) => fetch(u, { ...i, cache: 'no-store' }) },
    });
  }
  return client;
}

export async function loadAll() {
  const [p, c, s] = await Promise.all([
    db().from('people_sweat_vows').select('*').order('created_at'),
    db().from('checkins_sweat_vows').select('*').order('on_date'),
    db().from('app_settings_sweat_vows').select('wedding_date').eq('id', 1).maybeSingle(),
  ]);
  return {
    people: (p.data ?? []).map((r) => ({ ...r, start_kg: r.start_kg == null ? null : Number(r.start_kg), target_kg: r.target_kg == null ? null : Number(r.target_kg) })) as Person[],
    checkins: (c.data ?? []).map((r) => ({ ...r, weight_kg: Number(r.weight_kg) })) as Checkin[],
    wedding: (s.data?.wedding_date as string | null) ?? null,
  };
}
