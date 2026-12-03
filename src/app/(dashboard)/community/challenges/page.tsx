import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { communityOpen } from '@/lib/community/service';
import { ChallengesBoard } from '@/components/community/ChallengesBoard';
import { ComingSoon } from '@/components/community/ComingSoon';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Net Challenges' };

export default async function ChallengesPage() {
  await requireUser();
  // The challenges API stays closed with the network. Show coming soon and do not call it.
  if (!communityOpen()) return <ComingSoon kind="challenges" />;
  return <ChallengesBoard />;
}
