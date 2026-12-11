import { LESSONS, getLesson } from '@/lib/academy/content';
import { libraryPlan, type PlanRequest } from '@/lib/academy/logic';
import { fixForMark } from '@/lib/academy/fixit';
import { chooseNext } from '@/lib/academy/next';
import { PATHWAYS, pathwaySecure, currentStep } from '@/lib/academy/pathways';
import { coachMayWorkWith, parentMayViewJunior } from '@/lib/academy/access';
import { FITNESS, FITNESS_NEEDS_QUALIFIED_COACH_REVIEW, bandForAge } from '@/lib/wellness/fitness';

const REQUEST: PlanRequest = { focus: 'bowling more accurately', role: 'bowler', sessions: 3, minutes: 30 };

describe('fix-it drills', () => {
  it('points a low batting head mark at the set-up lesson and that lesson\'s drill', () => {
    const fix = fixForMark('headStability', 'batting', 'Head stability', 41);
    expect(fix.lessonId).toBe('skills-grip-stance');
    expect(fix.drill).toBe(getLesson('skills-grip-stance')!.tryIt);
    expect(fix.score).toBe(41);
  });

  it('points a low bowling arm at the bowling action', () => {
    expect(fixForMark('armStraightness', 'bowling', 'Bowling arm straightness', 50).lessonId).toBe('skills-bowling-action');
  });
});

describe('a plan that knows the game', () => {
  it('starts the week from the lowest mark when one is passed in', () => {
    const plan = libraryPlan(REQUEST, new Set(), { lessonId: 'skills-line-length', line: 'Your lowest bowling mark is Forward lean (44).' });
    expect(plan.days[0].lessonId).toBe('skills-line-length');
    expect(plan.gameNote).toMatch(/Forward lean/);
    expect(plan.summary).toMatch(/Forward lean/);
  });
});

describe('skill pathways', () => {
  it('has four pathways of three steps, each pointing at a real lesson', () => {
    expect(PATHWAYS.map((p) => p.key)).toEqual(['batting', 'bowling', 'fielding', 'wicketkeeping']);
    for (const pathway of PATHWAYS) {
      expect(pathway.steps.map((s) => s.tier)).toEqual(['beginner', 'club', 'advanced']);
      for (const step of pathway.steps) expect(LESSONS.some((l) => l.id === step.lessonId)).toBe(true);
    }
  });

  it('earns the pathway only when every step is secure', () => {
    expect(pathwaySecure([{ tier: 'beginner', status: 'secure' }])).toBe(false);
    expect(pathwaySecure([
      { tier: 'beginner', status: 'secure' },
      { tier: 'club', status: 'secure' },
      { tier: 'advanced', status: 'learning' },
    ])).toBe(false);
    expect(pathwaySecure([
      { tier: 'beginner', status: 'secure' },
      { tier: 'club', status: 'secure' },
      { tier: 'advanced', status: 'secure' },
    ])).toBe(true);
    expect(currentStep([{ tier: 'beginner', status: 'secure' }])).toBe('club');
  });
});

describe('who may see a junior', () => {
  it('needs a verified link, an under-18 child, and consent that has not been withdrawn', () => {
    expect(parentMayViewJunior({ verifiedLink: true, age: 12, clubJunior: false, latestConsent: null }).ok).toBe(true);
    expect(parentMayViewJunior({ verifiedLink: true, age: 12, clubJunior: false, latestConsent: 'granted' }).ok).toBe(true);
    expect(parentMayViewJunior({ verifiedLink: false, age: 12, clubJunior: true, latestConsent: 'granted' })).toMatchObject({ ok: false, reason: 'not_linked' });
    expect(parentMayViewJunior({ verifiedLink: true, age: 19, clubJunior: false, latestConsent: 'granted' })).toMatchObject({ ok: false, reason: 'not_junior' });
    expect(parentMayViewJunior({ verifiedLink: true, age: 19, clubJunior: true, latestConsent: null }).ok).toBe(true);
    expect(parentMayViewJunior({ verifiedLink: true, age: 14, clubJunior: false, latestConsent: 'withdrawn' })).toMatchObject({ ok: false, reason: 'consent_withdrawn' });
  });

  it('lets a coach work with a shared-club player or a confirmed booking', () => {
    expect(coachMayWorkWith({ sharedClubCoach: true, confirmedBooking: false })).toBe(true);
    expect(coachMayWorkWith({ sharedClubCoach: false, confirmedBooking: true })).toBe(true);
    expect(coachMayWorkWith({ sharedClubCoach: false, confirmedBooking: false })).toBe(false);
  });
});

describe('the one next action', () => {
  it('leads with the fix-it drill, then a coach assignment, then the plan', () => {
    const fix = { label: 'Head stability', lessonId: 'skills-grip-stance', lessonTitle: 'Grip, stance and backlift', passed: false };
    expect(chooseNext({ fix, assignment: null, planTitle: 'Line', lesson: null }).kicker).toBe('Your next drill');
    expect(chooseNext({ fix: { ...fix, passed: true }, assignment: { kind: 'lesson', title: 'Taking the ball', lessonId: 'skills-keeping-take' }, planTitle: null, lesson: null }).kicker).toBe('From your coach');
    expect(chooseNext({ fix: null, assignment: null, planTitle: 'Spin', lesson: null }).href).toBe('/academy/plan');
  });
});

describe('fitness basics', () => {
  it('is marked for a qualified coach and has one group per age, with three blocks', () => {
    expect(FITNESS_NEEDS_QUALIFIED_COACH_REVIEW).toBe(true);
    expect(FITNESS.map((b) => b.key)).toEqual(['under11', '11-13', '14-17', '18plus']);
    for (const band of FITNESS) expect(band.blocks.map((b) => b.key)).toEqual(['strength', 'mobility', 'speed']);
    expect(bandForAge(8)).toBe('under11');
    expect(bandForAge(12)).toBe('11-13');
    expect(bandForAge(16)).toBe('14-17');
    expect(bandForAge(30)).toBe('18plus');
    expect(bandForAge(null)).toBeNull();
  });
});
