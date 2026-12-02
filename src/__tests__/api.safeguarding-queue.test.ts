const getRequestAuth = jest.fn();
const calls: Array<{ table: string; op: string; arg?: unknown }> = [];
let plan: Record<string, unknown> = {};
const builder = (table: string) => {
  const b: Record<string, unknown> = {};
  const chain = () => b;
  for (const m of ['select', 'eq', 'in', 'order', 'limit', 'neq']) b[m] = chain;
  b.insert = (arg: unknown) => { calls.push({ table, op: 'insert', arg }); return Promise.resolve({ error: null }); };
  b.update = (arg: unknown) => { calls.push({ table, op: 'update', arg }); return { eq: () => Promise.resolve({ error: null }) }; };
  b.maybeSingle = () => Promise.resolve({ data: plan[table] ?? null });
  (b as { then: unknown }).then = (res: (v: unknown) => unknown) => res({ data: plan[`${table}:list`] ?? [] });
  return b;
};
const adminIds = jest.fn();
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => getRequestAuth(...a) }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: builder }) }));
jest.mock('@/lib/mobile/club-data', () => ({ getAdminClubIds: (...a: unknown[]) => adminIds(...a), isUuid: (v: string) => /^[0-9a-f-]{36}$/i.test(v) }));
import { NextRequest } from 'next/server';
import { POST as report } from '@/app/api/safeguarding/report/route';
import { GET as queue, PATCH as move } from '@/app/api/safeguarding/queue/route';

const ID = '11111111-1111-1111-1111-111111111111';
const req = (url: string, method: string, body?: unknown) => new NextRequest(`http://x${url}`, { method, ...(body ? { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : {}) });
beforeEach(() => { calls.length = 0; plan = {}; jest.clearAllMocks(); getRequestAuth.mockResolvedValue({ user: { id: 'u1' } }); });

describe('POST /api/safeguarding/report', () => {
  it('needs sign-in, a category and some detail', async () => {
    getRequestAuth.mockResolvedValue({ user: null });
    expect((await report(req('/r', 'POST', { category: 'injury', description: 'long enough text' }))).status).toBe(401);
    getRequestAuth.mockResolvedValue({ user: { id: 'u1' } });
    expect((await report(req('/r', 'POST', { category: 'nope', description: 'long enough text' }))).status).toBe(400);
    expect((await report(req('/r', 'POST', { category: 'injury', description: 'short' }))).status).toBe(400);
  });
  it('refuses a child who is not theirs', async () => {
    expect((await report(req('/r', 'POST', { category: 'injury', description: 'long enough text', child: ID }))).status).toBe(404);
  });
  it('tells someone with no club who to contact, saving nothing', async () => {
    const res = await report(req('/r', 'POST', { category: 'welfare_concern', description: 'long enough text' }));
    expect(res.status).toBe(409); expect((await res.json()).noClub).toBe(true); expect(calls.filter((c) => c.op === 'insert')).toHaveLength(0);
  });
  it('files a welfare concern at medium severity in their club', async () => {
    plan['club_members:list'] = [{ club_id: 'c1' }];
    expect((await report(req('/r', 'POST', { category: 'welfare_concern', description: 'long enough text' }))).status).toBe(200);
    expect(calls.find((c) => c.op === 'insert')?.arg).toMatchObject({ club_id: 'c1', reported_by: 'u1', severity: 'medium', category: 'welfare_concern', child_id: null });
  });
});

describe('safeguarding queue', () => {
  it('is for club admins only', async () => {
    adminIds.mockResolvedValue([]);
    expect((await queue(req('/q', 'GET'))).status).toBe(403);
    expect((await move(req('/q', 'PATCH', { id: ID, status: 'resolved' }))).status).toBe(403);
  });
  it('lists open concerns for an admin', async () => {
    adminIds.mockResolvedValue(['c1']); plan['safeguarding_incidents:list'] = [{ id: ID }];
    expect((await (await queue(req('/q', 'GET'))).json()).incidents).toHaveLength(1);
  });
  it('moves only a concern in their own club, and stamps resolved', async () => {
    adminIds.mockResolvedValue(['c1']);
    expect((await move(req('/q', 'PATCH', { id: ID, status: 'resolved' }))).status).toBe(404);
    plan.safeguarding_incidents = { id: ID };
    expect((await move(req('/q', 'PATCH', { id: ID, status: 'bogus' }))).status).toBe(400);
    expect((await move(req('/q', 'PATCH', { id: ID, status: 'resolved' }))).status).toBe(200);
    const u = calls.find((c) => c.op === 'update')?.arg as { status: string; resolved_at: string | null; assigned_to: string };
    expect(u).toMatchObject({ status: 'resolved', assigned_to: 'u1' }); expect(u.resolved_at).toBeTruthy();
  });
});
