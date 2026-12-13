// Net Challenges (adults only, inside the Community).
//   GET  /api/community/challenges            → this week's challenges, the top scores, and my entry
//   POST /api/community/challenges { challenge, score } → enter or improve my score

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor } from '@/lib/account/lock';
import { communityOpen } from '@/lib/community/service';
import { cleanChallengeScore } from '@/lib/launch/rules';
import { isUuid } from '@/lib/mobile/club-data';
import { ukToday } from '@/lib/utils/uk-date';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

async function adultOnly(userId: string): Promise<boolean> {
  const s = await accountLockFor(createAdminClient(), userId).catch(() => null);
  return !!s && !s.junior && s.reason !== 'needs_dob';
}

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!communityOpen()) return fail('The Community is not open yet.', 404);
  if (!(await adultOnly(user.id))) return fail('Net Challenges are for senior players.', 403);

  const admin = createAdminClient();
  const today = ukToday();
  const { data: challenges } = await admin.from('net_challenges').select('id, title, detail, unit, starts_on, ends_on').eq('is_active', true).lte('starts_on', today).gte('ends_on', today);
  const list = (challenges ?? []) as Array<{ id: string }>;
  if (!list.length) return NextResponse.json({ challenges: [] });
  const { data: entries } = await admin.from('net_challenge_entries').select('challenge_id, user_id, score').in('challenge_id', list.map((c) => c.id)).order('score', { ascending: false });
  const rows = (entries ?? []) as Array<{ challenge_id: string; user_id: string; score: number }>;
  return NextResponse.json({
    challenges: list.map((c) => {
      const mine = rows.find((r) => r.challenge_id === c.id && r.user_id === user.id);
      const all = rows.filter((r) => r.challenge_id === c.id);
      return { ...c, mine: mine?.score ?? null, rank: mine ? all.findIndex((r) => r.user_id === user.id) + 1 : null, entries: all.length, top: all.slice(0, 3).map((r) => r.score) };
    }),
  });
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!communityOpen()) return fail('The Community is not open yet.', 404);
  if (!(await adultOnly(user.id))) return fail('Net Challenges are for senior players.', 403);
  const input = (await readJson(req)) as { challenge?: unknown; score?: unknown } | null;
  const score = cleanChallengeScore(input?.score);
  if (!input || typeof input.challenge !== 'string' || !isUuid(input.challenge) || score === null) return fail('Choose a challenge and a score from 0 to 1000.', 400);

  const admin = createAdminClient();
  const today = ukToday();
  const { data: open } = await admin.from('net_challenges').select('id').eq('id', input.challenge).eq('is_active', true).lte('starts_on', today).gte('ends_on', today).limit(1);
  if (!((open ?? []) as unknown[]).length) return fail('That challenge is not open.', 404);
  // Keep the best score
  const { data: prev } = await admin.from('net_challenge_entries').select('score').eq('challenge_id', input.challenge).eq('user_id', user.id).maybeSingle();
  const best = Math.max(score, (prev as { score?: number } | null)?.score ?? 0);
  const { error } = await admin.from('net_challenge_entries').upsert({ challenge_id: input.challenge, user_id: user.id, score: best });
  if (error) return fail('Could not save that just now.', 500);
  return NextResponse.json({ ok: true, best });
}
