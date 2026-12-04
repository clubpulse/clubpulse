import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { juniorsOpen } from '@/lib/community/service';
import { JuniorHold } from '@/components/community/JuniorHold';
import { getAudience } from '@/lib/nav/audience';
import { renderPillarPage } from '@/lib/roles/pillar-page';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Community' };

export default async function CommunityPage() {
  const user = await requireUser();
  const audience = await getAudience(user.id);
  // Under-18s get a short explainer. Feed and Net Challenges stay off this page.
  if (audience.junior && !juniorsOpen()) return <JuniorHold />;
  return renderPillarPage('community');
}
