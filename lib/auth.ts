import { currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { roleOf, type Role } from './gate';
import { db } from './db';

export type Me = { id: string; role: Role; name: string };

/**
 * The ONE gate. Every page and every server action calls this first
 * (layouts are not a security boundary). Signed in but no role => /denied.
 */
export async function gate(): Promise<Me> {
  const user = await currentUser(); // reads the live user from Clerk, not a cached token
  if (!user) redirect('/sign-in');
  const role = roleOf(user.publicMetadata);
  if (!role) redirect('/denied');
  const name = user.firstName || user.username || 'Me';
  // First visit creates the person row; later visits leave it alone.
  await db().from('people_sweat_vows').upsert({ clerk_id: user.id, name }, { onConflict: 'clerk_id', ignoreDuplicates: true });
  return { id: user.id, role, name };
}
