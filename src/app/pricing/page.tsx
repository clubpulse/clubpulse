import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SiteChrome } from '@/components/site/SiteChrome';
import { HeroIntro } from '@/components/site/HeroIntro';
import { PricingView } from '@/components/site/PricingView';

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Start at £0. Players, Coaches and Parents plans, paid month on month and taken securely on the web through Square. Club Plans from £29.99 a month, coming soon.',
};

export default function PricingPage() {
  return (
    <SiteChrome>
      <HeroIntro eyebrow="Pricing" accent="#C6FF1A" sub={<p className="su-lede">Free to start. Paid month on month, cancel anytime. Paid upgrades are taken securely on the web through Square.</p>}>
        Start at <span style={{ color: '#C6FF1A' }}>£0.</span>
      </HeroIntro>
      <Suspense fallback={null}><PricingView /></Suspense>
    </SiteChrome>
  );
}
