// Asks the server whether this account still has to do onboarding: a new Google or Apple account has no date of
// birth yet, and must pick its roles and give one (and a parent or guardian email if under 18) before using the app.
// The server decides; the app never works it out. Email accounts are never asked, so they cost no request.

import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { api } from '../lib/api';

/** Signed up with Google or Apple and never with an email and password. */
export function isSocialSession(session: Session | null): boolean {
  const meta = (session?.user?.app_metadata ?? {}) as { providers?: unknown; provider?: unknown };
  const providers = Array.isArray(meta.providers) ? meta.providers : typeof meta.provider === 'string' ? [meta.provider] : [];
  return providers.some((p) => p === 'google' || p === 'apple') && !providers.includes('email');
}

export function useOnboarding(session: Session | null) {
  const social = isSocialSession(session);
  const userId = session?.user?.id ?? null;
  // null while we are still asking
  const [needed, setNeeded] = useState<boolean | null>(null);

  const refresh = useCallback(async () => {
    if (!userId || !social) { setNeeded(false); return; }
    try {
      const res = await api<{ needed: boolean }>('/api/account/onboarding');
      setNeeded(res.needed === true);
    } catch {
      // If it cannot be checked the app cannot reach the server for anything else either; ask again when the app returns
      setNeeded(false);
    }
  }, [userId, social]);

  useEffect(() => { setNeeded(social && userId ? null : false); refresh(); }, [refresh, social, userId]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => sub.remove();
  }, [refresh]);

  return { needed, refresh };
}
