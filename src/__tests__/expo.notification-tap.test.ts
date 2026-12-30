// Tapping a push notification opens the existing Community notifications list, only when signed in, only when
// Community is on, never while the account is locked, and never from anything the payload says.
import fs from 'fs';
import path from 'path';
import { routeForNotification, NOTIFICATIONS_PATH, KNOWN_PUSH_KEYS } from '../../expo/lib/notificationRoute';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '../../expo', p), 'utf8');
const on = { signedIn: true, communityEnabled: true };

describe('routeForNotification', () => {
  it('opens the notifications list for each id key the server sends', () => {
    for (const key of KNOWN_PUSH_KEYS) expect(routeForNotification({ [key]: 'abc-123' }, on)).toBe(NOTIFICATIONS_PATH);
  });
  it('accepts the companion keys the server sends with an id', () => {
    expect(routeForNotification({ postId: 'p1', from: 'u1' }, on)).toBe(NOTIFICATIONS_PATH);
    expect(routeForNotification({ shortageId: 's1', userId: 'u2' }, on)).toBe(NOTIFICATIONS_PATH);
  });
  it('does nothing when signed out, when Community is off, or when the account is locked', () => {
    expect(routeForNotification({ postId: 'p1' }, { ...on, signedIn: false })).toBeNull();
    expect(routeForNotification({ postId: 'p1' }, { ...on, communityEnabled: false })).toBeNull();
    expect(routeForNotification({ postId: 'p1' }, { ...on, accountLocked: true })).toBeNull();
  });
  it('ignores payloads with no known id, such as a safeguarding alert with a title and body only', () => {
    expect(routeForNotification({}, on)).toBeNull();
    expect(routeForNotification({ from: 'u1' }, on)).toBeNull();
  });
  it('ignores malformed payloads', () => {
    for (const bad of [null, undefined, 'postId', 42, true, [], [{ postId: 'p' }], { postId: 5 }, { postId: '' }, { postId: { a: 1 } }, { postId: ['p'] }]) {
      expect(routeForNotification(bad, on)).toBeNull();
    }
  });
  it('never reads a route, URL or kind from the payload', () => {
    for (const bad of [
      { postId: 'p1', route: '/store' }, { postId: 'p1', url: 'https://example.com' }, { postId: 'p1', kind: 'wallet' },
      { path: '/launch-scores' }, { href: '/web' }, { screen: 'safeguarding-queue' }, { postId: 'p1', redirect: '/auth/sign-in' },
    ]) expect(routeForNotification(bad, on)).toBeNull();
  });
  it('treats URL-like or path-like values as inert: the result is always the one fixed path', () => {
    expect(routeForNotification({ postId: '../../store' }, on)).toBe(NOTIFICATIONS_PATH);
    expect(routeForNotification({ postId: 'https://example.com' }, on)).toBe(NOTIFICATIONS_PATH);
    expect(routeForNotification({ postId: 'x'.repeat(101) }, on)).toBeNull();
  });
  it('only ever returns the existing notifications screen', () => {
    expect(NOTIFICATIONS_PATH).toBe('/community/notifications');
    expect(read('app/_layout.tsx')).toContain('name="community/notifications"');
  });
});

describe('the hook wiring', () => {
  const hook = read('hooks/usePushNotifications.ts');
  it('listens for taps and reads a cold-start tap once, both through the same checked route', () => {
    expect(hook).toContain('addNotificationResponseReceivedListener(openFrom)');
    expect(hook).toContain('getLastNotificationResponseAsync()');
    expect(hook).toContain('routeForNotification(');
    expect(hook).toMatch(/handled\.current\.has\(id\)/);
  });
  it('navigates only with the path the checked function returns, never a payload value', () => {
    const pushes = hook.match(/router\.(push|replace|navigate)\([^)]*\)/g) ?? [];
    expect(pushes).toEqual(['router.push(path)']);
    expect(hook).not.toMatch(/Linking|openURL|\.data\.(url|route|path|href)/);
  });
  it('is gated by the sign-in state and the lock state passed from the auth gate', () => {
    expect(hook).toContain('signedIn: gate.current.signedIn');
    expect(hook).toContain('accountLocked: gate.current.accountLocked');
    expect(read('app/_layout.tsx')).toContain('usePushNotifications(!!session, !!lock)');
  });
  it('does not route to parked screens', () => {
    for (const parked of ['/store', 'scratch', 'wallet', '/deals', 'auction', 'volunteer']) expect(read('lib/notificationRoute.ts')).not.toContain(parked);
  });
});
