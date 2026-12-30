import type { Metadata } from 'next';
import { PublicShell } from '@/components/public';
import { PricingPage } from '@/components/public/pages/pricing/PricingPage';

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Start at £0. Players, Coaches and Parents plans, paid month on month and taken securely on the web through Square. Club Plans from £29.99 a month, coming soon.',
};

// The tab is read here so the first server render includes the pricing content.
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <PublicShell flush><PricingPage initialTop={tab === 'clubs' ? 'clubs' : 'individuals'} /></PublicShell>;
}
