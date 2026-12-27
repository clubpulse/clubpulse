'use client';

import { useEffect, useId, useRef } from 'react';
import { Gauge, PersonStanding, Smartphone, Video, X, type LucideIcon } from 'lucide-react';
import { GUIDE_ROWS, GUIDE_VIEWS, guideKey, type GuideCardId } from '@/lib/analysis/film-guide';

type Props = {
  open: boolean;
  /** The part a result pointed at, shown with a Lime outline. Null for the plain sheet. */
  focus?: GuideCardId | null;
  onClose: () => void;
};

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
const ICONS: Record<(typeof GUIDE_ROWS)[number]['icon'], LucideIcon> = { person: PersonStanding, phone: Smartphone, gauge: Gauge, video: Video };
const HEADING = { fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800 } as const;

/** How to film, on one sheet: two real photos, four short rows, one button. */
export function FilmGuide({ open, focus = null, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    previouslyFocused.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = dialogRef.current;
    const items = () => [...(root?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    // The Start filming button is the first thing a keyboard reaches
    root?.querySelector<HTMLElement>('[data-primary]')?.focus();
    const onKey = (event: KeyboardEvent) => {
      const list = items();
      const atFirst = document.activeElement === list[0];
      const atLast = document.activeElement === list[list.length - 1];
      const action = guideKey(event.key, event.shiftKey, atFirst, atLast);
      if (action === 'close') {
        event.preventDefault();
        onClose();
      } else if (action === 'focus-first') {
        event.preventDefault();
        list[0]?.focus();
      } else if (action === 'focus-last') {
        event.preventDefault();
        list[list.length - 1]?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previouslyFocused.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const outline = (on: boolean) => (on ? 'border-[#C6FF1A]' : 'border-white/10');

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 px-3 py-3 sm:items-center" onClick={onClose} role="presentation">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#0A1024] p-5 shadow-2xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-2xl text-[#F0E2BE]" style={HEADING}>How to film</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex items-center justify-center rounded-full text-neutral-400 hover:text-white" style={{ minWidth: 44, minHeight: 44 }}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {GUIDE_VIEWS.map((view) => (
            <figure key={view.id} className={`overflow-hidden rounded-2xl border bg-[#121A36] ${outline(focus === 'angle')}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={view.src} alt={view.alt} className="h-36 w-full object-cover sm:h-40" loading="lazy" />
              <figcaption className="px-4 py-3">
                <span className="block text-base font-semibold text-[#F0E2BE]">{view.title}</span>
                <span className="mt-0.5 block text-sm leading-snug text-neutral-300">{view.line}</span>
              </figcaption>
            </figure>
          ))}
        </div>

        <ul className="mt-4 space-y-2">
          {GUIDE_ROWS.map((row) => {
            const Icon = ICONS[row.icon];
            return (
              <li key={row.id} className={`flex items-start gap-3 rounded-2xl border bg-[#121A36] px-4 py-3 ${outline(focus === row.id)}`}>
                <span className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#0A1024] text-[#C6FF1A]">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-base font-semibold text-white">{row.title}</span>
                  <span className="mt-0.5 block text-sm leading-snug text-neutral-300">{row.line}</span>
                </span>
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          data-primary
          onClick={onClose}
          className="mt-5 w-full rounded-full px-5 py-3 text-base font-extrabold text-[#0A1024]"
          style={{ background: '#C6FF1A', minHeight: 48 }}
        >
          Start filming
        </button>
      </div>
    </div>
  );
}
