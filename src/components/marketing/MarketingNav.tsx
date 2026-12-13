'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type MouseEvent } from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { HERO_REPLAY_EVENT, PILLAR_LINKS, ROLE_LINKS, TOP_LINKS } from '@/lib/marketing/routes';
import '@/components/site/site.css';

/**
 * The one public header, used on every marketing page.
 * shiftup logo | PILLARS v | ROLES v | SCORES | SAFEGUARDING | PRICING | FAQ | Start free
 *
 * Clicking the logo goes Home, scrolled to the top, and replays the hero entrance. On Home itself the page does
 * not reload, so the logo asks the hero to play again.
 */
export default function MarketingNav() {
  const pathname = usePathname() ?? '/';
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  const here = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? 'page' : undefined);

  function onLogo(e: MouseEvent) {
    setOpen(false);
    if (pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.dispatchEvent(new Event(HERO_REPLAY_EVENT));
    }
  }

  return (
    <header className="su-nav">
      <div className="su-nav-bar">
        <Link href="/" onClick={onLogo} aria-label="SHIFTUP home" className="su-nav-logo" style={{ padding: '2px 0' }}>
          {/* 40px high (159px wide) on desktop, 36px (143px) on phones: the dotted ring stays clear */}
          <BrandLogo variant="horizontal" height={40} />
        </Link>

        <nav className="su-nav-links" aria-label="Main">
          <div className="su-dd">
            <button type="button" className="su-nav-link" aria-haspopup="true">
              Pillars
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </button>
            <div className="su-dd-panel"><div className="su-dd-card" role="menu">
              {PILLAR_LINKS.map((p) => (<Link key={p.key} href={p.href} role="menuitem">{p.label}<small>{p.note}</small></Link>))}
            </div></div>
          </div>
          <div className="su-dd">
            <button type="button" className="su-nav-link" aria-haspopup="true">
              Roles
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </button>
            <div className="su-dd-panel"><div className="su-dd-card" role="menu">
              {ROLE_LINKS.map((p) => (<Link key={p.key} href={p.href} role="menuitem">{p.label}<small>{p.note}</small></Link>))}
            </div></div>
          </div>
          {TOP_LINKS.map((l) => (<Link key={l.href} href={l.href} className="su-nav-link" aria-current={here(l.href)}>{l.label}</Link>))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Link href="/auth/sign-up" className="su-btn lime" style={{ minHeight: 44, padding: '0 18px' }}>Start free</Link>
          <button type="button" className="su-burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">{open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
          </button>
        </div>
      </div>

      <div className={`su-mobile${open ? ' open' : ''}`}>
        <Link href="/">Home</Link>
        <div className="su-eyebrow" style={{ padding: '12px 8px 4px' }}>Pillars</div>
        <div className="su-sub">{PILLAR_LINKS.map((p) => (<Link key={p.key} href={p.href}>{p.label}</Link>))}</div>
        <div className="su-eyebrow" style={{ padding: '12px 8px 4px' }}>Roles</div>
        <div className="su-sub">{ROLE_LINKS.map((p) => (<Link key={p.key} href={p.href}>{p.label}</Link>))}</div>
        {TOP_LINKS.map((l) => (<Link key={l.href} href={l.href}>{l.label}</Link>))}
        <Link href="/auth/sign-in">Sign in</Link>
      </div>
    </header>
  );
}
