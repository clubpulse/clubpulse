import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { communityOpen } from '@/lib/community/service';
import { ClosedNotice } from '@/components/community/ui';
import { MyPartnerships } from '@/components/community/MyPartnerships';
import { FindAPartner, type FindQ } from '@/components/community/FindAPartner';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Partnerships' };

/** One tab, two views. The old Connections and Find a teammate pages redirect here. */
export default async function PartnershipsPage({ searchParams }: { searchParams: Promise<FindQ & { view?: string }> }) {
  const user = await requireUser();
  if (!communityOpen()) return <ClosedNotice />;
  const sp = await searchParams;
  const view = sp.view === 'find' ? 'find' : 'mine';
  const tab = (on: boolean) => ({ padding: '8px 16px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.25)', background: on ? '#C6FF1A' : 'transparent', color: on ? '#0A1024' : 'inherit', fontWeight: 600, display: 'inline-block' }) as const;
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16 }}>
      <h1>Partnerships</h1>
      <nav aria-label="Partnerships views" style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <Link href="/community/partnerships?view=mine" style={tab(view === 'mine')} aria-current={view === 'mine' ? 'page' : undefined}>My Partnerships</Link>
        <Link href="/community/partnerships?view=find" style={tab(view === 'find')} aria-current={view === 'find' ? 'page' : undefined}>Find a Partner</Link>
      </nav>
      {view === 'mine' ? <MyPartnerships userId={user.id} /> : <FindAPartner userId={user.id} sp={sp} />}
    </div>
  );
}
