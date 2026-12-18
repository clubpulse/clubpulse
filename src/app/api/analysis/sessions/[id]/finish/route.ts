// POST /api/analysis/sessions/:id/finish → { session, report }
// Closes the session, works out its numbers from the balls saved in it, and writes a short plain-English Coach AI
// report. If Coach AI is unavailable or the person has no paid access, the report is built from the numbers alone.

import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { refuseIfLocked } from '@/lib/account/lock';
import { getPaidAccess } from '@/lib/billing/access';
import { composeReport, parseReportAi, sessionReportPrompt, sessionStats } from '@/lib/analysis/session';
import { SESSION_COLUMNS, deltaVsPrevious, loadSession, previousAverage } from '@/lib/analysis/session-server';
import { unauthorized } from '@/lib/utils/http';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

type Context = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Context) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const { id } = await params;
  const loaded = await loadSession(supabase, user.id, decodeURIComponent(id));
  if (!loaded || loaded.viewer !== 'player' || loaded.single) return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
  if (loaded.balls.length === 0) return NextResponse.json({ error: 'Nothing was saved in this session yet.' }, { status: 409 });

  const stats = sessionStats(loaded.balls);
  const prev = await previousAverage(supabase, user.id, loaded.session.started_at, loaded.session.id, loaded.session.mode);
  const delta = deltaVsPrevious(stats.avgMark, prev);

  let ai = null;
  try {
    if ((await getPaidAccess(user.id, user.email)).allowed) {
      const message = await client.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 300,
        messages: [{ role: 'user', content: sessionReportPrompt(stats, loaded.balls, delta, loaded.session.mode) }],
      });
      ai = parseReportAi((message.content[0] as { type: string; text: string }).text);
    }
  } catch (err) {
    console.error('[sessions] report', err instanceof Error ? err.message : err);
  }
  const report = composeReport(stats, loaded.balls, delta, ai);

  const { data, error } = await supabase.from('technique_sessions')
    .update({ ended_at: new Date().toISOString(), ball_count: stats.ballCount, avg_mark: stats.avgMark, best_mark: stats.bestMark, report_json: report })
    .eq('id', loaded.session.id).eq('user_id', user.id).select(SESSION_COLUMNS).single();
  if (error) {
    console.error('[sessions] finish', error.message);
    return NextResponse.json({ error: 'Could not finish the session.' }, { status: 500 });
  }
  return NextResponse.json({ session: data, report });
}
