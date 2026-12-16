// The under-13 film consent gate has its own tests (film-consent.routes.test.ts); here the player is an adult.
jest.mock('@/lib/academy-v1/server', () => ({ refuseIfFilmConsentMissing: async () => null }));
import { NextRequest } from 'next/server';

const getRequestAuth = jest.fn();
// The consent gate has its own tests (upload-consent.test.ts); these tests are about what the route does after it
jest.mock('@/lib/safeguarding/upload-consent-server', () => ({ requireUploadConsent: async () => null }));
jest.mock('@/lib/supabase/request-auth', () => ({
  getRequestAuth: (...args: unknown[]) => getRequestAuth(...args),
}));

const createSession = jest.fn();
const listSessions = jest.fn();
const readSession = jest.fn();
const deleteSession = jest.fn();
const prepareBall = jest.fn();
const analyseBall = jest.fn();
const updateBall = jest.fn();
const deleteBall = jest.fn();

jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({ from: () => ({ select: () => ({}) }) }),
}));

jest.mock('@/lib/account/lock', () => {
  const actual = jest.requireActual('@/lib/account/lock') as typeof import('@/lib/account/lock');
  return {
    ...actual,
    accountLockFor: async () => ({ locked: false, reason: null, junior: false, message: null }),
  };
});

jest.mock('@/lib/net-lab/service', () => {
  const actual = jest.requireActual('@/lib/net-lab/service') as typeof import('@/lib/net-lab/service');
  return {
    ...actual,
    createSession: (...args: unknown[]) => createSession(...args),
    listSessions: (...args: unknown[]) => listSessions(...args),
    readSession: (...args: unknown[]) => readSession(...args),
    deleteSession: (...args: unknown[]) => deleteSession(...args),
    prepareBall: (...args: unknown[]) => prepareBall(...args),
    analyseBall: (...args: unknown[]) => analyseBall(...args),
    updateBall: (...args: unknown[]) => updateBall(...args),
    deleteBall: (...args: unknown[]) => deleteBall(...args),
  };
});

import { GET as list, POST as create } from '@/app/api/net-lab/sessions/route';
import { DELETE as removeSession } from '@/app/api/net-lab/sessions/[id]/route';
import { POST as prepare } from '@/app/api/net-lab/sessions/[id]/balls/route';
import { DELETE as removeBall, PATCH as patchBall } from '@/app/api/net-lab/balls/[id]/route';
import { POST as analyse } from '@/app/api/net-lab/balls/[id]/analyse/route';

const user = { supabase: { from: jest.fn() }, user: { id: 'user-1' } };
const sessionId = '11111111-1111-4111-8111-111111111111';
const ballId = '22222222-2222-4222-8222-222222222222';

const json = (url: string, method: string, body?: unknown) => new NextRequest(url, {
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
  headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
});

describe('Net Lab API', () => {
  beforeEach(() => {
    getRequestAuth.mockReset();
    createSession.mockReset();
    listSessions.mockReset();
    prepareBall.mockReset();
    analyseBall.mockReset();
    updateBall.mockReset();
    deleteSession.mockReset();
    deleteBall.mockReset();
    readSession.mockReset();
  });

  it('refuses a signed-out caller', async () => {
    getRequestAuth.mockResolvedValue({ supabase: {}, user: null });
    expect((await list(json('http://localhost/api/net-lab/sessions', 'GET'))).status).toBe(401);
    expect((await analyse(json('http://localhost/api/net-lab/balls/x/analyse', 'POST'), { params: Promise.resolve({ id: ballId }) })).status).toBe(401);
  });

  it('rejects a setup that is not one of the four choices', async () => {
    getRequestAuth.mockResolvedValue(user);
    const res = await create(json('http://localhost/api/net-lab/sessions', 'POST', { overs: '10', handedness: 'RHB', cameraEnd: 'bowler' }));
    expect(res.status).toBe(400);
    expect(createSession).not.toHaveBeenCalled();
  });

  it('starts a session for a signed-in player', async () => {
    getRequestAuth.mockResolvedValue(user);
    createSession.mockResolvedValue({ ok: true, data: { session: { id: sessionId } } });
    const res = await create(json('http://localhost/api/net-lab/sessions', 'POST', { overs: '3', handedness: 'LHB', cameraEnd: 'bowler' }));
    expect(res.status).toBe(200);
    expect(createSession).toHaveBeenCalledWith(user.supabase, 'user-1', { overs: '3', handedness: 'LHB', cameraEnd: 'bowler' });
  });

  it('returns the same lock message the rest of the app uses', async () => {
    getRequestAuth.mockResolvedValue(user);
    createSession.mockResolvedValue({ ok: false, status: 403, error: 'Your account is waiting for a parent or guardian to say yes.', locked: true, reason: 'needs_parent' });
    const res = await create(json('http://localhost/api/net-lab/sessions', 'POST', { overs: '1', handedness: 'RHB', cameraEnd: 'batter' }));
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ locked: true, reason: 'needs_parent' });
  });

  it('prepares a signed upload, analyses the ball, and accepts a manual score', async () => {
    getRequestAuth.mockResolvedValue(user);
    prepareBall.mockResolvedValue({ ok: true, data: { ballId, path: 'user-1/s/b.mp4', token: 'tok', signedUrl: 'https://signed' } });
    analyseBall.mockResolvedValue({ ok: true, data: { ball: { id: ballId, state: 'manual' } } });
    updateBall.mockResolvedValue({ ok: true, data: { ball: { id: ballId, runs: 4, wicket: true } } });
    const ctx = { params: Promise.resolve({ id: sessionId }) };
    const ballCtx = { params: Promise.resolve({ id: ballId }) };
    expect((await prepare(json(`http://localhost/api/net-lab/sessions/${sessionId}/balls`, 'POST', { contentType: 'video/mp4' }), ctx)).status).toBe(200);
    expect(prepareBall).toHaveBeenCalledWith(user.supabase, 'user-1', sessionId, 'video/mp4');
    const read = await analyse(json(`http://localhost/api/net-lab/balls/${ballId}/analyse`, 'POST'), ballCtx);
    expect(read.status).toBe(200);
    expect((await read.json()).ball.state).toBe('manual');
    const scored = await patchBall(json(`http://localhost/api/net-lab/balls/${ballId}`, 'PATCH', { runs: 4, wicket: true }), ballCtx);
    expect(scored.status).toBe(200);
    expect(updateBall).toHaveBeenCalledWith(user.supabase, 'user-1', ballId, { runs: 4, wicket: true });
  });

  it('deletes a session in one request', async () => {
    getRequestAuth.mockResolvedValue(user);
    deleteSession.mockResolvedValue({ ok: true, data: { ok: true } });
    const res = await removeSession(json(`http://localhost/api/net-lab/sessions/${sessionId}`, 'DELETE'), { params: Promise.resolve({ id: sessionId }) });
    expect(res.status).toBe(200);
    expect(deleteSession).toHaveBeenCalledWith(user.supabase, 'user-1', sessionId);
  });
});

type Row = Record<string, unknown>;

/** In-memory Net Lab tables. Inserts honour UNIQUE (session_id, ball_index), as the migration does. */
function netLabDb(options?: { insertError?: { code: string; message: string } }) {
  const sessions: Row[] = [];
  const balls: Row[] = [];
  const tables: Record<string, Row[]> = { net_lab_sessions: sessions, net_lab_balls: balls };

  function from(table: string) {
    const rows = tables[table] ?? [];
    const preds: Array<(row: Row) => boolean> = [];
    let mode: 'select' | 'insert' | 'delete' = 'select';
    let payload: Row | null = null;

    const execute = () => {
      const matched = () => rows.filter((row) => preds.every((pred) => pred(row)));
      if (mode === 'delete') {
        const drop = new Set(matched());
        const kept = rows.filter((row) => !drop.has(row));
        rows.splice(0, rows.length, ...kept);
        return { data: null, error: null };
      }
      if (mode === 'insert' && payload) {
        if (options?.insertError) return { data: null, error: options.insertError };
        const clash = rows.some((row) => row.session_id === payload?.session_id && row.ball_index === payload?.ball_index);
        if (clash) {
          return {
            data: null,
            error: {
              code: '23505',
              message: 'duplicate key value violates unique constraint "net_lab_balls_session_id_ball_index_key"',
            },
          };
        }
        rows.push({ ...payload });
        return { data: null, error: null };
      }
      return { data: matched(), error: null };
    };

    const chain: Record<string, unknown> = {};
    chain.select = () => chain;
    chain.eq = (key: string, value: unknown) => { preds.push((row) => row[key] === value); return chain; };
    chain.is = (key: string, value: unknown) => {
      preds.push((row) => (value === null ? row[key] == null : row[key] === value));
      return chain;
    };
    chain.order = () => chain;
    chain.insert = (row: Row) => { mode = 'insert'; payload = row; return chain; };
    chain.delete = () => { mode = 'delete'; return chain; };
    chain.maybeSingle = () => {
      const result = execute();
      const list = Array.isArray(result.data) ? result.data : [];
      if (result.error) return Promise.resolve(result);
      if (list.length > 1) {
        return Promise.resolve({ data: null, error: { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' } });
      }
      return Promise.resolve({ data: list[0] ?? null, error: null });
    };
    chain.then = (resolve: (value: unknown) => unknown, reject?: (reason: unknown) => unknown) => (
      Promise.resolve(execute()).then(resolve, reject)
    );
    return chain;
  }

  return {
    balls,
    from,
    storage: {
      from: () => ({
        createSignedUploadUrl: async (path: string) => ({ data: { path, token: 'token', signedUrl: `https://uploads.example/${path}` }, error: null }),
        remove: async () => ({ data: [], error: null }),
      }),
    },
    seedSession() {
      sessions.push({
        id: sessionId,
        user_id: 'user-1',
        over_choice: '5',
        handedness: 'RHB',
        camera_end: 'bowler',
        started_at: '2026-12-12T08:00:00.000Z',
        ends_at: null,
      });
    },
  };
}

describe('Net Lab ball numbers after a deletion', () => {
  const real = jest.requireActual('@/lib/net-lab/service') as typeof import('@/lib/net-lab/service');

  beforeEach(() => {
    prepareBall.mockImplementation((...args: unknown[]) => real.prepareBall(args[0] as never, args[1] as string, args[2] as string, args[3] as string));
    deleteBall.mockImplementation((...args: unknown[]) => real.deleteBall(args[0] as never, args[1] as string, args[2] as string));
  });

  it('uploads three balls, deletes the middle one, and the next prepare succeeds', async () => {
    const db = netLabDb();
    db.seedSession();
    getRequestAuth.mockResolvedValue({ supabase: db, user: { id: 'user-1' } });
    const sessionCtx = { params: Promise.resolve({ id: sessionId }) };

    for (let n = 0; n < 3; n += 1) {
      const res = await prepare(json(`http://localhost/api/net-lab/sessions/${sessionId}/balls`, 'POST', { contentType: 'video/mp4' }), sessionCtx);
      expect(res.status).toBe(200);
      const body = await res.json() as { ballId: string };
      const ball = db.balls.find((row) => row.id === body.ballId);
      expect(ball?.ball_index).toBe(n);
      if (ball) ball.uploaded_at = '2026-12-12T08:05:00.000Z';
    }

    const middle = db.balls.find((row) => row.ball_index === 1);
    expect(middle?.id).toEqual(expect.any(String));
    const removed = await removeBall(
      json(`http://localhost/api/net-lab/balls/${middle?.id}`, 'DELETE'),
      { params: Promise.resolve({ id: String(middle?.id) }) },
    );
    expect(removed.status).toBe(200);
    expect(db.balls.map((row) => row.ball_index).sort()).toEqual([0, 2]);

    const again = await prepare(json(`http://localhost/api/net-lab/sessions/${sessionId}/balls`, 'POST', { contentType: 'video/mp4' }), sessionCtx);
    expect(again.status).toBe(200);
    const created = await again.json() as { ballId?: string; error?: string };
    expect(created.error).toBeUndefined();
    expect(JSON.stringify(created)).not.toMatch(/duplicate key|unique constraint|net_lab_balls/);
    const ball = db.balls.find((row) => row.id === created.ballId);
    expect(ball?.ball_index).toBe(3);
    expect(new Set(db.balls.map((row) => row.ball_index)).size).toBe(db.balls.length);
  });

  it('does not show a raw database error when a ball cannot be saved', async () => {
    const db = netLabDb({
      insertError: { code: '23505', message: 'duplicate key value violates unique constraint "net_lab_balls_session_id_ball_index_key"' },
    });
    db.seedSession();
    getRequestAuth.mockResolvedValue({ supabase: db, user: { id: 'user-1' } });
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = await prepare(
      json(`http://localhost/api/net-lab/sessions/${sessionId}/balls`, 'POST', { contentType: 'video/mp4' }),
      { params: Promise.resolve({ id: sessionId }) },
    );
    const body = await res.json() as { error?: string };
    spy.mockRestore();
    expect(res.status).toBe(400);
    expect(body.error).toBe('That did not work.');
    expect(JSON.stringify(body)).not.toMatch(/duplicate key|unique constraint|net_lab_balls/);
  });
});
