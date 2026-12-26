/**
 * POST /api/xi/webhook
 *
 * Contest events from The XI. Signed: `X-XI-Signature: sha256=<hex HMAC-SHA256 of the raw body>` using XI_WEBHOOK_SECRET.
 *
 * Body: { event_id, event_type, xi_user_id, contest_id, match_id?, rank?, percentile?, is_prize_contest }
 * event_type: contest_entered | contest_top_25 | contest_top_3 | contest_winner
 *
 * Pays Scores once per event_id (+2 / +4 / +8 / +12, no weekly cap). Skips, with 200 so The XI does not retry:
 * unknown XI user, Club Admin-only accounts, locked under-18 accounts, and (for prize contests) anyone not 18 or over.
 * 401 for a bad signature, 500 when the secret is not configured (fails closed).
 */

import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { awardXi, XI_EVENT_SOURCES, type XiEventType } from '@/lib/xi/scores';

export const dynamic = 'force-dynamic';

export function signatureMatches(raw: string, header: string | null, secret: string): boolean {
  const m = /^sha256=([0-9a-f]{64})$/i.exec((header ?? '').trim());
  if (!m) return false;
  const expected = createHmac('sha256', secret).update(raw).digest();
  const given = Buffer.from(m[1], 'hex');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function POST(req: NextRequest) {
  const secret = process.env.XI_WEBHOOK_SECRET;
  if (!secret) {
    console.error('[xi/webhook] XI_WEBHOOK_SECRET is not set');
    return NextResponse.json({ error: 'Service misconfigured' }, { status: 500 });
  }

  const raw = await req.text();
  if (!signatureMatches(raw, req.headers.get('x-xi-signature'), secret)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  let event: Record<string, unknown>;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const eventId = typeof event.event_id === 'string' ? event.event_id.trim() : '';
  const type = event.event_type as string;
  const xiUserId = typeof event.xi_user_id === 'string' ? event.xi_user_id.trim() : '';
  if (!eventId || eventId.length > 200 || !xiUserId || !Object.prototype.hasOwnProperty.call(XI_EVENT_SOURCES, type)) {
    return NextResponse.json({ error: 'event_id, xi_user_id and a known event_type are required' }, { status: 400 });
  }
  const source = XI_EVENT_SOURCES[type as XiEventType];

  const admin = createAdminClient();
  const { data: profile, error } = await admin.from('profiles').select('id').eq('xi_user_id', xiUserId).maybeSingle();
  if (error) {
    console.error('[xi/webhook] profile lookup failed', error.message);
    return NextResponse.json({ error: 'Lookup failed' }, { status: 500 });
  }
  if (!profile) return NextResponse.json({ ok: true, skipped: 'unknown_user' });

  const award = await awardXi((profile as { id: string }).id, source, eventId, { adultOnly: event.is_prize_contest === true });

  if (award.ok) return NextResponse.json({ ok: true, amount: award.amount });
  if (award.skipped) return NextResponse.json({ ok: true, skipped: award.skipped });
  if (award.error === 'already_awarded') return NextResponse.json({ ok: true, duplicate: true });
  return NextResponse.json({ error: 'Could not credit Scores' }, { status: 500 });
}
