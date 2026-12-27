'use client';

// The top bar inside the content column, as in the SHIFTUP App Dashboard design: the account and
// role button on the left, the Scores pill on the right, and an account sheet that holds the roles.
// The bar holds the account and the Scores balance, as in the design. Sign out is in the account sheet.

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { RolePage } from '@/lib/nav/role-pages';
import { formatScores } from '@/lib/utils/format';
import { AppIcon } from '@/components/app/AppIcon';

export type AllPages = { label: string; links: { href: string; label: string }[] }[];

interface NavbarProps {
  allPages?: AllPages;
  name: string;
  balance: number;
  showAdmin?: boolean;
  /** The role pages this person has, for the switcher */
  pages?: RolePage[];
  /** The role Home is showing, so the role name is always at the top */
  roleTitle?: string;
}

// Role colours from the design: Player lime, Coach amber, Parent cream
const ROLE_DOT: Record<string, string> = { player: '#C6FF1A', coach: '#FBBF24', parent: '#F0E2BE' };
const dot = (page: RolePage) => ROLE_DOT[page.role] ?? page.from;

const sheetLink = { display: 'flex', alignItems: 'center', gap: '12px', minHeight: '56px', borderBottom: '1px solid rgba(255,255,255,0.08)', color: '#fff', textDecoration: 'none', background: 'none', border: 0, width: '100%', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' } as const;

function AccountSheet({ pages, name, showAdmin, current, onClose, allPages }: { allPages: AllPages; pages: RolePage[]; name: string; showAdmin: boolean; current: RolePage | null; onClose: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      <div onClick={onClose} className="app-scrim" aria-hidden />
      <div role="dialog" aria-modal="true" aria-label="Account and roles" className="app-sheet">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: '22px', letterSpacing: '-0.02em' }}>Account and roles</span>
          <button ref={first} type="button" onClick={onClose} aria-label="Close" className="app-sheet-close"><AppIcon name="close" size={16} stroke={2.2} draw={false} /></button>
        </div>
        <span style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.08em', color: 'rgba(255,255,255,0.75)' }}>ACTIVE ROLES · ONE ACCOUNT</span>
        {pages.length > 0 && (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {pages.map((page) => {
              const on = current?.role === page.role;
              return (
                <li key={page.role}>
                  <Link
                    href={page.href}
                    onClick={onClose}
                    aria-current={on ? 'page' : undefined}
                    style={{ display: 'flex', alignItems: 'center', gap: '12px', minHeight: '56px', padding: '0 14px', borderRadius: '14px', textDecoration: 'none', color: '#fff', border: `1px solid ${on ? '#C6FF1A' : 'rgba(255,255,255,0.12)'}`, background: on ? 'rgba(198,255,26,0.08)' : '#0A1024' }}
                  >
                    <span aria-hidden style={{ flex: 'none', width: '12px', height: '12px', borderRadius: '50%', background: dot(page) }} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: '15px', fontWeight: 700 }}>{page.title}</span>
                      <span style={{ display: 'block', fontSize: '12px', color: 'rgba(255,255,255,0.75)' }}>{page.tagline}</span>
                    </span>
                    {on && <span style={{ color: '#C6FF1A', display: 'inline-flex' }}><AppIcon name="check" size={18} stroke={2.4} draw={false} /></span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', borderTop: '1px solid rgba(255,255,255,0.12)' }}>
          <Link href="/profile" onClick={onClose} style={sheetLink}>
            <span style={{ display: 'inline-flex' }}><AppIcon name="user" size={18} stroke={1.8} draw={false} /></span>
            <span style={{ flex: 1 }}><span style={{ display: 'block', fontSize: '14px', fontWeight: 600 }}>Profile</span><span style={{ display: 'block', fontSize: '12px', color: 'rgba(255,255,255,0.75)' }}>{name}</span></span>
          </Link>
          <Link href="/launch-scores" onClick={onClose} style={sheetLink}>
            <span style={{ display: 'inline-flex' }}><AppIcon name="coins" size={18} stroke={1.8} draw={false} /></span>
            <span style={{ flex: 1 }}><span style={{ display: 'block', fontSize: '14px', fontWeight: 600 }}>Scores wallet</span><span style={{ display: 'block', fontSize: '12px', color: 'rgba(255,255,255,0.75)' }}>Balance, rewards and redemptions</span></span>
          </Link>
          {showAdmin && (
            <Link href="/admin/club" onClick={onClose} style={sheetLink}>
              <span style={{ display: 'inline-flex', color: '#C6FF1A' }}><AppIcon name="shield" size={18} stroke={1.8} draw={false} /></span>
              <span style={{ flex: 1 }}><span style={{ display: 'block', fontSize: '14px', fontWeight: 600 }}>Club admin</span></span>
            </Link>
          )}
          {allPages.length > 0 && (
            <details style={{ borderTop: '1px solid rgba(255,255,255,0.12)' }}>
              <summary style={{ ...sheetLink, listStyle: 'none', cursor: 'pointer' }}>
                <span style={{ flex: 1, fontSize: '14px', fontWeight: 600 }}>All pages</span>
                <AppIcon name="chevron" size={16} stroke={2} draw={false} />
              </summary>
              {allPages.map((g) => (
                <div key={g.label} style={{ padding: '4px 0 8px' }}>
                  <span style={{ display: 'block', padding: '6px 12px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)' }}>{g.label}</span>
                  {g.links.map((l) => (
                    <Link key={l.href} href={l.href} onClick={onClose} style={{ ...sheetLink, minHeight: '44px', fontSize: '14px' }}>{l.label}</Link>
                  ))}
                </div>
              ))}
            </details>
          )}
          <form action="/auth/signout" method="post">
            <button type="submit" style={sheetLink}>
              <span style={{ display: 'inline-flex' }}><AppIcon name="out" size={18} stroke={1.8} draw={false} /></span>
              <span style={{ flex: 1 }}><span style={{ display: 'block', fontSize: '14px', fontWeight: 600 }}>Sign out</span></span>
            </button>
          </form>
        </div>
        <span style={{ fontSize: '12px', lineHeight: 1.5, color: 'rgba(255,255,255,0.72)' }}>One shared Scores wallet across every role on this account. 100 Scores = £1 (500 Scores = £5).</span>
      </div>
    </>
  );
}

export function Navbar({ name, balance, showAdmin = false, pages = [], roleTitle, allPages = [] }: NavbarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const current = pages.find((p) => p.href === pathname) ?? pages.find((p) => p.title === roleTitle) ?? null;
  const roleLabel = current?.title ?? roleTitle ?? 'Account';
  // A player sees their first name on the chip; every other role keeps its role label. No name falls back to the role label.
  const first = name.trim().split(/\s+/)[0] ?? '';
  const label = (current?.role === 'player' || roleLabel === 'Player') && first ? first : roleLabel;
  const initial = (name.trim()[0] ?? 'A').toUpperCase();
  const close = () => { setOpen(false); opener.current?.focus(); };

  return (
    <header className="app-topbar">
      <button ref={opener} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} aria-label="Account and roles" className="app-account">
        <span className="app-avatar" style={{ background: current ? dot(current) : '#C6FF1A' }}>{initial}</span>
        <span style={{ fontSize: '14px', fontWeight: 700 }}>{label}</span>
        <AppIcon name="chevron" size={14} stroke={2.4} draw={false} />
      </button>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>
        <Link href="/launch-scores" prefetch={true} className="app-scores" aria-label={`${formatScores(balance)} Scores. Open your Scores wallet`}>
          <AppIcon name="coins" size={16} stroke={2.2} draw={false} /><span className="stat-num">{formatScores(balance)}</span> Scores
        </Link>
      </div>
      {open && <AccountSheet allPages={allPages} pages={pages} name={name} showAdmin={showAdmin} current={current} onClose={close} />}
    </header>
  );
}
