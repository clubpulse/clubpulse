import { refuseIfFilmConsentMissing } from '@/lib/academy-v1/server';
import { NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { compareClip } from '@/lib/action-change/compare';
import { actionChangeEnabled } from '@/lib/action-change/flag';
import { parsePoseClip } from '@/lib/action-change/payload';
import { loadBaseline } from '@/lib/action-change/store';
import { BASELINE_RULE } from '@/lib/action-change/store';
import { refuseIfLocked } from '@/lib/account/lock';

export const dynamic = 'force-dynamic';

/** Compares a new clip with the signed-in player's own baseline. Nothing is stored. */
export async function POST(req: Request) {
  if (!actionChangeEnabled()) return NextResponse.json({ error: 'Not available' }, { status: 404 });
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  { const noConsent = await refuseIfFilmConsentMissing(user.id); if (noConsent) return noConsent; }
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'That clip could not be read.' }, { status: 400 }); }
  const parsed = parsePoseClip(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  let loaded;
  try { loaded = await loadBaseline(supabase, user.id, parsed.value.clip.hand); } catch { return NextResponse.json({ error: 'Could not load your baseline.' }, { status: 500 }); }
  if (!loaded?.state.baseline) return NextResponse.json({ error: `You have no baseline yet. ${BASELINE_RULE}` }, { status: 409 });
  return NextResponse.json({ result: compareClip(parsed.value.clip, loaded.state.baseline) });
}
