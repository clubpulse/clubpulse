'use client';

// The V6 shell for the club admin and platform admin areas, from the SHIFTUP Backend Admin design:
// 248px sidebar on Ink with the logo, a caps area label, 44px nav rows with a lime-on-panel current row,
// and a main column. On a phone the sidebar becomes a menu under the top bar. Nav only: no data here.

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { AppIcon } from '@/components/app/AppIcon';
import '@/components/layout/app-v6.css';
import '@/components/v8/v8.css';
import '@/components/v8/v8-ivory.css';

export type AdminSection = { label: string; links: { href: string; label: string; icon?: string }[] };

export function AdminShell({ area, sections, email, exact = [], children }: { area: string; sections: AdminSection[]; email?: string; exact?: string[]; children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isOn = (href: string) => (exact.includes(href) ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  const nav = (
    <nav aria-label={area} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {sections.map((s) => (
        <div key={s.label || 'main'} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {s.label && <span style={{ padding: '0 12px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)' }}>{s.label}</span>}
          {s.links.map((l) => {
            const on = isOn(l.href);
            return (
              <Link key={l.href} href={l.href} aria-current={on ? 'page' : undefined} onClick={() => setOpen(false)} className="cp-nav-row"
                style={{ display: 'flex', alignItems: 'center', gap: '10px', minHeight: '44px', padding: '0 12px', borderRadius: '12px', background: on ? '#121A36' : 'transparent', color: on ? '#C6FF1A' : 'rgba(255,255,255,0.85)', fontSize: '14px', fontWeight: 600, textDecoration: 'none' }}>
                {l.icon && <AppIcon name={l.icon} size={18} draw={false} />}
                <span>{l.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="app-v6 admin-v6" style={{ minHeight: '100vh', background: '#F5F4EF', color: '#101211', fontFamily: "'Inter', sans-serif", display: 'flex' }}>
      <style>{`.cp-nav-row:hover{background:rgba(255,255,255,0.05)!important}`}</style>
      <aside className="admin-side" style={{ flex: 'none', width: '248px', boxSizing: 'border-box', padding: '24px 16px', borderRight: '1px solid rgba(255,255,255,0.1)', flexDirection: 'column', gap: '24px', position: 'sticky', top: 0, height: '100vh', overflowY: 'auto', background: '#0A1024', color: '#fff' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '0 8px' }}>
          <Link href="/dashboard" aria-label="SHIFTUP app home" style={{ display: 'flex', minHeight: '44px', alignItems: 'center' }}><BrandLogo variant="horizontal" height={40} className="app-logo" /></Link>
          <span style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)' }}>{area}</span>
        </div>
        {nav}
        <div style={{ marginTop: 'auto', padding: '0 8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {email && <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.72)', overflowWrap: 'anywhere' }}>{email}</span>}
          <Link href="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minHeight: '44px', color: '#C6FF1A', fontSize: '14px', fontWeight: 700, textDecoration: 'none' }}>
            <AppIcon name="arrow" size={16} draw={false} style={{ transform: 'rotate(180deg)' }} /> Back to app
          </Link>
        </div>
      </aside>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <div className="admin-top" style={{ alignItems: 'center', gap: '12px', padding: '10px 18px', borderBottom: '1px solid rgba(255,255,255,0.1)', position: 'sticky', top: 0, zIndex: 40, background: '#0A1024' }}>
          <Link href="/dashboard" aria-label="SHIFTUP app home" style={{ display: 'flex', minHeight: '44px', alignItems: 'center' }}><BrandLogo variant="horizontal" height={40} className="app-logo" /></Link>
          <span style={{ flex: 1, fontSize: '12px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)' }}>{area}</span>
          <button type="button" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpen((v) => !v)} style={{ cursor: 'pointer', minHeight: '44px', padding: '0 16px', borderRadius: '999px', border: '1px solid rgba(255,255,255,0.35)', background: 'transparent', color: '#fff', fontSize: '13px', fontWeight: 700, fontFamily: 'inherit' }}>{open ? 'Close' : 'Menu'}</button>
        </div>
        {open && <div id="admin-menu" className="admin-top" style={{ padding: '14px 18px 20px', background: '#121A36', borderBottom: '1px solid rgba(255,255,255,0.1)', maxHeight: '70vh', overflowY: 'auto' }}>{nav}</div>}
        <main className="admin-main" style={{ flex: 1, minWidth: 0 }}>{children}</main>
      </div>
    </div>
  );
}
