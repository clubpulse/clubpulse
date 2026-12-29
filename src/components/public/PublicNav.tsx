'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { HERO_REPLAY_EVENT, PILLAR_LINKS, ROLE_LINKS, TOP_LINKS } from '@/lib/marketing/routes';

const PILLAR_DOT: Record<string, string> = { analysis: '#FBBF24', academy: '#2DD4BF', wellness: '#F472B6', community: '#60A5FA' };
const ROLE_DOT: Record<string, string> = { players: '#C6FF1A', coaches: '#FBBF24', parents: '#F5F4EF' };
const SIGN_IN = '/auth/sign-in';
const SIGN_UP = '/auth/sign-up';

const CHEVRON = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;

type Group = { key: 'pillars' | 'roles'; label: string; items: ReadonlyArray<{ key: string; href: string; label: string; note: string }>; dots: Record<string, string> };
const GROUPS: Group[] = [
  { key: 'pillars', label: 'Pillars', items: PILLAR_LINKS, dots: PILLAR_DOT },
  { key: 'roles', label: 'Roles', items: ROLE_LINKS, dots: ROLE_DOT },
];

/**
 * The one public header. Flat Carbon bar, fixed to the top of the viewport.
 * Pillars and Roles are disclosure menus (button, aria-expanded, links in a list): they open on click, Enter or Space, on hover with a mouse,
 * and close on Escape (focus returns to the button), on a click outside, or when focus leaves.
 * On Home the logo and Home links ask the page to play the opening again (HERO_REPLAY_EVENT); everywhere else they navigate Home.
 */
export function PublicNav() {
  const pathname = usePathname() ?? '/';
  const [open, setOpen] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const barRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  if (lastPath !== pathname) { setLastPath(pathname); setOpen(null); setSheet(false); }

  const here = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? 'page' : undefined);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (open) { const btn = barRef.current?.querySelector<HTMLElement>(`[data-dd="${open}"] > button`); setOpen(null); btn?.focus(); }
      if (sheet) { setSheet(false); burgerRef.current?.focus(); }
    };
    const onDown = (e: Event) => { if (open && !(e.target as Element)?.closest?.('[data-dd]')) setOpen(null); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [open, sheet]);

  // The sheet owns scrolling while it is open.
  useEffect(() => {
    if (!sheet) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const close = () => { if (window.innerWidth >= 1100) setSheet(false); };
    window.addEventListener('resize', close);
    return () => { document.documentElement.style.overflow = prev; window.removeEventListener('resize', close); };
  }, [sheet]);

  // Any plain click on a link to Home (logo, Home, footer) is an intentional return: the homepage plays its opening again.
  // Browser Back and Forward never pass through here, so they restore the page instead.
  useEffect(() => {
    const onClick = (e: globalThis.MouseEvent) => {
      if (pathname === '/') return; // already on Home: the logo replays through HERO_REPLAY_EVENT instead
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href="/"]');
      if (!a) return;
      try { window.sessionStorage.setItem('su-home-intent', '1'); } catch { /* storage is optional */ }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [pathname]);

  const toHome = useCallback((e: MouseEvent) => {
    setSheet(false); setOpen(null);
    if (pathname === '/') {
      e.preventDefault();
      window.dispatchEvent(new Event(HERO_REPLAY_EVENT));
    }
  }, [pathname]);

  return (
    <header className="pub-nav" data-nav="">
      <div className="pub-wrap pub-nav-in" data-wide="">
        <Link href="/" onClick={toHome} className="pub-nav-logo" aria-label="SHIFTUP home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-horizontal_colour-on-dark.svg" alt="" width={142} height={36} />
        </Link>
        <nav className="pub-nav-links" aria-label="Main" ref={barRef}>
          {GROUPS.map((g) => {
            const isHere = g.items.some((i) => here(i.href));
            const isOpen = open === g.key;
            return (
              <div key={g.key} className="pub-nav-dd" data-dd={g.key}
                onMouseEnter={(e) => { if (window.matchMedia('(hover:hover)').matches) { void e; setOpen(g.key); } }}
                onMouseLeave={() => { if (window.matchMedia('(hover:hover)').matches) setOpen(null); }}
                onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen((o) => (o === g.key ? null : o)); }}>
                <button type="button" className="pub-nav-btn" aria-expanded={isOpen} aria-controls={`pub-dd-${g.key}`} data-here={isHere} onClick={() => setOpen(isOpen ? null : g.key)}>
                  {g.label}{CHEVRON}
                </button>
                <ul id={`pub-dd-${g.key}`} className="pub-nav-panel" hidden={!isOpen}>
                  {g.items.map((i) => (
                    <li key={i.key}>
                      <Link href={i.href} aria-current={here(i.href)} onClick={() => setOpen(null)}>
                        <i style={{ ['--dot' as string]: g.dots[i.key] }} aria-hidden="true" />
                        <span><b>{i.label}</b><span>{i.note}</span></span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          {TOP_LINKS.map((l) => <Link key={l.href} href={l.href} className="pub-nav-link" aria-current={here(l.href)}>{l.label}</Link>)}
        </nav>
        <div className="pub-nav-actions">
          <Link href={SIGN_IN} className="pub-nav-link">Sign in</Link>
          <Link href={SIGN_UP} className="pub-nav-cta">Start free</Link>
        </div>
        <button ref={burgerRef} type="button" className="pub-nav-burger" aria-expanded={sheet} aria-controls="pub-sheet" aria-label={sheet ? 'Close menu' : 'Open menu'} onClick={() => setSheet((s) => !s)}>
          {sheet
            ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
            : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>}
        </button>
      </div>
      <div id="pub-sheet" className="pub-nav-sheet" hidden={!sheet}>
        <nav aria-label="Mobile">
          {GROUPS.map((g) => (
            <div key={g.key} style={{ marginBottom: 28 }}>
              <h2>{g.label}</h2>
              <ul>{g.items.map((i) => <li key={i.key}><Link href={i.href} aria-current={here(i.href)} onClick={() => setSheet(false)}>{i.label}</Link></li>)}</ul>
            </div>
          ))}
          <div style={{ marginBottom: 28 }}>
            <h2>Platform</h2>
            <ul>
              <li><Link href="/" onClick={toHome} aria-current={pathname === '/' ? 'page' : undefined}>Home</Link></li>
              {TOP_LINKS.map((l) => <li key={l.href}><Link href={l.href} aria-current={here(l.href)} onClick={() => setSheet(false)}>{l.label}</Link></li>)}
              <li><Link href={SIGN_IN} onClick={() => setSheet(false)}>Sign in</Link></li>
            </ul>
          </div>
          <Link href={SIGN_UP} className="pub-btn" onClick={() => setSheet(false)}>Start free</Link>
        </nav>
      </div>
    </header>
  );
}
