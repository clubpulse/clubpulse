// Asks the server whether this account is locked (an under-18 waiting for a parent, or after consent is withdrawn).
// With the server's lock switched off the answer is always "not locked". The app never works this out itself.

import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { api } from '../lib/api';

export type LockInfo = {
  locked: boolean;
  reason: string | null;
  message: string | null;
  safeguarding?: { organisation: string; lead: string; deputy: string };
};

export function useLock(signedIn: boolean) {
  const [lock, setLock] = useState<LockInfo | null>(null);

  const refresh = useCallback(async () => {
    if (!signedIn) { setLock(null); return; }
    try {
      setLock(await api<LockInfo>('/api/account/lock'));
    } catch {
      // If it cannot be checked, do not lock anyone out by mistake
      setLock(null);
    }
  }, [signedIn]);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => sub.remove();
  }, [refresh]);

  return { lock: lock?.locked ? lock : null, refresh };
}
