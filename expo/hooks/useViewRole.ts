// Which of their roles this person is looking at (Player, Coach, Parent or Club Admin). Home shows that role's cards
// and every tab shows only what that role sees. It is chosen on the Profile screen and remembered on this phone.

import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UserRole } from '../lib/roles';
import { isPageRole, rolePagesFor, type PageRole } from '../lib/rolePages';

const KEY = 'shiftup.home.role';
let current: PageRole | null = null;
const listeners = new Set<(r: PageRole) => void>();

/** The roles a tab filters by, for the role being viewed. A club admin viewing as admin keeps any playing roles for the tabs. */
export function viewerRoles(role: PageRole | null, active: UserRole[]): UserRole[] {
  if (!role) return active;
  if (role === 'admin') return active.filter((r) => r !== 'club_admin');
  return [role];
}

export function useViewRole(active: UserRole[]) {
  const [chosen, setChosen] = useState<PageRole | null>(current);
  const pages = rolePagesFor(active);

  useEffect(() => {
    if (current === null) {
      AsyncStorage.getItem(KEY).then((v) => { if (isPageRole(v)) { current = v; setChosen(v); } }).catch(() => {});
    }
    listeners.add(setChosen);
    return () => { listeners.delete(setChosen); };
  }, []);

  const setRole = useCallback((r: PageRole) => {
    current = r;
    listeners.forEach((l) => l(r));
    AsyncStorage.setItem(KEY, r).catch(() => {});
  }, []);

  const role: PageRole | null = chosen && pages.includes(chosen) ? chosen : pages[0] ?? null;
  return { role, pages, setRole };
}
