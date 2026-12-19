'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

const TABS = [
  { href: '/', label: 'Home' },
  { href: '/log', label: 'Log' },
  { href: '/body', label: 'Body' },
  { href: '/settings', label: 'Settings' },
];

export function Nav() {
  const path = usePathname();
  const router = useRouter();
  // Reopening the app from the background pulls in the partner's latest entries.
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === 'visible') router.refresh(); };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, [router]);
  return (
    <nav className="tabs">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} prefetch className={path === t.href ? 'on' : ''}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
