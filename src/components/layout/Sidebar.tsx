'use client';

import { usePressed } from '@/lib/nav/pending';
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

const rowStyle = (active: boolean, folded: boolean): React.CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: folded ? 'center' : 'flex-start',
  gap: '12px',
  width: '100%',
  minHeight: '46px',
  padding: folded ? '0' : '0 12px',
  borderRadius: '12px',
  border: 'none',
  background: active ? 'rgba(198,255,26,0.1)' : 'transparent',
  color: active ? '#C6FF1A' : 'rgba(255,255,255,0.8)',
  fontFamily: "'Inter', sans-serif",
  fontSize: '14px',
  fontWeight: 600,
  textDecoration: 'none',
  textAlign: 'left',
  cursor: 'pointer',
  transition: 'background 0.2s, color 0.2s',
});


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
  const here = pressedHref ?? locate(hubRole, pathname, '', { junior: audience.junior, featuresBlocked: audience.featuresBlocked })?.tab.web ?? null;
  const bottom: NavLink[] = [
    ...(audience.admin ? [{ href: '/admin/club', label: 'Club admin', icon: 'shield' }] : []),
    ...(isPlatformAdmin ? [{ href: '/admin', label: 'Admin', icon: 'gear' }] : []),
  ];

  return (
    <nav className="app-sidebar hidden shrink-0 md:block" aria-label="Main" style={{ width: '248px' }}>
      <style>{`.cp-nav-row:hover{background:rgba(255,255,255,0.04)!important;color:rgba(255,255,255,0.85)!important}`}</style>
      <div className="sticky top-0 flex h-screen flex-col overflow-y-auto" style={{ padding: '24px 16px' }}>
        <Link href="/dashboard" prefetch={true} aria-label="SHIFTUP home" style={{ display: 'flex', justifyContent: 'flex-start', margin: '0 8px 20px' }}>
          <BrandLogo variant="horizontal" height={40} className="app-logo" />
        </Link>
        <span style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)', margin: '0 8px 6px' }}>{ROLE_NAME[role] ?? 'Player'}</span>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} className="space-y-1">
          {tabs.map((t) => {
            const active = here === t.href;
            return (
              <li key={t.href}>
                <Link href={t.href} prefetch={true} onClick={() => press(t.href)} aria-current={active ? 'page' : undefined} className="cp-nav-row" style={rowStyle(active, false)}>
                  <span aria-hidden style={{ display: 'inline-flex' }}>{iconFor(t.label) ? <AppIcon name={iconFor(t.label)!} size={20} /> : <Glyph e={t.icon} />}</span>
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
        {bottom.length > 0 && (
          <ul style={{ listStyle: 'none', padding: '10px 0 0', margin: 'auto 0 0' }} className="space-y-1">
            {bottom.map((l) => (
              <li key={l.href}>
                <Link href={l.href} prefetch={true} onClick={() => press(l.href)} className="cp-nav-row" aria-current={(pressedHref ? pressedHref === l.href : isActive(l, pathname)) ? 'page' : undefined} style={rowStyle(pressedHref ? pressedHref === l.href : isActive(l, pathname), false)}>
                  <span aria-hidden style={{ display: 'inline-flex' }}><Glyph e={l.icon} /></span>{l.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </nav>
  );
}
