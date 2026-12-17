// POST /api/analysis/sessions   Body: { mode?: 'batting' | 'bowling', hand?: 'left' | 'right', title?: string } → { session }
// GET  /api/analysis/sessions   → { sessions }  (the signed-in player's own, newest first)
// Until the sessions migration is applied both answer 503 { unavailable: true } and the app carries on without sessions.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { refuseIfLocked } from '@/lib/account/lock';
import { SESSION_COLUMNS, missingSchema } from '@/lib/analysis/session-server';
import { readJson, unauthorized } from '@/lib/utils/http';

const unavailable = () => NextResponse.json({ error: 'Sessions are not switched on yet.', unavailable: true }, { status: 503 });

export async function POST(req: NextRequest) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const body = ((await readJson(req)) ?? {}) as { mode?: unknown; hand?: unknown; title?: unknown };
  const mode = body.mode === 'bowling' || body.mode === 'batting' ? body.mode : null;
  const hand = body.hand === 'left' || body.hand === 'right' ? body.hand : null;
  const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 80) : null;

  const { data, error } = await supabase.from('technique_sessions').insert({ user_id: user.id, mode, hand, title }).select(SESSION_COLUMNS).single();
  if (error) {
    if (missingSchema(error)) return unavailable();
    console.error('[sessions] start', error.message);
    return NextResponse.json({ error: 'Could not start a session.' }, { status: 500 });
  }
  return NextResponse.json({ session: data });
}

export async function GET(req: NextRequest) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const { data, error } = await supabase.from('technique_sessions').select(SESSION_COLUMNS).eq('user_id', user.id).order('started_at', { ascending: false }).limit(50);
  if (error) {
    if (missingSchema(error)) return NextResponse.json({ sessions: [] });
    return NextResponse.json({ error: 'Could not load your sessions.' }, { status: 500 });
  }
  return NextResponse.json({ sessions: data ?? [] });
}
