const getRequestAuth = jest.fn();
const getJuniorForParent = jest.fn();
const insert = jest.fn();
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => getRequestAuth(...a) }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: () => ({ insert: (...a: unknown[]) => insert(...a) }) }) }));
jest.mock('@/lib/account/lock', () => ({ refuseIfLocked: async () => null, accountLockFor: async () => ({ junior: false }) }));
jest.mock('@/lib/mobile/club-data', () => ({ getJuniorForParent: (...a: unknown[]) => getJuniorForParent(...a), isUuid: (v: string) => /^[0-9a-f-]{36}$/i.test(v) }));
import { NextRequest } from 'next/server';
import { POST as consent } from '@/app/api/home/consent/route';
import { GET as chatGet, POST as chatPost } from '@/app/api/chat/coach/route';

const CHILD = '11111111-1111-1111-1111-111111111111';
const post = (url: string, body: unknown) => new NextRequest(`http://x${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });

beforeEach(() => { jest.clearAllMocks(); delete process.env.COACH_CHAT_ENABLED; getRequestAuth.mockResolvedValue({ user: { id: 'p1' } }); insert.mockResolvedValue({ error: null }); });

describe('POST /api/home/consent', () => {
  it('needs sign-in and a valid choice', async () => {
    getRequestAuth.mockResolvedValue({ user: null });
    expect((await consent(post('/api/home/consent', { child: CHILD, action: 'pause' }))).status).toBe(401);
    getRequestAuth.mockResolvedValue({ user: { id: 'p1' } });
    expect((await consent(post('/api/home/consent', { child: 'x', action: 'pause' }))).status).toBe(400);
    expect((await consent(post('/api/home/consent', { child: CHILD, action: 'delete' }))).status).toBe(400);
  });
  it('refuses a child who is not theirs, writing nothing', async () => {
    getJuniorForParent.mockResolvedValue(null);
    expect((await consent(post('/api/home/consent', { child: CHILD, action: 'withdraw' }))).status).toBe(404);
    expect(insert).not.toHaveBeenCalled();
  });
  it('records a pause as a withdrawal marked paused', async () => {
    getJuniorForParent.mockResolvedValue({ id: CHILD });
    const res = await consent(post('/api/home/consent', { child: CHILD, action: 'pause' }));
    expect(await res.json()).toEqual({ ok: true, state: 'paused' });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ child_id: CHILD, parent_id: 'p1', consent_type: 'general_participation', action: 'withdrawn', notes: 'paused' }));
  });
});

describe('Ask my coach', () => {
  it('is closed unless COACH_CHAT_ENABLED is on', async () => {
    expect((await chatGet(new NextRequest(`http://x/api/chat/coach?with=${CHILD}`))).status).toBe(404);
    expect((await chatPost(post('/api/chat/coach', { to: CHILD, body: 'hi' }))).status).toBe(404);
    expect(insert).not.toHaveBeenCalled();
  });
});
