'use client';

// Home's Today / Progress / Schedule, as in the design. All three views are already on the page, so switching is local
// state: no navigation, no reload, under a frame. The address is kept in step (?seg=) so a view can be shared.

import { useState, type ReactNode } from 'react';

export type HomeSeg = 'today' | 'progress' | 'schedule';
const LABELS: Array<{ key: HomeSeg; label: string }> = [
  { key: 'today', label: 'Today' }, { key: 'progress', label: 'Progress' }, { key: 'schedule', label: 'Schedule' },
];

export function HomeTabs({ initial, today, progress, schedule }: { initial: HomeSeg; today: ReactNode; progress: ReactNode; schedule: ReactNode }) {
  const [seg, setSeg] = useState<HomeSeg>(initial);
  const choose = (next: HomeSeg) => {
    setSeg(next);
    try {
      const url = new URL(window.location.href);
      if (next === 'today') url.searchParams.delete('seg'); else url.searchParams.set('seg', next);
      window.history.replaceState(null, '', url);
    } catch { /* the view still changes */ }
  };
  const panels: Record<HomeSeg, ReactNode> = { today, progress, schedule };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div role="tablist" aria-label="Home views" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', padding: 4, borderRadius: 14, background: '#121A36', maxWidth: 520 }}>
        {LABELS.map(({ key, label }) => {
          const on = seg === key;
          return (
            <button key={key} type="button" role="tab" id={`home-tab-${key}`} aria-selected={on} aria-controls={`home-panel-${key}`} onClick={() => choose(key)}
              style={{ minHeight: 44, borderRadius: 10, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', background: on ? '#C6FF1A' : 'transparent', color: on ? '#0A1024' : 'rgba(255,255,255,0.8)' }}>
              {label}
            </button>
          );
        })}
      </div>
      {LABELS.map(({ key }) => (
        <div key={key} role="tabpanel" id={`home-panel-${key}`} aria-labelledby={`home-tab-${key}`} hidden={seg !== key}>{panels[key]}</div>
      ))}
    </div>
  );
}
