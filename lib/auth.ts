import { auth, currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { roleOf, type Role } from './gate';
import { db } from './db';

export type Me = { id: string; role: Role; name: string };

// Page views may reuse a role for 60s, which saves a slow call to Clerk.
// Only approved users are cached; removing someone's role takes up to 60s to hide pages.
const TTL = 60_000;
const seen = new Map<string, { me: Me; at: number }>();

/**
 * The ONE gate. Every page and every server action calls this first
 * (layouts are not a security boundary). Signed in but no role => /denied.
 * Server actions pass fresh=true so writes always check the live role.
 */
export async function gate(fresh = false): Promise<Me> {
  const { userId } = await auth(); // verified locally from the signed session token
  if (!userId) redirect('/sign-in');
  const hit = seen.get(userId);
  if (!fresh && hit && Date.now() - hit.at < TTL) return hit.me;

  seen.delete(userId);
  const user = await currentUser(); // live from Clerk
  if (!user) redirect('/sign-in');
  const role = roleOf(user.publicMetadata);
  if (!role) redirect('/denied');
  const me: Me = { id: user.id, role, name: user.firstName || user.username || 'Me' };
  // First visit creates the person row; later visits leave it alone.
  const { error } = await db().from('people_sweat_vows').upsert({ clerk_id: me.id, name: me.name }, { onConflict: 'clerk_id', ignoreDuplicates: true });
  if (!error) seen.set(userId, { me, at: Date.now() });
  return me;
}
