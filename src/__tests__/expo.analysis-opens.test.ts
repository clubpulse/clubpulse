import fs from 'fs';
import path from 'path';
import { withViewRole } from '../../expo/lib/viewRolePath';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

describe('Android Analysis tab opens', () => {
  it('never waits for the camera permission before the page loads', () => {
    const src = read('expo/app/web.tsx');
    expect(src).not.toMatch(/await\s+PermissionsAndroid\.request/);
    expect(src).toMatch(/void Promise\.resolve\(PermissionsAndroid\.request/);
    // the handoff is still built after the request is made
    expect(src.indexOf('PermissionsAndroid.request')).toBeLessThan(src.indexOf('buildAppSessionSource(supabase.auth, BASE_URL, path'));
  });

  it('shows a card with a way home instead of a blank screen when a role has no such tab', () => {
    const src = read('expo/components/HubScreen.tsx');
    expect(src).toContain('Back to Home');
    expect(src).not.toMatch(/if \(!hub\) return <SafeAreaView[^>]*\/>;/);
  });

  it('passes the viewed role to the analysis pages only', () => {
    expect(withViewRole('/analyse', 'player')).toBe('/analyse?as=player');
    expect(withViewRole('/analyse?tab=netlab', 'player')).toBe('/analyse?tab=netlab&as=player');
    expect(withViewRole('/analyse?as=coach', 'player')).toBe('/analyse?as=coach');
    expect(withViewRole('/coaching-history', 'player')).toBe('/coaching-history');
    expect(withViewRole('/analyse', null)).toBe('/analyse');
    expect(read('expo/components/HubScreen.tsx')).toContain("withViewRole(current.web, role ?? 'player')");
  });

  it('lets the website honour ?as= so a coach viewing as a player gets the player screen', () => {
    const src = read('src/app/analyse/page.tsx');
    expect(src).toContain('as?: string');
    expect(src).toMatch(/homeRole\(audience, typeof as === 'string' \? as : undefined/);
  });

  it('keeps the native runtime unchanged', () => {
    const cfg = read('expo/app.json');
    expect(cfg).toContain('"runtimeVersion"');
    expect(cfg).toContain('1.1.0');
  });
});
