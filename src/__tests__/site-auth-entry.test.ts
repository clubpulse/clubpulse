import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import nextConfig from '../../next.config';

const read = (path: string) => readFileSync(join(__dirname, path), 'utf8');

describe('v6 sign-in entry', () => {
  it('links Sign in from the nav and the footer, to the real sign-in page', () => {
    const nav = read('../components/v6/nav.template.tsx');
    const footer = read('../components/v6/V6Footer.tsx');
    const paths = read('../components/v6/paths.ts');
    expect(paths).toContain("signIn: '/auth/sign-in'");
    expect(nav).toContain('Sign in');
    expect(nav).toContain('signInHref');
    expect(footer).toContain("{ t: 'Sign in', href: PAGE.signIn }");
    expect(nav).toContain('background:#C6FF1A;color:#0A1024');
  });

  it('sends /sign-in and /sign-up to the auth pages', async () => {
    const rules = await nextConfig.redirects!();
    expect(rules).toEqual(expect.arrayContaining([
      { source: '/sign-in', destination: '/auth/sign-in', permanent: true },
      { source: '/sign-up', destination: '/auth/sign-up', permanent: true },
    ]));
  });

  it('renders pricing on the server instead of an empty suspense fallback', () => {
    const page = read('../app/pricing/page.tsx');
    const view = read('../components/public/pricing/PricingPage.tsx');
    expect(page).not.toContain('fallback={null}');
    expect(page).not.toContain("from 'next/navigation'");
    expect(view).not.toContain('useSearchParams');
    expect(page).toContain('initialRole');
    expect(page).toContain("tab === 'clubs'");
  });
});
