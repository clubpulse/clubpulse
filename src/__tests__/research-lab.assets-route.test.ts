const getCurrentUser = jest.fn();
const createSignedUrls = jest.fn();
const download = jest.fn();
jest.mock('@/lib/auth/server', () => ({ getCurrentUser: (...a: unknown[]) => getCurrentUser(...a) }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ storage: { from: () => ({ createSignedUrls: (...a: unknown[]) => createSignedUrls(...a), download: (...a: unknown[]) => download(...a) }) } }) }));
jest.mock('next/navigation', () => ({ notFound: () => { throw new Error('NEXT_NOT_FOUND'); } }));

import { NextRequest } from 'next/server';
import { GET } from '@/app/api/lab/3d/assets/route';
import { pathsFor } from '@/lib/research-lab/assets';
import { fakeCatalog, catalogDownload } from './helpers/research-catalog';

const STAGING = { VERCEL_ENV: 'preview', RESEARCH_LAB_ENABLED: 'true', NEXT_PUBLIC_SUPABASE_URL: 'https://setoryyizfqdfdpswpwl.supabase.co', RESEARCH_LAB_ALLOWED_USER_IDS: 'founder', RESEARCH_LAB_ALLOWED_EMAILS: '' };
const saved = { ...process.env };
const setEnv = (e: Record<string, string>) => { process.env = { ...saved, ...e } as NodeJS.ProcessEnv; };
afterAll(() => { process.env = saved; });
const call = (clip?: string) => GET(new NextRequest(`http://localhost/api/lab/3d/assets${clip === undefined ? '' : `?clip=${encodeURIComponent(clip)}`}`));

describe('GET /api/lab/3d/assets', () => {
  beforeEach(() => {
    download.mockResolvedValue(catalogDownload(fakeCatalog));
    createSignedUrls.mockImplementation(async (paths: string[]) => ({ data: paths.map((p) => ({ path: p, signedUrl: `https://signed.example/${p}?t=1`, error: null })), error: null }));
  });

  it.each([
    ['production', { ...STAGING, VERCEL_ENV: 'production' }, { id: 'founder' }],
    ['a user not on the list', STAGING, { id: 'someone', email: 'a@b.c' }],
    ['signed out', STAGING, null],
    ['the production database', { ...STAGING, NEXT_PUBLIC_SUPABASE_URL: 'https://nzdejcuvqpebmcqahups.supabase.co' }, { id: 'founder' }],
  ])('404s for %s and never signs or reads anything', async (_n, env, user) => {
    setEnv(env as Record<string, string>); getCurrentUser.mockResolvedValue(user);
    expect((await call('demo-a01')).status).toBe(404);
    expect(createSignedUrls).not.toHaveBeenCalled();
    expect(download).not.toHaveBeenCalled();
  });

  it.each(['../x', 'A B', 'UPPER', 'a--b', '-a', 'x'.repeat(41), 'a/b', ''])('400s on a bad clip id %p', async (bad) => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue({ id: 'founder' });
    const r = await call(bad);
    expect(r.status).toBe(400);
    expect(createSignedUrls).not.toHaveBeenCalled();
  });

  it('404s for a well-formed id that is not in the catalog', async () => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue({ id: 'founder' });
    expect((await call('not-in-catalog')).status).toBe(404);
    expect(createSignedUrls).not.toHaveBeenCalled();
  });

  it('signs only that clip and only the models the catalog lists', async () => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue({ id: 'founder' });
    const r = await call('demo-b02');
    expect(r.status).toBe(200);
    expect(r.headers.get('Cache-Control')).toBe('private, no-store');
    expect(r.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(createSignedUrls).toHaveBeenCalledTimes(1);
    expect(createSignedUrls).toHaveBeenCalledWith(pathsFor('demo-b02', ['anny']), 600);
    const paths = createSignedUrls.mock.calls[0][0] as string[];
    expect(paths).toHaveLength(5);
    expect(paths.every((p) => p.startsWith('demo-b02/'))).toBe(true);
    expect(paths.some((p) => p.includes('/gvhmr/'))).toBe(false); // flagged in modelNotes, not listed
    const body = await r.json();
    expect(body).toMatchObject({ expiresIn: 600, clipId: 'demo-b02', models: ['anny'] });
    expect(body.urls.gvhmr).toBeUndefined();
    expect(body.urls.anny.verts).toContain('demo-b02/anny/verts.i16.bin');
  });

  it('signs both models for a clip that lists both, and 8 links in all', async () => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue({ id: 'founder' });
    const body = await (await call('demo-a01')).json();
    const all = [body.urls.index, body.urls.clip, ...Object.values(body.urls.gvhmr), ...Object.values(body.urls.anny)] as string[];
    expect(new Set(all).size).toBe(8);
  });

  it('signs only the video and index for a clip with no 3D', async () => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue({ id: 'founder' });
    const body = await (await call('demo-c03')).json();
    expect(createSignedUrls).toHaveBeenCalledWith(['demo-c03/index.json', 'demo-c03/clip.mp4'], 600);
    expect(body.models).toEqual([]);
    expect(Object.keys(body.urls).sort()).toEqual(['clip', 'index']);
  });

  it('defaults to the default clip when none is asked for (and 404s if the catalog lacks it)', async () => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue({ id: 'founder' });
    expect((await call()).status).toBe(404);
  });

  it('fails closed with 502 if any link is missing, or the catalog is unreadable', async () => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue({ id: 'founder' });
    createSignedUrls.mockResolvedValueOnce({ data: null, error: { message: 'secret detail' } });
    const a = await call('demo-a01');
    expect(a.status).toBe(502);
    expect(await a.text()).not.toContain('secret detail');
    createSignedUrls.mockImplementationOnce(async (paths: string[]) => ({ data: paths.map((p, i) => ({ path: p, signedUrl: i === 3 ? null : 'https://x', error: null })), error: null }));
    expect((await call('demo-a01')).status).toBe(502);
    download.mockResolvedValueOnce({ data: null, error: { message: 'nope' } });
    expect((await call('demo-a01')).status).toBe(502);
  });
});
