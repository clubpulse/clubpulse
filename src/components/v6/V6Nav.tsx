/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { A } from './A';
import { PAGE } from './paths';
import { renderNav } from './nav.template';
import { HERO_REPLAY_EVENT } from '@/lib/marketing/routes';

type Props = { onHome?: boolean; current?: string };

/** The design's SiteNav: floating glass bar, hover dropdowns, burger menu under 1060px. */
export function V6Nav({ onHome = false, current = '' }: Props) {
  const [s, setS] = useState({ open: null as string | null, menu: false, wide: true });

  useEffect(() => {
    const onResize = () => setS((p) => ({ ...p, wide: window.innerWidth > 1060 }));
    onResize();
    window.addEventListener('resize', onResize);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setS((p) => ({ ...p, open: null, menu: false })); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey); };
  }, []);

  // An open menu closes on a tap or click outside the nav (the mobile panel, and the desktop dropdowns).
  const anyOpen = s.menu || s.open !== null;
  useEffect(() => {
    if (!anyOpen) return;
    const onDown = (e: Event) => {
      const t = e.target as Element | null;
      if (t && t.closest && t.closest('[data-nav]')) return;
      setS((p) => ({ ...p, open: null, menu: false }));
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [anyOpen]);

  const cur = current;
  const G = [
    { k: 'pillars', label: 'Explore', items: [
      { id: 'analysis', label: 'Analysis', color: '#FBBF24', desc: 'Video analysis of batting, bowling and fielding', href: PAGE.analysis },
      { id: 'academy', label: 'Academy', color: '#2DD4BF', desc: 'Structured lessons and practical drills', href: PAGE.academy },
      { id: 'wellness', label: 'Wellness', color: '#F472B6', desc: 'Readiness, recovery and wellbeing', href: PAGE.wellness },
      { id: 'community', label: 'Community', color: '#60A5FA', desc: 'Connect with players at your club (adults only for now)', href: PAGE.community }] },
    { k: 'roles', label: 'Who it\'s for', items: [
      { id: 'players', label: 'Players', color: '#C6FF1A', desc: 'Analysis, drills and progress in one place', href: PAGE.players },
      { id: 'coaches', label: 'Coaches', color: '#FBBF24', desc: 'Review player clips and set drills', href: PAGE.coaches },
      { id: 'parents', label: 'Parents', color: '#F0E2BE', desc: 'Follow progress and manage safeguarding controls', href: PAGE.parents }] },
  ];
  const links: Record<string, any> = {};
  (['scores', 'safety', 'pricing', 'faq'] as const).forEach((k) => {
    const on = cur === (k === 'safety' ? 'safeguarding' : k);
    links[`${k}Href`] = k === 'safety' ? PAGE.safeguarding : PAGE[k];
    links[`${k}Color`] = on ? '#C6FF1A' : 'rgba(255,255,255,.8)';
    links[`${k}Mobile`] = on ? '#C6FF1A' : '#FFFFFF';
    links[`${k}Cur`] = on ? 'page' : 'false';
  });

  const vals = {
    wide: s.wide, narrow: !s.wide,
    homeHref: PAGE.home,
    ...links,
    startHref: PAGE.signUp,
    signInHref: PAGE.signIn,
    closeAll: () => setS((p) => ({ ...p, open: null })),
    groups: G.map((g) => {
      const on = s.open === g.k, here = g.items.some((i) => i.id === cur);
      return {
        vis: on ? 'visible' : 'hidden', visDelay: on ? '0s' : '.3s',
        focus: (e: any) => { if (s.wide && e.target?.matches?.(':focus-visible')) setS((p) => ({ ...p, open: g.k })); },
        blur: (e: any) => { if (s.wide && !e.currentTarget.contains(e.relatedTarget)) setS((p) => (p.open === g.k ? { ...p, open: null } : p)); },
        label: g.label, exp: String(on), rot: on ? 'rotate(180deg)' : 'none', o: on ? 1 : 0, t: on ? 'none' : 'translateY(-6px)', pe: on ? 'auto' : 'none', rows: on ? '1fr' : '0fr',
        fg: here || on ? '#C6FF1A' : 'rgba(255,255,255,.8)',
        open: () => { if (s.wide) setS((p) => ({ ...p, open: g.k })); },
        toggle: () => setS((p) => ({ ...p, open: on ? null : g.k })),
        items: g.items.map((i) => ({ ...i, bg: i.id === cur ? 'rgba(255,255,255,.06)' : 'transparent' })),
      };
    }),
    toggleMenu: () => setS((p) => ({ ...p, menu: !p.menu })),
    closeMenu: () => setS((p) => ({ ...p, menu: false, open: null })),
    menuVis: s.menu ? 'visible' : 'hidden', menuVisDelay: s.menu ? '0s' : '.5s',
    menuExp: String(s.menu), menuT: s.menu ? 'none' : 'translateY(60px)', menuO: s.menu ? 1 : 0, menuPE: s.menu ? 'auto' : 'none', burgerMid: s.menu ? 'scale(1.6) rotate(180deg)' : 'none',
  };

  /** On Home the logo scrolls to the top and replays the hero entrance, as it always has on this site. */
  const onLogo = useCallback((e: MouseEvent) => {
    setS((p) => ({ ...p, menu: false }));
    if (onHome) {
      e.preventDefault();
      window.dispatchEvent(new Event(HERO_REPLAY_EVENT));
    }
  }, [onHome]);
  const Anchor = useCallback((p: any) => <A {...p} onClick={p.href === PAGE.home ? onLogo : p.onClick} />, [onLogo]);

  return renderNav(vals, { A: Anchor });
}
