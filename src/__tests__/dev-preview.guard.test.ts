/** @jest-environment node */
// The creative preview must 404 in production and must not be imported by any production route.
import fs from 'node:fs';
import path from 'node:path';

const notFound = jest.fn(() => { throw new Error('NEXT_NOT_FOUND'); });
jest.mock('next/navigation', () => ({ notFound: () => notFound() }));
jest.mock('@/components/layout/app-v6.css', () => ({}), { virtual: true });

describe('dev-preview production guard', () => {
  const env = process.env as Record<string, string | undefined>;
  const original = { node: env.NODE_ENV, vercel: env.VERCEL_ENV };
  afterEach(() => { env.NODE_ENV = original.node; env.VERCEL_ENV = original.vercel; notFound.mockClear(); });

  it('returns not found when NODE_ENV is production', async () => {
    env.NODE_ENV = 'production';
    const { default: Layout } = await import('@/app/dev-preview/layout');
    expect(() => Layout({ children: null })).toThrow('NEXT_NOT_FOUND');
  });
  it('returns not found on a Vercel production deployment', async () => {
    env.VERCEL_ENV = 'production';
    const { default: Layout } = await import('@/app/dev-preview/layout');
    expect(() => Layout({ children: null })).toThrow('NEXT_NOT_FOUND');
  });
  it('is not imported from anywhere outside the preview folders', () => {
    const root = path.join(process.cwd(), 'src');
    const hits: string[] = [];
    const walk = (d: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) { if (!['dev-preview', '__tests__'].includes(e.name)) walk(p); }
        else if (/\.(tsx?|mjs)$/.test(e.name) && fs.readFileSync(p, 'utf8').includes('dev-preview')) hits.push(path.relative(root, p));
      }
    };
    walk(root);
    expect(hits).toEqual([]);
  });
});
