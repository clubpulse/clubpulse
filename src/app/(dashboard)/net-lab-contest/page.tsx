import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { netLabContestEnabled } from '@/lib/flags';
import { loadOverview } from '@/lib/net-lab/contest/overview';
import { opponentNames } from '@/lib/net-lab/contest/overview-names';
import { createClient } from '@/lib/supabase/server';
import { gvhmrAllowed } from '@/lib/net-lab/contest/bodyspec';
import { SessionClient } from '@/components/net-lab-contest/SessionClient';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Net Lab contest' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Phase 1, behind NEXT_PUBLIC_NETLAB_CONTEST_ENABLED: not in any menu, and a 404 for everyone while the flag is off. */
export default async function NetLabContestPage({ searchParams }: { searchParams: Promise<{ opponent?: string; dev?: string }> }) {
  if (!netLabContestEnabled()) notFound();
  const user = await requireUser();
  const q = await searchParams;
  const opponent = q.opponent && UUID.test(q.opponent) ? q.opponent : null;
  const profile = await loadOverview(await createClient(), user.id, opponentNames).catch(() => null);
  return <SessionClient opponentId={opponent} showDev={q.dev === '1'} profile={profile} bodyMotion={gvhmrAllowed(user.id)} />;
}
