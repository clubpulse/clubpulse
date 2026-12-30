// RC1-C: a health platform is closed to juniors; the phone's own pedometer is unchanged.
const mockRefuse = jest.fn();
jest.mock('@/lib/wellness/eligibility-server', () => ({ refuseIfWellnessDenied: (...a: unknown[]) => mockRefuse(...a) }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }));
jest.mock('@/lib/supabase/request-auth', () => ({
  getRequestAuth: async (req: { headers: Headers }) => ({
    supabase: { from: () => { throw new Error('reached-database'); } },
    user: req.headers.get('x-test-user') ? { id: req.headers.get('x-test-user') } : null,
  }),
}));

import { NextRequest, NextResponse } from 'next/server';
import { POST } from '@/app/api/steps/sync/route';

const today = new Date().toISOString().slice(0, 10);
const call = (source: string, user?: string) =>
  POST(new NextRequest('http://localhost/api/steps/sync', { method: 'POST', headers: user ? { 'x-test-user': user } : {}, body: JSON.stringify({ stepCount: 4000, logDate: today, source }) }));

beforeEach(() => { mockRefuse.mockReset(); mockRefuse.mockResolvedValue(null); });

describe('steps sync and junior accounts', () => {
  it('turns away anyone who is not signed in before any policy lookup', async () => {
    expect((await call('apple_health')).status).toBe(401);
    expect(mockRefuse).not.toHaveBeenCalled();
  });
  it('returns the Wellness refusal for a health platform source', async () => {
    mockRefuse.mockResolvedValue(NextResponse.json({ error: 'x', reason: 'not_available_to_juniors', wellness: true }, { status: 403 }));
    for (const s of ['apple_health', 'health_connect', 'google_fit']) expect((await call(s, 'kid')).status).toBe(403);
    expect(mockRefuse).toHaveBeenCalledWith('kid', 'health_integrations');
  });
  it('does not apply the health-platform rule to the phone pedometer', async () => {
    await expect(call('expo_sensors', 'kid')).rejects.toThrow('reached-database');
    expect(mockRefuse).not.toHaveBeenCalled();
  });
});
