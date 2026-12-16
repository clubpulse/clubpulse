// The under-13 film consent gate has its own tests (film-consent.routes.test.ts); here the player is an adult.
jest.mock('@/lib/academy-v1/server', () => ({ refuseIfFilmConsentMissing: async () => null }));
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { makeBaselineClips, makeClip } from './helpers/bowler-synth';
import { WhatChangedCard } from '@/components/action-change/WhatChangedCard';
import { compareClip } from '@/lib/action-change/compare';
import { parsePoseClip } from '@/lib/action-change/payload';
import { buildBaseline } from '@/lib/action-change/baseline';
import { summariseClip } from '@/lib/action-change/metrics';

// A small in-memory stand-in for the two tables, enough for the calls the store makes.
type Row = Record<string, unknown>;
const db: Record<string, Row[]> = { action_baselines: [], action_baseline_clips: [] };
let nextId = 1;
let nextClipInsertError: { code: string } | null = null;
function table(name: string) {
  const filters: [string, unknown][] = [];
  let op: 'select' | 'update' | 'delete' = 'select';
  let patch: Row = {};
  const match = () => db[name].filter((r) => filters.every(([k, v]) => r[k] === v));
  const q: Record<string, unknown> = {
    select: () => q,
    eq: (k: string, v: unknown) => { filters.push([k, v]); return q; },
    order: () => q,
    maybeSingle: async () => ({ data: match()[0] ?? null, error: null }),
    insert: async (row: Row) => {
      if (name === 'action_baseline_clips' && nextClipInsertError) {
        const error = nextClipInsertError;
        nextClipInsertError = null;
        return { error };
      }
      db[name].push({ id: `00000000-0000-4000-8000-${String(nextId++).padStart(12, '0')}`, created_at: new Date(nextId * 1000).toISOString(), shared_with_coach: false, updated_at: '', ...row });
      return { error: null };
    },
    update: (p: Row) => { op = 'update'; patch = p; return q; },
    delete: () => { op = 'delete'; return q; },
    then: (resolve: (v: unknown) => void) => {
      if (op === 'update') match().forEach((r) => Object.assign(r, patch));
      if (op === 'delete') db[name] = db[name].filter((r) => !match().includes(r));
      resolve({ data: op === 'select' ? match() : null, error: null });
    },
  };
  return q;
}
const supabase = { from: (name: string) => table(name) };
const getRequestAuth = jest.fn();
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => getRequestAuth(...a) }));

import * as baselineRoute from '@/app/api/analysis/action-baseline/route';
import * as changeRoute from '@/app/api/analysis/action-change/route';

const USER = '11111111-1111-4111-8111-111111111111';
const post = (url: string, body: unknown) => new Request(`http://localhost${url}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const SPEED = { kph: 120, low: 116, high: 124, confidence: 'high' as const };

describe('action change routes', () => {
  beforeEach(() => {
    db.action_baselines = []; db.action_baseline_clips = []; nextId = 1; nextClipInsertError = null;
    getRequestAuth.mockReset().mockResolvedValue({ supabase, user: { id: USER } });
    process.env.NEXT_PUBLIC_ACTION_CHANGE_ENABLED = 'true';
  });
  afterAll(() => { delete process.env.NEXT_PUBLIC_ACTION_CHANGE_ENABLED; });

  it('answers 404 with the flag off, before it looks at who is asking', async () => {
    delete process.env.NEXT_PUBLIC_ACTION_CHANGE_ENABLED;
    expect((await baselineRoute.GET(new Request('http://localhost/x?hand=right'))).status).toBe(404);
    expect((await baselineRoute.POST(post('/x', {}))).status).toBe(404);
    expect((await changeRoute.POST(post('/x', {}))).status).toBe(404);
    expect(getRequestAuth).not.toHaveBeenCalled();
  });

  it('refuses people who are not signed in', async () => {
    getRequestAuth.mockResolvedValue({ supabase, user: null });
    expect((await baselineRoute.GET(new Request('http://localhost/x?hand=right'))).status).toBe(401);
    expect((await baselineRoute.POST(post('/x', {}))).status).toBe(401);
    expect((await baselineRoute.DELETE(new Request('http://localhost/x', { method: 'DELETE' }))).status).toBe(401);
    expect((await baselineRoute.PATCH(post('/x', {}))).status).toBe(401);
    expect((await changeRoute.POST(post('/x', {}))).status).toBe(401);
  });

  it('rejects a body that is not a pose clip', async () => {
    expect((await baselineRoute.POST(post('/x', { hand: 'right', frames: [] }))).status).toBe(400);
    const { clip } = makeClip();
    expect((await baselineRoute.POST(post('/x', { ...clip, extra: 1 }))).status).toBe(400);
  });

  it('refuses a clip with low coverage for the baseline, and says why', async () => {
    const { clip } = makeClip({}, { coverage: 0.4 });
    const res = await baselineRoute.POST(post('/x', clip));
    expect(res.status).toBe(422);
    expect((await res.json()).error).toMatch(/too little of the action/);
    expect(db.action_baseline_clips).toHaveLength(0);
  });

  it('builds a baseline clip by clip, stores numbers and not landmarks, then compares a new clip', async () => {
    const clips = makeBaselineClips({}, 5, { speed: SPEED });
    for (let i = 0; i < 3; i++) {
      const res = await baselineRoute.POST(post('/x', clips[i]));
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.baseline.clipCount).toBe(i + 1);
      expect(body.baseline.ready).toBe(i >= 2);
    }
    expect(JSON.stringify(db.action_baseline_clips)).not.toContain('"frames"');
    expect(db.action_baseline_clips.every((r) => r.user_id === USER)).toBe(true);

    const early = await changeRoute.POST(post('/x', makeClip({ kneeR: 120 }, { seed: 900, speed: SPEED }).clip));
    expect(early.status).toBe(200);
    const { result } = await early.json();
    expect(result.status).toBe('compared');
    expect(result.findings.map((f: { metric: string }) => f.metric)).toContain('frontKneeAtRelease');

    // Five is the limit.
    await baselineRoute.POST(post('/x', clips[3]));
    await baselineRoute.POST(post('/x', clips[4]));
    const sixth = await baselineRoute.POST(post('/x', makeClip({}, { seed: 77 }).clip));
    expect(sixth.status).toBe(409);
  });

  it('refuses a second mark of the same clip', async () => {
    const { clip } = makeClip();
    const id = '22222222-2222-4222-8222-222222222222';
    expect((await baselineRoute.POST(post('/x', { ...clip, poseFramesId: id }))).status).toBe(200);
    const again = await baselineRoute.POST(post('/x', { ...clip, poseFramesId: id.toUpperCase() }));
    expect(again.status).toBe(409);
    expect((await again.json()).error).toBe('That clip is already in your baseline.');
    expect(db.action_baseline_clips).toHaveLength(1);
  });

  it('turns the database clip limit and a unique-index clash into conflicts', async () => {
    expect((await baselineRoute.POST(post('/x', makeClip().clip))).status).toBe(200);
    nextClipInsertError = { code: '23514' };
    const limited = await baselineRoute.POST(post('/x', makeClip({}, { seed: 4 }).clip));
    expect(limited.status).toBe(409);
    expect((await limited.json()).error).toMatch(/at most 5 clips/);
    expect(db.action_baseline_clips).toHaveLength(1);

    nextClipInsertError = { code: '23505' };
    const clash = await baselineRoute.POST(post('/x', { ...makeClip({}, { seed: 8 }).clip, poseFramesId: '33333333-3333-4333-8333-333333333333' }));
    expect(clash.status).toBe(409);
    expect((await clash.json()).error).toBe('That clip is already in your baseline.');
    expect(db.action_baseline_clips).toHaveLength(1);
  });

  it('asks for a baseline before comparing', async () => {
    const res = await changeRoute.POST(post('/x', makeClip().clip));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/no baseline yet/);
  });

  it('shares and unshares the baseline, and removes a clip', async () => {
    const clips = makeBaselineClips({}, 3, { speed: SPEED });
    for (const c of clips) await baselineRoute.POST(post('/x', c));
    const patch = (body: unknown) => baselineRoute.PATCH(new Request('http://localhost/x', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }));
    const on = await (await patch({ hand: 'right', sharedWithCoach: true })).json();
    expect(on.baseline.sharedWithCoach).toBe(true);
    expect((await patch({ hand: 'right', sharedWithCoach: 'yes' })).status).toBe(400);
    const id = on.baseline.clips[0].id;
    const del = await baselineRoute.DELETE(new Request(`http://localhost/x?hand=right&clipId=${id}`, { method: 'DELETE' }));
    expect((await del.json()).baseline.clipCount).toBe(2);
  });
});

describe('the pose clip reader', () => {
  it('accepts a good clip and keeps the optional parts', () => {
    const { clip } = makeClip({}, { speed: SPEED });
    const parsed = parsePoseClip({ ...clip, poseFramesId: '22222222-2222-4222-8222-222222222222' });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.value.clip.speed?.kph).toBe(120);
  });

  it('rejects odd shapes', () => {
    const { clip } = makeClip();
    expect(parsePoseClip(null).ok).toBe(false);
    expect(parsePoseClip({ ...clip, hand: 'both' }).ok).toBe(false);
    expect(parsePoseClip({ ...clip, quality: 'x'.repeat(clip.frames.length) }).ok).toBe(false);
    expect(parsePoseClip({ ...clip, coverage: 1.5 }).ok).toBe(false);
    expect(parsePoseClip({ ...clip, times: clip.times.slice(1) }).ok).toBe(false);
    expect(parsePoseClip({ ...clip, hipTrack: { hip: [], trunkPx: [], steadyCamera: true } }).ok).toBe(false);
    expect(parsePoseClip({ ...clip, speed: { kph: 100, low: 120, high: 90, confidence: 'high' } }).ok).toBe(false);
    expect(parsePoseClip({ ...clip, poseFramesId: 'nope' }).ok).toBe(false);
  });
});

describe('the What changed card', () => {
  const built = buildBaseline(makeBaselineClips({}, 4, { speed: SPEED }).map((c, i) => {
    const s = summariseClip(c);
    if (!s.ok) throw new Error(s.reason);
    return { id: `c${i}`, summary: s.summary };
  }));
  if (!built.ok) throw new Error(built.reason);

  it('shows the findings, the frame links and the load note', () => {
    const result = compareClip(makeClip({ sideBend: 32, counterRot: 48 }, { seed: 31, speed: SPEED }).clip, built.baseline);
    const html = renderToStaticMarkup(createElement(WhatChangedCard, { result }));
    expect(html).toContain('What changed');
    expect(html).toMatch(/Your clip: /);
    expect(html).toContain('Load note');
    expect(html).toContain('worth checking with a coach');
    expect(html).toContain('Estimate from phone video, not a lab measurement.');
  });

  it('says nothing moved when nothing did', () => {
    const result = compareClip(makeClip({}, { seed: 32, speed: SPEED }).clip, built.baseline);
    expect(renderToStaticMarkup(createElement(WhatChangedCard, { result }))).toContain('Nothing moved beyond your usual variation.');
  });

  it('shows the reason a clip was not compared', () => {
    const result = compareClip(makeClip({}, { seed: 33, coverage: 0.4 }).clip, built.baseline);
    const html = renderToStaticMarkup(createElement(WhatChangedCard, { result }));
    expect(html).toContain('Not compared.');
    expect(html).not.toContain('Load note');
  });
});
