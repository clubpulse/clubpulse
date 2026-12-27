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

  return (
    <div className="app-card app-lime one-fix-card" style={{ padding: '12px 14px', borderRadius: 20, gap: 8 }}>
      <div className="one-fix-body" style={{ display: 'flex', gap: 12, alignItems: 'stretch' }}>
        <div className="one-fix-copy" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="app-eyebrow">YOUR ONE FIX FOR NETS</span>
          <span className="app-big" style={{ fontSize: 20, textWrap: 'balance' }}>{fix.title}</span>
          <span style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.35 }}>Say to yourself: “{fix.cue}”</span>
          <span style={{ fontSize: 13, lineHeight: 1.4, textWrap: 'pretty' }}>{fix.drill}</span>
          {chips.length > 0 && (
            <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {chips.slice(0, 2).map((c) => <span key={c} style={{ padding: '2px 10px', borderRadius: 999, background: 'rgba(10,16,36,.12)', fontSize: 12, fontWeight: 700 }}>{c}</span>)}
            </span>
          )}
        </div>
        <LastSessionThumb src={thumb} />
      </div>
      <span className="one-fix-ctas" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <Link href="/academy/plan" className="app-ink-pill" style={{ marginTop: 0 }}>Practise this in nets</Link>
        <button ref={opener} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" style={{ minHeight: 44, padding: '0 8px', background: 'none', border: 'none', color: '#0A1024', fontWeight: 700, textDecoration: 'underline', cursor: 'pointer' }}>Why?</button>
      </span>
      {open && (
        <div role="presentation" onClick={shut} className="one-fix-scrim" style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(10,16,36,.6)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div role="dialog" aria-modal="true" aria-label="Why this fix" onClick={(e) => e.stopPropagation()} className="one-fix-sheet" style={{ width: 'min(520px, 100%)', background: '#121A36', color: '#fff', borderRadius: '20px 20px 0 0', padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <strong style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontSize: 20 }}>Why {fix.title.toLowerCase()}?</strong>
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
