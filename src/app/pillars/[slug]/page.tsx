import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { PublicShell } from '@/components/public';
import AnalysisPillar from '@/components/public/pages/pillars/AnalysisPillar';
import AcademyPillar from '@/components/public/pages/pillars/AcademyPillar';
import WellnessPillar from '@/components/public/pages/pillars/WellnessPillar';
import CommunityPillar from '@/components/public/pages/pillars/CommunityPillar';
import { SUSite } from '@/components/v6/site-content';

const SLUGS = ['analysis', 'academy', 'wellness', 'community'];
export const dynamicParams = false;
export function generateStaticParams() { return SLUGS.map((slug) => ({ slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = SUSite.pages[slug];
  // Wellness: the stored lede still says a ten second check-in on energy; the real check-in is four scales (sleep, mood, soreness, stress).
  const description = slug === 'wellness' ? 'A short check-in on sleep, mood, soreness and stress, and a calm view of how the weeks are going. Private by default. For a junior, a verified parent or guardian can download a summary.' : p?.lede;
  return p ? { title: `${p.badge}: ${p.h1a} ${p.h1b}`, description } : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!SLUGS.includes(slug) || !SUSite.pages[slug]) notFound();
  return (
    <PublicShell>
      <div className="pp-page">
      {slug === 'analysis' ? <AnalysisPillar /> : slug === 'academy' ? <AcademyPillar /> : slug === 'wellness' ? <WellnessPillar /> : <CommunityPillar />}
      </div>
    </PublicShell>
  );
}
