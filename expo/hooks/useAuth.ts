import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { unregisterStepsBackgroundSync } from '../lib/backgroundSync';
import { withCaptchaToken } from '../lib/captcha';
import { supabase } from '../lib/supabase';

type AuthResult = { error: string | null };

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string, captchaToken?: string | null) => Promise<AuthResult>;
  signUp: (email: string, password: string, fullName: string, dateOfBirth: string, phone: string, guardianEmail?: string, captchaToken?: string | null) => Promise<AuthResult & { needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => subscription.subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (email: string, password: string, captchaToken?: string | null) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
      options: withCaptchaToken({}, captchaToken),
    });
    return { error: error?.message ?? null };
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string, dateOfBirth: string, phone: string, guardianEmail?: string, captchaToken?: string | null) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      // The profile and role rows are created server-side on first API load (GET /api/profile), which also saves the
      // date of birth and emails the guardian. Same metadata keys as the web sign-up form.
      options: withCaptchaToken({
        data: {
          full_name: fullName.trim(),
          phone: phone.trim(),
          roles: ['player'],
          date_of_birth: dateOfBirth,
          ...(guardianEmail ? { guardian_email: guardianEmail.trim().toLowerCase() } : {}),
        },
      }, captchaToken),
    });
    return { error: error?.message ?? null, needsConfirmation: !error && !data.session };
  }, []);

  const signOut = useCallback(async () => {
    await unregisterStepsBackgroundSync();
    await supabase.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({ session, user: session?.user ?? null, loading, signIn, signUp, signOut }),
    [session, loading, signIn, signUp, signOut]
  );

  return createElement(AuthContext.Provider, { value }, children);
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
