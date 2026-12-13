import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PricingV6 } from '@/components/v6/PagesV6';

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Start at £0. Players, Coaches and Parents plans, paid month on month and taken securely on the web through Square. Club Plans from £29.99 a month, coming soon.',
};

export default function Page() {
  return <Suspense fallback={null}><PricingV6 /></Suspense>;
}
