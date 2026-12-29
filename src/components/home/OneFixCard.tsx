'use client';

// "Technical focus" on Home. Label, title, one plain sentence, the cue, the drill, one button. A "Why?" link opens a short
// sheet. Everything shown is already validated plain text (see lib/coach/one-fix), so no paragraph or markdown can appear.

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { OneFix } from '@/lib/coach/one-fix';
import { LastSessionThumb, type FootageState } from '@/components/home/LastSessionThumb';

export function OneFixCard({ fix, bullets, chips, thumb, footage = 'unavailable', poster }: { fix: OneFix; bullets: string[]; chips: string[]; thumb: string | null; footage?: FootageState; poster?: string | null }) {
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
    <div className="v8-focus one-fix-card" data-footage={thumb ? 'video' : 'none'}>
      {thumb && <div className="v8-focus-media"><LastSessionThumb src={thumb} state={footage} poster={poster} /></div>}
      <div className="v8-focus-body">
        <h2 className="v8-eyebrow" data-tone="lime">Technical focus</h2>
        <p className="v8-focus-title">{fix.title}</p>
        {mark && (
          <p className="v8-mark">
            <span className="v8-num v8-mark-n">{mark}</span>
            <span className="v8-mark-l">Mark</span>
            {delta && <span className="v8-num v8-delta" data-delta={delta.startsWith('Up') ? 'up' : 'down'}>{delta}</span>}
          </p>
        )}
        <p className="v8-cue">Say to yourself: &ldquo;{fix.cue}&rdquo;</p>
        <p className="v8-drill">{fix.drill}</p>
        {!thumb && (
          <p className="v8-footage-note" data-state={footage}>
            {footage === 'pending' ? 'Analysis in progress. Footage will appear here when it is ready.' : footage === 'none' ? 'No footage yet.' : 'Footage unavailable for this analysis.'}
          </p>
        )}
        <span className="v8-focus-ctas">
          <Link href="/academy/plan" className="v8-btn" data-variant="primary">Practise this in nets</Link>
          <button ref={opener} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="v8-link" style={{ background: 'none', border: 0, cursor: 'pointer', font: 'inherit', fontWeight: 600, color: '#fff', minHeight: 44 }}>Why?</button>
        </span>
      </div>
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
