import { SignOutButton } from '@clerk/nextjs';

export default function Denied() {
  return (
    <main className="center">
      <div className="card" style={{ maxWidth: 360, textAlign: 'center' }}>
        <h1>Not approved yet</h1>
        <p className="muted">You&apos;re signed in, but this account hasn&apos;t been given access. Ask the admin to approve it.</p>
        <SignOutButton>
          <button className="btn">Sign out</button>
        </SignOutButton>
      </div>
    </main>
  );
}
