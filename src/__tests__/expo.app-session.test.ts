import fs from 'fs';
import path from 'path';
import { REFRESH_WINDOW_S, buildAppSessionSource, createRetryGuard, freshAccessToken, isSignInUrl, type AuthLike } from '../../expo/lib/appSession';
import { insetScript, parseScrollMessage } from '../../expo/lib/webInset';

const root = path.join(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

const NOW = 1_800_000_000_000;
const now = () => NOW;

function auth(session: { access_token: string; expires_at?: number | null } | null, renewed: { access_token: string; expires_at?: number } | null = { access_token: 'new', expires_at: NOW / 1000 + 3600 }) {
  const refreshSession = jest.fn(async () => ({ data: { session: renewed }, error: renewed ? null : new Error('refused') }));
  const client: AuthLike = { getSession: async () => ({ data: { session } }), refreshSession };
  return { client, refreshSession };
}

describe('freshAccessToken', () => {
  it('uses the held token when it is good for more than 90 seconds', async () => {
    const { client, refreshSession } = auth({ access_token: 'old', expires_at: NOW / 1000 + REFRESH_WINDOW_S + 30 });
    expect(await freshAccessToken(client, { now })).toBe('old');
    expect(refreshSession).not.toHaveBeenCalled();
  });

  it('refreshes when the token is within 90 seconds of expiry, or already expired', async () => {
    for (const expires of [NOW / 1000 + 60, NOW / 1000 + REFRESH_WINDOW_S, NOW / 1000 - 3600]) {
      const { client, refreshSession } = auth({ access_token: 'old', expires_at: expires });
      expect(await freshAccessToken(client, { now })).toBe('new');
      expect(refreshSession).toHaveBeenCalledTimes(1);
    }
  });

  it('refreshes when there is no expiry', async () => {
    const { client, refreshSession } = auth({ access_token: 'old' });
    expect(await freshAccessToken(client, { now })).toBe('new');
    expect(refreshSession).toHaveBeenCalled();
  });

  it('refreshes on demand even when the token looks fine', async () => {
    const { client } = auth({ access_token: 'old', expires_at: NOW / 1000 + 3000 });
    expect(await freshAccessToken(client, { now, force: true })).toBe('new');
  });

  it('falls back to the held token when the refresh fails or throws, and to null when signed out', async () => {
    const refused = auth({ access_token: 'old', expires_at: NOW / 1000 - 5 }, null);
    expect(await freshAccessToken(refused.client, { now })).toBe('old');
    const throwing: AuthLike = { getSession: async () => ({ data: { session: { access_token: 'old', expires_at: 1 } } }), refreshSession: async () => { throw new Error('offline'); } };
    expect(await freshAccessToken(throwing, { now })).toBe('old');
    expect(await freshAccessToken(auth(null).client, { now })).toBeNull();
  });
});

describe('buildAppSessionSource', () => {
  it('posts the fresh token and the page to open, and says whether the phone is signed in', async () => {
    const { client } = auth({ access_token: 'old', expires_at: 1 });
    const built = await buildAppSessionSource(client, 'https://www.shiftup.club', '/analyse?part=pose', { now });
    expect(built.signedIn).toBe(true);
    expect(built.source.uri).toBe('https://www.shiftup.club/auth/app-session');
    expect(built.source.method).toBe('POST');
    expect(built.source.body).toBe('token=new&next=%2Fanalyse%3Fpart%3Dpose');
    const out = await buildAppSessionSource(auth(null).client, 'https://www.shiftup.club', '/x', { now });
    expect(out.signedIn).toBe(false);
    expect(out.source.body.startsWith('token=&')).toBe(true);
  });
});

describe('sign-in detection and the retry guard', () => {
  it('spots the website sign-in page on either host, and nothing else', () => {
    const base = 'https://www.shiftup.club';
    expect(isSignInUrl('https://www.shiftup.club/auth/sign-in?redirectTo=%2Fwellness', base)).toBe(true);
    expect(isSignInUrl('https://shiftup.club/auth/sign-in', base)).toBe(true);
    expect(isSignInUrl('https://www.shiftup.club/auth/app-session', base)).toBe(false);
    expect(isSignInUrl('https://www.shiftup.club/wellness', base)).toBe(false);
    expect(isSignInUrl('https://example.com/auth/sign-in', base)).toBe(false);
    expect(isSignInUrl(undefined, base)).toBe(false);
  });

  it('allows one retry until reset', () => {
    const guard = createRetryGuard();
    expect(guard.take()).toBe(true);
    expect(guard.take()).toBe(false);
    expect(guard.take()).toBe(false);
    guard.reset();
    expect(guard.take()).toBe(true);
  });
});

describe('web inset helpers', () => {
  it('reserves the strip height and posts scroll positions', () => {
    const script = insetScript(132.4);
    expect(script).toContain("'132px'");
    expect(script).toContain('ReactNativeWebView.postMessage');
    expect(insetScript(-5)).toContain("'0px'");
  });

  it('reads scroll messages and ignores everything else', () => {
    expect(parseScrollMessage(JSON.stringify({ type: 'scroll', y: 42 }))).toBe(42);
    expect(parseScrollMessage(JSON.stringify({ type: 'scroll', y: -10 }))).toBe(0);
    expect(parseScrollMessage(JSON.stringify({ type: 'other', y: 1 }))).toBeNull();
    expect(parseScrollMessage('not json')).toBeNull();
  });
});

describe('how the screens use them', () => {
  const web = read('expo/app/web.tsx');
  const hub = read('expo/components/HubScreen.tsx');
  const wellness = read('expo/app/(tabs)/wellness/index.tsx');

  it('all three WebView entry points hand over through the shared helper', () => {
    for (const file of ['expo/app/web.tsx', 'expo/components/TechniqueFrame.tsx', 'expo/components/net-lab/ReplaySheet.tsx']) {
      const source = read(file);
      expect(source).toContain('buildAppSessionSource');
      expect(source).not.toContain('auth.getSession');
    }
  });

  it('WebScreen retries the handoff once on Sign in, and again when the app comes back to the front', () => {
    expect(web).toContain('isSignInUrl(state.url, BASE_URL)');
    expect(web).toContain('retry.current.take()');
    expect(web).toContain('createRetryGuard()');
    expect(web).toContain("AppState.addEventListener('change'");
    expect(web).toContain("state !== 'active'");
    expect(web).toContain('force: true');
  });

  it('the Wellness steps strip scrolls with the page instead of being pinned above it', () => {
    expect(wellness).toContain('header={');
    expect(wellness).not.toContain('below=');
    expect(hub).not.toContain('below');
    expect(hub).toContain('translateY');
    expect(hub).toContain("position: 'absolute'");
    expect(hub).toContain('topInset={reserved}');
    expect(wellness).toContain('onSync={steps.refresh}');
  });
});
