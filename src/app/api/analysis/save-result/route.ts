/**
 * POST /api/analysis/save-result
 *
 * Saves a completed analysis (ball or pose) to Supabase, keyed by the
 * authenticated user's ID so history is per-player.
 *
 * Body (JSON):
 *   {
 *     analysis_type:    'ball' | 'pose' | 'throw' | 'catch' | 'ground_fielding'
 *     lesson_id?:       Academy lesson id; with score, the lesson reads it
 *     score?:           0-100
 *     analysis?:        'batting' | 'bowling' | 'throw' | 'catch' | 'ground_fielding' (the lesson's film type)
 *     result_json:      object   (TrackResult or MetricResult[])
 *     coaching_paragraph?: string
 *     session_id?:      technique session this ball belongs to (ignored when it is not the caller's, or sessions are not set up)
 *   }
 *
 * Response 200:
 *   { id: string }   (the new row's UUID)
 *
 * Table: analysis_results
 *   id                uuid PK  default gen_random_uuid()
 *   user_id           uuid FK → auth.users(id)
 *   created_at        timestamptz default now()
 *   analysis_type     text  ('ball' | 'pose')
 *   result_json       jsonb
 *   coaching_paragraph text | null
 */

import { awardV1, ref as v1ref } from '@/lib/scores/v1';
import { NextRequest, NextResponse } from 'next/server';
import { createClient }             from '@/lib/supabase/server';
import { refuseIfLocked }          from '@/lib/account/lock';
import { requireUploadConsent } from '@/lib/safeguarding/upload-consent-server';
import { ANALYSIS_TYPES, type AnalysisType } from '@/lib/academy-v1/rules';
import { lessonById, nextLesson } from '@/lib/academy-v1/content';
import { refuseIfFilmConsentMissing, recordScore } from '@/lib/academy-v1/server';
import { missingSchema } from '@/lib/analysis/session-server';
import { parseSessionParam } from '@/lib/analysis/session';

const STORED_TYPES = ['ball', 'pose', 'throw', 'catch', 'ground_fielding'];

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();

    // Verify the user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
    }
    { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
    { const noConsent = await refuseIfFilmConsentMissing(user.id); if (noConsent) return noConsent; }
    { const refused = await requireUploadConsent(req, user.id); if (refused) return refused; }

    const body = await req.json();
    const { analysis_type, result_json, coaching_paragraph, lesson_id, score, analysis, session_id } = body as {
      analysis_type:      'ball' | 'pose' | 'throw' | 'catch' | 'ground_fielding';
      result_json:        object;
      coaching_paragraph?: string;
      lesson_id?:         string;
      score?:             number;
      analysis?:          AnalysisType;
      session_id?:        string;
    };

    if (!analysis_type || !result_json || !STORED_TYPES.includes(analysis_type)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    // A lesson score: whole number 0-100, for a real lesson, with the film type that lesson asks for.
    let lessonScore: number | null = null;
    if (lesson_id !== undefined || score !== undefined) {
      if (typeof lesson_id !== 'string' || !lessonById(lesson_id) || typeof score !== 'number' || !Number.isFinite(score)
        || !analysis || !ANALYSIS_TYPES.includes(analysis)) {
        return NextResponse.json({ error: 'A lesson score needs a lesson, a score from 0 to 100 and the film type.' }, { status: 400 });
      }
      lessonScore = Math.max(0, Math.min(100, Math.round(score)));
    }

    // A ball joins a session only when that session is the caller's own. Anything else saves the ball with no session.
    let sessionId: string | null = null;
    if (typeof session_id === 'string' && parseSessionParam(session_id)?.kind === 'session') {
      const { data: owned } = await supabase.from('technique_sessions').select('id').eq('id', session_id).eq('user_id', user.id).maybeSingle();
      if (owned) sessionId = session_id;
    }

    const record: Record<string, unknown> = {
      user_id:            user.id,
      analysis_type,
      result_json,
      coaching_paragraph: coaching_paragraph ?? null,
      ...(lessonScore != null ? { lesson_id, score: lessonScore } : {}),
    };
    let { data, error } = await supabase.from('analysis_results').insert(sessionId ? { ...record, session_id: sessionId } : record).select('id').single();
    // Sessions not set up yet: save the ball as before
    if (error && sessionId && missingSchema(error)) {
      ({ data, error } = await supabase.from('analysis_results').insert(record).select('id').single());
    }

    if (error) {
      // If the table doesn't exist yet, return a graceful error — no crash
      console.error('[save-result]', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) return NextResponse.json({ error: 'Failed to save result' }, { status: 500 });
    // V1: +4 once for each clip saved and analysed (the id of the result is the real event)
    await awardV1(user.id, 'v1_clip', v1ref.clip(String(data.id)));

    if (lessonScore != null && lesson_id && analysis) {
      const progress = await recordScore(user.id, lesson_id, analysis, lessonScore);
      if (!progress.ok) return NextResponse.json({ id: data.id, lesson: { saved: false, error: progress.error } });
      return NextResponse.json({
        id: data.id,
        lesson: { saved: true, score: progress.row.score, passed: progress.row.passed, attempts: progress.row.attempts, next: progress.row.passed ? nextLesson(lesson_id)?.id ?? null : null },
      });
    }
    return NextResponse.json({ id: data.id });
  } catch (err) {
    console.error('[save-result]', err);
    return NextResponse.json({ error: 'Failed to save result' }, { status: 500 });
  }
}
