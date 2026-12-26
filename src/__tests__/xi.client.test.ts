/** @jest-environment node */
import { xiCreateUser, xiCreateSsoLink, xiSyncPerformance, xiPublicUrl } from '@/lib/xi/client';

const fetchMock = jest.fn();
const res = (status: number, body: unknown) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

beforeEach(() => {
  fetchMock.mockReset();
  (global as unknown as { fetch: unknown }).fetch = fetchMock;
  process.env.XI_API_KEY = 'k';
  delete process.env.XI_API_BASE_URL;
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('xi client', () => {
  it('defaults to the live XI site', () => {
    expect(xiPublicUrl()).toBe('https://www.the-xi.app');
  });

  it('createUser sends both ids and treats 200, 201 and 409 with an id as linked', async () => {
    for (const status of [200, 201, 409]) {
      fetchMock.mockResolvedValueOnce(res(status, { xi_user_id: 'xi-1', already_existed: status !== 201 }));
      const r = await xiCreateUser({ shiftup_user_id: 'u1', name: 'A', email: 'a@b.co' });
      expect(r?.xi_user_id).toBe('xi-1');
    }
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://www.the-xi.app/api/xi/users/create');
    const body = JSON.parse(init.body);
    expect(body.shiftup_user_id).toBe('u1');
    expect(body.clubpulse_user_id).toBe('u1');
    expect(init.headers.Authorization).toBe('Bearer k');
  });

  it('createUser returns null on a 409 without an id, on 500, and on network failure', async () => {
    fetchMock.mockResolvedValueOnce(res(409, { error: 'exists' }));
    expect(await xiCreateUser({ shiftup_user_id: 'u', name: 'A', email: 'a@b.co' })).toBeNull();
    fetchMock.mockResolvedValueOnce(res(500, {}));
    expect(await xiCreateUser({ shiftup_user_id: 'u', name: 'A', email: 'a@b.co' })).toBeNull();
    fetchMock.mockRejectedValueOnce(new Error('down'));
    expect(await xiCreateUser({ shiftup_user_id: 'u', name: 'A', email: 'a@b.co' })).toBeNull();
  });

  it('syncPerformance posts the flat schema to /api/xi/matches/performance', async () => {
    fetchMock.mockResolvedValueOnce(res(200, { fantasy_points: 10, rewards_points: 1, new_wallet_balance: 5, tier_multiplier: 1, breakdown: {} }));
    const r = await xiSyncPerformance({ xi_user_id: 'x', match_id: 'm', match_date: '2026-12-01', runs_scored: 30, wickets: 1, player_of_match: false });
    expect(r?.fantasy_points).toBe(10);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://www.the-xi.app/api/xi/matches/performance');
    expect(JSON.parse(init.body)).toEqual({ xi_user_id: 'x', match_id: 'm', match_date: '2026-12-01', runs_scored: 30, wickets: 1, player_of_match: false });
  });

  it('createSsoLink posts to /api/xi/sso/token and only accepts an https launch_url', async () => {
    fetchMock.mockResolvedValueOnce(res(200, { launch_url: 'https://www.the-xi.app/auth/shiftup-sso?token=t', expires_in: 60 }));
    const r = await xiCreateSsoLink('x', 'a@b.co', '/contests');
    expect(r?.launch_url).toContain('shiftup-sso');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://www.the-xi.app/api/xi/sso/token');
    expect(JSON.parse(init.body)).toEqual({ xi_user_id: 'x', email: 'a@b.co', redirect_path: '/contests' });
    fetchMock.mockResolvedValueOnce(res(200, { launch_url: 'http://evil' }));
    expect(await xiCreateSsoLink('x', 'a@b.co')).toBeNull();
  });
});
