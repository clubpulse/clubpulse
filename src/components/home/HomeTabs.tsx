'use client';

// Home's Today / Progress / Schedule, as in the design. All three views are already on the page, so switching is local
// state: no navigation, no reload, under a frame. The address is kept in step (?seg=) so a view can be shared.

import { useState, type ReactNode } from 'react';
import './player-app.css';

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
    <div className="pa">
      <div role="tablist" aria-label="Home views" className="pa-tabs">
        {LABELS.map(({ key, label }) => (
          <button key={key} type="button" role="tab" id={`home-tab-${key}`} aria-selected={seg === key} aria-controls={`home-panel-${key}`} onClick={() => choose(key)} className="pa-tab">
            {label}
          </button>
        ))}
      </div>
      {LABELS.map(({ key }) => (
        <div key={key} role="tabpanel" id={`home-panel-${key}`} aria-labelledby={`home-tab-${key}`} hidden={seg !== key} className="pa-panel">{panels[key]}</div>
      ))}
    </div>
  );
}
