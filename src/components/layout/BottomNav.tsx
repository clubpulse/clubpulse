'use client';

import { Glyph } from '@/components/icons/Glyph';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { bottomLinksFor } from '@/lib/nav/bottom';
import type { Audience } from '@/lib/nav/menu';
import type { PageRole } from '@/lib/nav/role-pages';
import { useViewedRole } from '@/lib/nav/viewed-role';

export function BottomNav({ audience, viewed = null }: { audience: Audience; isPlatformAdmin?: boolean; viewed?: PageRole | null }) {
  const pathname = usePathname();
  const role = useViewedRole(viewed);
  const BOTTOM_LINKS = bottomLinksFor(audience, role);

  return (
    <nav
      style={{
        position: 'fixed',
        inset: 'auto 0 0 0',
        zIndex: 40,
        borderTop: '1px solid rgba(255,255,255,0.08)',
        background: 'rgba(10,16,36,0.97)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        fontFamily: "'Inter', sans-serif",
      }}
      className="md:hidden"
      aria-label="Main"
    >
      <ul style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${BOTTOM_LINKS.length}, 1fr)`,
        maxWidth: '480px',
        margin: '0 auto',
        padding: '0 0 env(safe-area-inset-bottom, 0px)',
        listStyle: 'none',
      }}>
        {BOTTOM_LINKS.map((link) => {
          const path = link.href.split('?')[0];
          const active = pathname === path || (path !== '/dashboard' && pathname.startsWith(`${path}/`));
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? 'page' : undefined}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '3px',
                  justifyContent: 'center',
                  minHeight: '56px',
                  padding: '8px 4px',
                  fontSize: '11px',
                  fontWeight: active ? 700 : 500,
                  textDecoration: 'none',
                  boxShadow: active ? 'inset 0 2px 0 #C6FF1A' : 'none',
                  color: active ? '#fff' : 'rgba(255,255,255,0.7)',
                  transition: 'color 0.15s',
                }}
              >
                <span style={{ fontSize: '20px', lineHeight: 1 }} aria-hidden><Glyph e={link.icon} /></span>
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
