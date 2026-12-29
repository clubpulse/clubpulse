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

  it('keeps a V6 frame, iframe, loading state and new-tab fallback', () => {
    expect(embed).toContain('iframe');
    expect(embed).toContain('title={FRAME_TITLE}');
    expect(embed).toContain('The XI Fantasy');
    expect(embed).toContain('Loading The XI Fantasy');
    expect(embed).toContain('Open in new tab');
    expect(embed).toContain('ExternalLink');
    expect(embed).toContain('#ffffff');
    expect(embed).toContain('rgba(16,18,17,0.18)');
    expect(embed).not.toContain('#121A36');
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
