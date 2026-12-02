import { z } from 'zod';
import { parseBody } from '@/lib/utils/http';

const USER = 'aaaaaaaa-0000-0000-0000-000000000001';
const OTHER = 'bbbbbbbb-0000-0000-0000-000000000002';
const CLUB = 'cccccccc-0000-0000-0000-000000000003';
const OTHER_CLUB = 'dddddddd-0000-0000-0000-000000000004';

const adminRpc = jest.fn();
const userRpc = jest.fn();
let sessionUser: { id: string } | null = { id: USER };
let platformAdmin = false;
const clubAdmins = new Set<string>();
const members = new Set<string>();

jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({ rpc: (...args: unknown[]) => adminRpc(...args) }),
}));
jest.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: sessionUser } }) },
    rpc: (...args: unknown[]) => userRpc(...args),
    from: () => {
      const chain: Record<string, unknown> = {};
      chain.select = () => chain; chain.eq = () => chain; chain.or = () => chain; chain.single = async () => ({ data: null });
      chain.maybeSingle = async () => ({ data: null });
      return chain;
    },
  }),
}));
jest.mock('@/lib/auth/admin', () => ({
  isPlatformAdmin: () => platformAdmin,
  isClubAdmin: async (userId: string, clubId: string) => clubAdmins.has(`${userId}:${clubId}`),
}));
jest.mock('@/lib/scores/context', () => ({
  isActiveMember: async (userId: string, clubId: string) => members.has(`${userId}:${clubId}`),
}));
jest.mock('@/lib/auth/server', () => ({ requireUser: async () => sessionUser }));
jest.mock('@/lib/profile/lookup', () => ({ clubNameCards: async () => new Map() }));

import { awardBadge, checkAndAwardBadges } from '@/lib/actions/badges';
import { triggerFormRecalc } from '@/lib/actions/form';
import { calculatePulseScore } from '@/lib/actions/pulse-score';

beforeEach(() => {
  adminRpc.mockReset();
  userRpc.mockReset();
  adminRpc.mockResolvedValue({ data: { ok: true, badge: 'x', score: 1, week: 'w' }, error: null });
  clubAdmins.clear();
  members.clear();
  platformAdmin = false;
  sessionUser = { id: USER };
});

describe('server actions check who is calling before using a definer function', () => {
  it('awardBadge: signed-out, ordinary player and a club admin of another club are refused; the club admin is allowed', async () => {
    sessionUser = null;
    expect((await awardBadge(OTHER, 'century-scores', CLUB)).success).toBe(false);
    sessionUser = { id: USER };
    expect((await awardBadge(USER, 'century-scores', CLUB)).success).toBe(false);
    clubAdmins.add(`${USER}:${OTHER_CLUB}`);
    expect((await awardBadge(OTHER, 'century-scores', CLUB)).success).toBe(false);
    expect(adminRpc).not.toHaveBeenCalled();
    expect(userRpc).not.toHaveBeenCalled();
    clubAdmins.add(`${USER}:${CLUB}`);
    expect((await awardBadge(OTHER, 'century-scores', CLUB)).success).toBe(true);
    expect(adminRpc).toHaveBeenCalledWith('award_badge', expect.objectContaining({ p_club_id: CLUB }));
    expect(userRpc).not.toHaveBeenCalled();
  });

  it('checkAndAwardBadges: an active member can run it for themselves, not for someone else', async () => {
    members.add(`${USER}:${CLUB}`);
    expect((await checkAndAwardBadges(OTHER, CLUB)).success).toBe(false);
    expect(adminRpc).not.toHaveBeenCalled();
    expect((await checkAndAwardBadges(USER, CLUB)).success).toBe(true);
  });

  it('checkAndAwardBadges: a player cannot award badges for a club they do not belong to', async () => {
    members.add(`${USER}:${OTHER_CLUB}`);
    const result = await checkAndAwardBadges(USER, CLUB);
    expect(result).toEqual({ success: false, error: 'Not allowed' });
    expect(adminRpc).not.toHaveBeenCalled();
    expect(userRpc).not.toHaveBeenCalled();
  });

  it('triggerFormRecalc: an active member for themselves, or a club admin of that club', async () => {
    expect((await triggerFormRecalc(OTHER, CLUB)).success).toBe(false);
    expect(adminRpc).not.toHaveBeenCalled();
    expect(userRpc).not.toHaveBeenCalled();
    members.add(`${USER}:${CLUB}`);
    expect((await triggerFormRecalc(USER, CLUB)).success).toBe(true);
    expect(adminRpc).toHaveBeenCalledWith('recalculate_form', expect.objectContaining({ p_user_id: USER, p_club_id: CLUB }));
    expect(userRpc).not.toHaveBeenCalled();
    clubAdmins.add(`${USER}:${CLUB}`);
    expect((await triggerFormRecalc(OTHER, CLUB)).success).toBe(true);
  });

  it('triggerFormRecalc: a player cannot recalculate form for a club they do not belong to', async () => {
    members.add(`${USER}:${OTHER_CLUB}`);
    const result = await triggerFormRecalc(USER, CLUB);
    expect(result).toEqual({ success: false, error: 'Not allowed' });
    expect(adminRpc).not.toHaveBeenCalled();
    expect(userRpc).not.toHaveBeenCalled();
  });

  it('a platform admin may run both for a club they are not a member of', async () => {
    platformAdmin = true;
    expect((await checkAndAwardBadges(USER, CLUB)).success).toBe(true);
    expect((await triggerFormRecalc(OTHER, CLUB)).success).toBe(true);
    expect(adminRpc).toHaveBeenCalledWith('recalculate_form', expect.objectContaining({ p_user_id: OTHER, p_club_id: CLUB }));
  });

  it('calculatePulseScore: club admin of that club only', async () => {
    expect((await calculatePulseScore(CLUB)).success).toBe(false);
    expect(adminRpc).not.toHaveBeenCalled();
    expect(userRpc).not.toHaveBeenCalled();
    clubAdmins.add(`${USER}:${CLUB}`);
    expect((await calculatePulseScore(CLUB)).success).toBe(true);
    expect(adminRpc).toHaveBeenCalledWith('calculate_pulse_score', { p_club_id: CLUB });
    expect(userRpc).not.toHaveBeenCalled();
  });
});

describe('parseBody', () => {
  const schema = z.object({ club_id: z.guid(), scores_amount: z.coerce.number().int().min(1) });
  const req = (body: unknown) => new Request('http://localhost/x', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) });

  it('returns typed data and drops unknown keys', async () => {
    const out = await parseBody(req({ club_id: CLUB, scores_amount: '5', extra: 'x' }), schema);
    expect('data' in out).toBe(true);
    if ('data' in out) expect(JSON.parse(JSON.stringify(out.data))).toEqual({ club_id: CLUB, scores_amount: 5 });
  });

  it('answers 400 with the given message for bad, missing or non-JSON input', async () => {
    for (const bad of [{ club_id: 'nope', scores_amount: 5 }, { club_id: CLUB }, { club_id: CLUB, scores_amount: 1.5 }, 'not json', null]) {
      const out = await parseBody(req(bad as never), schema, 'bad input');
      expect('response' in out).toBe(true);
      if ('response' in out) {
        expect(out.response.status).toBe(400);
        expect(await out.response.json()).toEqual({ error: 'bad input' });
      }
    }
  });
});
