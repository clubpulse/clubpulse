/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { isXiHttpsUrl, withXiEmbed } from '@/lib/xi/embed';

const read = (p: string) => readFileSync(p, 'utf8');

describe('The XI embed handoff', () => {
  it('appends embed=shiftup only on The XI https URLs', () => {
    expect(withXiEmbed('https://www.the-xi.app/auth/shiftup-sso?token=t')).toBe('https://www.the-xi.app/auth/shiftup-sso?token=t&embed=shiftup');
    expect(withXiEmbed('https://the-xi.app/auth/shiftup-sso?token=t')).toBe('https://the-xi.app/auth/shiftup-sso?token=t&embed=shiftup');
    expect(withXiEmbed('https://evil.example/auth/shiftup-sso?token=t')).toBeNull();
    expect(withXiEmbed('http://www.the-xi.app/auth/shiftup-sso?token=t')).toBeNull();
    expect(isXiHttpsUrl('https://www.the-xi.app/')).toBe(true);
  });
});

describe('Community fantasy page', () => {
  const page = read('src/app/(dashboard)/community/fantasy/page.tsx');
  const embed = read('src/components/community/XiFantasyEmbed.tsx');

  it('signs the player in with the existing handoff and asks The XI to embed', () => {
    expect(page).toContain('launchXiForUser');
    expect(page).toContain('embed: true');
    expect(page).toContain('XiFantasyEmbed');
  });

  it('sends a direct visit back to Community while the flag is off', () => {
    expect(page).toContain("process.env.NEXT_PUBLIC_SHOW_XI_FANTASY !== 'true'");
    expect(page).toContain("redirect('/community')");
  });

  it('keeps a V6 frame, iframe, loading state and new-tab fallback', () => {
    expect(embed).toContain('iframe');
    expect(embed).toContain('title={FRAME_TITLE}');
    expect(embed).toContain('The XI Fantasy');
    expect(embed).toContain('Loading The XI Fantasy');
    expect(embed).toContain('Open in new tab');
    expect(embed).toContain('ExternalLink');
    expect(embed).toContain('#0A1024');
    expect(embed).toContain('#121A36');
    expect(embed).toContain('/api/xi/launch');
    expect(embed).toContain('href="/community"');
    expect(embed).not.toMatch(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2B50]/u);
    expect(embed).not.toContain('—');
  });

  it('hands the signed URL to the phone app instead of nesting a frame', () => {
    expect(embed).toContain('ReactNativeWebView');
    expect(embed).toContain('xiOpenMessage');
  });
});

describe('Expo stays on the installed packages', () => {
  it('does not change the Expo package manifests', () => {
    const pkg = JSON.parse(read('expo/package.json')) as { dependencies: Record<string, string> };
    expect(pkg.dependencies['expo-web-browser']).toBeTruthy();
    expect(pkg.dependencies['react-native-webview']).toBeTruthy();
    expect(pkg.dependencies.expo).toMatch(/57/);
  });
});

describe('The XI Fantasy stays hidden until its flag is on', () => {
  it('gates the Community card and the fantasy page on the web flag', () => {
    expect(read('src/lib/flags.ts')).toContain("process.env.NEXT_PUBLIC_SHOW_XI_FANTASY === 'true'");
    expect(read('src/lib/roles/pillar-page.tsx')).toContain('xiFantasyEnabled()');
    expect(read('src/components/community/XiFantasyCard.tsx')).toContain("process.env.NEXT_PUBLIC_SHOW_XI_FANTASY !== 'true'");
  });

  it('gates the phone Community web view and the Fantasy screen on the Expo flag', () => {
    expect(read('expo/constants/features.ts')).toContain("process.env.EXPO_PUBLIC_SHOW_XI_FANTASY === 'true'");
    expect(read('expo/app/web.tsx')).toContain('xiFantasyEnabled()');
    expect(read('expo/app/web.tsx')).toContain('HIDE_XI_FANTASY_JS');
    expect(read('expo/app/xi.tsx')).toContain('xiFantasyEnabled()');
    expect(read('expo/eas.json')).not.toMatch(/EXPO_PUBLIC_SHOW_XI_FANTASY/);
  });
});
