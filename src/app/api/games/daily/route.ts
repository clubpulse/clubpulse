// GET  /api/games/daily → today's four Scores games
// POST /api/games/daily { action, ... } → play one of them
// The website calls the same rules through server actions. This route is for the phone.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { getDailyQuizFor, loadGamesState, pickHiloFor, playSpinFor, startHiloFor, submitQuizFor, submitTimingFor } from '@/lib/games/daily';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { refuseIfLocked } from '@/lib/account/lock';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const state = await loadGamesState(user.id);
  if (!state.success) return fail(state.error, 400);
  return NextResponse.json(state.data);
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const body = ((await readJson(req)) ?? {}) as { action?: string; answers?: number[]; middled?: number; higher?: boolean };
  const run = async () => {
    switch (body.action) {
      case 'spin': return playSpinFor(user.id);
      case 'quiz': return getDailyQuizFor(user.id);
      case 'quiz-submit': return submitQuizFor(user.id, body.answers ?? []);
      case 'timing': return submitTimingFor(user.id, Number(body.middled));
      case 'hilo': return startHiloFor(user.id);
      case 'hilo-pick': return pickHiloFor(user.id, !!body.higher);
      default: return null;
    }
  };
  const result = await run();
  if (!result) return fail('Unknown game.', 400);
  if (!result.success) return fail(result.error, 400);
  return NextResponse.json(result.data);
}
