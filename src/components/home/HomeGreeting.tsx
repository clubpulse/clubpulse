'use client';

// Good afternoon, and the role under it. The same place as on the phone. Choosing a role
// stays on Home and changes which dashboard, and which tab bar, you see.

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronDown } from 'lucide-react';
import type { PageRole, RolePage } from '@/lib/nav/role-pages';
import { setViewedRole } from '@/lib/nav/viewed-role';
import './player-app.css';
import { BrandLogo } from '@/components/brand/BrandLogo';

const SYNE = "var(--font-syne), 'Barlow Condensed', sans-serif";

export function HomeGreeting({ greeting, role, pages }: { greeting: string; role: PageRole; pages: RolePage[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useState<PageRole | null>(null);
  const [, startTransition] = useTransition();
  // The role you pressed shows at once; the page follows
  const shown = chosen && chosen !== role ? chosen : role;
  const current = pages.find((p) => p.role === shown) ?? pages[0] ?? null;

  useEffect(() => { setViewedRole(role); }, [role]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const choose = (next: PageRole) => {
    setOpen(false);
    if (next === role) return;
    setViewedRole(next);
    setChosen(next);
    router.prefetch(`/dashboard?as=${next}`);
    startTransition(() => router.push(`/dashboard?as=${next}`));
  };

  return (
    <div className="app-hide-in-app pa-identity" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
    <span className="app-mark"><BrandLogo variant="symbol" height={40} /></span>
    <div ref={box} style={{ position: 'relative', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      <h1 style={{ order: 2, fontFamily: SYNE, fontWeight: 800, fontSize: '24px', color: '#fff', margin: 0, letterSpacing: '-0.02em' }}>{greeting}</h1>
      {current && pages.length > 1 ? (
        <>
          <button
            type="button"
            aria-expanded={open}
            aria-haspopup="listbox"
            aria-label={`${current.title}. Switch role`}
            onClick={() => setOpen((v) => !v)}
            className="pa-role"
            style={{
              order: 1, alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 0', minHeight: '28px',
              background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 500,
              color: 'rgba(255,255,255,0.75)',
            }}
          >
            {current.title}
            <ChevronDown size={14} aria-hidden />
          </button>
          {open && (
            <ul
              role="listbox"
              aria-label="Switch role"
              style={{
                position: 'absolute', top: 'calc(100% + 6px)', left: 0, zIndex: 30, order: 3, minWidth: '200px', listStyle: 'none', margin: 0, padding: '6px',
                borderRadius: '14px', background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', boxShadow: '0 18px 44px rgba(0,0,0,0.55)',
              }}
            >
              {pages.map((p) => {
                const on = p.role === shown;
                return (
                  <li key={p.role}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={on}
                      onClick={() => choose(p.role)}
                      style={{
                        display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'space-between', gap: '12px',
                        padding: '10px 12px', border: 'none', borderRadius: '10px', cursor: 'pointer', textAlign: 'left',
                        fontSize: '15px', fontWeight: 700, color: on ? '#fff' : 'rgba(255,255,255,0.75)',
                        background: on ? `color-mix(in srgb, ${p.from} 22%, transparent)` : 'transparent',
                      }}
                    >
                      {p.title}
                      {on && <Check size={16} aria-hidden style={{ color: '#C6FF1A' }} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      ) : current ? (
        <p className="pa-role" style={{ order: 1, margin: 0, fontSize: '13px', color: 'rgba(255,255,255,0.75)' }}>{current.title}</p>
      ) : null}
    </div>
    </div>
  );
}
