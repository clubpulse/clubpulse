import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PillarShell, type PillarKey } from '@/components/pillars/PillarShell';
import { AnalysisPage } from '@/components/pillars/analysis/AnalysisPage';
import { AcademyPage } from '@/components/pillars/academy/AcademyPage';
import { WellnessPage } from '@/components/pillars/wellness/WellnessPage';
import { CommunityPage } from '@/components/pillars/community/CommunityPage';
import { ANALYSIS } from '@/components/pillars/analysis/copy';
import { ACADEMY } from '@/components/pillars/academy/copy';
import { WELLNESS } from '@/components/pillars/wellness/copy';
import { COMMUNITY } from '@/components/pillars/community/copy';

type Def = { meta: { title: string; description: string }; accent: string; page: () => ReactNode };
const PILLARS: Record<PillarKey, Def> = {
  analysis: { meta: { title: ANALYSIS.metaTitle, description: ANALYSIS.metaDescription }, accent: '#FBBF24', page: () => <AnalysisPage /> },
  academy: { meta: { title: ACADEMY.metaTitle, description: ACADEMY.metaDescription }, accent: '#2DD4BF', page: () => <AcademyPage /> },
  wellness: { meta: { title: WELLNESS.metaTitle, description: WELLNESS.metaDescription }, accent: '#F472B6', page: () => <WellnessPage /> },
  community: { meta: { title: COMMUNITY.metaTitle, description: COMMUNITY.metaDescription }, accent: '#60A5FA', page: () => <CommunityPage /> },
};
const isPillar = (s: string): s is PillarKey => Object.prototype.hasOwnProperty.call(PILLARS, s);

export const dynamicParams = false;
export function generateStaticParams() { return (Object.keys(PILLARS) as PillarKey[]).map((slug) => ({ slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return isPillar(slug) ? { title: { absolute: PILLARS[slug].meta.title }, description: PILLARS[slug].meta.description } : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isPillar(slug)) notFound();
  const def = PILLARS[slug];
  return <PillarShell pillar={slug} accent={def.accent}>{def.page()}</PillarShell>;
}
