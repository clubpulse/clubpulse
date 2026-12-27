// Shared SHIFTUP -> The XI sign-in handoff. Used by /api/xi/launch and /community/fantasy.
// Never throws: The XI being down must never break a SHIFTUP page.

import { accountLockFor } from '@/lib/account/lock';
import { createAdminClient } from '@/lib/supabase/admin';
import { xiCreateSsoLink, xiPublicUrl } from '@/lib/xi/client';
import { withXiEmbed } from '@/lib/xi/embed';
import { ensureXiLink } from '@/lib/xi/link';

export type XiLaunchUser = { id: string; email?: string | null };

export type XiLaunchResult =
  | { ok: true; url: string }
  | { ok: false; status: 403 | 503; error: string };

const safePath = (p: string | null | undefined): string | undefined =>
  p && p.startsWith('/') && !p.startsWith('//') && !p.includes('\\') && p.length < 200 ? p : undefined;

/** Links the account if needed, then returns a 60-second single-use The XI sign-in URL. */
export async function launchXiForUser(
  user: XiLaunchUser,
  opts: { to?: string | null; embed?: boolean } = {},
): Promise<XiLaunchResult> {
  const lock = await accountLockFor(createAdminClient(), user.id).catch(() => null);
  if (!lock || lock.locked || lock.junior) {
    return { ok: false, status: 403, error: 'The XI is for players aged 18 or over.' };
  }

  const link = await ensureXiLink(user.id, user.email);
  if (!link) return { ok: false, status: 503, error: 'The XI is not available right now.' };

  const sso = await xiCreateSsoLink(link.xiUserId, link.email, safePath(opts.to));
  if (!sso) return { ok: false, status: 503, error: 'The XI is not available right now.' };

  const url = opts.embed ? withXiEmbed(sso.launch_url) : sso.launch_url;
  if (!url) return { ok: false, status: 503, error: 'The XI is not available right now.' };
  return { ok: true, url };
}

export { safePath as safeXiRedirectPath, xiPublicUrl };
