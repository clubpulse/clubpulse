// The four pillar tabs on the phone follow the website's pillar pages (PillarPageView): header card, two buttons,
// pillar switcher, two-column cards, "On the way". Checked against the app source, as the other Expo tests do.
import fs from 'fs';
import path from 'path';
import { PILLARS, pillarTiles } from '../../expo/lib/pillars';

const read = (p: string) => fs.readFileSync(path.join(__dirname, '../../expo', p), 'utf8');
const screen = read('components/PillarScreen.tsx');
const header = read('components/PillarHeader.tsx');
const glyph = read('components/Glyph.tsx');

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}]/u;
const EM_DASH = /—/;

describe('Pillar tab layout', () => {
  it('lays out the header, then the cards, then On the way, as the website does', () => {
    expect(screen.indexOf('<PillarHeader')).toBeLessThan(screen.indexOf('main.map'));
    expect(screen.indexOf('main.map')).toBeLessThan(screen.indexOf('styles.soonEyebrow'));
  });
  it('has the label, live dot, shining title, two buttons and a four-pillar switcher in the header', () => {
    expect(header).toMatch(/Pillar \{n\} of \{PILLARS\.length\}/);
    expect(header).toMatch(/LiveDot/);
    expect(header).toMatch(/ShineTitle/);
    expect(header).toMatch(/Back to Home/);
    expect(header).toMatch(/PILLARS\.map/);
    expect(header).toMatch(/accessibilityState=\{\{ selected: current \}\}/);
    expect(header).toMatch(/Beam/);
    expect(header).toMatch(/Dots/);
  });
  it('shows cards in two columns that fade in one after another', () => {
    expect(screen).toMatch(/flexBasis: '46%'/);
    expect(screen).toMatch(/index=\{i \+ 1\}/);
    expect(screen).toMatch(/arrow-up-right/);
  });
  it('keeps every card and button at least 44 pt, with a role and a label', () => {
    expect(header).toMatch(/minHeight: 44/);
    expect(screen).toMatch(/width: 44, height: 44/);
    expect(screen).toMatch(/label=\{`\$\{tile\.label\}\. \$\{tile\.detail\}`\}/);
    expect((header.match(/accessibilityRole="button"/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });
  it('stops its animations when the phone is set to reduce motion', () => {
    expect(header.match(/useReducedMotion/g)!.length).toBeGreaterThanOrEqual(4);
    expect(glyph).toMatch(/if \(reduced \|\| kind === 'none'\) return/);
  });
  it('keeps the phone-only pieces and the junior lock', () => {
    expect(screen).toMatch(/lockedForJunior/);
    expect(screen).toMatch(/JuniorCommunity/);
    expect(screen).toMatch(/DailyThought/);
    expect(screen).toMatch(/Run Chase/);
    expect(screen).toMatch(/Community opens soon/);
    expect(screen).toMatch(/waiting/);
  });
  it('uses the website heading font on these screens', () => {
    expect(read('app/_layout.tsx')).toMatch(/BricolageGrotesque_800ExtraBold/);
    expect(header).toMatch(/pillarDisplay\.heavy/);
  });
});

describe('Pillar icons', () => {
  it('draws a vector icon for every pillar and every page tile, never an emoji', () => {
    const { hasGlyph } = jest.requireActual('../../expo/components/GlyphMap') as { hasGlyph: (e: string) => boolean };
    const roles = ['player', 'coach', 'parent', 'admin', 'umpire'] as never[];
    const icons = new Set<string>(PILLARS.map((p) => p.emoji));
    for (const p of PILLARS) {
      const t = pillarTiles(p.key, { roles, junior: false, switches: { store: true, deals: true, cards: true } });
      for (const tile of [...t.top, ...(t.big ? [t.big] : []), ...t.rest, ...t.more]) icons.add(tile.icon);
    }
    icons.add('⭐');
    for (const e of icons) expect({ e, ok: hasGlyph(e) }).toEqual({ e, ok: true });
  });
  it('does not draw an emoji as text in the pillar screens', () => {
    expect(screen).not.toMatch(/<Text[^>]*>\s*\{tile\.icon\}/);
    expect(screen).not.toMatch(/pillar\.emoji\}/);
    expect(header).not.toMatch(/<Text[^>]*>\s*\{pillar\.emoji/);
  });
});

describe('Pillar copy', () => {
  it('has no emoji or em-dash in the new screens', () => {
    for (const s of [screen, header]) {
      expect(s).not.toMatch(EMOJI);
      expect(s).not.toMatch(EM_DASH);
    }
  });
  it('lists "On the way" as in the website, without the web-only breathing circle line', () => {
    const all = PILLARS.flatMap((p) => p.soon);
    expect(all).toContain('Front-on ball tracking');
    expect(all).toContain('Club against club leaderboards');
    expect(all.join(' ')).not.toMatch(/breathing circle/i);
  });
});
