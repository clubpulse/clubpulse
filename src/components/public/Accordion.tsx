'use client';

import { useId, useState, type ReactNode } from 'react';

export type AccordionItem = { id: string; question: string; answer: ReactNode };

/**
 * Keyboard-operable disclosure list. Each question is a real button with `aria-expanded` and `aria-controls`;
 * Enter and Space toggle it natively. Answers are in the DOM whether or not they are open, so they can be found by
 * search and read by assistive technology once expanded.
 */
export function Accordion({ items, defaultOpen = null }: { items: AccordionItem[]; defaultOpen?: string | null }) {
  const uid = useId();
  const [open, setOpen] = useState<string | null>(defaultOpen);
  return (
    <div className="pu-acc">
      {items.map((it) => {
        const on = open === it.id;
        return (
          <div key={it.id} className="pu-acc-item">
            <h3 className="pu-acc-h">
              <button type="button" id={`${uid}-b-${it.id}`} aria-expanded={on} aria-controls={`${uid}-p-${it.id}`} onClick={() => setOpen(on ? null : it.id)}>
                <span>{it.question}</span>
                <span className="pu-acc-mark" aria-hidden="true">{on ? '\u2212' : '+'}</span>
              </button>
            </h3>
            <div id={`${uid}-p-${it.id}`} role="region" aria-labelledby={`${uid}-b-${it.id}`} hidden={!on} className="pu-acc-panel">{it.answer}</div>
          </div>
        );
      })}
    </div>
  );
}
