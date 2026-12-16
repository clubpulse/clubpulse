import {
  ADULT_GUIDANCE_LABEL, PASS_MARK, adultGuidanceLabel, bandForAge, buildUpColumn, ecbRowForAge, levelComplete, levelUnlocked,
  lessonPassed, needsGuardianConsent, nextBestScore, tipFor, validCheckIn, type LevelShape,
} from '@/lib/academy-v1/rules';

const levels: LevelShape[] = [
  { key: 'foundation', lessonIds: ['f1', 'f2'] },
  { key: 'club', lessonIds: ['c1', 'c2'] },
  { key: 'performance', lessonIds: ['p1'] },
];

describe('pass rule', () => {
  it('needs theory, practical and 70 or more', () => {
    expect(PASS_MARK).toBe(70);
    expect(lessonPassed({ theory_done: true, practical_done: true, score: 70 })).toBe(true);
    expect(lessonPassed({ theory_done: true, practical_done: true, score: 100 })).toBe(true);
    expect(lessonPassed({ theory_done: true, practical_done: true, score: 69 })).toBe(false);
    expect(lessonPassed({ theory_done: false, practical_done: true, score: 95 })).toBe(false);
    expect(lessonPassed({ theory_done: true, practical_done: false, score: 95 })).toBe(false);
    expect(lessonPassed({ theory_done: true, practical_done: true, score: null })).toBe(false);
    expect(lessonPassed(null)).toBe(false);
  });
  it('keeps the best attempt and allows unlimited retries', () => {
    let best: number | null = null;
    for (const s of [40, 65, 55, 71, 30]) best = nextBestScore(best, s);
    expect(best).toBe(71);
    expect(nextBestScore(80, 200)).toBe(100);
    expect(nextBestScore(null, -4)).toBe(0);
  });
});

describe('level unlock', () => {
  it('opens Foundation always and the next level only after the whole previous level has passed', () => {
    expect(levelUnlocked('foundation', levels, new Set())).toBe(true);
    expect(levelUnlocked('club', levels, new Set())).toBe(false);
    expect(levelUnlocked('club', levels, new Set(['f1']))).toBe(false);
    expect(levelUnlocked('club', levels, new Set(['f1', 'f2']))).toBe(true);
    expect(levelUnlocked('performance', levels, new Set(['f1', 'f2', 'c1']))).toBe(false);
    expect(levelUnlocked('performance', levels, new Set(['f1', 'f2', 'c1', 'c2']))).toBe(true);
    // Club lessons passed with Foundation not finished never opens Performance
    expect(levelUnlocked('performance', levels, new Set(['f1', 'c1', 'c2']))).toBe(false);
  });
  it('treats an empty level as not complete', () => {
    expect(levelComplete({ key: 'club', lessonIds: [] }, new Set())).toBe(false);
    expect(levelComplete(levels[0], new Set(['f1', 'f2']))).toBe(true);
  });
});

describe('age bands and ECB rows', () => {
  it('maps age in years to a band', () => {
    expect(bandForAge(10)).toBe('u11_u13');
    expect(bandForAge(13)).toBe('u11_u13');
    expect(bandForAge(14)).toBe('u14_u17');
    expect(bandForAge(17)).toBe('u14_u17');
    expect(bandForAge(18)).toBe('adult');
    expect(bandForAge(41)).toBe('adult');
    expect(bandForAge(null)).toBeNull();
    expect(bandForAge(3)).toBeNull();
    expect(bandForAge(12.5)).toBeNull();
  });
  it('picks the ECB row by age in years and gives adults the 18 and 19 row', () => {
    expect(ecbRowForAge(11)).toBe('11 and below');
    expect(ecbRowForAge(12)).toBe('12 and 13');
    expect(ecbRowForAge(15)).toBe('14 and 15');
    expect(ecbRowForAge(17)).toBe('16 and 17');
    expect(ecbRowForAge(19)).toBe('18 and 19');
    expect(ecbRowForAge(34)).toBe('18 and 19');
    expect(buildUpColumn(12)).toBe('u13');
    expect(buildUpColumn(34)).toBe('u19');
  });
  it('shows the guidance label to adults of 20 and over only', () => {
    expect(adultGuidanceLabel(20)).toBe(ADULT_GUIDANCE_LABEL);
    expect(adultGuidanceLabel(35)).toBe(ADULT_GUIDANCE_LABEL);
    expect(adultGuidanceLabel(19)).toBeNull();
    expect(adultGuidanceLabel(12)).toBeNull();
    expect(ADULT_GUIDANCE_LABEL).toBe('Guidance only. Based on the ECB figures for 18 and 19 year olds. Not an ECB rule for adults.');
  });
});

describe('guardian consent gate', () => {
  it('blocks the first clip for under 13s without consent, and nobody else', () => {
    expect(needsGuardianConsent(11, false)).toBe(true);
    expect(needsGuardianConsent(12, false)).toBe(true);
    expect(needsGuardianConsent(12, true)).toBe(false);
    expect(needsGuardianConsent(13, false)).toBe(false);
    expect(needsGuardianConsent(25, false)).toBe(false);
    expect(needsGuardianConsent(null, false)).toBe(false);
  });
});

describe('wellness check-in', () => {
  it('picks the tip from the lowest score with the agreed tie order', () => {
    expect(tipFor({ sleep: 2, mood: 4, soreness: 4, stress: 4 })).toBe('sleep');
    expect(tipFor({ sleep: 3, mood: 3, soreness: 3, stress: 3 })).toBe('sleep');
    expect(tipFor({ sleep: 4, mood: 2, soreness: 2, stress: 2 })).toBe('soreness');
    expect(tipFor({ sleep: 4, mood: 2, soreness: 4, stress: 2 })).toBe('stress');
    expect(tipFor({ sleep: 5, mood: 2, soreness: 5, stress: 5 })).toBe('mood');
    expect(tipFor({ sleep: 4, mood: 5, soreness: 4, stress: 5 })).toBe('good');
  });
  it('accepts only whole numbers from 1 to 5', () => {
    expect(validCheckIn({ sleep: 1, mood: 5, soreness: 3, stress: 2 })).toBe(true);
    expect(validCheckIn({ sleep: 0, mood: 5, soreness: 3, stress: 2 })).toBe(false);
    expect(validCheckIn({ sleep: 1, mood: 6, soreness: 3, stress: 2 })).toBe(false);
    expect(validCheckIn({ sleep: 1, mood: 5, soreness: 3 })).toBe(false);
    expect(validCheckIn({ sleep: 1.5, mood: 5, soreness: 3, stress: 2 })).toBe(false);
  });
});
