// Pure rules for SHIFTUP Academy and Wellness (content v1). No database, no React. The server enforces the same rules
// in SQL (supabase/migrations/20261216000001_academy_wellness_v1.sql); these functions are what the screens use and
// what the unit tests pin down.

export const PASS_MARK = 70;
export const LEVEL_ORDER = ['foundation', 'club', 'performance'] as const;
export type LevelKey = (typeof LEVEL_ORDER)[number];
export type Band = 'u11_u13' | 'u14_u17' | 'adult';

export const BAND_LABELS: Record<Band, string> = { u11_u13: 'U11 to U13', u14_u17: 'U14 to U17', adult: 'Adult' };
export const MIN_AGE = 8;
export const MAX_AGE = 99;

/** Age in whole years to the age band. Returns null if the age is missing or out of range. */
export function bandForAge(age: number | null | undefined): Band | null {
  if (age == null || !Number.isInteger(age) || age < MIN_AGE || age > MAX_AGE) return null;
  if (age <= 13) return 'u11_u13';
  if (age <= 17) return 'u14_u17';
  return 'adult';
}

export function isUnder13(age: number | null | undefined): boolean {
  return age != null && Number.isInteger(age) && age < 13;
}

/** A player under 13 needs a parent or guardian to agree before the first clip is filmed. */
export function needsGuardianConsent(age: number | null | undefined, hasActiveConsent: boolean): boolean {
  return isUnder13(age) && !hasActiveConsent;
}

export type ProgressRow = { theory_done: boolean; practical_done: boolean; score: number | null };

/** A lesson passes only when Theory is done, Practical is done and the best score is at least 70. */
export function lessonPassed(row: ProgressRow | null | undefined): boolean {
  if (!row) return false;
  return row.theory_done === true && row.practical_done === true && typeof row.score === 'number' && row.score >= PASS_MARK;
}

/** Best attempt wins. Retries are unlimited. */
export function nextBestScore(previous: number | null | undefined, attempt: number): number {
  const a = Math.max(0, Math.min(100, Math.round(attempt)));
  return previous == null ? a : Math.max(previous, a);
}

export type LevelShape = { key: LevelKey; lessonIds: string[] };

/** Foundation is always open. Club opens when every Foundation lesson has passed. Performance when every Club lesson has passed. */
export function levelUnlocked(level: LevelKey, levels: LevelShape[], passedIds: ReadonlySet<string>): boolean {
  const at = LEVEL_ORDER.indexOf(level);
  if (at <= 0) return true;
  const previous = levels.find((l) => l.key === LEVEL_ORDER[at - 1]);
  if (!previous || previous.lessonIds.length === 0) return false;
  return previous.lessonIds.every((id) => passedIds.has(id)) && levelUnlocked(LEVEL_ORDER[at - 1], levels, passedIds);
}

export function levelComplete(level: LevelShape, passedIds: ReadonlySet<string>): boolean {
  return level.lessonIds.length > 0 && level.lessonIds.every((id) => passedIds.has(id));
}

// ── Wellness ────────────────────────────────────────────────────────────────────────────────────────────────────

export type CheckIn = { sleep: number; mood: number; soreness: number; stress: number };
export type TipKey = 'sleep' | 'soreness' | 'stress' | 'mood' | 'good';

/** The lowest score picks the tip. Ties go Sleep, then Soreness, then Stress, then Mood. All 4 or 5 is a good day. */
export function tipFor(c: CheckIn): TipKey {
  const order: Array<keyof CheckIn> = ['sleep', 'soreness', 'stress', 'mood'];
  if (order.every((k) => c[k] >= 4)) return 'good';
  let best: keyof CheckIn = 'sleep';
  for (const k of order) if (c[k] < c[best]) best = k;
  return best;
}

export function validCheckIn(c: Partial<CheckIn>): c is CheckIn {
  return (['sleep', 'mood', 'soreness', 'stress'] as const).every((k) => Number.isInteger(c[k]) && (c[k] as number) >= 1 && (c[k] as number) <= 5);
}

/** Row of the ECB tables to show: by age in years. Adults get the 18 and 19 figures. */
export type EcbRow = '11 and below' | '12 and 13' | '14 and 15' | '16 and 17' | '18 and 19';
export function ecbRowForAge(age: number): EcbRow | null {
  if (!Number.isInteger(age) || age < MIN_AGE || age > MAX_AGE) return null;
  if (age <= 11) return '11 and below';
  if (age <= 13) return '12 and 13';
  if (age <= 15) return '14 and 15';
  if (age <= 17) return '16 and 17';
  return '18 and 19';
}

export const ADULT_GUIDANCE_LABEL = 'Guidance only. Based on the ECB figures for 18 and 19 year olds. Not an ECB rule for adults.';

/** The label is shown to anyone 20 or over, and only to them. */
export function adultGuidanceLabel(age: number): string | null {
  return Number.isInteger(age) && age >= 20 && age <= MAX_AGE ? ADULT_GUIDANCE_LABEL : null;
}

/** The first-week-back table column for an age. */
export function buildUpColumn(age: number): 'u11' | 'u13' | 'u15' | 'u17' | 'u19' | null {
  const row = ecbRowForAge(age);
  if (!row) return null;
  return ({ '11 and below': 'u11', '12 and 13': 'u13', '14 and 15': 'u15', '16 and 17': 'u17', '18 and 19': 'u19' } as const)[row];
}

// ── Analysis ────────────────────────────────────────────────────────────────────────────────────────────────────

export const ANALYSIS_TYPES = ['batting', 'bowling', 'throw', 'catch', 'ground_fielding'] as const;
export type AnalysisType = (typeof ANALYSIS_TYPES)[number];
export const ANALYSIS_LABELS: Record<AnalysisType, string> = {
  batting: 'Batting', bowling: 'Bowling', throw: 'Throw', catch: 'Catch', ground_fielding: 'Ground fielding',
};
