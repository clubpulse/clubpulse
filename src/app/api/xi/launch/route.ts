/**
 * GET /api/xi/launch
 *
 * Signed-in only (web cookie, or the app's Bearer token). Links the account to The XI the first time (creating the
 * XI account, saving profiles.xi_user_id, paying the one-off +5 xi_account_linked unless the person is Club
 * Admin-only), then asks The XI for a 60-second single-use sign-in link and redirects there.
 *
 *   ?format=json     returns { launch_url } instead of redirecting (the phone app opens it in its in-app view)
 *   ?to=/path        optional same-site path on The XI to land on
 *   ?embed=shiftup   appends embed=shiftup so The XI knows it is shown inside SHIFTUP
 *
 * Under-18s and locked accounts are refused: The XI has prize contests for adults. If The XI cannot be reached the
 * person is sent to The XI's public page instead (JSON: 503).
 */

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { launchXiForUser, xiPublicUrl } from '@/lib/xi/launch';
import { XI_EMBED_VALUE } from '@/lib/xi/embed';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const wantsJson = url.searchParams.get('format') === 'json';
  const embed = url.searchParams.get('embed') === XI_EMBED_VALUE;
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

  const launched = await launchXiForUser(user, { to: url.searchParams.get('to'), embed });
  if (!launched.ok) {
    if (launched.status === 403) {
      return wantsJson
        ? NextResponse.json({ error: launched.error }, { status: 403 })
        : NextResponse.redirect(new URL('/community', req.url), 302);
    }
    return back(launched.error, launched.status);
  }

  return wantsJson
    ? NextResponse.json({ launch_url: launched.url }, { headers: { 'Cache-Control': 'no-store' } })
    : NextResponse.redirect(launched.url, { status: 302, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
}
