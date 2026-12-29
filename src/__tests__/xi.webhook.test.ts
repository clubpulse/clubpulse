/** @jest-environment node */
import { createHmac } from 'node:crypto';
import { NextRequest } from 'next/server';

const awardXi = jest.fn();
const maybeSingle = jest.fn();
jest.mock('@/lib/xi/scores', () => ({
  awardXi: (...a: unknown[]) => awardXi(...a),
  XI_EVENT_SOURCES: { contest_entered: 'xi_contest_entered', contest_top_25: 'xi_contest_top_25', contest_top_3: 'xi_contest_top_3', contest_winner: 'xi_contest_winner' },
}));
jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }) }),
}));

import { POST } from '@/app/api/xi/webhook/route';
import { signatureMatches } from '@/lib/xi/webhook-signature';

const SECRET = 'whsec';
const sign = (raw: string) => `sha256=${createHmac('sha256', SECRET).update(raw).digest('hex')}`;
const call = (body: unknown, sig?: string | null) => {
  const raw = typeof body === 'string' ? body : JSON.stringify(body);
  return POST(new NextRequest('http://localhost/api/xi/webhook', { method: 'POST', body: raw, headers: sig === null ? {} : { 'x-xi-signature': sig ?? sign(raw) } }));
};
const ev = (over: Record<string, unknown> = {}) => ({ event_id: 'e1', event_type: 'contest_entered', xi_user_id: 'xi1', contest_id: 'c1', is_prize_contest: false, ...over });

beforeEach(() => {
  awardXi.mockReset();
  maybeSingle.mockReset();
  process.env.XI_WEBHOOK_SECRET = SECRET;
  maybeSingle.mockResolvedValue({ data: { id: 'u1' }, error: null });
  awardXi.mockResolvedValue({ ok: true, amount: 2 });
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('POST /api/xi/webhook', () => {
  it('rejects a missing or wrong signature', async () => {
    expect((await call(ev(), null)).status).toBe(401);
    expect((await call(ev(), 'sha256=' + '0'.repeat(64))).status).toBe(401);
    expect((await call(ev(), 'nope')).status).toBe(401);
    expect(awardXi).not.toHaveBeenCalled();
  });

  it('fails closed when the secret is not set', async () => {
    delete process.env.XI_WEBHOOK_SECRET;
    expect((await call(ev())).status).toBe(500);
  });

  it('credits Scores once per event_id with the event reference', async () => {
    const r = await call(ev({ event_type: 'contest_winner', event_id: 'evt-9' }));
    expect(r.status).toBe(200);
    expect(awardXi).toHaveBeenCalledWith('u1', 'xi_contest_winner', 'evt-9', { adultOnly: false });
  });

  it('asks for the 18+ check on prize contests', async () => {
    await call(ev({ is_prize_contest: true }));
    expect(awardXi).toHaveBeenCalledWith('u1', 'xi_contest_entered', 'e1', { adultOnly: true });
  });

  it('answers 200 skipped for unknown users, club admins and locked or junior accounts', async () => {
    maybeSingle.mockResolvedValueOnce({ data: null, error: null });
    expect(await (await call(ev())).json()).toEqual({ ok: true, skipped: 'unknown_user' });
    awardXi.mockResolvedValueOnce({ ok: false, skipped: 'club_admin' });
    expect(await (await call(ev())).json()).toEqual({ ok: true, skipped: 'club_admin' });
    awardXi.mockResolvedValueOnce({ ok: false, skipped: 'adults_only' });
    expect(await (await call(ev({ is_prize_contest: true }))).json()).toEqual({ ok: true, skipped: 'adults_only' });
  });

  it('treats a repeat event as a harmless duplicate', async () => {
    awardXi.mockResolvedValueOnce({ ok: false, error: 'already_awarded' });
    const r = await call(ev());
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, duplicate: true });
  });

  it('rejects unknown event types and bad bodies', async () => {
    expect((await call(ev({ event_type: 'bogus' }))).status).toBe(400);
    expect((await call(ev({ event_id: '' }))).status).toBe(400);
    expect((await call('not json')).status).toBe(400);
  });

  it('reports 500 when Scores could not be credited so The XI retries', async () => {
    awardXi.mockResolvedValueOnce({ ok: false, error: 'boom' });
    expect((await call(ev())).status).toBe(500);
  });

  it('signatureMatches is exact', () => {
    expect(signatureMatches('x', sign('x'), SECRET)).toBe(true);
    expect(signatureMatches('y', sign('x'), SECRET)).toBe(false);
  });
});
