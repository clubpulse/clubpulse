'use client';

// "Your one fix" on Home. Label, title, one plain sentence, the cue, the drill, one button. A "Why?" link opens a short
// sheet. Everything shown is already validated plain text (see lib/coach/one-fix), so no paragraph or markdown can appear.

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { OneFix } from '@/lib/coach/one-fix';
import { LastSessionThumb } from '@/components/home/LastSessionThumb';

export function OneFixCard({ fix, bullets, chips, thumb }: { fix: OneFix; bullets: string[]; chips: string[]; thumb: string | null }) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    close.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [open]);

  const shut = () => { setOpen(false); opener.current?.focus(); };

  // The Mark and its change lead, set big in the condensed face. Chips are folded into the number row: "Up 3" reads as a delta, not a pill.
  const mark = chips.find((c) => c.startsWith('Mark '))?.slice(5) ?? null;
  const delta = chips.find((c) => c.startsWith('Up ') || c.startsWith('Down ')) ?? null;
  return (
    <div className="hero-strip one-fix-card">
      <div className="one-fix-body">
        <LastSessionThumb src={thumb} />
        <div className="one-fix-copy">
          <h2 className="hero-kicker">Technical focus</h2>
          <p className="hero-title">{fix.title}</p>
          {mark && (
            <p className="hero-numbers">
              <span className="stat-num hero-mark">{mark}</span>
              <span className="hero-mark-label">Mark</span>
              {delta && <span className="stat-num hero-delta" data-delta={delta.startsWith('Up') ? 'up' : 'down'}>{delta}</span>}
            </p>
          )}
          <p className="hero-cue">Say to yourself: &ldquo;{fix.cue}&rdquo;</p>
          <p className="hero-drill">{fix.drill}</p>
        </div>
      </div>
      <span className="one-fix-ctas">
        <Link href="/academy/plan" className="app-lime-btn">Practise this in nets</Link>
        <button ref={opener} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="hero-why">Why?</button>
      </span>
      {open && (
        <div role="presentation" onClick={shut} className="one-fix-scrim" style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(10,16,36,.6)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div role="dialog" aria-modal="true" aria-label="Why this fix" onClick={(e) => e.stopPropagation()} className="one-fix-sheet" style={{ width: 'min(520px, 100%)', background: '#121A36', color: '#fff', borderRadius: '12px 12px 0 0', padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <strong style={{ fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontSize: 20 }}>Why {fix.title.toLowerCase()}?</strong>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14, lineHeight: 1.45 }}>
              {bullets.map((b) => <li key={b}>{b}</li>)}
            </ul>
            <button ref={close} type="button" onClick={shut} className="app-ink-pill" style={{ border: 'none', cursor: 'pointer', background: '#C6FF1A', color: '#0A1024' }}>Got it</button>
          </div>
        </div>
      )}
      <style>{`.one-fix-sheet{animation:one-fix-up .2s ease-out}.one-fix-scrim{animation:one-fix-fade .2s ease-out}@keyframes one-fix-up{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}@keyframes one-fix-fade{from{opacity:0}to{opacity:1}}@media (prefers-reduced-motion: reduce){.one-fix-sheet,.one-fix-scrim{animation:none}}`}</style>
    </div>
  );
}
