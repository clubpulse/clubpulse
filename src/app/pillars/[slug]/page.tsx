import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import SubpageV6 from '@/components/v6/SubpageV6';
import { SUSite } from '@/components/v6/site-content';

const SLUGS = ['analysis', 'academy', 'wellness', 'community'];
export const dynamicParams = false;
export function generateStaticParams() { return SLUGS.map((slug) => ({ slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = SUSite.pages[slug];
  return p ? { title: `${p.badge}: ${p.h1a} ${p.h1b}`, description: p.lede } : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!SLUGS.includes(slug) || !SUSite.pages[slug]) notFound();
  return <SubpageV6 page={slug} />;
}
