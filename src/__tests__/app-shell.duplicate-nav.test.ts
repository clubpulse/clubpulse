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
  it('Wellness uses the shared section tabs, with no second pill row, and the Play back link is hideable', () => {
    const frame = read('src/components/wellness/v1/WellnessFrame.tsx');
    expect(frame).not.toMatch(/<nav aria-label="Wellness sections"/);
    expect(frame).not.toContain('Glyph');
    expect(frame).toContain('wellness-page');
    expect(read('src/app/(dashboard)/academy/play/page.tsx')).toMatch(/href="\/academy" className="[^"]*app-hide-in-app/);
  });
  it('every Wellness page renders through the frame', () => {
    for (const f of ['page', 'routine/page', 'skills/page', 'recovery/page', 'fitness/page', 'support/page']) {
      expect(read(`src/app/(dashboard)/wellness/${f}.tsx`)).toContain('WellnessFrame');
    }
  });
  it('Match Play lists every game as a V6 panel row, with no emoji and a link to Daily Scores games', () => {
    const src = read('src/app/(dashboard)/academy/play/page.tsx');
    for (const t of ["Umpire's Call", 'Scorecard Detective', 'Season Manager', 'Auction Room', 'Daily Scores games']) expect(src).toContain(t);
    expect(src).not.toContain('Who Am I?');
    expect(read('src/app/(dashboard)/academy/play/[game]/page.tsx')).toContain("game === 'whoami'");
    expect(read('src/lib/games/bank-whoami.ts')).toContain('Who Am I?');
    expect(src).toContain('ListRow');
  });
  it('the steps card is a V6 page card with Lime, not the old green or gold', () => {
    const src = read('src/components/wellness/v1/StepsStrip.tsx');
    expect(src).toContain('#C6FF1A');
    expect(src).toContain('app-card');
    expect(src).not.toMatch(/colors\.(success|gold)/);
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

describe('Academy Levels and the Net Plan page', () => {
  const { tabsFor, locate } = jest.requireActual('@/lib/nav/hubs') as typeof import('@/lib/nav/hubs');
  it('Levels is the first Academy segment and each Academy path highlights its own', () => {
    const academy = tabsFor('player').find((t) => t.key === 'academy')!;
    expect(academy.segments.map((s) => s.label)).toEqual(['Levels', 'Match Play', 'Net Plan', 'Cricket IQ', 'Coach AI']);
    const seg = (p: string) => locate('player', p, '')?.segment?.key;
    expect(seg('/academy')).toBe('levels');
    expect(seg('/academy/lesson/abc')).toBe('levels');
    expect(seg('/academy/progress')).toBe('levels');
    expect(seg('/academy/play')).toBe('match-play');
    expect(seg('/academy/play/umpire')).toBe('match-play');
    expect(seg('/academy/plan')).toBe('net-plan');
  });
  it('Net Plan hides its back link in the app, uses V6 colours and keeps the safety note as a footer', () => {
    const src = read('src/app/(dashboard)/academy/plan/page.tsx');
    expect(src).toMatch(/href="\/academy" className="[^"]*app-hide-in-app/);
    expect(src).not.toContain('239,200,74');
    expect(src).not.toContain('<ol');
    expect(src.indexOf('not medical advice')).toBeGreaterThan(src.indexOf('<PlanForm'));
    expect(read('src/components/academy/PlanForm.tsx')).toMatch(/background: '#C6FF1A', color: '#0A1024'/);
    expect(read('src/app/(dashboard)/academy/page.tsx')).toContain('hideHeaderInApp');
  });
});
