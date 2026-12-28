import type { Metadata } from 'next';
import { PublicShell } from '@/components/public/PublicShell';
import { PricingPage } from '@/components/public/pricing/PricingPage';
import { PRICING } from '@/components/public/pricing/copy';

export const metadata: Metadata = { title: { absolute: PRICING.metaTitle }, description: PRICING.metaDescription };

const ROLES = ['players', 'coaches', 'parents'] as const;

// The query is read here so the first server render shows the right role and order.
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; role?: string }> }) {
  const { tab, role } = await searchParams;
  const initialRole = (ROLES as readonly string[]).includes(role ?? '') ? (role as (typeof ROLES)[number]) : 'players';
  return (
    <PublicShell page="pricing" current="pricing" accent="#C6FF1A">
      <PricingPage initialRole={initialRole} clubsFirst={tab === 'clubs'} />
    </PublicShell>
  );
}
