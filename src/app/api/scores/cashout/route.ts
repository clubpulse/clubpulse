/**
 * POST /api/scores/cashout
 *
 * Club admin requests conversion of their accumulated Scores to GBP.
 * Phase 1: queues the request for manual processing (3 business days).
 * Phase 2: will trigger BaaS (Modulr/Railsbank) payout automatically.
 *
 * Body: { club_id, scores_amount }
 * Response: { ok, scores_queued, gbp_pence (net), gross_pence, margin_pence, note }
 *
 * GET /api/scores/cashout?club_id=<uuid>
 * Returns the club's current merchant wallet balance.
 */

import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient }         from '@/lib/supabase/admin';
import { getRequestAuth }            from '@/lib/supabase/request-auth';
import { isClubAdmin }               from '@/lib/auth/admin';
import { cashoutPence, cashoutQuote, MIN_CASHOUT_SCORES } from '@/lib/types/scores';
import { z } from 'zod';
import { parseBody } from '@/lib/utils/http';
import { refuseIfLocked } from '@/lib/account/lock';

async function assertClubAdmin(_adminClient: ReturnType<typeof createAdminClient>, userId: string, clubId: string) {
  return isClubAdmin(userId, clubId);
}

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const club_id = req.nextUrl.searchParams.get('club_id');
  if (!club_id) return NextResponse.json({ error: 'Missing club_id' }, { status: 400 });

  const admin = createAdminClient();
  if (!(await assertClubAdmin(admin, user.id, club_id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { data: wallet } = await admin
    .from('merchant_wallets')
    .select('scores_balance, lifetime_received, pending_cashout')
    .eq('club_id', club_id)
    .maybeSingle();

  return NextResponse.json({
    scores_balance:    wallet?.scores_balance    ?? 0,
    lifetime_received: wallet?.lifetime_received ?? 0,
    pending_cashout:   wallet?.pending_cashout   ?? 0,
    // GBP equivalent at the cashout rate (face value less the SHIFTUP margin)
    available_gbp_pence: cashoutPence(wallet?.scores_balance ?? 0),
  });
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const parsed = await parseBody(
    req,
    z.object({ club_id: z.guid(), scores_amount: z.coerce.number().int().min(MIN_CASHOUT_SCORES).max(10_000_000) }),
    'Missing club_id or scores_amount (minimum ' + MIN_CASHOUT_SCORES + ' Scores)',
  );
  if ('response' in parsed) return parsed.response;
  const { club_id, scores_amount } = parsed.data;

  const admin = createAdminClient();
  if (!(await assertClubAdmin(admin, user.id, club_id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { data, error } = await admin.rpc('request_scores_cashout', {
    p_club_id:       club_id,
    p_scores_amount: scores_amount,
  });

  if (error) {
    console.error('[scores/cashout] rpc error:', error);
    return NextResponse.json({ error: 'Cashout request failed' }, { status: 500 });
  }

  if (!data?.ok) {
    return NextResponse.json(data, { status: 422 });
  }

  // Disclose gross, margin and net. The database figure is authoritative for net; if the database function predates the
  // standard-rate migration it may not return the breakdown, so fall back to the shared helper and flag any mismatch.
  const quote = cashoutQuote(scores_amount);
  if (typeof data.gbp_pence === 'number' && data.gbp_pence !== quote.netPence) {
    console.warn('[scores/cashout] database net differs from the standard quote', { db: data.gbp_pence, quote: quote.netPence });
  }
  const net: number = data.gbp_pence ?? quote.netPence;
  const gross: number = data.gross_pence ?? quote.grossPence;
  return NextResponse.json({ ...data, gbp_pence: net, gross_pence: gross, margin_pence: data.margin_pence ?? gross - net });
}
