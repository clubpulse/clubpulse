// The app's Home cards: every card the website can show has somewhere to go in the app, and the role names are the agreed ones.
import * as fs from 'fs';
import * as path from 'path';
import { HOME_CARD_TITLES } from '@/lib/home/cards';

const expo = path.join(__dirname, '../../expo');
const read = (p: string) => fs.readFileSync(path.join(expo, p), 'utf8');

describe('Expo launch parity', () => {
  it('maps every href the card builders use', () => {
    const source = read('../src/lib/home/cards.ts').split('\n').filter((l) => !l.startsWith('import')).join('\n');
    const hrefs = new Set([...source.matchAll(/'(\/[a-z][a-z/-]*)(?:\?[^']*)?'/g)].map((m) => m[1]));
    expect(hrefs.size).toBeGreaterThanOrEqual(10);
    const mapped = read('lib/homeCards.ts');
    for (const h of hrefs) expect(mapped).toContain(`'${h}`);
  });
  it('names the roles Player, Coach, Parent and Club Admin', () => {
    const src = read('lib/homeCards.ts');
    expect(src).toMatch(/player: 'Player', coach: 'Coach', parent: 'Parent', admin: 'Club Admin'/);
  });
  it('has four card titles per role', () => {
    for (const role of ['player', 'coach', 'parent', 'admin'] as const) expect(Object.values(HOME_CARD_TITLES[role]).length).toBe(4);
  });
  it('keeps the lock and launch Scores flags out of the app, and the build at 1.0.0 / 13', () => {
    const all = ['constants/features.ts', 'eas.json', 'app.json'].map(read).join('\n');
    expect(all).not.toMatch(/EXPO_PUBLIC_(LAUNCH_SCORES|UNDER_18_LOCK)_ENABLED/);
    const app = JSON.parse(read('app.json')).expo;
    expect([app.version, app.ios.buildNumber, app.android.versionCode]).toEqual(['1.0.0', '13', 13]);
  });
  it('puts no secret or service key in eas.json', () => {
    expect(read('eas.json')).not.toMatch(/service_role|SERVICE_ROLE|SECRET/i);
  });
});
