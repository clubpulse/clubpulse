import fs from 'fs';
import path from 'path';
import { captchaRequired, turnstileHtml, withCaptchaToken } from '../../expo/lib/captcha';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '../../expo', p), 'utf8');

describe('Expo Turnstile', () => {
  const original = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;
  afterEach(() => {
    if (original === undefined) delete process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;
    else process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY = original;
  });

  it('adds a captcha token only when the widget produced one', () => {
    const options = { redirectTo: 'clubpulse://reset-password' };
    expect(withCaptchaToken(options, null)).toEqual(options);
    expect(withCaptchaToken(options, '')).toEqual(options);
    expect(withCaptchaToken(options, 'tok')).toEqual({ ...options, captchaToken: 'tok' });
    expect(options).toEqual({ redirectTo: 'clubpulse://reset-password' });
  });

  it('builds a widget page for a site key and refuses anything that is not one', () => {
    const html = turnstileHtml('abc_DEF-123');
    expect(html).toContain("sitekey: 'abc_DEF-123'");
    expect(html).toContain('ReactNativeWebView');
    expect(html).toContain('expired-callback');
    expect(html).not.toMatch(/TURNSTILE_SECRET|secret key/i);
    expect(turnstileHtml('not a key')).toBe('');
    expect(turnstileHtml(`abc'";alert(1)`)).toBe('');
  });

  it('stays off until a public site key is set', () => {
    delete process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY;
    expect(captchaRequired()).toBe(false);
    process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY = 'site_key';
    expect(captchaRequired()).toBe(true);
    process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY = 'not a key';
    expect(captchaRequired()).toBe(false);
  });

  it('sends the token from sign-in, sign-up and password reset', () => {
    for (const file of ['app/auth/sign-in.tsx', 'app/auth/sign-up.tsx', 'app/auth/forgot-password.tsx']) {
      const src = read(file);
      expect(src).toContain('<Turnstile');
      expect(src).toContain('captchaRequired');
    }
    const auth = read('hooks/useAuth.ts');
    expect(auth).toContain('withCaptchaToken');
    expect(auth).toMatch(/signInWithPassword\(/);
    expect(auth).toMatch(/\.signUp\(/);
    expect(read('app/auth/forgot-password.tsx')).toMatch(/resetPasswordForEmail\(address, withCaptchaToken\(/);
    expect(read('RELEASE.md')).toMatch(/Leave captcha protection \*\*off\*\*/);
  });
});
