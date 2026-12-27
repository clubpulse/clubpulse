import nextConfig from '../../next.config';
import { httpsRedirectUrl } from '@/lib/http/https';

type Rule = { source: string; headers: { key: string; value: string }[] };

async function rules(): Promise<Rule[]> {
  return (await nextConfig.headers!()) as Rule[];
}

/** What a browser gets for a path: later matching rules replace earlier ones for the same header. */
async function headersFor(pathname: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const rule of await rules()) {
    const pattern = new RegExp('^' + rule.source.replace(/\/:path\*$/, '(?:/.*)?') + '$');
    if (rule.source === '/:path*' || pattern.test(pathname)) for (const h of rule.headers) out[h.key] = h.value;
  }
  return out;
}

function directive(csp: string, name: string): string[] {
  const part = csp.split(';').map((p) => p.trim()).find((p) => p === name || p.startsWith(`${name} `));
  return part ? part.split(/\s+/).slice(1) : [];
}

describe('security headers', () => {
  it.each(['/', '/dashboard', '/auth/sign-in', '/api/fixtures'])('sends the full set on %s', async (path) => {
    const h = await headersFor(path);
    expect(h['Strict-Transport-Security']).toBe('max-age=63072000; includeSubDomains; preload');
    expect(h['X-Content-Type-Options']).toBe('nosniff');
    expect(h['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(h['X-Frame-Options']).toBe('DENY');
    expect(directive(h['Content-Security-Policy-Report-Only'], 'frame-ancestors')).toEqual(["'none'"]);
  });

  it('has no eval in script-src, anywhere', async () => {
    const csp = (await headersFor('/'))['Content-Security-Policy-Report-Only'];
    const scripts = directive(csp, 'script-src');
    expect(scripts).not.toContain("'unsafe-eval'");
    expect(scripts).toContain("'wasm-unsafe-eval'");
    expect(directive(csp, 'object-src')).toEqual(["'none'"]);
    expect(directive(csp, 'base-uri')).toEqual(["'self'"]);
  });

  it('lets the captcha script and frame load, and nothing else new', async () => {
    const csp = (await headersFor('/'))['Content-Security-Policy-Report-Only'];
    expect(directive(csp, 'script-src')).toContain('https://challenges.cloudflare.com');
    expect(directive(csp, 'frame-src')).toEqual(['https://challenges.cloudflare.com', 'https://www.the-xi.app', 'https://the-xi.app']);
  });

  it('turns the camera on only for /analyse, and the microphone, location and payments off everywhere', async () => {
    for (const path of ['/', '/dashboard', '/highlights', '/auth/sign-in', '/analyser']) {
      expect((await headersFor(path))['Permissions-Policy']).toBe('camera=(), microphone=(), geolocation=(), payment=()');
    }
    for (const path of ['/analyse', '/analyse/anything']) {
      expect((await headersFor(path))['Permissions-Policy']).toBe('camera=(self), microphone=(), geolocation=(), payment=()');
    }
  });
});

describe('http to https', () => {
  const h = (proto: string) => new Headers({ 'x-forwarded-proto': proto });
  it('redirects plain http in production', () => {
    expect(httpsRedirectUrl(h('http'), 'http://app.example.com/dashboard?x=1', 'production')).toBe('https://app.example.com/dashboard?x=1');
    expect(httpsRedirectUrl(h('http, https'), 'http://app.example.com/', 'production')).toBe('https://app.example.com/');
  });
  it('leaves https, localhost, development and unproxied requests alone', () => {
    expect(httpsRedirectUrl(h('https'), 'https://app.example.com/', 'production')).toBeNull();
    expect(httpsRedirectUrl(h('http'), 'http://localhost:3000/', 'production')).toBeNull();
    expect(httpsRedirectUrl(h('http'), 'http://app.example.com/', 'development')).toBeNull();
    expect(httpsRedirectUrl(new Headers(), 'http://app.example.com/', 'production')).toBeNull();
  });
});
