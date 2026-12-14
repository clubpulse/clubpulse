// Server only. Small-group sessions: SHIFTUP Admin sets the fixed price and publishes; players and parents pay
// upfront; DBS-verified coaches express interest; Admin assigns one coach, or cancels and refunds everyone.

import { createAdminClient } from '@/lib/supabase/admin';
import { notify } from '@/lib/community/notify';
import { refundIdempotencyKey, refundPayment } from '@/lib/square/client';
import { coachHasValidDbs } from '@/lib/payments/checkout';
import { releaseLedger, undoPurchase } from '@/lib/payments/fulfil';

const admin = () => createAdminClient();
export type Result = { ok: true; message?: string } | { ok: false; error: string; status: number };

export type SessionInput = { title: string; description: string; venue: string; startsAt: string; pricePence: number; minPlayers: number; maxPlayers: number };

export function parseSessionInput(b: unknown): { ok: true; value: SessionInput } | { ok: false; error: string } {
  const o = (b ?? {}) as Record<string, unknown>;
  const title = String(o.title ?? '').trim().slice(0, 120);
  const startsAt = new Date(String(o.startsAt ?? ''));
  const pricePence = Math.round(Number(o.pricePence));
  const minPlayers = Math.round(Number(o.minPlayers ?? 4));
  const maxPlayers = Math.round(Number(o.maxPlayers ?? 6));
  if (!title) return { ok: false, error: 'Add a title.' };
  if (Number.isNaN(startsAt.getTime())) return { ok: false, error: 'Choose a date and time.' };
  if (!Number.isFinite(pricePence) || pricePence < 0 || pricePence > 100000) return { ok: false, error: 'Enter a price in pounds.' };
  if (!(minPlayers >= 1) || !(maxPlayers >= minPlayers) || maxPlayers > 30) return { ok: false, error: 'Check the player numbers.' };
  return { ok: true, value: { title, description: String(o.description ?? '').trim().slice(0, 1000), venue: String(o.venue ?? '').trim().slice(0, 160), startsAt: startsAt.toISOString(), pricePence, minPlayers, maxPlayers } };
}

export async function createSession(adminId: string, v: SessionInput) {
  const { data, error } = await admin().from('small_group_sessions').insert({ title: v.title, description: v.description, venue: v.venue || null, starts_at: v.startsAt, price_pence: v.pricePence, min_players: v.minPlayers, max_players: v.maxPlayers, created_by: adminId }).select('id').single();
  return error || !data ? null : data.id;
}

/** Publish and tell every player, parent and DBS-verified coach. */
export async function publishSession(sessionId: string): Promise<Result> {
  const db = admin();
  const { data: s } = await db.from('small_group_sessions').update({ status: 'published' }).eq('id', sessionId).eq('status', 'draft').select('id, title').maybeSingle();
  if (!s) return { ok: false, error: 'Only a draft can be published.', status: 409 };
  const { data: roles } = await db.from('user_roles').select('user_id, role').in('role', ['player', 'parent', 'coach']);
  const seen = new Set<string>();
  for (const r of roles ?? []) {
    if (seen.has(r.user_id)) continue;
    if (r.role === 'coach' && !(await coachHasValidDbs(r.user_id))) continue;
    seen.add(r.user_id);
    await notify(db, r.user_id, { kind: 'small_group', title: 'New small-group session', body: s.title, data: { sessionId } });
  }
  return { ok: true, message: `Published and sent to ${seen.size} people.` };
}

export async function expressInterest(coachId: string, sessionId: string): Promise<Result> {
  if (!(await coachHasValidDbs(coachId))) return { ok: false, error: 'You need a valid DBS check to coach small groups.', status: 403 };
  const db = admin();
  const { data: s } = await db.from('small_group_sessions').select('status').eq('id', sessionId).maybeSingle();
  if (!s || s.status !== 'published') return { ok: false, error: 'That session is not open.', status: 404 };
  await db.from('small_group_interest').upsert({ session_id: sessionId, coach_user_id: coachId }, { onConflict: 'session_id,coach_user_id', ignoreDuplicates: true });
  return { ok: true };
}

/** Pick one of the interested coaches. Their payout starts Pending and moves to Available when the session completes. */
export async function assignCoach(sessionId: string, coachId: string, payoutPence: number): Promise<Result> {
  const db = admin();
  const { data: interested } = await db.from('small_group_interest').select('id').eq('session_id', sessionId).eq('coach_user_id', coachId).maybeSingle();
  if (!interested) return { ok: false, error: 'That coach has not expressed interest.', status: 400 };
  if (!(await coachHasValidDbs(coachId))) return { ok: false, error: 'That coach does not have a valid DBS check.', status: 403 };
  if (!Number.isInteger(payoutPence) || payoutPence < 0) return { ok: false, error: 'Enter the coach payout in pounds.', status: 400 };
  const { data: s } = await db.from('small_group_sessions').update({ status: 'assigned', assigned_coach_id: coachId, coach_payout_pence: payoutPence }).eq('id', sessionId).eq('status', 'published').select('id, title').maybeSingle();
  if (!s) return { ok: false, error: 'Only a published session can be assigned.', status: 409 };
  await db.from('coach_payout_ledger').upsert({ coach_user_id: coachId, source_kind: 'small_group', source_id: sessionId, gross_pence: payoutPence, fee_pence: 0, amount_pence: payoutPence, state: 'pending' }, { onConflict: 'source_kind,source_id,coach_user_id', ignoreDuplicates: true });
  await notify(db, coachId, { kind: 'small_group', title: 'You have been assigned a session', body: s.title, data: { sessionId } });
  return { ok: true };
}

export async function completeSession(sessionId: string): Promise<Result> {
  const db = admin();
  const { data: s } = await db.from('small_group_sessions').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', sessionId).eq('status', 'assigned').select('assigned_coach_id').maybeSingle();
  if (!s?.assigned_coach_id) return { ok: false, error: 'Assign a coach first.', status: 409 };
  await releaseLedger('small_group', sessionId, s.assigned_coach_id);
  return { ok: true };
}

/** Cancel the session and refund every paid booking through Square. A failed refund can be retried: the session stays cancelled and each Square refund uses one stable key. */
export async function cancelAndRefund(sessionId: string): Promise<Result> {
  const db = admin();
  const { data: current } = await db.from('small_group_sessions').select('id, title, status').eq('id', sessionId).maybeSingle();
  if (!current || current.status === 'completed' || !['draft', 'published', 'assigned', 'cancelled'].includes(current.status)) {
    return { ok: false, error: 'This session cannot be cancelled.', status: 409 };
  }
  let title = current.title as string;
  if (current.status !== 'cancelled') {
    const { data: s } = await db.from('small_group_sessions').update({ status: 'cancelled' }).eq('id', sessionId).in('status', ['draft', 'published', 'assigned']).select('id, title').maybeSingle();
    if (!s) return { ok: false, error: 'This session cannot be cancelled.', status: 409 };
    title = s.title as string;
  }
  const { data: bookings } = await db.from('small_group_bookings').select('id, user_id, payment_id').eq('session_id', sessionId).eq('status', 'paid');
  let failed = 0;
  for (const b of bookings ?? []) {
    const { data: p } = b.payment_id ? await db.from('square_payments').select('id, square_payment_id, total_pence, status').eq('id', b.payment_id).maybeSingle() : { data: null };
    try {
      if (p?.square_payment_id && p.total_pence > 0 && p.status === 'paid') {
        await refundPayment(p.square_payment_id, p.total_pence, refundIdempotencyKey(p.id), 'Small-group session cancelled');
      }
      if (p?.status === 'paid') await undoPurchase(db, p.id);
      await db.from('small_group_bookings').update({ status: 'refunded' }).eq('id', b.id).eq('status', 'paid');
      await notify(db, b.user_id, { kind: 'small_group', title: 'Session cancelled and refunded', body: title, data: { sessionId } });
    } catch (err) {
      failed += 1;
      console.error('[small-group] refund failed:', err);
    }
  }
  await db.from('coach_payout_ledger').delete().eq('source_kind', 'small_group').eq('source_id', sessionId).eq('state', 'pending');
  return failed ? { ok: false, error: `${failed} refunds need a retry.`, status: 502 } : { ok: true, message: 'Cancelled and refunded.' };
}
