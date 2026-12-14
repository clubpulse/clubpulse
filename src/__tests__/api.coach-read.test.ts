const getRequestAuth = jest.fn();
let plan: Record<string, unknown[]> = {};
const builder = (table: string) => {
  const b: Record<string, unknown> = {};
  const chain = () => b;
  for (const m of ['select', 'eq', 'in', 'order', 'limit', 'neq']) b[m] = chain;
  (b as { then: unknown }).then = (res: (v: unknown) => unknown) => res({ data: plan[table] ?? [] });
  return b;
};
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => getRequestAuth(...a) }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: builder }) }));
jest.mock('@/lib/account/lock', () => ({ refuseIfLocked: async () => null }));
import { NextRequest } from 'next/server';
import { GET as sessions } from '@/app/api/coach/sessions/route';
import { GET as threads } from '@/app/api/coach/threads/route';

const req = (u: string) => new NextRequest(`http://x${u}`);
beforeEach(() => { plan = {}; getRequestAuth.mockResolvedValue({ user: { id: 'c1' } }); process.env.COACH_CHAT_ENABLED = 'true'; });

describe('coach read routes', () => {
  it('need sign-in', async () => {
    getRequestAuth.mockResolvedValue({ user: null });
    expect((await sessions(req('/s'))).status).toBe(401);
    expect((await threads(req('/t'))).status).toBe(401);
  });
  it('are for coaches only', async () => {
    expect((await sessions(req('/s'))).status).toBe(403);
    expect((await threads(req('/t'))).status).toBe(403);
  });
  it('threads stay closed until chat is on', async () => {
    process.env.COACH_CHAT_ENABLED = 'false';
    expect((await threads(req('/t'))).status).toBe(404);
  });
  it('sessions show an under-18 by first name until the DBS check is valid', async () => {
    plan = { coach_profiles: [{ id: 'p' }], dbs_checks: [], profiles: [{ id: 'k1', full_name: 'Sam Jones' }], club_members: [{ user_id: 'k1', is_junior: true }],
      coaching_bookings: [{ id: 'b1', player_user_id: 'k1', session_date: '2026-12-20', session_time: '10:00', status: 'confirmed', scores_paid: 5, listing: { title: 'Nets' } }] };
    const body = await (await sessions(req('/s'))).json();
    expect(body.access).toBe('limited');
    expect(body.sessions[0].player).toBe('Sam');
  });
});
