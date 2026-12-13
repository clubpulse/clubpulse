import { COACH_MENU, barFor, locate, tabsFor } from '@/lib/nav/hubs';

const labels = (r: Parameters<typeof tabsFor>[0], junior = false) => tabsFor(r, { junior }).map((t) => t.label);

describe('v6 tabs', () => {
  it('gives each role its five tabs', () => {
    expect(labels('player')).toEqual(['Home', 'Analysis', 'Academy', 'Wellness', 'Community']);
    expect(labels('coach')).toEqual(['Students', 'Reviews', 'Sessions', 'Messages', 'Community']);
    expect(labels('parent')).toEqual(['My Juniors', 'Progress', 'Messages', 'Community', 'Safety']);
  });
  it('never shows Wellness (or the senior Community) to an under-18', () => {
    expect(labels('player', true)).toEqual(['Home', 'Analysis', 'Academy']);
    expect(barFor('player', { junior: true }).map((b) => b.label)).not.toContain('Wellness');
  });
  it('has the sub-tabs the brief asks for', () => {
    const t = (r: 'player' | 'coach' | 'parent', k: string) => tabsFor(r).find((x) => x.key === k)!.segments.map((s) => s.label);
    expect(t('player', 'home')).toEqual(['Today', 'Progress', 'Schedule']);
    expect(t('player', 'analysis')).toEqual(['Clip', 'Coach AI', 'Net Lab', 'History']);
    expect(t('player', 'academy')).toEqual(['Match Play', 'Net Plan', 'Coaching Manual']);
    expect(t('player', 'community')).toEqual(['Feed', 'Play Near You', 'Coaches', 'Inbox']);
    expect(t('coach', 'community')).toEqual(['Feed', 'Discover', 'Play Near You']);
    expect(t('coach', 'sessions')).toContain('Small-Group Sessions');
    expect(t('parent', 'juniors')).toEqual(['Juniors', 'Calendar']);
    expect(t('parent', 'community')).toEqual(['Club & Parents', "My Junior's U-18 Space"]);
  });
  it('puts Payouts & Pricing in the Coach menu', () => {
    expect(COACH_MENU[0]).toMatchObject({ label: 'Payouts & Pricing', web: '/coach/payouts' });
  });
  it('finds the tab and sub-tab for a page', () => {
    expect(locate('player', '/analyse', '')?.segment?.key).toBe('clip');
    expect(locate('player', '/analyse', 'tab=netlab')?.segment?.key).toBe('net-lab');
    expect(locate('player', '/academy/lessons/abc', '')?.tab.key).toBe('academy');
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
