'use client';

// Home's Today / Progress / Schedule. All three views are already on the page, so switching is local state: no navigation,
// no reload. The address is kept in step (?seg=) so a view can be shared. Keyboard: Left, Right, Home and End move between
// the tabs, and the panel follows focus.

import { useState, type ReactNode } from 'react';
import { Tabs, TabPanel } from '@/components/app/kit/Tabs';
import '@/components/app/kit/kit.css';

export type HomeSeg = 'today' | 'progress' | 'schedule';
const ITEMS: ReadonlyArray<{ key: HomeSeg; label: string }> = [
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Tabs items={ITEMS} value={seg} onChange={choose} label="Home views" idPrefix="home" />
      {ITEMS.map(({ key }) => <TabPanel key={key} id={key} idPrefix="home" active={seg === key}>{panels[key]}</TabPanel>)}
    </div>
  );
}
