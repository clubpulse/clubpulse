'use client';

// The frame round every Net Lab screen: the SHIFTUP logo with the Net Lab / Contest / Profiles pills on desktop, a title on the phone.
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';

export type Tab = 'home' | 'contest' | 'profiles';
const TABS: Array<[Tab, string]> = [['home', 'Net Lab'], ['contest', 'Contest'], ['profiles', 'Profiles']];

export function NetLabShell({ tab, onTab, title, onBack, children, wide = false }: { tab: Tab; onTab: (t: Tab) => void; title?: string; onBack?: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-dvh bg-[#0A1024] text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 lg:px-8 lg:py-5">
        <div className="flex items-center gap-3">
          {onBack && <button type="button" onClick={onBack} aria-label="Back" className="grid h-10 w-10 place-items-center rounded-full bg-[#121A36] text-lg lg:hidden">‹</button>}
          <span className="hidden lg:block"><BrandLogo variant="horizontal" tone="dark" height={30} /></span>
          <h1 className="text-xl font-extrabold lg:hidden" style={{ fontFamily: 'var(--font-syne, inherit)' }}>{title ?? 'Net Lab'}</h1>
        </div>
        <nav aria-label="Net Lab" className="hidden gap-2 lg:flex">
          {TABS.map(([k, name]) => (
            <button key={k} type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => onTab(k)}
              className={`min-h-[40px] rounded-full px-5 text-sm font-bold transition-colors duration-150 ${tab === k ? 'bg-[#C6FF1A] text-[#0A1024]' : 'bg-[#121A36] text-white hover:bg-[#1B2547]'}`}>{name}</button>
          ))}
        </nav>
      </header>
      <main className={`mx-auto px-4 pb-28 lg:px-8 lg:pb-12 ${wide ? 'max-w-6xl' : 'max-w-xl lg:max-w-3xl'}`}>{children}</main>
      <nav aria-label="Net Lab" className="fixed inset-x-0 bottom-0 grid grid-cols-3 gap-2 border-t border-white/10 bg-[#0A1024]/95 p-3 backdrop-blur lg:hidden">
        {TABS.map(([k, name]) => (
          <button key={k} type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => onTab(k)}
            className={`min-h-[44px] rounded-full text-sm font-bold ${tab === k ? 'bg-[#C6FF1A] text-[#0A1024]' : 'bg-[#121A36] text-white'}`}>{name}</button>
        ))}
      </nav>
    </div>
  );
}

export const card = 'rounded-3xl bg-[#0F1730] p-4 ring-1 ring-white/10 sm:p-5';
export const eyebrow = 'text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8A93B2]';
export const primary = 'min-h-[52px] w-full rounded-full bg-[#C6FF1A] text-lg font-bold text-[#0A1024] transition-transform duration-150 active:scale-[0.98]';
export const ghost = 'min-h-[48px] rounded-full bg-transparent px-5 font-bold text-white ring-1 ring-white/25';
