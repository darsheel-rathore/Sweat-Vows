'use client';

import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Runs a server action, then opens the path it returns.
 * Not redirect() inside the action: that made the server load the next page and the phone load it again.
 */
export function ActionForm({ action, className, children }: { action: (fd: FormData) => Promise<string>; className?: string; children: ReactNode }) {
  const router = useRouter();
  return <form className={className} action={async (fd) => { router.push(await action(fd)); }}>{children}</form>;
}
