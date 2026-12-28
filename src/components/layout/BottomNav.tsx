'use client';

import '@/components/home/player-app.css';
import { usePressed } from '@/lib/nav/pending';
import { Glyph } from '@/components/icons/Glyph';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { bottomLinksFor } from '@/lib/nav/bottom';
import type { Audience } from '@/lib/nav/menu';
import type { PageRole } from '@/lib/nav/role-pages';
import { useViewedRole } from '@/lib/nav/viewed-role';
import { AppIcon, iconFor } from '@/components/app/AppIcon';

export function BottomNav({ audience, viewed = null }: { audience: Audience; isPlatformAdmin?: boolean; viewed?: PageRole | null }) {
  const pathname = usePathname();
  const { pressedHref, press } = usePressed(pathname);
  const role = useViewedRole(viewed);
  const BOTTOM_LINKS = bottomLinksFor(audience, role);

  return (
    <nav
      style={{ position: 'fixed', inset: 'auto 0 0 0', zIndex: 40, borderTop: '1px solid rgba(255,255,255,0.12)', background: '#0A1024', fontFamily: "'Inter', sans-serif" }}
      className="md:hidden pa-bottomnav"
      aria-label="Main"
    >
      <ul style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${BOTTOM_LINKS.length}, 1fr)`,
        maxWidth: '480px',
        margin: '0 auto',
        padding: '8px 4px calc(8px + env(safe-area-inset-bottom, 0px))',
        listStyle: 'none',
      }}>
        {BOTTOM_LINKS.map((link) => {
          const path = link.href.split('?')[0];
          const active = pressedHref ? pressedHref === link.href : pathname === path || (path !== '/dashboard' && pathname.startsWith(`${path}/`));
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                prefetch={true}
                onClick={() => press(link.href)}
                aria-current={active ? 'page' : undefined}
                className="app-tab"
                style={{ color: active ? (link.color ?? '#C6FF1A') : 'rgba(255,255,255,0.72)' }}
              >
                <span aria-hidden style={{ display: 'inline-flex' }}>{iconFor(link.label) ? <AppIcon name={iconFor(link.label)!} size={22} /> : <Glyph e={link.icon} />}</span>
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
