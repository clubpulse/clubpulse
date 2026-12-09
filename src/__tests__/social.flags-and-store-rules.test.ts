// Social sign-in is off by default on both apps, never in a build profile, and on iOS Google never appears without Apple.
import * as fs from 'fs';
import * as path from 'path';
import { socialLoginEnabled } from '@/lib/flags';
import { scanRepo } from '../../scripts/check-public-env';

const root = path.join(__dirname, '../..');
const read = (p: string) => fs.readFileSync(path.join(root, p), 'utf8');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { visibleProviders } = require('../../expo/lib/socialVisibility') as typeof import('../../expo/lib/socialVisibility');

describe('the website flag', () => {
  const saved = process.env.NEXT_PUBLIC_SOCIAL_LOGIN;
  afterEach(() => { if (saved === undefined) delete process.env.NEXT_PUBLIC_SOCIAL_LOGIN; else process.env.NEXT_PUBLIC_SOCIAL_LOGIN = saved; });
  it('is off unless exactly "true"', () => {
    delete process.env.NEXT_PUBLIC_SOCIAL_LOGIN;
    expect(socialLoginEnabled()).toBe(false);
    for (const v of ['', '1', 'TRUE', 'yes', 'false']) { process.env.NEXT_PUBLIC_SOCIAL_LOGIN = v; expect(socialLoginEnabled()).toBe(false); }
    process.env.NEXT_PUBLIC_SOCIAL_LOGIN = 'true';
    expect(socialLoginEnabled()).toBe(true);
  });
  it('gates Apple and the sign-up buttons, but keeps the sign-in Google button always visible', () => {
    const src = read('src/components/auth/SocialButtons.tsx');
    expect(src).toMatch(/const showApple = flag;/);
    expect(src).toMatch(/const showGoogle = flag \|\| mode === 'sign-in';/);
    expect(read('src/components/auth/SignInForm.tsx')).toMatch(/<SocialButtons mode="sign-in"/);
    expect(read('src/components/auth/SignUpForm.tsx')).toMatch(/<SocialButtons mode="sign-up"/);
  });
});

describe('the phone app flag', () => {
  it('is off unless exactly "true", and is not set in any build profile', () => {
    expect(read('expo/constants/features.ts')).toMatch(/SOCIAL_LOGIN_ENABLED = process\.env\.EXPO_PUBLIC_SOCIAL_LOGIN === 'true'/);
    expect(read('expo/eas.json')).not.toMatch(/SOCIAL_LOGIN/);
    expect(read('expo/components/SocialButtons.tsx')).toMatch(/if \(!SOCIAL_LOGIN_ENABLED\) return null/);
  });
  it('adds only public names (flags and client IDs) to the public env check', () => {
    const { names, bad } = scanRepo(root);
    expect(names).toEqual(expect.arrayContaining(['NEXT_PUBLIC_SOCIAL_LOGIN', 'EXPO_PUBLIC_SOCIAL_LOGIN', 'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID', 'EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID']));
    expect(bad).toEqual([]);
  });
});

describe('App Store guideline 4.8', () => {
  const base = { enabled: true, googleReady: true };
  it('shows Apple whenever Google is shown on iOS', () => {
    expect(visibleProviders({ ...base, platform: 'ios', appleOk: true })).toEqual({ apple: true, google: true });
    // Apple not available on the device: Google is hidden too rather than shown alone
    expect(visibleProviders({ ...base, platform: 'ios', appleOk: false })).toEqual({ apple: false, google: false });
  });
  it('shows Apple alone on iOS before Google is set up, and Google alone on Android', () => {
    expect(visibleProviders({ ...base, googleReady: false, platform: 'ios', appleOk: true })).toEqual({ apple: true, google: false });
    expect(visibleProviders({ ...base, platform: 'android', appleOk: false })).toEqual({ apple: false, google: true });
  });
  it('shows nothing when the flag is off', () => {
    expect(visibleProviders({ ...base, enabled: false, platform: 'ios', appleOk: true })).toEqual({ apple: false, google: false });
  });
});

describe('the setup guide', () => {
  it('lists the manual steps and contains no real credentials', () => {
    const doc = read('docs/social-login-setup.md');
    for (const s of ['Google Cloud', 'Services ID', 'Redirect URLs', 'Authentication > Providers', 'build 14']) expect(doc).toContain(s);
    expect(doc).not.toMatch(/-----BEGIN|AIza[0-9A-Za-z_-]{20,}|GOCSPX-|eyJ[A-Za-z0-9_-]{20,}\./);
  });
});
