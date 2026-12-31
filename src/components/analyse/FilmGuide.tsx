'use client';

import { useEffect, useId, useRef } from 'react';
import { Gauge, Scan, Smartphone, Video, X, type LucideIcon } from 'lucide-react';
import { GUIDE_ROWS, GUIDE_VIEWS, guideKey, type GuideCardId } from '@/lib/analysis/film-guide';

type Props = {
  open: boolean;
  /** The part a result pointed at, shown with a Lime outline. Null for the plain sheet. */
  focus?: GuideCardId | null;
  onClose: () => void;
};

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
const ICONS: Record<(typeof GUIDE_ROWS)[number]['icon'], LucideIcon> = { person: Scan, phone: Smartphone, gauge: Gauge, video: Video };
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

  const outline = (on: boolean) => (on ? '2px solid #C6FF1A' : '1px solid rgba(245,244,239,0.16)');

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 px-3 py-3 sm:items-center" onClick={onClose} role="presentation">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="v8-studio max-h-[92vh] w-full max-w-2xl overflow-y-auto p-5 sm:p-6"
        style={{ background: '#ffffff', color: '#101211', borderTop: '3px solid #10251E' }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-2xl" style={{ ...HEADING, color: '#0A1024' }}>How to film</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex items-center justify-center" style={{ minWidth: 44, minHeight: 44, color: '#0A1024', background: 'transparent', border: 0 }}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {GUIDE_VIEWS.map((view) => (
            <figure key={view.id} className="overflow-hidden" style={{ background: '#F5F4EF', border: outline(focus === 'angle') }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={view.src} alt={view.alt} className="h-36 w-full object-cover sm:h-40" loading="lazy" />
              <figcaption className="px-4 py-3">
                <span className="block text-base font-semibold" style={{ color: '#0A1024' }}>{view.title}</span>
                <span className="mt-0.5 block text-sm leading-snug" style={{ color: '#3d4440' }}>{view.line}</span>
              </figcaption>
            </figure>
          ))}
        </div>

        <ul className="mt-4" style={{ listStyle: 'none', margin: '16px 0 0', padding: 0 }}>
          {GUIDE_ROWS.map((row) => {
            const Icon = ICONS[row.icon];
            return (
              <li key={row.id} className="flex items-start gap-3 px-1 py-3" style={{ borderBottom: '1px solid rgba(16,18,17,0.12)', outline: focus === row.id ? '2px solid #10251E' : undefined }}>
                <span className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center" style={{ color: '#10251E' }}>
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-base font-semibold" style={{ color: '#0A1024' }}>{row.title}</span>
                  <span className="mt-0.5 block text-sm leading-snug" style={{ color: '#3d4440' }}>{row.line}</span>
                </span>
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          data-primary
          onClick={onClose}
          className="mt-5 w-full px-5 py-3 text-base font-extrabold"
          style={{ background: '#C6FF1A', color: '#0A1024', minHeight: 48, border: 0, borderRadius: 4 }}
        >
          Start filming
        </button>
      </div>
    </div>
  );
}
