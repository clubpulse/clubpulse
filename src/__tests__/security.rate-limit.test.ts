import { databaseHit, enforceRateLimit, memoryHit, tooManyRequests, type Hit } from '@/lib/rate-limit';
import { clientIp, policyFor } from '@/lib/rate-limit/policies';
import { verifyTurnstile, TURNSTILE_VERIFY_URL } from '@/lib/captcha/turnstile';

const rateLimitRpc = jest.fn();
jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({ rpc: (...args: unknown[]) => rateLimitRpc(...args) }),
}));

const req = (pathname: string, method = 'POST', headers: Record<string, string> = { 'x-real-ip': '203.0.113.7' }) => ({
  method, nextUrl: { pathname }, headers: new Headers(headers),
});

describe('rate limit policies', () => {
  it('matches expensive and public routes by path and method only', () => {
    expect(policyFor('/api/enquiries', 'POST')?.name).toBe('enquiries');
    expect(policyFor('/api/enquiries', 'GET')).toBeNull();
    expect(policyFor('/api/ai/insights', 'POST')?.name).toBe('ai');
    expect(policyFor('/api/scores/pay', 'POST')?.name).toBe('scores');
    expect(policyFor('/api/scores/pay', 'GET')).toBeNull();
    expect(policyFor('/auth/callback', 'GET')?.name).toBe('auth');
    expect(policyFor('/auth/app-session', 'POST')?.name).toBe('auth');
  });

  it('does not limit the sign-in pages themselves, so a club on shared Wi-Fi can open them', () => {
    expect(policyFor('/auth/sign-in', 'GET')).toBeNull();
    expect(policyFor('/auth/sign-up', 'GET')).toBeNull();
    expect(policyFor('/auth/reset-password', 'GET')).toBeNull();
  });

  it('reads the caller address from platform headers', () => {
    expect(clientIp(new Headers({ 'x-real-ip': '198.51.100.1', 'x-forwarded-for': '1.1.1.1' }))).toBe('198.51.100.1');
    expect(clientIp(new Headers({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }))).toBe('203.0.113.9');
    expect(clientIp(new Headers())).toBe('unknown');
  });
});

describe('enforceRateLimit', () => {
  it('passes unlisted routes without counting', async () => {
    const hit = jest.fn<ReturnType<Hit>, Parameters<Hit>>();
    expect(await enforceRateLimit(req('/api/fixtures', 'GET'), null, hit)).toBeNull();
    expect(hit).not.toHaveBeenCalled();
  });

  it('counts per address and, when signed in, per account', async () => {
    const keys: string[] = [];
    await enforceRateLimit(req('/api/ai/insights'), 'user-1', async (key) => { keys.push(key); return { allowed: true }; });
    expect(keys).toEqual(['ai:ip:203.0.113.7', 'ai:user:user-1']);
    keys.length = 0;
    await enforceRateLimit(req('/api/ai/insights'), null, async (key) => { keys.push(key); return { allowed: true }; });
    expect(keys).toEqual(['ai:ip:203.0.113.7']);
  });

  it('answers 429 with Retry-After once a limit is hit', async () => {
    const res = await enforceRateLimit(req('/api/enquiries'), null, async () => ({ allowed: false, retryAfter: 42 }));
    expect(res?.status).toBe(429);
    expect(res?.headers.get('Retry-After')).toBe('42');
    expect(await res?.json()).toEqual({ error: expect.stringMatching(/too many/i) });
    expect(tooManyRequests(5).headers.get('Retry-After')).toBe('5');
  });

  it('trips on the 6th enquiry from one address in the memory fallback, not before', async () => {
    const hit: Hit = async (key, limit) => memoryHit(key, limit, 1_000_000);
    const results: Array<number | null> = [];
    for (let i = 0; i < 7; i++) results.push((await enforceRateLimit(req('/api/enquiries', 'POST', { 'x-real-ip': '192.0.2.55' }), null, hit))?.status ?? null);
    expect(results).toEqual([null, null, null, null, null, 429, 429]);
  });

  it('keeps one address from using up another one\'s allowance', async () => {
    const hit: Hit = async (key, limit) => memoryHit(key, limit, 2_000_000);
    for (let i = 0; i < 6; i++) await enforceRateLimit(req('/api/enquiries', 'POST', { 'x-real-ip': '192.0.2.1' }), null, hit);
    expect(await enforceRateLimit(req('/api/enquiries', 'POST', { 'x-real-ip': '192.0.2.2' }), null, hit)).toBeNull();
  });
});

describe('databaseHit', () => {
  const limit = { limit: 5, windowSeconds: 60 };

  it('logs a failing RPC once per instance and still falls back to memory', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    rateLimitRpc.mockResolvedValue({ data: null, error: { message: 'function public.rate_limit_hit does not exist' } });
    const first = await databaseHit('rate-limit-log-a', limit);
    const second = await databaseHit('rate-limit-log-a', limit);
    expect(first).toEqual({ allowed: true });
    expect(second).toEqual({ allowed: true });
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toMatch(/rate_limit_hit/);
    expect(String(error.mock.calls[0]?.[1])).toMatch(/does not exist/);
    expect(JSON.stringify(error.mock.calls)).not.toMatch(/rate-limit-log-a/);
    error.mockRestore();
  });

  it('does not log when the shared counter answers', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    rateLimitRpc.mockResolvedValue({ data: { allowed: false, retry_after: 9 }, error: null });
    expect(await databaseHit('rate-limit-log-b', limit)).toEqual({ allowed: false, retryAfter: 9 });
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe('Turnstile', () => {
  const original = process.env.TURNSTILE_SECRET_KEY;
  afterEach(() => { if (original === undefined) delete process.env.TURNSTILE_SECRET_KEY; else process.env.TURNSTILE_SECRET_KEY = original; });

  it('is skipped when no secret is configured, so local dev and tests work', async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    const fetcher = jest.fn();
    expect(await verifyTurnstile(null, '1.2.3.4', fetcher as never)).toBe(true);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('needs a token that Cloudflare accepts when configured', async () => {
    process.env.TURNSTILE_SECRET_KEY = 'test-secret-for-unit-test';
    const ok = jest.fn().mockResolvedValue({ json: async () => ({ success: true }) });
    const bad = jest.fn().mockResolvedValue({ json: async () => ({ success: false }) });
    expect(await verifyTurnstile(null, undefined, ok as never)).toBe(false);
    expect(await verifyTurnstile('tok', '1.2.3.4', ok as never)).toBe(true);
    expect(ok.mock.calls[0][0]).toBe(TURNSTILE_VERIFY_URL);
    expect(await verifyTurnstile('tok', undefined, bad as never)).toBe(false);
    expect(await verifyTurnstile('tok', undefined, (async () => { throw new Error('offline'); }) as never)).toBe(false);
  });
});
