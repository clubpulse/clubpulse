import { refuseIfFilmConsentMissing } from '@/lib/academy-v1/server';
import { NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { actionChangeEnabled } from '@/lib/action-change/flag';
import { summariseClip } from '@/lib/action-change/metrics';
import { parsePoseClip } from '@/lib/action-change/payload';
import { addBaselineClip, loadBaseline, removeBaselineClip, setSharing } from '@/lib/action-change/store';
import type { Hand } from '@/lib/action-change/types';
import { refuseIfLocked } from '@/lib/account/lock';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const hands = (value: string | null): Hand | null => (value === 'right' || value === 'left' ? value : null);
const off = () => NextResponse.json({ error: 'Not available' }, { status: 404 });

/**
 * The signed-in player's baseline for one arm. With ?playerId=, a club coach may read a player who has chosen to
 * share. The database decides: this route adds no permission of its own.
 */
export async function GET(req: Request) {
  if (!actionChangeEnabled()) return off();
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const url = new URL(req.url);
  const hand = hands(url.searchParams.get('hand'));
  if (!hand) return NextResponse.json({ error: 'Choose which arm you bowl with.' }, { status: 400 });
  const playerId = url.searchParams.get('playerId') ?? user.id;
  if (!UUID.test(playerId)) return NextResponse.json({ error: 'That player could not be found.' }, { status: 400 });
  try {
    const loaded = await loadBaseline(supabase, playerId, hand);
    return NextResponse.json({ baseline: loaded?.state ?? null });
  } catch {
    return NextResponse.json({ error: 'Could not load the baseline.' }, { status: 500 });
  }
}

/** Adds a clip to the player's baseline. The numbers are worked out here from the pose frames; the frames are not kept. */
export async function POST(req: Request) {
  if (!actionChangeEnabled()) return off();
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  { const noConsent = await refuseIfFilmConsentMissing(user.id); if (noConsent) return noConsent; }
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'That clip could not be read.' }, { status: 400 }); }
  const parsed = parsePoseClip(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const summary = summariseClip(parsed.value.clip);
  if (!summary.ok) return NextResponse.json({ error: summary.reason }, { status: 422 });
  const saved = await addBaselineClip(supabase, user.id, summary.summary, parsed.value.poseFramesId);
  if (!saved.ok) return NextResponse.json({ error: saved.error }, { status: saved.status });
  return NextResponse.json({ baseline: saved.state });
}

export async function DELETE(req: Request) {
  if (!actionChangeEnabled()) return off();
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const url = new URL(req.url);
  const hand = hands(url.searchParams.get('hand'));
  const clipId = url.searchParams.get('clipId') ?? '';
  if (!hand || !UUID.test(clipId)) return NextResponse.json({ error: 'That clip could not be found.' }, { status: 400 });
  const result = await removeBaselineClip(supabase, user.id, hand, clipId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ baseline: result.state });
}

/** Share the baseline with the club's coaches, or stop sharing. */
export async function PATCH(req: Request) {
  if (!actionChangeEnabled()) return off();
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  let body: { hand?: unknown; sharedWithCoach?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'That could not be read.' }, { status: 400 }); }
  const hand = hands(typeof body.hand === 'string' ? body.hand : null);
  if (!hand || typeof body.sharedWithCoach !== 'boolean') return NextResponse.json({ error: 'That could not be read.' }, { status: 400 });
  const result = await setSharing(supabase, user.id, hand, body.sharedWithCoach);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ baseline: result.state });
}
