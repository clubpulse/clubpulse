const getCurrentUser = jest.fn();
const createSignedUrls = jest.fn();
jest.mock('@/lib/auth/server', () => ({ getCurrentUser: (...a: unknown[]) => getCurrentUser(...a) }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ storage: { from: () => ({ createSignedUrls: (...a: unknown[]) => createSignedUrls(...a) }) } }) }));
jest.mock('next/navigation', () => ({ notFound: () => { throw new Error('NEXT_NOT_FOUND'); } }));

import { GET } from '@/app/api/lab/3d/assets/route';
import { ALL_PATHS } from '@/lib/research-lab/assets';

const STAGING = { VERCEL_ENV: 'preview', RESEARCH_LAB_ENABLED: 'true', NEXT_PUBLIC_SUPABASE_URL: 'https://setoryyizfqdfdpswpwl.supabase.co', RESEARCH_LAB_ALLOWED_USER_IDS: 'founder', RESEARCH_LAB_ALLOWED_EMAILS: '' };
const saved = { ...process.env };
const setEnv = (e: Record<string, string>) => { process.env = { ...saved, ...e } as NodeJS.ProcessEnv; };
afterAll(() => { process.env = saved; });

describe('GET /api/lab/3d/assets', () => {
  beforeEach(() => {
    createSignedUrls.mockResolvedValue({ data: ALL_PATHS.map((p) => ({ path: p, signedUrl: `https://signed.example/${p}?t=1`, error: null })), error: null });
  });

  it('404s on production and never asks for signed links', async () => {
    setEnv({ ...STAGING, VERCEL_ENV: 'production' }); getCurrentUser.mockResolvedValue({ id: 'founder' });
    const r = await GET();
    expect(r.status).toBe(404);
    expect(createSignedUrls).not.toHaveBeenCalled();
  });
  it('404s for a user who is not on the list', async () => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue({ id: 'someone', email: 'a@b.c' });
    expect((await GET()).status).toBe(404);
    expect(createSignedUrls).not.toHaveBeenCalled();
  });
  it('404s when signed out', async () => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue(null);
    expect((await GET()).status).toBe(404);
    expect(createSignedUrls).not.toHaveBeenCalled();
  });
  it('404s against the production database even for a listed user', async () => {
    setEnv({ ...STAGING, NEXT_PUBLIC_SUPABASE_URL: 'https://nzdejcuvqpebmcqahups.supabase.co' }); getCurrentUser.mockResolvedValue({ id: 'founder' });
    expect((await GET()).status).toBe(404);
    expect(createSignedUrls).not.toHaveBeenCalled();
  });
  it('returns the 8 signed links, private and not indexed, for a listed user on staging', async () => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue({ id: 'founder' });
    const r = await GET();
    expect(r.status).toBe(200);
    expect(r.headers.get('Cache-Control')).toBe('private, no-store');
    expect(r.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(createSignedUrls).toHaveBeenCalledWith(ALL_PATHS, 600);
    const body = await r.json();
    expect(body.expiresIn).toBe(600);
    const all = [body.urls.index, body.urls.clip, ...Object.values(body.urls.gvhmr), ...Object.values(body.urls.anny)] as string[];
    expect(all).toHaveLength(8);
    expect(new Set(all).size).toBe(8);
    expect(body.urls.clip).toContain('bumrah-c01/clip.mp4');
    expect(body.urls.anny.verts).toContain('anny/verts.i16.bin');
  });
  it('fails closed (502) if storage returns an error, without leaking detail', async () => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue({ id: 'founder' });
    createSignedUrls.mockResolvedValue({ data: null, error: { message: 'secret detail' } });
    const r = await GET();
    expect(r.status).toBe(502);
    expect(await r.text()).not.toContain('secret detail');
  });
});
