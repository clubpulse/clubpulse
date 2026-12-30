import fs from 'node:fs';
import path from 'node:path';
import { HERO_IDS, HERO_ASSET_OVERRIDES } from '@/components/public/hero-visuals';

describe('hero visual registry', () => {
  it('has an entry for every hero id', () => {
    expect(Object.keys(HERO_ASSET_OVERRIDES).sort()).toEqual([...HERO_IDS].sort());
  });
  it('any override points at a real file with alt text and dimensions', () => {
    for (const id of HERO_IDS) {
      const o = HERO_ASSET_OVERRIDES[id];
      if (!o) continue;
      expect(fs.existsSync(path.join(process.cwd(), 'public', o.src))).toBe(true);
      expect(o.alt.length).toBeGreaterThan(10);
      expect(o.width).toBeGreaterThan(0);
      expect(o.height).toBeGreaterThan(0);
    }
  });
  it('the Parents hero no longer uses the helmet photograph', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'src/components/public/pages/roles/ParentsPage.tsx'), 'utf8');
    expect(src).not.toContain('parents-hero-club-nets');
  });
});
