'use client';

// Accessible tabs: roving tabindex, Left and Right arrows, Home and End, with the tab following focus.
// The panels are supplied by the caller and stay in the page so switching is instant.

import { useRef, type KeyboardEvent, type ReactNode } from 'react';

export type TabItem<K extends string> = { key: K; label: string };

export function Tabs<K extends string>({ items, value, onChange, label, idPrefix }: { items: ReadonlyArray<TabItem<K>>; value: K; onChange: (next: K) => void; label: string; idPrefix: string }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const move = (to: number) => {
    const item = items[(to + items.length) % items.length];
    onChange(item.key);
    refs.current[item.key]?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); move(i + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); move(i - 1); }
    else if (e.key === 'Home') { e.preventDefault(); move(0); }
    else if (e.key === 'End') { e.preventDefault(); move(items.length - 1); }
  };
  return (
    <div role="tablist" aria-label={label} className="k-tabs">
      {items.map((t, i) => (
        <button
          key={t.key} ref={(el) => { refs.current[t.key] = el; }} type="button" role="tab" className="k-tab"
          id={`${idPrefix}-tab-${t.key}`} aria-controls={`${idPrefix}-panel-${t.key}`}
          aria-selected={value === t.key} tabIndex={value === t.key ? 0 : -1}
          onClick={() => onChange(t.key)} onKeyDown={(e) => onKey(e, i)}
        >{t.label}</button>
      ))}
    </div>
  );
}

export function TabPanel<K extends string>({ id, active, idPrefix, children }: { id: K; active: boolean; idPrefix: string; children: ReactNode }) {
  return <div role="tabpanel" id={`${idPrefix}-panel-${id}`} aria-labelledby={`${idPrefix}-tab-${id}`} hidden={!active}>{children}</div>;
}
