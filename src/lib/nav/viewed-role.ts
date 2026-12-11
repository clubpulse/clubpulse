'use client';

// The role Home is showing, shared by the greeting switcher and the phone tab bar on the web.
// Set before navigation so the bar changes in the same moment, and remembered in the role cookie.

import { useSyncExternalStore } from 'react';
import { ROLE_COOKIE, type PageRole } from '@/lib/nav/role-pages';

let current: PageRole | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function setViewedRole(role: PageRole) {
  if (current === role) return;
  current = role;
  document.cookie = `${ROLE_COOKIE}=${role}; path=/; max-age=31536000; samesite=lax`;
  emit();
}

/** The role chosen in this visit, or the one the server already rendered. */
export function useViewedRole(server: PageRole | null): PageRole | null {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => { listeners.delete(onChange); };
    },
    () => current ?? server,
    () => server,
  );
}
