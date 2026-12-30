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

export function SectionTabs({ role, junior, viewed }: { role: HubRole; junior: boolean; viewed: PageRole | null }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const shown = useViewedRole(viewed);
  const active: HubRole = shown && shown !== 'volunteer' ? shown : role;
  const { pressedHref, press } = usePressed(pathname);
  const found = locate(active, pathname, search.toString(), { junior });
  const coachMenu = active === 'coach';
  // A player's Home draws its own instant Today / Progress / Schedule, so the bar is not drawn twice
  if (pathname === '/dashboard' && active === 'player') return null;
  if (!found?.tab.segments.length && !coachMenu) return null;
  const segments = found?.tab.segments ?? [];

  return (
    <nav aria-label="Section" className="v8-section-tabs mb-4 flex flex-wrap items-center gap-2">
      {coachMenu ? (
        <details className="relative">
          <summary className="v8-coach-menu">Coach menu <ChevronDown size={14} aria-hidden /></summary>
          <ul className="v8-coach-menu-list">
            {COACH_MENU.map((m) => (
              <li key={m.key}><Link href={m.web} prefetch={true}>{m.label}</Link></li>
            ))}
          </ul>
        </details>
      ) : null}
      {segments.length > 0 ? (
        <ul role="tablist" className="v8-seg-tabs" style={{ gridTemplateColumns: `repeat(${segments.length}, 1fr)` }}>
          {segments.map((s) => {
            const on = pressedHref ? pressedHref === s.web : found?.segment?.key === s.key;
            return (
              <li key={s.key} role="presentation">
                <Link role="tab" aria-selected={on} href={s.web} prefetch={true} onClick={() => press(s.web)} style={{ letterSpacing: segments.length > 4 ? '.03em' : '.08em', fontSize: segments.length > 4 ? 11 : undefined }}>{s.label}</Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </nav>
  );
}
