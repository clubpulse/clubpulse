'use client';

import '@/components/home/player-app.css';
import '@/components/v8/v8.css';
import '@/components/v8/v8-ivory.css';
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
    <nav className="md:hidden pa-bottomnav v8-tabbar" aria-label="Main">
      <ul className="v8-tabbar-list" style={{ gridTemplateColumns: `repeat(${BOTTOM_LINKS.length}, 1fr)` }}>
        {BOTTOM_LINKS.map((link) => {
          const path = link.href.split('?')[0];
          const active = pressedHref ? pressedHref === link.href : pathname === path || (path !== '/dashboard' && pathname.startsWith(`${path}/`));
          return (
            <li key={link.href}>
              <Link href={link.href} prefetch={true} onClick={() => press(link.href)} aria-current={active ? 'page' : undefined} className="app-tab v8-tab">
                <span aria-hidden className="v8-tab-ico">{iconFor(link.label) ? <AppIcon name={iconFor(link.label)!} size={22} draw={active} /> : <Glyph e={link.icon} motion="none" />}</span>
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
