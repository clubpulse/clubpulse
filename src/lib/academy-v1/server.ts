import { NextResponse } from 'next/server';
// Server-only Academy v1 state: progress, level locks and the under-13 consent gate. The database enforces the pass
// rule and the level lock in a trigger (20261216000001_academy_wellness_v1.sql); this module reads the result and
// writes through the service role, because players cannot write progress rows themselves.
import { createAdminClient } from '@/lib/supabase/admin';
import { CONTENT_VERSION, lessonById, levelShapes, LEVELS } from '@/lib/academy-v1/content';
import { LEVEL_ORDER, levelComplete, levelUnlocked, nextBestScore, needsGuardianConsent, type AnalysisType, type LevelKey } from '@/lib/academy-v1/rules';
import { getAgeInfo } from '@/lib/academy-v1/age';

export type ProgressRow = { lesson_id: string; theory_done: boolean; practical_done: boolean; score: number | null; attempts: number; passed: boolean };

export async function loadProgress(userId: string): Promise<ProgressRow[]> {
  const { data } = await createAdminClient().from('academy_lesson_progress')
    .select('lesson_id, theory_done, practical_done, score, attempts, passed').eq('player_id', userId);
  return (data ?? []) as ProgressRow[];
}

export function summarise(rows: ProgressRow[]) {
  const passed = new Set(rows.filter((r) => r.passed).map((r) => r.lesson_id));
  const shapes = levelShapes();
  const levels = LEVEL_ORDER.map((key) => {
    const shape = shapes.find((s) => s.key === key)!;
    const passedCount = shape.lessonIds.filter((id) => passed.has(id)).length;
    const writtenCount = shape.lessonIds.length;
    const totalCount = LEVELS.find((l) => l.key === key)!.tracks.reduce((n, t) => n + t.lessons.length, 0);
    return { key: key as LevelKey, unlocked: levelUnlocked(key, shapes, passed), complete: levelComplete(shape, passed), passed: passedCount, written: writtenCount, total: totalCount };
  });
  return { levels, passedIds: [...passed] };
}

export async function hasActiveConsent(userId: string): Promise<boolean> {
  const { data } = await createAdminClient().from('junior_film_consents').select('id').eq('player_id', userId).is('revoked_at', null).limit(1);
  return (data?.length ?? 0) > 0;
}

/** True when this player must have a parent or guardian say yes before a clip is filmed or saved. */
export async function filmBlockedForConsent(userId: string): Promise<boolean> {
  const age = (await getAgeInfo(userId)).age;
  if (age == null || age >= 13) return false;
  return needsGuardianConsent(age, await hasActiveConsent(userId));
}

/** The one server-side film-consent check. Null when the request may go ahead, otherwise the 403 to send back. Every route that
 *  uploads, saves or shares a clip calls this (a test lists them all and fails if one is missing). */
export const FILM_CONSENT_REQUIRED = { error: 'A parent or guardian needs to say yes before this clip is saved.', code: 'consent_required', consent_required: true } as const;
export async function refuseIfFilmConsentMissing(userId: string): Promise<NextResponse | null> {
  return (await filmBlockedForConsent(userId)) ? NextResponse.json(FILM_CONSENT_REQUIRED, { status: 403 }) : null;
}

type Part = 'theory' | 'practical';

export async function markPart(userId: string, lessonId: string, part: Part): Promise<{ ok: true; row: ProgressRow } | { ok: false; status: number; error: string }> {
  if (!lessonById(lessonId)) return { ok: false, status: 404, error: 'Unknown lesson.' };
  const admin = createAdminClient();
  const { data: existing } = await admin.from('academy_lesson_progress').select('theory_done, practical_done, score, attempts').eq('player_id', userId).eq('lesson_id', lessonId).maybeSingle();
  const row = {
    player_id: userId, lesson_id: lessonId, content_version: CONTENT_VERSION,
    theory_done: part === 'theory' ? true : existing?.theory_done ?? false,
    practical_done: part === 'practical' ? true : existing?.practical_done ?? false,
    score: existing?.score ?? null, attempts: existing?.attempts ?? 0,
  };
  return write(row);
}

/** Records a filmed attempt. The best score is kept and attempts go up by one. Both parts stay as they were. */
export async function recordScore(userId: string, lessonId: string, analysis: AnalysisType, score: number): Promise<{ ok: true; row: ProgressRow } | { ok: false; status: number; error: string }> {
  const lesson = lessonById(lessonId);
  if (!lesson) return { ok: false, status: 404, error: 'Unknown lesson.' };
  if (lesson.practical?.film.analysis !== analysis) return { ok: false, status: 400, error: 'That clip is not the type this lesson asks for.' };
  const admin = createAdminClient();
  const { data: existing } = await admin.from('academy_lesson_progress').select('theory_done, practical_done, score, attempts').eq('player_id', userId).eq('lesson_id', lessonId).maybeSingle();
  return write({
    player_id: userId, lesson_id: lessonId, content_version: CONTENT_VERSION,
    theory_done: existing?.theory_done ?? false, practical_done: existing?.practical_done ?? false,
    score: nextBestScore(existing?.score, score), attempts: (existing?.attempts ?? 0) + 1,
  });
}

async function write(row: Record<string, unknown>): Promise<{ ok: true; row: ProgressRow } | { ok: false; status: number; error: string }> {
  const { data, error } = await createAdminClient().from('academy_lesson_progress').upsert(row, { onConflict: 'player_id,lesson_id' })
    .select('lesson_id, theory_done, practical_done, score, attempts, passed').single();
  if (error) {
    const locked = error.code === '42501';
    return { ok: false, status: locked ? 403 : 500, error: locked ? 'Finish the earlier level first.' : 'Could not save your progress. Please try again.' };
  }
  return { ok: true, row: data as ProgressRow };
}
