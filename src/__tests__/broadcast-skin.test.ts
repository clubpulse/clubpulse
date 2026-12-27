import { readFileSync } from 'fs';
import { join } from 'path';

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
