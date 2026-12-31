'use client';

import { usePressed } from '@/lib/nav/pending';
import '@/components/phase08/p8.css';
import '@/components/v8/v8.css';
import '@/components/v8/v8-ivory.css';
import { Glyph } from '@/components/icons/Glyph';
import { AppIcon, iconFor } from '@/components/app/AppIcon';
import { BrandLogo } from '@/components/brand/BrandLogo';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Audience, NavLink } from '@/lib/nav/menu';
import type { PageRole } from '@/lib/nav/role-pages';
import { bottomLinksFor, viewedRoleFor } from '@/lib/nav/bottom';
import { locate, type HubRole } from '@/lib/nav/hubs';
import { useViewedRole } from '@/lib/nav/viewed-role';

// Top-level links, also used for the short list on phones
export const NAV_LINKS: NavLink[] = [
  { href: '/dashboard',   label: 'Home',        icon: 'house-building' },
  { href: '/match-day',   label: 'Fixtures',   icon: 'stadium' },
  { href: '/analyse',     label: 'Analysis',    icon: 'direct-hit' },
  { href: '/companion',   label: 'Coach AI',    icon: 'brain' },
  { href: '/profile',     label: 'Profile',     icon: 'bust-in-silhouette' },
];

// showAdmin: club admin (club_members). isPlatformAdmin: SHIFTUP staff (profiles.role = 'admin').
export function navLinks({ showAdmin = false, isPlatformAdmin = false }: { showAdmin?: boolean; isPlatformAdmin?: boolean }) {
  return [
    ...NAV_LINKS,
    ...(showAdmin ? [{ href: '/admin/club', label: 'Club admin', icon: 'shield' }] : []),
    ...(isPlatformAdmin ? [{ href: '/admin', label: 'Admin', icon: 'gear' }] : []),
  ];
}

const isActive = (link: NavLink, pathname: string) => pathname === link.href || pathname.startsWith(`${link.href}/`);

const ROLE_NAME: Record<string, string> = { player: 'Player', coach: 'Coach', parent: 'Parent', admin: 'Club Admin', volunteer: 'Player' };

// The V6 sidebar is the same five jobs as the phone tab bar, for the role Home is showing.
// Pages that are not one of those tabs stay reachable from the tab's own sections and the Home tiles.
// audience: who is signed in. viewed: the role the server rendered Home for.
export function Sidebar({ audience, isPlatformAdmin, viewed = null }: { audience: Audience; isPlatformAdmin: boolean; showSchool?: boolean; community?: boolean; viewed?: PageRole | null }) {
  const pathname = usePathname();
  const role = viewedRoleFor(audience, useViewedRole(viewed));
  const tabs = bottomLinksFor(audience, role);
  const hubRole: HubRole = role === 'volunteer' ? 'player' : (role as HubRole);
  const { pressedHref, press } = usePressed(pathname);
  const here = pressedHref ?? locate(hubRole, pathname, '', { junior: audience.junior })?.tab.web ?? null;
  const bottom: NavLink[] = [
    ...(audience.admin ? [{ href: '/admin/club', label: 'Club admin', icon: 'shield' }] : []),
    ...(isPlatformAdmin ? [{ href: '/admin', label: 'Admin', icon: 'gear' }] : []),
  ];

  return (
    <nav className="app-sidebar v8-rail hidden shrink-0 md:block" aria-label="Main">
      <div className="v8-rail-in">
        <Link href="/dashboard" prefetch={true} aria-label="SHIFTUP home" className="v8-rail-logo">
          <BrandLogo variant="horizontal" height={34} className="app-logo" />
        </Link>
        <p className="v8-rail-role"><span aria-hidden className="v8-rail-dot" data-role={role} />{ROLE_NAME[role] ?? 'Player'}</p>
        <ul className="v8-rail-list">
          {tabs.map((t) => {
            const active = here === t.href;
            return (
              <li key={t.href}>
                <Link href={t.href} prefetch={true} onClick={() => press(t.href)} aria-current={active ? 'page' : undefined} className="v8-rail-row">
                  <span aria-hidden className="v8-rail-ico">{iconFor(t.label) ? <AppIcon name={iconFor(t.label)!} size={20} draw={active} /> : <Glyph e={t.icon} motion="none" />}</span>
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
        {bottom.length > 0 && (
          <ul className="v8-rail-list v8-rail-foot">
            {bottom.map((l) => (
              <li key={l.href}>
                <Link href={l.href} prefetch={true} onClick={() => press(l.href)} className="v8-rail-row" aria-current={(pressedHref ? pressedHref === l.href : isActive(l, pathname)) ? 'page' : undefined}>
                  <span aria-hidden className="v8-rail-ico"><Glyph e={l.icon} /></span>{l.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </nav>
  );
}
