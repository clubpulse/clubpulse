'use client';

import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { rov, tabKeys } from '@/components/v6/tab-keys';

export type TabItem = { id: string; label: string; panel: ReactNode };

/**
 * Accessible tabs for the pillar demonstrations: each tab controls its panel (`aria-controls`, `aria-labelledby`),
 * arrow keys, Home and End move between tabs, and only the selected tab is in the Tab order.
 * Panels are real content, so screen-reader users get the same information as everyone else.
 */
export function Tabs({ label, tabs, orientation = 'horizontal', initial = 0 }: { label: string; tabs: TabItem[]; orientation?: 'horizontal' | 'vertical'; initial?: number }) {
  const uid = useId();
  const [active, setActive] = useState(initial);
  return (
    <div className="pl-tabs">
      <div role="tablist" aria-label={label} aria-orientation={orientation} className="pl-tablist" onKeyDown={(e: KeyboardEvent<HTMLElement>) => tabKeys(e)}>
        {tabs.map((t, i) => (
          <button key={t.id} type="button" role="tab" id={`${uid}-tab-${t.id}`} aria-controls={`${uid}-panel-${t.id}`} aria-selected={i === active} tabIndex={rov(i === active)} className="pl-tab" onClick={() => setActive(i)}>
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.id} role="tabpanel" id={`${uid}-panel-${t.id}`} aria-labelledby={`${uid}-tab-${t.id}`} hidden={i !== active} tabIndex={0} className="pl-tabpanel">
          {t.panel}
        </div>
      ))}
    </div>
  );
}
