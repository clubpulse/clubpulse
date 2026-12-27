// The four pillar tabs on the phone follow the website's pillar pages (PillarPageView): a compact header card,
// two-column cards, "On the way". The footer already switches pillars, so the header has no second set of buttons.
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
  it('lays out the header, then the rows, then On the way, as the website does', () => {
    expect(screen.indexOf('<PillarHeader')).toBeLessThan(screen.indexOf('main.map'));
    expect(screen.indexOf('main.map')).toBeLessThan(screen.indexOf('>On the way<'));
  });
  it('has a flat broadcast header: pillar bar, condensed title, tagline, no glow or dots', () => {
    expect(header).toMatch(/pillar\.tagline/);
    expect(header).toMatch(/borderLeftWidth: 3/);
    expect(header).toMatch(/pillarDisplay\.heavy/);
    expect(header).not.toMatch(/Back to Home/);
    expect(header).not.toMatch(/LeadButton/);
    expect(header).not.toMatch(/PILLARS\.map/);
    expect(header).not.toMatch(/Beam|Dots|LiveDot|ShineTitle/);
  });
  it('shows hairline rows with a role and a label, at least 44 pt tall', () => {
    expect(screen).toMatch(/minHeight: 60/);
    expect(screen).toMatch(/borderBottomWidth: 1/);
    expect(screen).toMatch(/abel=\{`\$\{tile\.label\}\. \$\{tile\.detail\}`\}/);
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
    expect(read('app/_layout.tsx')).toMatch(/BarlowCondensed_800ExtraBold/);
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
    icons.add('white-medium-star');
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
