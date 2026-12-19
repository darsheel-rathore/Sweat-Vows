// Pure role check, kept separate from Clerk so it can be unit-tested.
// publicMetadata can only be written from the Clerk dashboard / backend API,
// never from the browser, so a user cannot promote themselves.
export type Role = 'admin' | 'member';

export function roleOf(publicMetadata: unknown): Role | null {
  const role = (publicMetadata as { role?: unknown } | null | undefined)?.role;
  return role === 'admin' || role === 'member' ? role : null; // anything else = no access
}
