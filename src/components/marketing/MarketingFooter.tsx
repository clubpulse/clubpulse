import Link from 'next/link';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { PILLAR_LINKS, ROLE_LINKS } from '@/lib/marketing/routes';
import '@/components/site/site.css';

const PLATFORM = [
  { href: '/', label: 'Home' },
  { href: '/safeguarding', label: 'Safeguarding' },
  { href: '/scores', label: 'Scores' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/faq', label: 'FAQ' },
];

export default function MarketingFooter() {
  const col = (title: string, links: readonly { href: string; label: string }[]) => (
    <div className="su-keep">
      <div className="su-eyebrow" style={{ marginBottom: 12 }}>{title}</div>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
        {links.map((l) => (<li key={l.href}><Link href={l.href}>{l.label}</Link></li>))}
      </ul>
    </div>
  );
  return (
    <footer className="su-foot su-wrap">
      <div className="su-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))' }}>
        <div className="su-keep">
          <BrandLogo variant="horizontal" height={40} />
          <p style={{ margin: '14px 0 0', color: 'rgba(255,255,255,.8)', fontSize: 14, maxWidth: '26ch' }}>From Grassroots to Greatness.</p>
        </div>
        {col('Pillars', PILLAR_LINKS)}
        {col('Roles', ROLE_LINKS)}
        {col('Platform', PLATFORM)}
      </div>
      <div className="su-keep" style={{ marginTop: 40, display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between', fontSize: 13, color: 'rgba(255,255,255,.75)' }}>
        <span>SHIFTUP. Cricket first, built for every grassroots player.</span>
        <span style={{ display: 'flex', gap: 16 }}>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/refunds">Refunds</Link>
          <Link href="/contact">Contact</Link>
        </span>
      </div>
      {/* Decorative: the letters of SHIFTUP drop in on desktop with a mouse (see site/motion). Hidden everywhere else. Sits below every link. */}
      <canvas className="su-foot-physics" data-physics aria-hidden="true" />
    </footer>
  );
}
