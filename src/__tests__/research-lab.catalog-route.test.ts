const getCurrentUser = jest.fn();
const download = jest.fn();
jest.mock('@/lib/auth/server', () => ({ getCurrentUser: (...a: unknown[]) => getCurrentUser(...a) }));
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ storage: { from: () => ({ download: (...a: unknown[]) => download(...a) }) } }) }));
jest.mock('next/navigation', () => ({ notFound: () => { throw new Error('NEXT_NOT_FOUND'); } }));

import { GET } from '@/app/api/lab/3d/catalog/route';
import { parseCatalog } from '@/lib/research-lab/catalog';
import { fakeCatalog, catalogDownload } from './helpers/research-catalog';

const STAGING = { VERCEL_ENV: 'preview', RESEARCH_LAB_ENABLED: 'true', NEXT_PUBLIC_SUPABASE_URL: 'https://setoryyizfqdfdpswpwl.supabase.co', RESEARCH_LAB_ALLOWED_USER_IDS: 'founder', RESEARCH_LAB_ALLOWED_EMAILS: '' };
const saved = { ...process.env };
const setEnv = (e: Record<string, string>) => { process.env = { ...saved, ...e } as NodeJS.ProcessEnv; };
afterAll(() => { process.env = saved; });

describe('GET /api/lab/3d/catalog', () => {
  beforeEach(() => { download.mockResolvedValue(catalogDownload(fakeCatalog)); });

  it.each([
    ['production', { ...STAGING, VERCEL_ENV: 'production' }, { id: 'founder' }],
    ['a user not on the list', STAGING, { id: 'someone', email: 'a@b.c' }],
    ['signed out', STAGING, null],
  ])('404s for %s without reading the bucket', async (_n, env, user) => {
    setEnv(env as Record<string, string>); getCurrentUser.mockResolvedValue(user);
    const r = await GET();
    expect(r.status).toBe(404);
    expect(r.headers.get('Cache-Control')).toBe('private, no-store');
    expect(download).not.toHaveBeenCalled();
  });

  it('returns the catalog, privately, for an allowed user on staging', async () => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue({ id: 'founder' });
    const r = await GET();
    expect(r.status).toBe(200);
    expect(r.headers.get('Cache-Control')).toBe('private, no-store');
    expect(r.headers.get('X-Robots-Tag')).toBe('noindex');
    const body = await r.json();
    expect(body.clips.map((c: { id: string }) => c.id)).toEqual(['demo-a01', 'demo-b02', 'demo-c03']);
    expect(body.clips[2].models).toEqual([]);
  });

  it.each([
    ['not an object', 'nope'],
    ['no clips', { private: true }],
    ['a bad clip id', { clips: [{ ...fakeCatalog.clips[0], id: '../x' }] }],
    ['an unknown model', { clips: [{ ...fakeCatalog.clips[0], models: ['gvhmr', 'other'] }] }],
    ['a missing player', { clips: [{ ...fakeCatalog.clips[0], player: undefined }] }],
    ['duplicate ids', { clips: [fakeCatalog.clips[0], fakeCatalog.clips[0]] }],
  ])('502s on a malformed catalog: %s', async (_n, bad) => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue({ id: 'founder' });
    download.mockResolvedValue(catalogDownload(bad));
    expect((await GET()).status).toBe(502);
  });

  it('502s when the file is missing or not JSON', async () => {
    setEnv(STAGING); getCurrentUser.mockResolvedValue({ id: 'founder' });
    download.mockResolvedValueOnce({ data: null, error: { message: 'not found' } });
    expect((await GET()).status).toBe(502);
    download.mockResolvedValueOnce({ data: { text: async () => '{oops' }, error: null });
    expect((await GET()).status).toBe(502);
  });

  it('parseCatalog keeps modelNotes and drops unknown fields', () => {
    const c = parseCatalog({ clips: [{ ...fakeCatalog.clips[1], extra: 'x' }] });
    expect(c?.clips[0].modelNotes).toEqual({ gvhmr: 'tracked the umpire' });
    expect(c?.clips[0]).not.toHaveProperty('extra');
  });
});
