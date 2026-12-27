// Scores wallet visibility and redemption: the top-bar pill names the balance, the Scores screen
// shows spendable Scores apart from weekly earnings, and Redeem Scores opens the Marketplace.
import fs from 'fs';
import path from 'path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { LaunchScoresView } from '@/components/home/LaunchScoresView';
import { isParked, isParkedPath } from '@/lib/nav/menu';
import { playerCards } from '@/lib/home/cards';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('next/link', () => ({ __esModule: true, default: ({ href, children, ...rest }: { href: string; children: unknown }) => require('react').createElement('a', { href, ...rest }, children) }));

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');
const FLAGS = ['FIXTURES', 'CLUB_TAB', 'CLUB_PAYMENTS', 'UMPIRE', 'EXTRA_TABS'].map((k) => `NEXT_PUBLIC_${k}_ENABLED`);
beforeEach(() => FLAGS.forEach((f) => { delete process.env[f]; }));

const sample = {
  weekly: 0, best: 5, season: 5, isPersonalBest: false, weeklyMax: 865, resets: 'Monday', balance: 280,
  table: [{ key: 'launch_checkin', label: 'Daily check-in', points: 5 }],
  earn: [{ key: 'v1_checkin', label: 'Daily wellness check-in', points: 2 }],
  canEarn: true,
};

describe('Scores pill', () => {
  it('names the spendable balance and opens the Scores wallet on web and phone', () => {
    const web = read('src/components/layout/Navbar.tsx');
    expect(web).toContain('href="/launch-scores"');
    expect(web).toContain('{formatScores(balance)} Scores');
    expect(web).not.toContain('href="/play" className="app-scores"');
    const phone = read('expo/components/v6/TopBar.tsx');
    expect(phone).toContain("router.push('/launch-scores'");
    expect(phone).toContain("balance.toLocaleString('en-GB')} Scores");
  });
});

describe('Scores screen', () => {
  it('shows the wallet balance, weekly earnings, redeem CTA and no raw star glyph', () => {
    const html = renderToStaticMarkup(createElement(LaunchScoresView, { data: sample, kitDiscountsOpen: true }));
    expect(html).toContain('READY TO SPEND');
    expect(html).toContain('280');
    expect(html).toContain('Spendable Scores in your wallet');
    expect(html).toContain('This week');
    expect(html).toContain('Best week');
    expect(html).toContain('Season');
    expect(html).toContain('Redeem Scores');
    expect(html).toContain('href="/marketplace"');
    expect(html).toContain('href="/kit-discounts"');
    expect(html).toContain('What earns Scores');
    expect(html).toContain('<svg');
    expect(html).not.toContain('★');
    expect(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B50]/u.test(html)).toBe(false);
  });
  it('hides Kit Discounts when that page is parked', () => {
    const html = renderToStaticMarkup(createElement(LaunchScoresView, { data: sample, kitDiscountsOpen: false }));
    expect(html).not.toContain('/kit-discounts');
    expect(html).toContain('href="/marketplace"');
  });
  it('keeps web and phone on the same redeem path, with Marketplace open at launch', () => {
    expect(read('src/app/(dashboard)/launch-scores/page.tsx')).toContain('LaunchScoresView');
    expect(read('expo/app/launch-scores.tsx')).toContain("router.push('/marketplace'");
    expect(isParked('/marketplace')).toBe(false);
    expect(isParkedPath('/marketplace')).toBe(false);
    expect(isParked('/kit-discounts')).toBe(false);
  });
});

describe('Player Home', () => {
  it('opens Scores from the This week card and the Scores earned tile', () => {
    expect(playerCards({ checkedInToday: false, clipToday: false, weekly: 0, personalBest: 0, isPersonalBest: false, season: 0, latestMark: null, latestFix: null, latestAt: null })[1].href).toBe('/launch-scores');
    expect(read('src/components/home/TodayPlayer.tsx')).toContain('href="/launch-scores"');
    expect(read('expo/lib/homeCards.ts')).toContain("'/launch-scores': { screen: '/launch-scores' }");
  });
});
