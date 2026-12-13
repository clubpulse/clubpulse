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
import { PATCH as patchBall } from '@/app/api/net-lab/balls/[id]/route';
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
