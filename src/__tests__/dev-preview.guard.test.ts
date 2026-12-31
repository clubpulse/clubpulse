/** @jest-environment node */
// The creative preview must 404 in production and must not be imported by any production route.
import fs from 'node:fs';
import path from 'node:path';

const notFound = jest.fn(() => { throw new Error('NEXT_NOT_FOUND'); });
jest.mock('next/navigation', () => ({ notFound: () => notFound() }));
jest.mock('@/components/layout/app-v6.css', () => ({}), { virtual: true });

describe('dev-preview production guard', () => {
  const env = process.env as Record<string, string | undefined>;
  const original = { node: env.NODE_ENV, vercel: env.VERCEL_ENV, ref: env.VERCEL_GIT_COMMIT_REF };
  afterEach(() => { env.NODE_ENV = original.node; env.VERCEL_ENV = original.vercel; env.VERCEL_GIT_COMMIT_REF = original.ref; notFound.mockClear(); });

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
  it('does not render the preview index in production', async () => {
    env.NODE_ENV = 'production';
    const { default: Index } = await import('@/app/dev-preview/page');
    await expect(Index()).rejects.toThrow('NEXT_NOT_FOUND');
  });
  it('does not render a preview screen in production', async () => {
    env.VERCEL_ENV = 'production';
    const { default: PreviewScreen } = await import('@/app/dev-preview/[screen]/page');
    await expect(PreviewScreen({ params: Promise.resolve({ screen: 'player-home' }), searchParams: Promise.resolve({ who: 'adult-player' }) })).rejects.toThrow('NEXT_NOT_FOUND');
  });
  it('renders the preview index in local development', async () => {
    env.NODE_ENV = 'development';
    delete env.VERCEL_ENV;
    const { default: Index } = await import('@/app/dev-preview/page');
    const tree = await Index() as { props?: { children?: unknown } };
    expect(tree.props?.children).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'h1' })]));
  });
  it('renders a preview screen on a protected preview/ branch', async () => {
    env.NODE_ENV = 'production';
    env.VERCEL_ENV = 'preview';
    env.VERCEL_GIT_COMMIT_REF = 'preview/shiftup-v7-fixtures';
    const { default: PreviewScreen } = await import('@/app/dev-preview/[screen]/page');
    const tree = await PreviewScreen({ params: Promise.resolve({ screen: 'player-home' }), searchParams: Promise.resolve({ who: 'adult-player' }) });
    expect(tree).toBeTruthy();
    delete env.VERCEL_GIT_COMMIT_REF;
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
