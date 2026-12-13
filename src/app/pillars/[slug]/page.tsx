import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SiteChrome } from '@/components/site/SiteChrome';
import { DesignPage } from '@/components/site/DesignPage';
import { PAGES } from '@/lib/marketing/site-content';

const SLUGS = ['analysis','academy','wellness','community'];
export const dynamicParams = false;
export function generateStaticParams() { return SLUGS.map((slug) => ({ slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = PAGES[slug];
  return p ? { title: `${p.badge}: ${p.h1a} ${p.h1b}`, description: p.lede } : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = SLUGS.includes(slug) ? PAGES[slug] : undefined;
  if (!page) notFound();
  return (<SiteChrome><DesignPage slug={slug} page={page} /></SiteChrome>);
}
