'use client';

// The row of sub-tabs under the page header: Today | Progress | Schedule, Clip | Net Lab | History, Match Play | Net Plan | Coach AI | Coaching Manual, and so on.
// It shows on any page that belongs to a tab with segments, so the existing pages did not each need editing.
// For a coach it also carries the Coach menu (Payouts & Pricing).

import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { COACH_MENU, locate, type HubRole } from '@/lib/nav/hubs';
import { useViewedRole } from '@/lib/nav/viewed-role';
import { usePressed } from '@/lib/nav/pending';
import type { PageRole } from '@/lib/nav/role-pages';

export function SectionTabs({ role, junior, featuresBlocked = false, viewed }: { role: HubRole; junior: boolean; featuresBlocked?: boolean; viewed: PageRole | null }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const shown = useViewedRole(viewed);
  const active: HubRole = shown && shown !== 'volunteer' ? shown : role;
  const { pressedHref, press } = usePressed(pathname);
  const found = locate(active, pathname, search.toString(), { junior, featuresBlocked });
  const coachMenu = active === 'coach';
  // A player's Home draws its own instant Today / Progress / Schedule, so the bar is not drawn twice
  if (pathname === '/dashboard' && active === 'player') return null;
  if (!found?.tab.segments.length && !coachMenu) return null;
  const segments = found?.tab.segments ?? [];

  return (
    <nav aria-label="Section" className="mb-4 flex flex-wrap items-center gap-2">
      {coachMenu ? (
        <details className="relative">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 rounded-full border border-white/15 px-4 text-sm font-semibold text-white">Coach menu <ChevronDown size={14} aria-hidden /></summary>
          <ul className="absolute left-0 z-30 mt-2 min-w-[220px] list-none rounded-2xl border border-white/10 bg-[#0A1024] p-2 shadow-xl">
            {COACH_MENU.map((m) => (
              <li key={m.key}><Link href={m.web} prefetch={true} className="flex min-h-[44px] items-center rounded-xl px-3 text-sm text-white hover:bg-white/10">{m.label}</Link></li>
            ))}
          </ul>
        </details>
      ) : null}
      {segments.length > 0 ? (
        <ul role="tablist" className="m-0 grid w-full max-w-[520px] list-none p-1" style={{ gridTemplateColumns: `repeat(${segments.length}, 1fr)`, borderRadius: 14, background: '#121A36' }}>
          {segments.map((s) => {
            const on = pressedHref ? pressedHref === s.web : found?.segment?.key === s.key;
            return (
              <li key={s.key} role="presentation">
                <Link role="tab" aria-selected={on} href={s.web} prefetch={true} onClick={() => press(s.web)} className="flex min-h-[44px] items-center justify-center text-center text-xs font-bold uppercase no-underline transition-colors duration-300" style={{ borderRadius: 10, letterSpacing: segments.length > 4 ? '.03em' : '.08em', fontSize: segments.length > 4 ? 11 : undefined, padding: '0 2px', ...(on ? { background: '#C6FF1A', color: '#0A1024' } : { color: 'rgba(255,255,255,.8)' }) }}>{s.label}</Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </nav>
  );
}
