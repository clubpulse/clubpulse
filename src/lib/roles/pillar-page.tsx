// Server-only. Renders one pillar's page for the signed-in person.

import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { getAudience } from '@/lib/nav/audience';
import { pillarByKey, pillarSections, whenOpen, type PillarKey } from '@/lib/nav/pillars';
import { communityOpen } from '@/lib/community/service';
import { AnalysisLead } from '@/components/pillars/AnalysisLead';
import { PillarPageView } from '@/components/pillars/PillarPageView';
import { Seg } from '@/components/app/Seg';

export async function renderPillarPage(key: PillarKey) {
  const user = await requireUser();
  const pillar = pillarByKey(key);
  if (!pillar) notFound();
  const audience = await getAudience(user.id);
  const open = communityOpen();
  const lead = key === 'technique' && audience.roles.includes('player') ? <AnalysisLead userId={user.id} /> : key === 'community' && open ? (
    <Seg label="Community views" active="feed" items={[
      { key: 'feed', label: 'Feed', href: '/community/feed' },
      { key: 'coaches', label: 'Coaches', href: '/community/partnerships?view=find&want=coach&role=coach' },
      { key: 'messages', label: 'Messages', href: '/community/notifications' },
    ]} />
  ) : undefined;
  return <PillarPageView pillar={whenOpen(pillar, open)} sections={pillarSections(key, audience, { community: open })} lead={lead} />;
}
