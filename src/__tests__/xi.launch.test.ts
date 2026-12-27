/** @jest-environment node */
import { NextRequest } from 'next/server';

const getRequestAuth = jest.fn();
const accountLockFor = jest.fn();
const ensureXiLink = jest.fn();
const xiCreateSsoLink = jest.fn();
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => getRequestAuth(...a) }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }));
jest.mock('@/lib/account/lock', () => ({ accountLockFor: (...a: unknown[]) => accountLockFor(...a) }));
jest.mock('@/lib/xi/link', () => ({ ensureXiLink: (...a: unknown[]) => ensureXiLink(...a) }));
jest.mock('@/lib/xi/client', () => ({
  xiCreateSsoLink: (...a: unknown[]) => xiCreateSsoLink(...a),
  xiPublicUrl: () => 'https://www.the-xi.app',
}));
jest.mock('@/lib/xi/embed', () => jest.requireActual('@/lib/xi/embed'));

import { GET } from '@/app/api/xi/launch/route';

const get = (qs = '') => GET(new NextRequest(`http://localhost/api/xi/launch${qs}`));

beforeEach(() => {
  [getRequestAuth, accountLockFor, ensureXiLink, xiCreateSsoLink].forEach((m) => m.mockReset());
  getRequestAuth.mockResolvedValue({ user: { id: 'u1', email: 'a@b.co' } });
  accountLockFor.mockResolvedValue({ locked: false, junior: false });
  ensureXiLink.mockResolvedValue({ xiUserId: 'xi1', email: 'a@b.co', justLinked: true });
  xiCreateSsoLink.mockResolvedValue({ launch_url: 'https://www.the-xi.app/auth/shiftup-sso?token=t', expires_in: 60 });
});

describe('GET /api/xi/launch', () => {
  it('sends signed-out people to sign in (json: 401)', async () => {
    getRequestAuth.mockResolvedValue({ user: null });
    const r = await get();
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toContain('/auth/sign-in');
    expect((await get('?format=json')).status).toBe(401);
    expect(ensureXiLink).not.toHaveBeenCalled();
  });

  it('links on first click and redirects to The XI with the single-use link', async () => {
    const r = await get();
    expect(ensureXiLink).toHaveBeenCalledWith('u1', 'a@b.co');
    expect(xiCreateSsoLink).toHaveBeenCalledWith('xi1', 'a@b.co', undefined);
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toBe('https://www.the-xi.app/auth/shiftup-sso?token=t');
  });

  it('returns the link as JSON for the phone app', async () => {
    const r = await get('?format=json');
    expect(await r.json()).toEqual({ launch_url: 'https://www.the-xi.app/auth/shiftup-sso?token=t' });
  });

  it('appends embed=shiftup when SHIFTUP is showing The XI inside the app', async () => {
    const r = await get('?format=json&embed=shiftup');
    expect(await r.json()).toEqual({ launch_url: 'https://www.the-xi.app/auth/shiftup-sso?token=t&embed=shiftup' });
    const redirected = await get('?embed=shiftup');
    expect(redirected.headers.get('location')).toBe('https://www.the-xi.app/auth/shiftup-sso?token=t&embed=shiftup');
  });

  it('only forwards same-site paths', async () => {
    await get('?to=/contests');
    expect(xiCreateSsoLink).toHaveBeenLastCalledWith('xi1', 'a@b.co', '/contests');
    await get('?to=//evil.com');
    expect(xiCreateSsoLink).toHaveBeenLastCalledWith('xi1', 'a@b.co', undefined);
    await get('?to=https://evil.com');
    expect(xiCreateSsoLink).toHaveBeenLastCalledWith('xi1', 'a@b.co', undefined);
  });

  it('keeps under-18s and locked accounts out', async () => {
    accountLockFor.mockResolvedValueOnce({ locked: true, junior: true });
    expect((await get('?format=json')).status).toBe(403);
    accountLockFor.mockResolvedValueOnce({ locked: false, junior: true });
    expect((await get('?format=json')).status).toBe(403);
    expect(ensureXiLink).not.toHaveBeenCalled();
  });

  it('falls back calmly when The XI cannot be reached', async () => {
    xiCreateSsoLink.mockResolvedValueOnce(null);
    expect((await get('?format=json')).status).toBe(503);
    ensureXiLink.mockResolvedValueOnce(null);
    const r = await get();
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toBe('https://www.the-xi.app/');
  });
});
