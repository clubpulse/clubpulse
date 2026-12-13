'use client';

import { Glyph } from '@/components/icons/Glyph';
import { AppIcon, iconFor } from '@/components/app/AppIcon';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Fragment, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { audienceLabel, menuFor, type Audience, type NavLink } from '@/lib/nav/menu';
import { rolePagesFor } from '@/lib/nav/role-pages';
import { pillarByKey } from '@/lib/nav/pillars';

// Top-level links, also used for the short list on phones
export const NAV_LINKS: NavLink[] = [
  { href: '/dashboard',   label: 'Home',        icon: '🏠' },
  { href: '/match-day',   label: 'Fixtures',   icon: '🏟️' },
  { href: '/analyse',     label: 'Analysis',    icon: '🎯' },
  { href: '/companion',   label: 'Coach AI',    icon: '🧠' },
  { href: '/profile',     label: 'Profile',     icon: '👤' },
];

// What the sidebar remembers in this browser: which group is open, and whether it is folded
// down to icons. A tiny store over localStorage so it re-renders when either changes.
// `open` only counts on the page it was chosen on (`at`): move to another page and the menu goes
// back to showing just the group that page lives in.
type SidebarState = { open: string | null; at: string | null; folded: boolean };
const STATE_KEY = 'shiftup.sidebar';
const DEFAULT_STATE: SidebarState = { open: null, at: null, folded: false };
const listeners = new Set<() => void>();
let lastState: string | null = null;

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

function readState(): string {
  if (lastState === null) {
    try {
      lastState = window.localStorage.getItem(STATE_KEY) ?? '';
    } catch {
      lastState = '';
    }
  }
  return lastState;
}

function saveState(next: SidebarState) {
  lastState = JSON.stringify(next);
  try {
    window.localStorage.setItem(STATE_KEY, lastState);
  } catch {
    // Private browsing or storage switched off: kept for this visit only
  }
  listeners.forEach((fn) => fn());
}

function parseState(raw: string): SidebarState {
  if (!raw) return DEFAULT_STATE;
  try {
    const saved = JSON.parse(raw) as Partial<SidebarState> | null;
    return {
      open: typeof saved?.open === 'string' ? saved.open : null,
      at: typeof saved?.at === 'string' ? saved.at : null,
      folded: saved?.folded === true,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

// showAdmin: club admin (club_members). isPlatformAdmin: SHIFTUP staff (profiles.role = 'admin').
export function navLinks({ showAdmin = false, isPlatformAdmin = false }: { showAdmin?: boolean; isPlatformAdmin?: boolean }) {
  return [
    ...NAV_LINKS,
    ...(showAdmin ? [{ href: '/admin/club', label: 'Club admin', icon: '🛡️' }] : []),
    ...(isPlatformAdmin ? [{ href: '/admin', label: 'Admin', icon: '⚙️' }] : []),
  ];
}

const HOME: NavLink = { href: '/dashboard', label: 'Home', icon: '🏠' };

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

function NavItem({ link, pathname, folded = false, small = false }: { link: NavLink; pathname: string; folded?: boolean; small?: boolean }) {
  const active = isActive(link, pathname);
  return (
    <li>
      <Link
        href={link.href}
        aria-current={active ? 'page' : undefined}
        aria-label={folded ? link.label : undefined}
        title={folded ? link.label : undefined}
        className="cp-nav-row"
        style={{ ...rowStyle(active, folded), ...(small ? { fontSize: '13px', minHeight: '40px', padding: '0 12px', gap: '10px' } : {}) }}
      >
        <span aria-hidden style={{ fontSize: small ? '14px' : '17px', lineHeight: 1, display: 'inline-flex' }}>{iconFor(link.label) ? <AppIcon name={iconFor(link.label)!} size={small ? 16 : 20} /> : <Glyph e={link.icon} />}</span>
        {!folded && link.label}
      </Link>
    </li>
  );
}

// audience: who is signed in, which decides the links they see (lib/nav/menu).
// showSchool: the club has an active school_programs row (looked up in DashboardShell)
// community: the Community is open (COMMUNITY_ENABLED), so the links across clubs are shown
export function Sidebar({ audience, isPlatformAdmin, showSchool = false, community = false }: { audience: Audience; isPlatformAdmin: boolean; showSchool?: boolean; community?: boolean }) {
  const pathname = usePathname();
  const state = parseState(useSyncExternalStore(subscribe, readState, () => ''));
  const folded = false; // the V6 design has a fixed 248px sidebar
  const showAdmin = audience.admin;
  const rolePages = rolePagesFor(audience);
  const roleLabel = (rolePages.find((p) => pathname === p.href || pathname.startsWith(p.href + '/')) ?? rolePages[0])?.title ?? audienceLabel(audience);

  const groups = menuFor(audience, { showSchool, community });
  const bottom: NavLink[] = [
    ...(showAdmin ? [{ href: '/admin/club', label: 'Club admin', icon: '🛡️' }] : []),
    ...(isPlatformAdmin ? [{ href: '/admin', label: 'Admin', icon: '⚙️' }] : []),
  ];

  // The group holding the current page is open, unless the person has opened or closed one
  // since arriving on this page
  const current = groups.find((g) => pillarByKey(g.key)?.href === pathname || g.links.some((l) => isActive(l, pathname)))?.key ?? null;
  const openKey = state.at === pathname ? state.open : current;

  return (
    <nav
      className="app-sidebar hidden shrink-0 md:block"
      aria-label="Main"
      style={{ width: folded ? '76px' : '248px', transition: 'width 0.15s' }}
    >
      <style>{`.cp-nav-row:hover{background:rgba(255,255,255,0.04)!important;color:rgba(255,255,255,0.85)!important}`}</style>
      <div className="sticky top-0 flex h-screen flex-col overflow-y-auto" style={{ padding: folded ? '24px 10px' : '24px 16px' }}>
        <Link href="/dashboard" aria-label="SHIFTUP home" style={{ display: 'flex', justifyContent: folded ? 'center' : 'flex-start', margin: folded ? '0 0 20px' : '0 8px 20px' }}>
          {folded ? <BrandLogo variant="symbol" height={40} /> : <BrandLogo variant="horizontal" height={40} className="app-logo" />}
        </Link>
        <span style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)', margin: '0 8px 6px' }}>{roleLabel}</span>

        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }} className="space-y-1">
          <NavItem link={HOME} pathname={pathname} folded={folded} />
          {groups.map((group) => {
            const holdsPage = group.key === current;
            const isOpen = !folded && openKey === group.key;
            return (
              <li key={group.key}>
                <button
                  type="button"
                  className="cp-nav-row"
                  onClick={() => saveState({ folded: false, at: pathname, open: isOpen ? null : group.key })}
                  aria-expanded={isOpen}
                  aria-controls={`nav-group-${group.key}`}
                  aria-label={folded ? group.label : undefined}
                  title={folded ? group.label : undefined}
                  style={rowStyle(holdsPage, folded)}
                >
                  <span aria-hidden style={{ display: 'inline-flex', flexShrink: 0 }}>
                    {iconFor(group.label) ? <AppIcon name={iconFor(group.label)!} size={20} /> : <Glyph e={group.icon} />}
                  </span>
                  {!folded && (
                    <>
                      <span style={{ flex: 1 }}>{group.label}</span>
                    </>
                  )}
                </button>
                {isOpen && (
                  <ul
                    id={`nav-group-${group.key}`}
                    style={{ listStyle: 'none', padding: '0 0 0 12px', margin: '4px 0 8px 28px', borderLeft: '1px solid rgba(255,255,255,0.12)' }}
                    className="space-y-0.5"
                  >
                    {/* A pillar opens with its own page */}
                    {pillarByKey(group.key) && (
                      <NavItem link={{ href: pillarByKey(group.key)!.href, label: 'Overview', icon: '✨' }} pathname={pathname} small />
                    )}
                    {group.links.map((link, i) => (
                      <Fragment key={link.href}>
                        {link.section && link.section !== group.links[i - 1]?.section && (
                          <li aria-hidden style={{ padding: '8px 12px 2px', fontSize: '10px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)' }}>
                            {link.section}
                          </li>
                        )}
                        <NavItem link={link} pathname={pathname} small />
                      </Fragment>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>

        <ul style={{ listStyle: 'none', padding: '10px 0 0', margin: 'auto 0 0' }} className="space-y-1">
          {bottom.map((link) => <NavItem key={link.href} link={link} pathname={pathname} folded={folded} />)}
        </ul>
      </div>
    </nav>
  );
}
