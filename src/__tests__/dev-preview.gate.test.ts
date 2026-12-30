import { devPreviewAllowed } from '@/dev-preview/gate';

describe('dev-preview gate', () => {
  it('allows local development', () => {
    expect(devPreviewAllowed({ NODE_ENV: 'development' })).toBe(true);
  });
  it('refuses a production deployment even on a preview/ branch name', () => {
    expect(devPreviewAllowed({ NODE_ENV: 'production', VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'preview/x' })).toBe(false);
    expect(devPreviewAllowed({ NODE_ENV: 'development', VERCEL_ENV: 'production' })).toBe(false);
  });
  it('refuses a plain production build', () => {
    expect(devPreviewAllowed({ NODE_ENV: 'production' })).toBe(false);
  });
  it('refuses a Vercel preview of an ordinary branch', () => {
    expect(devPreviewAllowed({ NODE_ENV: 'production', VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'design/shiftup-v7-clean' })).toBe(false);
    expect(devPreviewAllowed({ NODE_ENV: 'production', VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'main' })).toBe(false);
  });
  it('allows a Vercel preview of a preview/ branch only', () => {
    expect(devPreviewAllowed({ NODE_ENV: 'production', VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'preview/shiftup-v7-fixtures' })).toBe(true);
  });
});
