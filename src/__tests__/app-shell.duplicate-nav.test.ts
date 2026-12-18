import { readFileSync } from 'fs';
import { safeAppPath } from '@/lib/auth/app-view';
import { join } from 'path';

const root = join(__dirname, '..', '..');
const read = (f: string) => readFileSync(join(root, f), 'utf8');

describe('pages inside the phone app do not repeat the native navigation', () => {
  it('the app shell marks itself and the css hides the repeated bars', () => {
    expect(read('src/components/layout/DashboardShell.tsx')).toContain('data-app-view="1"');
    expect(read('src/components/layout/app-v6.css')).toMatch(/\[data-app-view\] \.app-hide-in-app \{ display: none/);
  });
  it('the Wellness pill row (every Wellness page uses the frame) and the Play back link are hideable', () => {
    expect(read('src/components/wellness/v1/WellnessFrame.tsx')).toMatch(/<nav aria-label="Wellness sections" className="app-hide-in-app"/);
    expect(read('src/app/(dashboard)/academy/play/page.tsx')).toMatch(/href="\/academy" className="[^"]*app-hide-in-app/);
  });
  it('every Wellness page renders through the frame', () => {
    for (const f of ['page', 'routine/page', 'skills/page', 'recovery/page', 'fitness/page', 'support/page']) {
      expect(read(`src/app/(dashboard)/wellness/${f}.tsx`)).toContain('WellnessFrame');
    }
  });
  it('Match Play lists every game as a V6 panel row, with no emoji and a link to Daily Scores games', () => {
    const src = read('src/app/(dashboard)/academy/play/page.tsx');
    for (const t of ["Umpire's Call", 'Who Am I?', 'Scorecard Detective', 'Season Manager', 'Auction Room', 'Daily Scores games']) expect(src).toContain(t);
    expect(src).toContain('ListRow');
  });
  it('the steps card uses V6 Lime, not the old green', () => {
    const src = read('expo/components/StepsCard.tsx');
    expect(src).toContain("earned: { color: '#C6FF1A'");
    expect(src).not.toContain('colors.success');
  });
  it('phone Home is the website dashboard, with its Today | Progress | Schedule views and no repeated greeting bar', () => {
    const home = read('expo/app/(tabs)/index.tsx');
    expect(home).not.toContain('RoleDashboard');
    expect(home).toContain('<WebScreen');
    expect(home).toContain('app=home');
    expect(read('src/components/home/HomeGreeting.tsx')).toContain('app-hide-in-app');
    const dash = read('src/app/(dashboard)/dashboard/page.tsx');
    for (const c of ['HomeTabs', 'TodayPlayer', 'PlayerProgress', 'PlayerSchedule']) expect(dash).toContain(c);
    // /dashboard stays in the web view only when it is the Home tab asking
    expect(read('expo/app/web.tsx')).toContain('app=home');
  });
  it('the app view may open /dashboard', () => {
    expect(safeAppPath('/dashboard?as=player&app=home')).toBe('/dashboard?as=player&app=home');
  });
});
