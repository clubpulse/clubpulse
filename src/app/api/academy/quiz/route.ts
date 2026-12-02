// The 3-question quick quiz in Academy. Questions come from the server's bank; the right answers never leave it.
//   GET  /api/academy/quiz                 → today's three questions
//   POST /api/academy/quiz { answers: [0|1|2 x 3] } → how many were right, and each right answer
// It is practice: it pays no Scores of its own (the daily lesson does).

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { refuseIfLocked } from '@/lib/account/lock';
import { QUIZ_BANK, dailyQuestionIndexes } from '@/lib/scores/quiz-bank';
import { ukToday } from '@/lib/utils/uk-date';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  return NextResponse.json({ questions: dailyQuestionIndexes(ukToday()).map((i) => ({ q: QUIZ_BANK[i].q, options: [...QUIZ_BANK[i].options] })) });
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const body = (await readJson(req)) as { answers?: unknown } | null;
  const a = body?.answers;
  if (!Array.isArray(a) || a.length !== 3 || a.some((x) => ![0, 1, 2].includes(x as number))) return fail('Answer all three questions.', 400);
  const right = dailyQuestionIndexes(ukToday()).map((i) => QUIZ_BANK[i].answer as number);
  return NextResponse.json({ correct: right.filter((r, i) => r === a[i]).length, right });
}
