import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { getAudience } from '@/lib/nav/audience';
import { pillarByKey, pillarSections } from '@/lib/nav/pillars';
import { PillarPageView } from '@/components/pillars/PillarPageView';
import { AcademyHome } from '@/components/academy/v1/AcademyHome';

export const metadata: Metadata = { title: 'Academy' };

export default async function AcademyPage() {
  const user = await requireUser();
  const pillar = pillarByKey('academy');
  if (!pillar) notFound();
  const audience = await getAudience(user.id);
  return <PillarPageView calm hideHeaderInApp pillar={pillar} sections={pillarSections('academy', audience)} lead={<AcademyHome userId={user.id} />} />;
}
