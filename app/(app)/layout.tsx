import { Nav } from '@/components/Nav';

// Layout is only chrome. It is NOT a security boundary: every page calls gate() itself.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main>{children}</main>
      <Nav />
    </>
  );
}
