import Link from 'next/link';
import { Band, Wrap } from './primitives';
import { PILLAR_LINKS, ROLE_LINKS } from '@/lib/marketing/routes';

const PLATFORM = [
  { href: '/', label: 'Home' },
  { href: '/safeguarding', label: 'Safeguarding' },
  { href: '/scores', label: 'Scores' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/faq', label: 'FAQ' },
  { href: '/auth/sign-in', label: 'Sign in' },
  { href: '/auth/sign-up', label: 'Start free' },
] as const;
const COMPANY = [
  { href: '/about', label: 'About' },
  { href: '/our-story', label: 'Our story' },
  { href: '/support', label: 'Support' },
  { href: '/contact', label: 'Contact' },
  { href: '/get-started', label: 'Get started' },
  { href: '/pricing?tab=clubs', label: 'For clubs' },
] as const;
const LEGAL = [
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
  { href: '/refunds', label: 'Refunds' },
  { href: '/scratch-card-rules', label: 'Scratch card rules' },
  { href: '/safeguarding/upload-consent', label: 'Upload consent' },
] as const;

function Col({ title, links }: { title: string; links: ReadonlyArray<{ href: string; label: string }> }) {
  return (
    <div>
      <h2>{title}</h2>
      <ul>{links.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul>
    </div>
  );
}

/**
 * The one public footer: Carbon, every route the previous footers linked to, the legal links, and the standing disclosure.
 * `homeHref` lets the Home page keep the Home link in the page.
 */
export function PublicFooter() {
  return (
    <Band tone="carbon" pad="m" as="footer" className="pub-foot" label="Site footer">
      <Wrap wide>
        <p className="pub-foot-mark" aria-hidden="true">From Grassroots to Greatness</p>
        <div className="pub-foot-grid" style={{ marginTop: 56 }}>
          <div>
            <Link href="/" aria-label="SHIFTUP home" style={{ display: 'inline-flex', minHeight: 44, alignItems: 'center' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo-horizontal_colour-on-dark.svg" alt="" width={158} height={40} />
            </Link>
            <p style={{ margin: '14px 0 0', color: 'var(--band-muted)', maxWidth: '28ch', fontSize: 16 }}>Professional cricket technology. Built for grassroots cricket.</p>
          </div>
          <Col title="Pillars" links={PILLAR_LINKS} />
          <Col title="Roles" links={ROLE_LINKS} />
          <Col title="Platform" links={PLATFORM} />
          <Col title="Company" links={COMPANY} />
        </div>
        <div className="pub-foot-legal">
          <span>&copy; 2026 SHIFTUP &middot; shiftup.club</span>
          {LEGAL.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}
          <span>Values shown on this site are illustrative.</span>
        </div>
      </Wrap>
    </Band>
  );
}
