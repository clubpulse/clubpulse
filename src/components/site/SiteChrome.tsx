import type { ReactNode } from 'react';
import MarketingNav from '@/components/marketing/MarketingNav';
import MarketingFooter from '@/components/marketing/MarketingFooter';
import { ScrollReveal } from '@/components/site/ScrollReveal';
import { MotionEngine } from '@/components/site/motion/MotionEngine';
import '@/components/site/site.css';

/** Nav, page body and footer for every standalone marketing page. */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <div className="su-site">
      <MarketingNav />
      <main className="su-main su-wrap">{children}</main>
      <MarketingFooter />
      <ScrollReveal />
      <MotionEngine />
    </div>
  );
}
