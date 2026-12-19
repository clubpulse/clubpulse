// The phone's five player tabs open straight into the same tabbed hubs as the website, share one top bar, and never
// show a column of placeholder arrows.
import { existsSync, readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { tabsFor } from '../../expo/lib/hubs';
import { iconForPage } from '../../expo/lib/pageIcons';

const read = (p: string) => readFileSync(join(process.cwd(), 'expo', p), 'utf8');

describe('Player tabs are direct tabbed hubs', () => {
  it.each([
    ['app/(tabs)/technique.tsx', 'analysis'],
    ['app/(tabs)/learn/index.tsx', 'academy'],
    ['app/(tabs)/wellness/index.tsx', 'wellness'],
    ['app/(tabs)/community.tsx', 'community'],
  ])('%s renders <HubScreen tab="%s"> with no launcher menu', (file, tab) => {
    const src = read(file);
    expect(src).toMatch(new RegExp(`<HubScreen[^>]*tab="${tab}"`));
    expect(src).not.toMatch(/HubLanding/);
  });
  it('keeps native step sync, shown as a card inside the Wellness Overview page only', () => {
    const src = read('app/(tabs)/wellness/index.tsx');
    expect(src).toMatch(/useSteps\(\)/);
    expect(src).not.toMatch(/<List|SECTIONS/);
    const web = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');
    const dir = join(process.cwd(), 'src/app/(dashboard)/wellness');
    expect(web('src/app/(dashboard)/wellness/page.tsx')).toContain('<StepsStrip');
    for (const d of readdirSync(dir).filter((n) => n !== 'page.tsx' && existsSync(join(dir, n, 'page.tsx')))) {
      expect(web(`src/app/(dashboard)/wellness/${d}/page.tsx`)).not.toContain('StepsStrip');
    }
  });
  it('only asks for the camera on Analysis pages that film', () => {
    expect(read('components/HubScreen.tsx')).toMatch(/camera && current\.web\.startsWith\('\/analyse'\)/);
  });
});

describe('One top bar on all five tabs', () => {
  it('Home uses the shared TopBar and has no custom header', () => {
    const home = read('app/(tabs)/index.tsx');
    expect(home).toMatch(/<TopBar \/>/);
    expect(home).not.toMatch(/RoleSwitch|scoreBadge|profileBtn|PLAYER/);
    // Home is the website's own /dashboard, under that one bar
    expect(home).toMatch(/\/dashboard\?/);
    expect(home.indexOf('<TopBar />')).toBeLessThan(home.indexOf('<WebScreen'));
  });
  it('the hubs carry the same TopBar', () => {
    expect(read('components/HubScreen.tsx')).toMatch(/<TopBar /);
  });
});

describe('No repeated placeholder arrows', () => {
  it('HubLanding no longer hardcodes chevron-forward-circle-outline', () => {
    expect(read('components/v6/HubLanding.tsx')).not.toContain('chevron-forward-circle-outline');
    expect(read('components/v6/HubLanding.tsx')).toMatch(/iconForPage\(p\.path\)/);
    expect(read('app/(tabs)/wellness/index.tsx')).not.toContain('chevron-forward-circle-outline');
  });
  it('every page of every role gets its own icon, never the generic fallback', () => {
    for (const role of ['player', 'coach', 'parent', 'admin'] as const) {
      for (const tab of tabsFor(role)) {
        const pages = tab.segments.length ? tab.segments.map((s) => s.web) : [tab.web];
        const icons = pages.map(iconForPage);
        expect(icons).not.toContain('document-text-outline');
        expect(new Set(icons).size).toBe(icons.length);
      }
    }
  });
});
