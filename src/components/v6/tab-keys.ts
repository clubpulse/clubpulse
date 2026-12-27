import type { KeyboardEvent } from 'react';

/**
 * Keyboard support for the marketing tablists, following the WAI-ARIA tabs pattern with automatic activation:
 * Left and Right move between tabs in a horizontal list, Up and Down in a vertical one (aria-orientation="vertical"),
 * Home and End jump to the first and last tab, and the focused tab is selected. Focus wraps at either end.
 * Mouse, touch and the existing click handlers are untouched: moving focus simply clicks the new tab.
 */
export function nextTabIndex(key: string, index: number, count: number, vertical: boolean): number | null {
  if (count < 1 || index < 0) return null;
  const prev = vertical ? 'ArrowUp' : 'ArrowLeft';
  const next = vertical ? 'ArrowDown' : 'ArrowRight';
  if (key === next) return (index + 1) % count;
  if (key === prev) return (index - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}

export function tabKeys(e: KeyboardEvent<HTMLElement>) {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const list = e.currentTarget;
  const tabs = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]'));
  const i = tabs.findIndex((t) => t === document.activeElement);
  const n = nextTabIndex(e.key, i, tabs.length, list.getAttribute('aria-orientation') === 'vertical');
  if (n === null) return;
  e.preventDefault();
  tabs[n].focus();
  tabs[n].click();
}

/** Roving tabindex: only the selected tab is in the Tab sequence; arrow keys move between tabs. */
export const rov = (selected: unknown): 0 | -1 => (String(selected) === 'true' ? 0 : -1);
