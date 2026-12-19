'use server';

// Each action returns the path to open next; components/ActionForm.tsx navigates there.

import { revalidatePath } from 'next/cache';
import { gate } from '@/lib/auth';
import { db } from '@/lib/db';
import { MEASURE_KEYS } from '@/lib/measures';
import { todayIST } from '@/lib/stats';

const num = (v: FormDataEntryValue | null) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
};

/** Members act only on themselves; admin may act on anyone. Never trust the form's id for members. */
function target(me: { id: string; role: string }, formId: FormDataEntryValue | null) {
  return me.role === 'admin' && typeof formId === 'string' && formId ? formId : me.id;
}

export async function saveCheckin(fd: FormData) {
  const me = await gate(true);
  const who = target(me, fd.get('forId'));
  const date = String(fd.get('date') ?? '');
  const weight = num(fd.get('weight'));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > todayIST()) return '/log?e=date';
  if (weight == null || !(weight >= 20 && weight <= 400)) return '/log?e=weight';

  const fresh: Record<string, number> = {};
  for (const k of MEASURE_KEYS) {
    const v = num(fd.get(k));
    if (v != null && v >= 5 && v <= 300) fresh[k] = v;
  }
  // Merge so a second same-day entry with blank boxes doesn't wipe earlier measurements.
  const { data: old } = await db().from('checkins_sweat_vows').select('measures').eq('clerk_id', who).eq('on_date', date).maybeSingle();
  const { error } = await db().from('checkins_sweat_vows').upsert(
    { clerk_id: who, on_date: date, weight_kg: weight, measures: { ...((old?.measures as object) ?? {}), ...fresh } },
    { onConflict: 'clerk_id,on_date' },
  );
  if (error) return '/log?e=save';
  revalidatePath('/', 'layout');
  return '/?saved=1';
}

export async function deleteCheckin(fd: FormData) {
  const me = await gate(true);
  const id = String(fd.get('id') ?? '');
  let q = db().from('checkins_sweat_vows').delete().eq('id', id);
  if (me.role !== 'admin') q = q.eq('clerk_id', me.id);
  await q;
  revalidatePath('/', 'layout');
  return '/log';
}

export async function saveProfile(fd: FormData) {
  const me = await gate(true);
  const who = target(me, fd.get('forId'));
  const name = String(fd.get('name') ?? '').trim().slice(0, 40);
  const start = num(fd.get('start'));
  const goal = num(fd.get('goal'));
  const ok = (v: number | null) => v == null || (v >= 20 && v <= 400);
  if (!name || !ok(start) || !ok(goal)) return '/settings?e=profile';
  await db().from('people_sweat_vows').update({ name, start_kg: start, target_kg: goal }).eq('clerk_id', who);
  revalidatePath('/', 'layout');
  return '/settings?saved=1';
}

export async function saveWedding(fd: FormData) {
  const me = await gate(true);
  if (me.role !== 'admin') return '/settings'; // admin only
  const d = String(fd.get('wedding') ?? '');
  await db().from('app_settings_sweat_vows').update({ wedding_date: /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null }).eq('id', 1);
  revalidatePath('/', 'layout');
  return '/settings?saved=1';
}
