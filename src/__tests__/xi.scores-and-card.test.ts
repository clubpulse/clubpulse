/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { onlyClubAdmin, XI_POINTS, XI_EVENT_SOURCES } from '@/lib/xi/scores';
import { matchRef, statsFromRow } from '@/lib/xi/sync';
import { parseXiOpen as webParse, xiOpenMessage } from '@/lib/xi/launch-bridge';
import { parseXiOpen as appParse } from '../../expo/lib/xiLaunch';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }));
jest.mock('@/lib/account/lock', () => ({ accountLockFor: jest.fn(), isLocked: jest.fn() }));
jest.mock('@/lib/scores/context', () => ({ getPrimaryClubId: jest.fn(), isAdultPlayer: jest.fn() }));
jest.mock('@/lib/xi/client', () => ({ xiSyncPerformance: jest.fn() }));

const read = (p: string) => readFileSync(p, 'utf8');

describe('XI Scores scale', () => {
  it('is the locked scale', () => {
    expect(XI_POINTS).toEqual({ xi_account_linked: 5, xi_contest_entered: 2, xi_contest_top_25: 4, xi_contest_top_3: 8, xi_contest_winner: 12, xi_match_sync: 3, xi_match_pom: 5 });
    expect(Object.values(XI_EVENT_SOURCES)).toHaveLength(4);
  });
  it('the migration registers the same amounts, uncapped', () => {
    const sql = read('supabase/migrations/20261227000001_xi_scores_rules.sql');
    for (const [source, amount] of Object.entries(XI_POINTS)) {
      expect(sql).toMatch(new RegExp(`'${source}',[^\\n]*?, *${amount}, FALSE`));
    }
    expect(sql).toMatch(/ON CONFLICT \(source\) DO NOTHING/);
    expect(sql).not.toMatch(/setoryyizfqdfdpswpwl/);
  });
  it('Club Admin-only accounts earn nothing; anyone with another role does', () => {
    expect(onlyClubAdmin(['club_admin'])).toBe(true);
    expect(onlyClubAdmin(['club_admin', 'club_admin'])).toBe(true);
    expect(onlyClubAdmin(['club_admin', 'coach'])).toBe(false);
    expect(onlyClubAdmin(['player'])).toBe(false);
    expect(onlyClubAdmin([])).toBe(false);
  });
});

describe('match sync helpers', () => {
  it('uses one reference per match and player', () => {
    expect(matchRef('m1', 'u1')).toBe('xi_match:m1:u1');
  });
  it('skips players who did nothing on the card', () => {
    const base = { user_id: 'u', runs: 0, balls_faced: 0, fours: 0, sixes: 0, overs_bowled: 0, runs_conceded: 0, wickets: 0, catches: 0, run_outs: 0, stumpings: 0, how_out: null };
    expect(statsFromRow(base)).toBeNull();
    expect(statsFromRow({ ...base, catches: 1 })?.catches).toBe(1);
    expect(statsFromRow({ ...base, runs: 0, balls_faced: 3, how_out: 'bowled' })).not.toBeNull();
  });
});

describe('Open The XI bridge', () => {
  const msg = xiOpenMessage('https://www.the-xi.app/auth/shiftup-sso?token=t');
  it('web and phone parsers agree', () => {
    for (const data of [msg, JSON.stringify({ type: 'xi:open', url: 'https://evil.com/x' }), JSON.stringify({ type: 'xi:open', url: 'http://www.the-xi.app/' }), JSON.stringify({ type: 'other' }), 'junk', JSON.stringify({ type: 'xi:open', url: 'https://www.the-xi.app.evil.com/' })]) {
      expect(appParse(data)).toBe(webParse(data));
    }
  });
  it('only opens The XI over https', () => {
    expect(webParse(msg)).toBe('https://www.the-xi.app/auth/shiftup-sso?token=t');
    expect(webParse(JSON.stringify({ type: 'xi:open', url: 'https://evil.com/x' }))).toBeNull();
    expect(webParse(JSON.stringify({ type: 'xi:open', url: 'https://www.the-xi.app.evil.com/' }))).toBeNull();
    expect(webParse(JSON.stringify({ type: 'xi:open', url: 'http://www.the-xi.app/' }))).toBeNull();
  });
  it('the phone opens it in the in-app WebView, before the steps check', () => {
    const src = read('expo/app/web.tsx');
    expect(src).toMatch(/parseXiOpen\(event\.nativeEvent\.data\)/);
    expect(src.indexOf('parseXiOpen(event')).toBeLessThan(src.indexOf('if (!steps) return;'));
    expect(src).toMatch(/pathname: '\/xi'/);
    expect(read('expo/app/xi.tsx')).toContain('react-native-webview');
    expect(read('expo/app/_layout.tsx')).toContain('name="xi"');
  });
});

describe('Community card (V6, no emojis)', () => {
  const card = read('src/components/community/XiFantasyCard.tsx');
  it('has the title, the single Lime CTA and the Scores note', () => {
    expect(card).toContain('The XI Fantasy');
    expect(card).toContain('Open The XI');
    expect(card).toContain('#C6FF1A');
    expect(card).toContain('#0A1024');
    expect(card).toContain('/community/fantasy');
    expect(card).not.toContain('target="_blank"');
    expect(card).toMatch(/earns SHIFTUP Scores/);
    expect(card).not.toContain('—');
  });
  it('has no emojis or tick, cross or star glyphs', () => {
    expect(card).not.toMatch(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2B50]/u);
  });
  it('is shown on the Community page for adults only', () => {
    const src = read('src/lib/roles/pillar-page.tsx');
    expect(src).toMatch(/key === 'community'/);
    expect(src).toMatch(/!lock\.locked && !lock\.junior/);
    expect(src).toContain('xiFantasyEnabled()');
  });
});

describe('The XI client source', () => {
  it('has no stale host', () => {
    expect(read('src/lib/xi/client.ts')).not.toMatch(/api\.the-xi\.app/);
  });
});
