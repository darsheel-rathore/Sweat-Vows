import { gate } from '@/lib/auth';
import { loadAll } from '@/lib/db';
import { todayIST } from '@/lib/stats';
import { HomeView } from '@/components/HomeView';

export const dynamic = 'force-dynamic';

export default async function Home({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const me = await gate();
  return <HomeView meId={me.id} {...await loadAll()} today={todayIST()} saved={!!saved} />;
}
