/** @jest-environment node */
jest.mock('server-only', () => ({}), { virtual: true });
const getRequestAuth = jest.fn();
const loadOverview = jest.fn();
let enabled = true;
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => getRequestAuth(...a) }));
jest.mock('@/lib/flags', () => ({ netLabContestEnabled: () => enabled }));
jest.mock('@/lib/net-lab/contest/overview', () => ({ loadOverview: (...a: unknown[]) => loadOverview(...a) }));
jest.mock('@/lib/net-lab/contest/overview-names', () => ({ opponentNames: jest.fn() }));
import { NextRequest } from 'next/server';
import { GET } from '@/app/api/net-lab/contest/overview/route';

const req = () => new NextRequest('http://localhost/api/net-lab/contest/overview');
beforeEach(() => { enabled = true; jest.clearAllMocks(); });

describe('GET /api/net-lab/contest/overview', () => {
  it('is a 404 while the flag is off', async () => {
    enabled = false;
    expect((await GET(req())).status).toBe(404);
    expect(getRequestAuth).not.toHaveBeenCalled();
  });
  it('is a 401 with no signed-in player, and reads nothing', async () => {
    getRequestAuth.mockResolvedValue({ supabase: {}, user: null });
    expect((await GET(req())).status).toBe(401);
    expect(loadOverview).not.toHaveBeenCalled();
  });
  it("reads with the caller's own client and own id, never an id from the request", async () => {
    const supabase = { tag: 'callers-client' };
    getRequestAuth.mockResolvedValue({ supabase, user: { id: 'me' } });
    loadOverview.mockResolvedValue({ recent: [] });
    const res = await GET(new NextRequest('http://localhost/api/net-lab/contest/overview?userId=someone-else'));
    expect(res.status).toBe(200);
    expect(loadOverview.mock.calls[0][0]).toBe(supabase);
    expect(loadOverview.mock.calls[0][1]).toBe('me');
    expect(res.headers.get('cache-control')).toMatch(/no-store/);
    expect(await res.json()).toEqual({ data: { recent: [] } });
  });
  it('returns data: null when there is nothing yet', async () => {
    getRequestAuth.mockResolvedValue({ supabase: {}, user: { id: 'me' } });
    loadOverview.mockResolvedValue(null);
    expect(await (await GET(req())).json()).toEqual({ data: null });
  });
});
