// Suggestions never lead an under-18 or unknown-age account to Wellness or Coach AI, and never pay for something that was not on
// offer. Filtering only: amounts, rules, thresholds and earned Scores are not touched.
import { adultFeatureDecision } from '@/lib/safeguarding/adult-features';
import { isRestrictedRoute, recommendationAllowed, filterRecommendations } from '@/lib/safeguarding/restricted-recommendations';
import { earningPathsFor, sanitizeNudges, EARNING_PATHS } from '@/lib/ai/earning-paths';
import { dailyPool, weeklyPool, monthlyPool, type Facts } from '@/lib/mobile/rewards-logic';
import { challengesFor } from '@/lib/scores/challenges';
import fs from 'fs';
import path from 'path';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }));
jest.mock('@/lib/scores/context', () => ({ AWARD_ERRORS: {}, awardScores: jest.fn(), getPrimaryClubId: jest.fn(), isAdultPlayer: jest.fn(), monthStartIso: () => '', ukToday: () => '2026-11-18', weekStartIso: () => '' }));

const today = new Date('2026-11-18T12:00:00Z');
const base = { clubJunior: false, dob: null as string | null, hasVerifiedParent: false, guardianConfirmed: false, latestParentDecision: null as 'granted' | 'withdrawn' | null };
// adult, consented junior, independent junior (under 18 by date of birth), unknown age, adult marked junior by the club
const people = {
  adult: adultFeatureDecision({ ...base, dob: '1990-01-01' }, today).eligible,
  consentedJunior: adultFeatureDecision({ ...base, dob: '2012-03-03', clubJunior: true, hasVerifiedParent: true, guardianConfirmed: true, latestParentDecision: 'granted' }, today).eligible,
  independentJunior: adultFeatureDecision({ ...base, dob: '2012-03-03' }, today).eligible,
  unknownAge: adultFeatureDecision({ ...base }, today).eligible,
  unknownAgeClubAdult: adultFeatureDecision({ ...base, clubAdult: true }, today).eligible,
};

const facts = (adultFeatures: boolean): Facts => ({
  today: '2026-11-18', steps: [], checkins: [], auctions: [], coachAi: [], questions: [], lessonAttempts: [], lessonPasses: [],
  plansMade: [], warmupOn: true, adultFeatures, warmups: [], mindWeeks: [], analyses: [], clubActionThisWeek: false, shiftsDoneThisMonth: 0,
  trainingsThisMonth: 0, earnedThisWeek: 0, earnedThisMonth: 0, redemptionsThisMonth: 0, claimed: [],
});
const keys = (f: Facts) => [...dailyPool(f), ...weeklyPool(f), ...monthlyPool(f)].map((g) => g.key);
const routes = (f: Facts) => [...dailyPool(f), ...weeklyPool(f), ...monthlyPool(f)].map((g) => g.route ?? '');

describe('who is eligible (existing rule, restated)', () => {
  it('only a known adult', () => {
    expect(people).toEqual({ adult: true, consentedJunior: false, independentJunior: false, unknownAge: false, unknownAgeClubAdult: false });
  });
});

describe('restricted routes', () => {
  it.each(['/wellness', '/wellness/skills', '/wellbeing', '/companion', '/(tabs)/companion', '/(tabs)/wellness', '/warmup/training', '/companion?x=1'])('%s is restricted', (r) => {
    expect(isRestrictedRoute(r)).toBe(true);
  });
  it.each(['/analyse', '/academy', '/profile', '/launch-scores', '/(tabs)/club', null, undefined])('%s is not', (r) => {
    expect(isRestrictedRoute(r as string)).toBe(false);
  });
  it('filters by eligibility, leaving other links alone', () => {
    const items = [{ href: '/companion' }, { href: '/analyse' }, { href: '/wellness' }, {}];
    expect(filterRecommendations(items, false)).toEqual([{ href: '/analyse' }, {}]);
    expect(filterRecommendations(items, true)).toHaveLength(4);
    expect(recommendationAllowed('/companion', false)).toBe(false);
  });
});

describe('Scores weekly challenges', () => {
  it('the wellbeing check-in is offered only to an eligible adult', () => {
    expect(challengesFor(people.adult).map((c) => c.key)).toContain('wellbeing');
    for (const open of [people.consentedJunior, people.independentJunior, people.unknownAge, people.unknownAgeClubAdult]) {
      expect(challengesFor(open).map((c) => c.key)).not.toContain('wellbeing');
    }
  });
  it('the other four are unchanged', () => {
    expect(challengesFor(false).map((c) => c.key)).toEqual(['availability', 'coaching', 'gut_feeling', 'pitch']);
  });
  it('a claim for an unavailable challenge is refused before any award, and the full-house rule is untouched', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'lib/actions/scores-engine.ts'), 'utf8');
    const claim = src.slice(src.indexOf('export async function claimChallenge'));
    expect(claim.indexOf('challengesFor(')).toBeGreaterThan(-1);
    expect(claim.indexOf('challengesFor(')).toBeLessThan(claim.indexOf('awardScores('));
    expect(claim).toContain('(count ?? 0) >= CHALLENGES.length');
  });
});

describe('native rewards tasks', () => {
  it('an eligible adult is offered Coach AI and Warm-Up tasks', () => {
    const k = keys(facts(true));
    expect(k).toEqual(expect.arrayContaining(['coach', 'warmup']));
  });
  it('an under-18 or unknown-age account is offered none of them', () => {
    const k = keys(facts(false));
    for (const banned of ['coach', 'coach-days', 'plan', 'warmup', 'warmups', 'mind-week', 'mind-weeks']) expect(k).not.toContain(banned);
    expect(routes(facts(false)).some((r) => isRestrictedRoute(r))).toBe(false);
  });
  it('everything else stays on offer, with the same amounts and targets', () => {
    const open = [...dailyPool(facts(true)), ...weeklyPool(facts(true)), ...monthlyPool(facts(true))];
    const closed = [...dailyPool(facts(false)), ...weeklyPool(facts(false)), ...monthlyPool(facts(false))];
    const byKey = new Map(open.map((g) => [`${g.kind}:${g.key}:${g.title}`, g]));
    expect(closed.length).toBeGreaterThan(0);
    for (const g of closed) expect(byKey.get(`${g.kind}:${g.key}:${g.title}`)).toEqual(g);
  });
  it('the rewards loader fails closed on the age rule', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'lib/mobile/rewards.ts'), 'utf8');
    expect(src).toContain('adultFeatures: (await adultFeatureAccess(userId)).eligible');
  });
});

describe('AI earning nudges', () => {
  it('the model is not trusted: restricted links are removed in code', () => {
    const fromModel = [
      { id: 'a', href: '/companion' }, { id: 'b', href: '/wellness' }, { id: 'c', href: '/profile' },
      { id: 'd', href: '/somewhere-invented' }, { id: 'e', href: '/profile/edit' }, { id: 'f' },
    ];
    expect(sanitizeNudges(fromModel, false).map((n) => n.id)).toEqual(['c', 'e']);
    expect(sanitizeNudges(fromModel, true).map((n) => n.id)).toEqual(['a', 'c', 'e']);
  });
  it('the allowed path list excludes Coach AI for ineligible accounts and keeps it for adults', () => {
    expect(earningPathsFor(false).map((p) => p.href)).not.toContain('/companion');
    expect(earningPathsFor(true).map((p) => p.href)).toContain('/companion');
    expect(EARNING_PATHS.find((p) => p.id === 'refer_friend')?.range).toBe('200 Scores');
  });
  it('the route applies the filter to model output and to the fallbacks, and the prompt is unchanged', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'app/api/ai/earning-nudges/route.ts'), 'utf8');
    expect(src).toContain('sanitizeNudges(parsed.nudges');
    expect(src).toContain('sanitizeNudges(fallbacks');
    expect(src).toContain('Log a performance session: 25-100 Scores (href: /companion)');
  });
});

describe('Home Scores copy', () => {
  it('does not read as the wellbeing check-in', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'lib/home/cards.ts'), 'utf8');
    expect(src).not.toContain("'Check in or finish a lesson");
    expect(src).toContain('daily Scores check-in');
  });
});

describe('server action modules', () => {
  it("a 'use server' file this change touches exports only async functions (the production build rejects anything else)", () => {
    for (const f of ['lib/actions/scores-engine.ts']) {
      const src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
      expect(src.startsWith("'use server'")).toBe(true);
      expect(src).not.toMatch(/^export (function|const|let|var|class) /m);
      expect(src).not.toMatch(/^export \{/m);
    }
  });
});
