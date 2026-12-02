// Launch Scores rules: amounts, once a day, no weekly cap, Monday reset, season total, personal best, junior rules,
// referral once per friend, streak bonus, and that the migration carries the same numbers and no cap.
import fs from 'fs';
import path from 'path';
import { memdb, client } from './helpers/memdb';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => client() }));

import {
  LAUNCH_POINTS, WEEKLY_MAX_BEFORE_REFERRALS, mayEarn, weekStartOf, seasonStartOf, summarise, streakBonusDue, awardLaunch, launchScoresEnabled, juniorsOrUnknown,
} from '@/lib/scores/launch';

describe('amounts', () => {
  it('are the locked numbers', () => {
    expect(LAUNCH_POINTS).toEqual({
      launch_checkin: 5, launch_lesson: 10, launch_drill: 15, launch_clip: 20, launch_improvement: 40,
      launch_signoff: 25, launch_feed_post: 5, launch_share_parent: 5, launch_referral: 50, launch_streak: 25,
    });
  });
  it('make about 865 a week before referrals', () => { expect(WEEKLY_MAX_BEFORE_REFERRALS).toBe(865); });
  it('match the migration, which has no weekly cap', () => {
    const sql = fs.readFileSync(path.join(__dirname, '../../supabase/migrations/20261202000001_launch_scores_rules.sql'), 'utf8');
    for (const [source, amount] of Object.entries(LAUNCH_POINTS)) expect(sql).toMatch(new RegExp(`\\('${source}',\\s+'[^']+',\\s+'[^']*',\\s+'app',\\s+${amount},\\s+FALSE`));
    expect(sql).toMatch(/DO NOT APPLY TO PRODUCTION/);
    expect(sql).not.toMatch(/weekly_cap_reached/);
    expect(sql).toMatch(/Rollback/);
  });
});

describe('who earns what', () => {
  it('lets only adults post on the Feed and only juniors share with a parent', () => {
    expect(mayEarn('launch_feed_post', { junior: false, adult: true })).toBe(true);
    expect(mayEarn('launch_feed_post', { junior: true, adult: false })).toBe(false);
    expect(mayEarn('launch_share_parent', { junior: true, adult: false })).toBe(true);
    expect(mayEarn('launch_share_parent', { junior: false, adult: true })).toBe(false);
  });
  it('fails closed when the age is unknown', () => {
    expect(mayEarn('launch_feed_post', { junior: false, adult: false })).toBe(false);
    expect(mayEarn('launch_checkin', { junior: false, adult: false })).toBe(true);
  });
  it('the migration enforces the same age rules and needs no club', () => {
    const sql = fs.readFileSync(path.join(__dirname, '../../supabase/migrations/20261202000001_launch_scores_rules.sql'), 'utf8');
    expect(sql).toMatch(/launch_feed_post' AND NOT v_adult/);
    expect(sql).toMatch(/launch_share_parent' AND \(v_dob IS NULL OR v_adult\)/);
    expect(sql).not.toMatch(/'not_member'/);
    expect(sql).toMatch(/already_awarded/);
  });
});

describe('weeks, seasons, personal best', () => {
  it('weeks start on Monday', () => {
    expect(weekStartOf('2026-12-02')).toBe('2026-11-30');
    expect(weekStartOf('2026-11-30')).toBe('2026-11-30');
    expect(weekStartOf('2026-12-06')).toBe('2026-11-30');
    expect(weekStartOf('2026-12-07')).toBe('2026-12-07');
  });
  it('the season starts on 1 March', () => {
    expect(seasonStartOf('2026-12-02')).toBe('2026-03-01');
    expect(seasonStartOf('2027-02-28')).toBe('2026-03-01');
    expect(seasonStartOf('2027-03-01')).toBe('2027-03-01');
  });
  it('the weekly score resets on Monday and the season total is kept', () => {
    const rows = [{ amount: 100, day: '2026-11-29' }, { amount: 50, day: '2026-11-30' }, { amount: 25, day: '2026-12-02' }];
    expect(summarise(rows, '2026-12-02')).toMatchObject({ weekly: 75, season: 175 });
    expect(summarise(rows, '2026-11-29')).toMatchObject({ weekly: 100, season: 100 });
  });
  it('sets the personal-best flag only when this week beats an earlier one', () => {
    const rows = [{ amount: 100, day: '2026-11-25' }, { amount: 150, day: '2026-12-01' }];
    expect(summarise(rows, '2026-12-02')).toMatchObject({ weekly: 150, personalBest: 150, isPersonalBest: true });
    expect(summarise([{ amount: 200, day: '2026-11-25' }, { amount: 50, day: '2026-12-01' }], '2026-12-02')).toMatchObject({ weekly: 50, personalBest: 200, isPersonalBest: false });
  });
  it('has no personal best on a first week, or an empty one', () => {
    expect(summarise([{ amount: 40, day: '2026-12-01' }], '2026-12-02').isPersonalBest).toBe(false);
    expect(summarise([], '2026-12-02')).toEqual({ weekly: 0, season: 0, personalBest: 0, isPersonalBest: false });
  });
  it('does not stop at a weekly cap: a heavy week keeps counting', () => {
    const week = Array.from({ length: 7 }, (_, i) => ({ amount: 130, day: `2026-12-0${i + 1}` })).filter((r) => r.day <= '2026-12-06');
    expect(summarise(week, '2026-12-06').weekly).toBe(780);
  });
});

describe('streak', () => {
  it('pays on every seventh day in a row, not before', () => {
    expect([0, 1, 6, 7, 8, 13, 14, 21].map(streakBonusDue)).toEqual([false, false, false, true, false, false, true, true]);
  });
});

describe('awarding', () => {
  const calls: unknown[] = [];
  beforeEach(() => { calls.length = 0; memdb.reset({}); });
  it('is off unless LAUNCH_SCORES_ENABLED is exactly true', () => {
    delete process.env.LAUNCH_SCORES_ENABLED; expect(launchScoresEnabled()).toBe(false);
    process.env.LAUNCH_SCORES_ENABLED = '1'; expect(launchScoresEnabled()).toBe(false);
    process.env.LAUNCH_SCORES_ENABLED = 'true'; expect(launchScoresEnabled()).toBe(true);
    delete process.env.LAUNCH_SCORES_ENABLED;
  });
  it('never throws when the database function is missing', async () => {
    const r = await awardLaunch('u1', 'launch_checkin', 'day:2026-12-02');
    expect(r.ok).toBe(false);
  });
});

describe('juniors and unknown ages stay off public leaderboards', () => {
  const dob = (years: number) => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - years); d.setUTCDate(d.getUTCDate() - 2); return d.toISOString().slice(0, 10); };
  it('leaves out a club-marked junior, an under-18 by date of birth, and a missing date of birth', async () => {
    memdb.reset({
      club_members: [
        { user_id: 'adult', club_id: 'c1', is_junior: false }, { user_id: 'markedKid', club_id: 'c1', is_junior: true },
        { user_id: 'dobKid', club_id: 'c1', is_junior: false }, { user_id: 'noDob', club_id: 'c1', is_junior: false },
      ],
      profiles: [{ id: 'adult', date_of_birth: dob(30) }, { id: 'markedKid', date_of_birth: dob(30) }, { id: 'dobKid', date_of_birth: dob(12) }, { id: 'noDob', date_of_birth: null }],
    });
    const off = await juniorsOrUnknown(client() as never, 'c1', ['adult', 'markedKid', 'dobKid', 'noDob']);
    expect([...off].sort()).toEqual(['dobKid', 'markedKid', 'noDob']);
  });
});
