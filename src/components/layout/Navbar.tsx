'use client';
import { Glyph } from '@/components/icons/Glyph';
import { useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { RolePage } from '@/lib/nav/role-pages';
import { Avatar } from '@/components/ui/Avatar';
import { formatScores } from '@/lib/utils/format';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Check, ChevronDown, Compass, LogOut, Star } from 'lucide-react';

interface NavbarProps {
  name: string;
  balance: number;
  showAdmin?: boolean;
  /** The role pages this person has, for the switcher */
  pages?: RolePage[];
  /** The role Home is showing, so the role name is always at the top */
  roleTitle?: string;
}

/**
 * Moves between a person's role pages from anywhere. It shows the role page they are on, or
 * "My pages" elsewhere, and opens a short list of the roles they hold.
 */
function RoleSwitcher({ pages, roleTitle }: { pages: RolePage[]; roleTitle?: string }) {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const current = pages.find((p) => p.href === pathname) ?? pages.find((p) => p.title === roleTitle) ?? null;
  if (pages.length === 0) return null;

  return (
    <details ref={menu} className="cp-roles" style={{ position: 'relative' }}>
      <summary
        aria-label="Switch between your role pages"
        style={{
          display: 'flex', alignItems: 'center', gap: '6px', padding: '0 12px', minHeight: '40px', borderRadius: '999px', cursor: 'pointer', listStyle: 'none',
          fontSize: '13px', fontWeight: 600, color: '#fff', whiteSpace: 'nowrap',
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.12)',
        }}
      >
        <span aria-hidden style={{ display: 'inline-flex' }}>{current ? <Glyph e={current.icon} /> : <Compass size={16} />}</span>
        <span className="cp-roles-label">{current ? current.title : roleTitle ?? 'My pages'}</span>
        <ChevronDown size={14} aria-hidden style={{ opacity: 0.6 }} />
      </summary>
      <ul style={{
        position: 'absolute', top: 'calc(100% + 8px)', right: 0, zIndex: 60, minWidth: '190px', listStyle: 'none', margin: 0, padding: '6px',
        borderRadius: '14px', background: '#111936', border: '1px solid rgba(255,255,255,0.12)', boxShadow: '0 18px 44px rgba(0,0,0,0.55)',
      }}>
        {pages.map((page) => (
          <li key={page.role}>
            <Link
              href={page.href}
              aria-current={page.href === pathname ? 'page' : undefined}
              onClick={() => menu.current?.removeAttribute('open')}
              className="cp-roles-item"
              style={{
                display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 11px', borderRadius: '10px', textDecoration: 'none',
                fontSize: '14px', fontWeight: 600, color: page.href === pathname ? '#fff' : 'rgba(255,255,255,0.75)',
                background: page.href === pathname ? `color-mix(in srgb, ${page.from} 20%, transparent)` : 'transparent',
              }}
            >
              <span aria-hidden style={{ fontSize: '17px' }}><Glyph e={page.icon} /></span>
              {page.title}
              {page.href === pathname && <Check size={16} aria-hidden style={{ marginLeft: 'auto', color: page.from }} />}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function Navbar({ name, balance, showAdmin, pages = [], roleTitle }: NavbarProps) {
  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 50,
      backgroundColor: 'rgba(10,16,36,0.96)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(255,255,255,0.08)',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        height: '52px',
        padding: '0 20px',
        gap: '12px',
      }}>
        {/* Logo */}
        <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '9px', textDecoration: 'none', flexShrink: 0 }}>
          <BrandLogo variant="horizontal" height={40} className="app-logo" />
        </Link>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>
          <style>{`.cp-roles summary::-webkit-details-marker{display:none}.cp-roles-item:hover{background:rgba(255,255,255,0.07)!important;color:#fff!important}`}</style>
          <RoleSwitcher pages={pages} roleTitle={roleTitle} />

          {/* Scores balance */}
          <Link
            href="/play"
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '0 12px', minHeight: '40px',
              borderRadius: '999px',
              textDecoration: 'none',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.12)',
              fontSize: '13px', fontWeight: 700, color: '#fff', fontVariantNumeric: 'tabular-nums',
            }}
            aria-label={`Scores ${formatScores(balance)}`}
          >
            <Star size={15} aria-hidden fill="#C6FF1A" color="#C6FF1A" /> {formatScores(balance)}
          </Link>

          {/* Profile avatar */}
          <Link
            href="/profile"
            style={{
              display: 'flex', alignItems: 'center', gap: '7px',
              padding: '4px 12px 4px 4px', minHeight: '40px',
              borderRadius: '999px',
              textDecoration: 'none',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.12)',
            }}
            aria-label="Your profile"
          >
            <Avatar name={name} size="sm" />
            <span className="app-name" style={{ fontSize: '13px', fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>{name.split(' ')[0]}</span>
          </Link>

          {/* Sign out */}
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="app-signout"
              aria-label="Sign out"
            >
              <LogOut size={16} aria-hidden />
              <span className="app-signout-label">Sign out</span>
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
