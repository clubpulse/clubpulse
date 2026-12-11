import 'server-only';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/server';

// The private 3D research screen opens only on a staging preview that talks to the STAGING Supabase project, for two named
// people. Everywhere else (production, other previews, every other user, signed-out visitors) it does not exist: a 404.

export const STAGING_SUPABASE_REF = 'setoryyizfqdfdpswpwl';

type Env = Record<string, string | undefined>;

const list = (v: string | undefined, lower = false): string[] =>
  (v ?? '').split(',').map((s) => (lower ? s.trim().toLowerCase() : s.trim())).filter(Boolean);

/** Same rule as isPreviewBuild() in club-dashboard/flag.ts, with the environment passed in so it can be tested. */
function isNotProduction(env: Env): boolean {
  if (env.VERCEL_ENV) return env.VERCEL_ENV !== 'production';
  return env.NODE_ENV !== 'production';
}

function pointsAtStaging(env: Env): boolean {
  try {
    return new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? '').hostname.startsWith(`${STAGING_SUPABASE_REF}.`);
  } catch {
    return false;
  }
}

export function researchLabAllowed(env: Env, user: { id: string; email?: string | null } | null): boolean {
  if (env.VERCEL_ENV === 'production') return false;
  if (!isNotProduction(env)) return false;
  if (env.RESEARCH_LAB_ENABLED !== 'true') return false;
  if (!pointsAtStaging(env)) return false;
  if (!user) return false;
  const byId = list(env.RESEARCH_LAB_ALLOWED_USER_IDS).includes(user.id);
  const email = (user.email ?? '').trim().toLowerCase();
  const byEmail = !!email && list(env.RESEARCH_LAB_ALLOWED_EMAILS, true).includes(email);
  return byId || byEmail;
}

/** For pages: signed-out visitors get the same 404 as everyone else, so the page's existence is not revealed. */
export async function requireResearchLab(): Promise<void> {
  const user = await getCurrentUser();
  if (!researchLabAllowed(process.env, user)) notFound();
}
