import type { ReactNode } from 'react';
import MarketingNav from '@/components/marketing/MarketingNav';
import MarketingFooter from '@/components/marketing/MarketingFooter';
import '@/components/site/site.css';

/** Nav, page body and footer for every standalone marketing page. */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <div className="su-site">
      <MarketingNav />
      <main className="su-main su-wrap">{children}</main>
      <MarketingFooter />
    </div>
  );
}
