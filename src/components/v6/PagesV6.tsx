/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { A } from './A';
import { V6Nav } from './V6Nav';
import { V6Footer } from './V6Footer';
import { initMotion } from './motion';
import { faqVals, safeVals, scoresVals, pricingVals } from './pages-logic';
import { RenderFAQ } from './faq.template';
import { RenderSafeguarding } from './safeguarding.template';
import { RenderScores } from './scores.template';
import { RenderPricing } from './pricing.template';
import { EnquiryModal, slugFor } from '@/components/site/PricingView';
import './v6.css';

const C = { A, SiteNav: (p: any) => <V6Nav {...p} />, SiteFooter: (p: any) => <V6Footer {...p} /> };

/** Mounts a v6 page and runs the same engine as Home once the viewport is known. */
function Shell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current?.querySelector<HTMLElement>('[data-su-root]');
    if (!root) return;
    const m = initMotion(root);
    return () => m.destroy();
  }, []);
  return <div ref={ref} className="v6">{children}</div>;
}

export function FaqV6() {
  const [s, setS] = useState<any>({ open: '0-0' });
  return <Shell>{RenderFAQ(faqVals(s, (p: any) => setS((o: any) => ({ ...o, ...p }))), C)}</Shell>;
}
export function SafeguardingV6() { return <Shell>{RenderSafeguarding(safeVals({}, () => {}), C)}</Shell>; }
export function ScoresV6() {
  const [s, setS] = useState<any>({ role: 'players' });
  return <Shell>{RenderScores(scoresVals(s, (p: any) => setS((o: any) => ({ ...o, ...p }))), C)}</Shell>;
}

export function PricingV6() {
  const params = useSearchParams();
  const [s, setS] = useState<any>({ role: 'players', club: false, ready: true, top: params.get('tab') === 'clubs' ? 'clubs' : 'individuals' });
  const [open, setOpen] = useState(false);
  const set = (p: any) => setS((o: any) => ({ ...o, ...p }));
  const vals = pricingVals(s, set);
  // Plan links go to the live sign-up and Square checkout flow, not the design's placeholder pages.
  vals.plans = vals.plans.map((pl: any) => {
    const slug = slugFor(s.role, pl);
    return { ...pl, href: slug ? `/auth/sign-up?plan=${slug}` : '/auth/sign-up' };
  });
  (vals as any).openClub = () => setOpen(true);
  return (
    <>
      <Shell>{RenderPricing(vals, C)}</Shell>
      {open ? <EnquiryModal onClose={() => setOpen(false)} /> : null}
    </>
  );
}
