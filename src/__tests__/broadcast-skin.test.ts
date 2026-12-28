import { readFileSync } from 'fs';
import { join } from 'path';
import { phaseTimes } from '@/lib/analysis/phase-stills';

const read = (p: string) => readFileSync(join(__dirname, '..', '..', p), 'utf8');

describe('Broadcast skin', () => {
  it('wires Barlow Condensed on web with the shared display variable', () => {
    const layout = read('src/app/layout.tsx');
    expect(layout).toContain('Barlow_Condensed');
    expect(layout).toContain('--font-syne');
    expect(read('src/app/globals.css')).toMatch(/\.stat-num\s*\{[^}]*tabular-nums/);
  });
  it('loads the pure-JS Barlow Condensed weights on Expo and exposes statNum', () => {
    const layout = read('expo/app/_layout.tsx');
    for (const w of ['BarlowCondensed_600SemiBold', 'BarlowCondensed_700Bold', 'BarlowCondensed_800ExtraBold']) expect(layout).toContain(w);
    expect(read('expo/constants/theme.ts')).toContain('export const statNum');
  });
  it('does not change the runtime version or add native modules', () => {
    const app = JSON.parse(read('expo/app.json'));
    expect(app.expo.runtimeVersion).toEqual({ policy: 'appVersion' });
    expect(app.expo.version).toBe('1.1.0');
    const pkg = JSON.parse(read('expo/package.json'));
    expect(pkg.dependencies['@expo-google-fonts/barlow-condensed']).toBeDefined();
  });
});

describe('Lower-third scoreboard', () => {
  it('is a flat Amber-barred band with scoreboard numerals and no glow', () => {
    const css = read('src/components/layout/app-v6.css');
    const block = css.slice(css.indexOf('.lower-third {'), css.indexOf('.lower-third-stats'));
    expect(block).toContain('#FBBF24');
    expect(block).toContain('rgba(10, 16, 36');
    expect(block).not.toMatch(/box-shadow|gradient/);
    const web = read('src/components/analyse/LowerThird.tsx');
    expect(web).toContain('stat-num');
    expect(web).toContain('Estimated pace');
    expect(web).not.toContain('>Release speed<');
  });
  it('is wired into batting analysis, ball tracking, Net Lab replay and the phone Net Lab', () => {
    expect(read('src/components/analyse/AnalyseClient.tsx')).toContain('<LowerThird mark=');
    expect(read('src/components/analyse/BallTrackClient.tsx')).toContain('<LowerThird releaseKph=');
    expect(read('src/components/net-lab-replay/ClipReplay.tsx')).toContain('<LowerThird releaseKph=');
    expect(read('expo/components/net-lab/NetLab.tsx')).toContain('<LowerThird releaseKph=');
    expect(read('expo/components/net-lab/LowerThird.tsx')).toContain('statNum');
  });
  it('applies stat-num to the Scores balance, streaks and ratings', () => {
    for (const p of ['src/components/home/LaunchScoresView.tsx', 'src/components/dashboard/StreakCard.tsx', 'src/components/layout/Navbar.tsx', 'src/components/mentor/MentorCard.tsx']) expect(read(p)).toContain('stat-num');
  });
  it('reads the three phases only from measured landmarks', () => {
    const lm = (y: number) => Array.from({ length: 33 }, (_, i) => ({ x: 0.5, y: i === 15 || i === 16 ? y : 0.5, visibility: 1 }));
    const frames = [lm(0.7), lm(0.6), lm(0.3), lm(0.5), lm(0.6)];
    const times = [0, 0.1, 0.2, 0.3, 0.4];
    const out = phaseTimes(frames, times, 4);
    expect(out.map((p) => p.key)).toEqual(['stance', 'lift', 'contact']);
    expect(out[1].time).toBe(0.2);
    expect(phaseTimes([], [], 0)).toEqual([]);
  });
  it('mirrors the broadcast skin on the native feed, academy and rewards screens', () => {
    for (const p of ['expo/app/community/feed.tsx', 'expo/app/academy.tsx', 'expo/app/rewards.tsx']) {
      const src = read(p);
      expect(src).toContain('borderLeftWidth: 3');
      expect(src).toContain('display.heavy');
      expect(src).toContain('statNum');
    }
  });
});
