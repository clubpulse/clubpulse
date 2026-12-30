import { COACH_MENU, barFor, locate, tabsFor } from '@/lib/nav/hubs';

const labels = (r: Parameters<typeof tabsFor>[0], junior = false) => tabsFor(r, { junior }).map((t) => t.label);

describe('v6 tabs', () => {
  it('gives each role its five tabs', () => {
    expect(labels('player')).toEqual(['Home', 'Analysis', 'Community', 'Wellness', 'Academy']);
    expect(labels('coach')).toEqual(['Students', 'Reviews', 'Sessions', 'Messages', 'Community']);
    expect(labels('parent')).toEqual(['My Juniors', 'Progress', 'Messages', 'Community', 'Safety']);
  });
  it('never shows the senior Community to an under-18; Wellness is shown and gated on the server (RC1-C)', () => {
    expect(labels('player', true)).toEqual(['Home', 'Analysis', 'Wellness', 'Academy']);
    expect(barFor('player', { junior: true }).map((b) => b.label)).not.toContain('Community');
  });
  it('has the sub-tabs the brief asks for', () => {
    const t = (r: 'player' | 'coach' | 'parent', k: string) => tabsFor(r).find((x) => x.key === k)!.segments.map((s) => s.label);
    expect(t('player', 'home')).toEqual(['Today', 'Progress', 'Schedule']);
    expect(t('player', 'analysis')).toEqual(['Clip', 'Net Lab', 'History']);
    expect(t('player', 'academy')).toEqual(['Levels', 'Match Play', 'Net Plan', 'Cricket IQ', 'Coach AI']);
    expect(t('player', 'community')).toEqual(['Feed', 'Play Near You', 'Coaches', 'Inbox']);
    expect(t('coach', 'community')).toEqual(['Feed', 'Discover', 'Play Near You']);
    expect(t('coach', 'sessions')).toContain('Small-Group Sessions');
    expect(t('parent', 'juniors')).toEqual(['Juniors', 'Calendar', 'My Routine']);
    expect(t('parent', 'community')).toEqual(['Club & Parents', "My Junior's U-18 Space"]);
  });
  it('puts Payouts & Pricing in the Coach menu', () => {
    expect(COACH_MENU[0]).toMatchObject({ label: 'Payouts & Pricing', web: '/coach/payouts' });
  });
  it('finds the tab and sub-tab for a page', () => {
    expect(locate('player', '/analyse', '')?.segment?.key).toBe('clip');
    expect(locate('player', '/analyse', 'tab=netlab')?.segment?.key).toBe('net-lab');
    expect(locate('player', '/academy/lessons/abc', '')?.tab.key).toBe('academy');
    // Coach AI lives in Academy: its route is unchanged, but it lights Academy and shows Academy's section tabs
    const coach = locate('player', '/companion', '');
    expect(coach?.tab.key).toBe('academy');
    expect(coach?.segment?.key).toBe('coach-ai');
    expect(locate('player', '/companion/anything', '')?.tab.key).toBe('academy');
    expect(locate('player', '/wellness/skills', '')?.segment?.key).toBe('skills');
    expect(locate('coach', '/small-group', '')?.tab.key).toBe('sessions');
    expect(locate('parent', '/parent/concern', '')?.tab.key).toBe('safety');
    expect(locate('player', '/account', '')).toBeNull();
  });
  it('the parent tabs have no direct message route to a child', () => {
    const hrefs = tabsFor('parent').flatMap((t) => [t.web, ...t.segments.map((s) => s.web)]);
    expect(hrefs.join(' ')).not.toMatch(/dm|direct/i);
  });
});

describe('Clip page has no Technique | Net Lab toggle', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../components/analyse/AnalyseClient.tsx'), 'utf8'); // eslint-disable-line @typescript-eslint/no-require-imports
  it('renders no mode toggle, no second Analyse heading, and no Net Lab text on the Clip page', () => {
    expect(src).not.toContain("['net', 'Net Lab'");
    expect(src).not.toContain('>Analyse</h1>');
    expect(src).not.toMatch(/Technique, and Net Lab/);
    expect(src).toContain('Film or upload a clip to see your technique. Clips stay on this phone.');
  });
  it('still opens Net Lab for ?tab=net', () => {
    const page = require('fs').readFileSync(require('path').join(__dirname, '../app/analyse/page.tsx'), 'utf8'); // eslint-disable-line @typescript-eslint/no-require-imports
    expect(page).toContain("tab === 'netlab' ? 'net' : 'pose'");
  });
});
