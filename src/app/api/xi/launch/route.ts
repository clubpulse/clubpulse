/**
 * GET /api/xi/launch
 *
 * Signed-in only (web cookie, or the app's Bearer token). Links the account to The XI the first time (creating the
 * XI account, saving profiles.xi_user_id, paying the one-off +5 xi_account_linked unless the person is Club
 * Admin-only), then asks The XI for a 60-second single-use sign-in link and redirects there.
 *
 *   ?format=json  returns { launch_url } instead of redirecting (the phone app opens it in its in-app browser)
 *   ?to=/path     optional same-site path on The XI to land on
 *
 * Under-18s and locked accounts are refused: The XI has prize contests for adults. If The XI cannot be reached the
 * person is sent to The XI's public page instead (JSON: 503).
 */

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor } from '@/lib/account/lock';
import { ensureXiLink } from '@/lib/xi/link';
import { xiCreateSsoLink, xiPublicUrl } from '@/lib/xi/client';

export const dynamic = 'force-dynamic';

const safePath = (p: string | null): string | undefined =>
  p && p.startsWith('/') && !p.startsWith('//') && !p.includes('\\') && p.length < 200 ? p : undefined;

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const wantsJson = url.searchParams.get('format') === 'json';
  const back = (reason: string, status: number) =>
    wantsJson
      ? NextResponse.json({ error: reason }, { status })
      : NextResponse.redirect(`${xiPublicUrl()}`, { status: 302, headers: { 'Cache-Control': 'no-store' } });

  const { user } = await getRequestAuth(req);
  if (!user) {
    return wantsJson
      ? NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      : NextResponse.redirect(new URL(`/auth/sign-in?redirectTo=${encodeURIComponent('/api/xi/launch')}`, req.url), 302);
  }

  // Under-18s and locked accounts stay out of The XI (prize contests are for adults)
  const lock = await accountLockFor(createAdminClient(), user.id).catch(() => null);
  if (!lock || lock.locked || lock.junior) {
    return wantsJson
      ? NextResponse.json({ error: 'The XI is for players aged 18 or over.' }, { status: 403 })
      : NextResponse.redirect(new URL('/community', req.url), 302);
  }

  const link = await ensureXiLink(user.id, user.email);
  if (!link) return back('The XI is not available right now.', 503);

  const sso = await xiCreateSsoLink(link.xiUserId, link.email, safePath(url.searchParams.get('to')));
  if (!sso) return back('The XI is not available right now.', 503);

  return wantsJson
    ? NextResponse.json({ launch_url: sso.launch_url }, { headers: { 'Cache-Control': 'no-store' } })
    : NextResponse.redirect(sso.launch_url, { status: 302, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
}
