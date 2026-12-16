const insertConsent = jest.fn(async () => ({ error: null }));
const updateConsent = jest.fn();
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: async (req: { headers: Headers }) => ({ user: req.headers.get('x-test-user') ? { id: req.headers.get('x-test-user') } : null }) }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: () => ({ insert: insertConsent, update: updateConsent }) }) }));
let age: number | null = 15;
jest.mock('@/lib/academy-v1/age', () => ({ getAgeInfo: jest.fn(async () => ({ age, band: null, source: 'profile' })) }));
let consented = false;
const markPart = jest.fn(async (_u: string, id: string, part: string) => ({ ok: true, row: { lesson_id: id, theory_done: part === 'theory', practical_done: part === 'practical', score: null, attempts: 0, passed: false } }));
const recordScore = jest.fn(async (_u: string, id: string, analysis: string, score: number) => (
  analysis === 'throw' && id === 'academy.foundation.fielding.L1' ? { ok: true, row: { lesson_id: id, theory_done: true, practical_done: true, score, attempts: 1, passed: score >= 70 } } : { ok: false, status: 400, error: 'That clip is not the type this lesson asks for.' }));
jest.mock('@/lib/academy-v1/server', () => {
  const real = jest.requireActual('@/lib/academy-v1/server');
  return {
    ...real, markPart: (...a: [string, string, string]) => markPart(...a), recordScore: (...a: [string, string, string, number]) => recordScore(...a),
    hasActiveConsent: async () => consented, loadProgress: async () => [],
    filmBlockedForConsent: async () => age != null && age < 13 && !consented,
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    refuseIfFilmConsentMissing: async () => (age != null && age < 13 && !consented ? require('next/server').NextResponse.json(real.FILM_CONSENT_REQUIRED, { status: 403 }) : null),
  };
});
jest.mock('@/lib/supabase/server', () => ({ createClient: async () => ({
  auth: { getUser: async () => ({ data: { user: { id: 'u1' } }, error: null }) },
  from: () => ({ insert: () => ({ select: () => ({ single: async () => ({ data: { id: 'r1' }, error: null }) }) }) }),
}) }));
jest.mock('@/lib/account/lock', () => ({ refuseIfLocked: async () => null }));
jest.mock('@/lib/safeguarding/upload-consent-server', () => ({ requireUploadConsent: async () => null }));

import { NextRequest } from 'next/server';
import * as progress from '@/app/api/academy/v1/progress/route';
import * as consent from '@/app/api/academy/v1/consent/route';
import * as save from '@/app/api/analysis/save-result/route';

const req = (path: string, method = 'GET', user?: string, body?: unknown) =>
  new NextRequest(`http://localhost${path}`, { method, headers: user ? { 'x-test-user': user, 'content-type': 'application/json' } : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });

beforeEach(() => { age = 15; consented = false; jest.clearAllMocks(); });

describe('Academy v1 API', () => {
  it('turns away anyone who is not signed in', async () => {
    for (const res of [await progress.GET(req('/api/academy/v1/progress')), await progress.POST(req('/api/academy/v1/progress', 'POST', undefined, {})),
      await consent.GET(req('/api/academy/v1/consent')), await consent.POST(req('/api/academy/v1/consent', 'POST', undefined, {})), await consent.DELETE(req('/api/academy/v1/consent', 'DELETE'))]) expect(res.status).toBe(401);
    expect(markPart).not.toHaveBeenCalled();
  });

  it('marks theory and practical as the verified player, and refuses anything else', async () => {
    expect((await progress.POST(req('/api/academy/v1/progress', 'POST', 'u1', { lessonId: 'academy.foundation.batting.L1', part: 'theory', player_id: 'someone-else' }))).status).toBe(200);
    expect(markPart).toHaveBeenCalledWith('u1', 'academy.foundation.batting.L1', 'theory');
    expect((await progress.POST(req('/api/academy/v1/progress', 'POST', 'u1', { lessonId: 'x', part: 'score' }))).status).toBe(400);
    expect((await progress.POST(req('/api/academy/v1/progress', 'POST', 'u1', { part: 'theory' }))).status).toBe(400);
  });

  it('takes consent only for players under 13, with a name and a contact', async () => {
    age = 15;
    expect((await consent.POST(req('/api/academy/v1/consent', 'POST', 'u1', { guardianName: 'Sam Ray', guardianContact: 'sam@example.com' }))).status).toBe(400);
    age = 11;
    expect((await consent.POST(req('/api/academy/v1/consent', 'POST', 'u1', { guardianName: 'S', guardianContact: 'sam@example.com' }))).status).toBe(400);
    expect((await consent.POST(req('/api/academy/v1/consent', 'POST', 'u1', { guardianName: 'Sam Ray', guardianContact: '' }))).status).toBe(400);
    expect(insertConsent).not.toHaveBeenCalled();
    const ok = await consent.POST(req('/api/academy/v1/consent', 'POST', 'u1', { guardianName: 'Sam Ray', guardianContact: 'sam@example.com', player_id: 'other' }));
    expect(ok.status).toBe(200);
    expect(insertConsent).toHaveBeenCalledWith(expect.objectContaining({ player_id: 'u1', guardian_name: 'Sam Ray' }));
  });

  it('refuses a clip result from a player under 13 until a grown-up has said yes', async () => {
    age = 11;
    const blocked = await save.POST(req('/api/analysis/save-result', 'POST', 'u1', { analysis_type: 'throw', result_json: { a: 1 } }));
    expect(blocked.status).toBe(403);
    expect((await blocked.json()).consent_required).toBe(true);
    consented = true;
    expect((await save.POST(req('/api/analysis/save-result', 'POST', 'u1', { analysis_type: 'throw', result_json: { a: 1 } }))).status).toBe(200);
  });

  it('accepts the three fielding types and rejects an unknown one', async () => {
    for (const t of ['throw', 'catch', 'ground_fielding']) expect((await save.POST(req('/api/analysis/save-result', 'POST', 'u1', { analysis_type: t, result_json: { a: 1 } }))).status).toBe(200);
    expect((await save.POST(req('/api/analysis/save-result', 'POST', 'u1', { analysis_type: 'swim', result_json: { a: 1 } }))).status).toBe(400);
  });

  it('gives a lesson its score: best attempt, pass at 70, the film type must match', async () => {
    const send = (body: object) => save.POST(req('/api/analysis/save-result', 'POST', 'u1', { analysis_type: 'throw', result_json: { a: 1 }, ...body }));
    const pass = await (await send({ lesson_id: 'academy.foundation.fielding.L1', score: 70, analysis: 'throw' })).json();
    expect(pass.lesson).toMatchObject({ saved: true, score: 70, passed: true });
    const fail = await (await send({ lesson_id: 'academy.foundation.fielding.L1', score: 69, analysis: 'throw' })).json();
    expect(fail.lesson.passed).toBe(false);
    const wrong = await (await send({ lesson_id: 'academy.foundation.fielding.L1', score: 90, analysis: 'catch' })).json();
    expect(wrong.lesson.saved).toBe(false);
    expect((await send({ lesson_id: 'no.such.lesson', score: 90, analysis: 'throw' })).status).toBe(400);
    expect((await send({ lesson_id: 'academy.foundation.fielding.L1', score: 'high', analysis: 'throw' })).status).toBe(400);
  });
});
