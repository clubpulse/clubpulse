// Server-only. Renders one pillar's page for the signed-in person.

import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { getAudience } from '@/lib/nav/audience';
import { pillarByKey, pillarSections, whenOpen, type PillarKey } from '@/lib/nav/pillars';
import { communityOpen } from '@/lib/community/service';
import { AnalysisLead } from '@/components/pillars/AnalysisLead';
import { XiFantasyCard } from '@/components/community/XiFantasyCard';
import { accountLockFor } from '@/lib/account/lock';
import { xiFantasyEnabled } from '@/lib/flags';
import { createAdminClient } from '@/lib/supabase/admin';
import { PillarPageView } from '@/components/pillars/PillarPageView';

export async function renderPillarPage(key: PillarKey) {
  const user = await requireUser();
  const pillar = pillarByKey(key);
  if (!pillar) notFound();
  const open = communityOpen();
  const [audience, lock] = await Promise.all([
    getAudience(user.id),
    key === 'community' && open ? accountLockFor(createAdminClient(), user.id).catch(() => null) : Promise.resolve(null),
  ]);
  let lead = key === 'technique' && audience.roles.includes('player') ? <AnalysisLead userId={user.id} /> : undefined;
  // The XI fantasy entry sits at the top of Community for adults (The XI has prize contests). Under-18s and locked accounts do not see it.
  // Hidden until NEXT_PUBLIC_SHOW_XI_FANTASY is exactly "true".
  if (xiFantasyEnabled() && key === 'community' && open && lock && !lock.locked && !lock.junior) lead = <XiFantasyCard />;
  return <PillarPageView pillar={whenOpen(pillar, open)} sections={pillarSections(key, audience, { community: open })} lead={lead} />;
}
