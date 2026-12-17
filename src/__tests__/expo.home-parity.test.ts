// The app's Home cards: every card the website can show has somewhere to go in the app, and the role names are the agreed ones.
import * as fs from 'fs';
import * as path from 'path';
import { HOME_CARD_TITLES, playerCards, coachCards, parentCards, adminCards } from '@/lib/home/cards';
import { DEFAULT_CARDS } from '../../expo/lib/homeCardDefaults';
import { pillarTiles, PILLARS } from '../../expo/lib/pillars';
import { firstNameOf } from '../../expo/lib/names';
import type { UserRole } from '../../expo/lib/roles';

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
  it('has the agreed card titles per role', () => {
    for (const role of ['player', 'coach', 'parent', 'admin'] as const) expect(Object.values(HOME_CARD_TITLES[role]).length).toBe(role === 'coach' ? 3 : 4);
  });
  it('keeps the lock and launch Scores flags out of the app, and the version at 1.0.0 with EAS owning build numbers', () => {
    const all = ['constants/features.ts', 'eas.json', 'app.json'].map(read).join('\n');
    expect(all).not.toMatch(/EXPO_PUBLIC_(LAUNCH_SCORES|UNDER_18_LOCK)_ENABLED/);
    const app = JSON.parse(read('app.json')).expo;
    expect(app.version).toBe('1.0.0');
    // Build numbers are owned by EAS (appVersionSource: remote), so app.json carries none.
    expect([app.ios.buildNumber, app.android.versionCode]).toEqual([undefined, undefined]);
  });
  it('puts no secret or service key in eas.json', () => {
    expect(read('eas.json')).not.toMatch(/service_role|SERVICE_ROLE|SECRET/i);
  });

  it('has client fallback cards that read exactly like the server\'s empty cards', () => {
    expect(DEFAULT_CARDS.player).toEqual(playerCards({ checkedInToday: false, clipToday: false, weekly: 0, personalBest: 0, isPersonalBest: false, season: 0, latestMark: null, latestFix: null, latestAt: null }));
    expect(DEFAULT_CARDS.coach).toEqual(coachCards({ nextSession: null }));
    expect(DEFAULT_CARDS.parent).toEqual(parentCards({ children: [], selected: null }));
    expect(DEFAULT_CARDS.admin).toEqual(adminCards({ players: 0, activeThisWeek: 0, inactive7d: 0, pendingApprovals: 0, openIncidents: 0 }));
  });
  it('defaults the new launch flags off', () => {
    const src = read('constants/features.ts');
    for (const f of ['HOME_EXTRAS_ENABLED', 'TAB_EXTRAS_ENABLED', 'RUN_CHASE_ENABLED']) expect(src).toMatch(new RegExp(`${f} = process\\.env\\.EXPO_PUBLIC_${f} === 'true'`));
  });
});

describe('Expo tabs show only what the viewed role sees', () => {
  const sw = { store: false, deals: false, cards: false };
  const tiles = (key: Parameters<typeof pillarTiles>[0], role: UserRole) => {
    const t = pillarTiles(key, { roles: [role], junior: false, switches: sw });
    return { ...t, labels: [...t.top, ...(t.big ? [t.big] : [])].map((l) => l.label), all: [...t.top, ...(t.big ? [t.big] : []), ...t.rest].map((l) => l.key) };
  };
  it('Analysis: a player gets My Progress, never the coach\'s Form Guide; a coach the reverse', () => {
    expect(tiles('technique', 'player').all).toContain('progress');
    expect(tiles('technique', 'player').all).not.toContain('form');
    expect(tiles('technique', 'coach').all).toContain('form');
    expect(tiles('technique', 'coach').all).not.toContain('progress');
  });
  it('Community: My Juniors and Add a Junior are for a parent only', () => {
    for (const role of ['player', 'coach', 'club_admin'] as UserRole[]) expect(tiles('community', role).all).not.toContain('children');
    expect(tiles('community', 'parent').all).toContain('children');
    expect(tiles('community', 'player').all).not.toContain('add-child');
  });
  it('has no Extras, no Net Plan twice, and no club or fixture wording at launch', () => {
    for (const key of ['technique', 'community', 'wellness', 'academy'] as const) {
      const t = tiles(key, 'player');
      expect(t.rest).toEqual([]);
      expect(t.top.length).toBeLessThanOrEqual(key === 'technique' ? 6 : 4);
    }
    expect(tiles('technique', 'player').all).not.toContain('plan');
    expect(tiles('academy', 'player').all).toContain('plan');
    const everything = ['technique', 'community', 'wellness', 'academy'].flatMap((k) => tiles(k as never, 'player').all);
    expect(everything).not.toContain('club');
    expect(everything).not.toContain('league');
    expect(read('lib/pillars.ts')).not.toMatch(/your matches|Fixtures'/);
  });
  it('Wellness keeps Talk to Someone and Mind Nets, Academy keeps Match Play, Net Plan and the Coaching Manual', () => {
    const w = tiles('wellness', 'parent');
    expect(w.all).toContain('support');
    expect(tiles('wellness', 'player').all).toEqual(expect.arrayContaining(['mindfulness', 'meditation', 'mindset', 'support', 'training']));
    expect(tiles('academy', 'player').all).toEqual(expect.arrayContaining(['games', 'plan', 'academy']));
  });
});

describe('Expo polish round 2', () => {
  it('greets by first name, never initials', () => {
    expect(firstNameOf('Ishwar Suresh')).toBe('Ishwar');
    expect(firstNameOf('IS Player')).toBeNull();
    expect(firstNameOf('IS')).toBeNull();
    expect(firstNameOf('  ')).toBeNull();
    expect(firstNameOf(undefined)).toBeNull();
    expect(firstNameOf('Al Smith')).toBe('Al');
  });
  it('shows one Coaches card in Analysis, and no "approved by your club" anywhere in the app', () => {
    const t = pillarTiles('technique', { roles: ['player'], junior: false, switches: { store: false, deals: false, cards: false } });
    const coaches = [...t.top, ...(t.big ? [t.big] : [])].filter((l) => /coach/i.test(l.label) && l.key !== 'coach-ai');
    expect(coaches.map((l) => [l.label, l.detail])).toEqual([['Coaching', 'Find and book a coach']]);
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.name !== 'node_modules').flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : /\.(tsx?|md)$/.test(e.name) ? [path.join(d, e.name)] : []);
    for (const f of walk(expo)) expect(fs.readFileSync(f, 'utf8')).not.toMatch(/approved by your club/i);
  });
  it('has no "Tab name:" prefix on any tab hero, and Community shows Feed and Net Challenges, not a profile card', () => {
    for (const p of PILLARS) expect(p.tagline).not.toMatch(/^(Technique|Analysis|Community|Wellness|Academy):/);
    const t = pillarTiles('community', { roles: ['player'], junior: false, switches: { store: false, deals: false, cards: false } });
    const keys = [...t.top, ...(t.big ? [t.big] : []), ...t.rest].map((l) => l.key);
    expect(keys).toEqual(['challenges', 'feed']);
    expect(keys).not.toContain('cv');
    expect(t.rest).toEqual([]);
  });
});
