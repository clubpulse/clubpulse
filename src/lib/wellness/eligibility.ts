// Pure. The one table and one decision for who may use each part of Wellness. Navigation (web and app), pages,
// server actions and API routes all read this, so they cannot disagree. Navigation only decides what to SHOW;
// the server decides what is ALLOWED, and never relies on a link being hidden.
//
// Owner policy (RC1): Wellness is age-appropriate and controlled by parental consent for juniors. It is not adult-only.
// Where the approved policy does not give a specific age or consent rule for a sensitive feature, the feature is
// closed to juniors until a more specific policy is approved ("fail safely"). Parental consent never overrides a
// statutory or third-party age restriction: a feature with `minAge: null` stays closed whatever consent exists.
//
// Presentation of the consent state itself (lock screen, parent pages) is not here: see src/lib/account/lock.ts.

export type WellnessFeature =
  | 'overview'          // the Wellness landing page
  | 'mental_skills'     // Mental Skills pages
  | 'routine'           // My Routine and its daily ticks
  | 'recovery_education'// Recovery and workload: ECB age-banded tables (reading only)
  | 'fitness_bands'     // Fitness basics: age-banded reference (API)
  | 'fitness_programme' // Fitness page: strength session tables with sets and reps
  | 'support'           // Essential support signposting (Childline and welfare first for under 13s). Never gated.
  | 'warmup_general'    // General warm-up and cool-down lines only: no strength sets, no loads, no tests
  | 'checkin'           // Daily readiness check-in and its trend: sleep, mood, soreness, stress
  | 'recovery_log'      // Soreness log with free-text notes
  | 'sensitive_notes'   // Free-text notes about health, on any wellness form
  | 'health_integrations'; // Steps from Apple Health or Health Connect

/** `0`: consent only. A number: needs a known age of at least that. `null`: closed to juniors. */
export type JuniorRule = { minAge: number | null; why: string };

/**
 * `essential`: safeguarding and support signposting. Available to everyone whatever their consent, age, lock or
 * Wellness state, because it protects the child. It holds no private records and is never personalised health data.
 */
export type FeaturePolicy = { adult: true; junior: JuniorRule; essential?: true };

const POLICY: Record<WellnessFeature, FeaturePolicy> = {
  overview:            { adult: true, junior: { minAge: 0, why: 'Landing page; its sensitive cards are gated on their own.' } },
  mental_skills:       { adult: true, junior: { minAge: 0, why: 'General content.' } },
  routine:             { adult: true, junior: { minAge: 0, why: 'A tick list of habits; no health measurements.' } },
  recovery_education:  { adult: true, junior: { minAge: 0, why: 'ECB workload tables already chosen by age.' } },
  fitness_bands:       { adult: true, junior: { minAge: 0, why: 'Reference content already banded by age.' } },
  fitness_programme:   { adult: true, junior: { minAge: 14, why: 'A single strength programme with no age bands; closed under 14 until a qualified coach review (FITNESS_NEEDS_QUALIFIED_COACH_REVIEW).' } },
  support:             { adult: true, essential: true, junior: { minAge: 0, why: 'Essential safeguarding signposting; needs no consent and no sensitive access.' } },
  warmup_general:      { adult: true, junior: { minAge: 0, why: 'The general warm-up and cool-down lines already in the fitness sessions. With consent, any age. Not a programme.' } },
  checkin:             { adult: true, junior: { minAge: 14, why: 'Mood data about a child. Not covered by a specific owner rule, so 14 to 17 with consent and closed under 14 pending a safeguarding lead.' } },
  recovery_log:        { adult: true, junior: { minAge: 14, why: 'Soreness and notes are health information; same rule as the check-in.' } },
  sensitive_notes:     { adult: true, junior: { minAge: null, why: 'Free-text health notes from a child are not approved.' } },
  health_integrations: { adult: true, junior: { minAge: null, why: 'Third-party health platforms set their own age terms and no policy is approved; closed pending clarification.' } },
};

export const WELLNESS_FEATURES = Object.keys(POLICY) as WellnessFeature[];
export const policyFor = (f: WellnessFeature): FeaturePolicy => POLICY[f];

/** Whether any junior can ever use the feature. Navigation shows a link only if this is true. */
export const juniorsCanEverUse = (f: WellnessFeature): boolean => POLICY[f].junior.minAge !== null;

/** Essential features (support signposting) need no consent, no age and no unlocked account. */
export const isEssential = (f: WellnessFeature): boolean => POLICY[f].essential === true;

export type ConsentState = 'granted' | 'missing' | 'withdrawn';

export type WellnessSubject = {
  junior: boolean;
  /** Whole years, or null when no date of birth or age is on record. */
  age: number | null;
  consent: ConsentState;
};

export type WellnessReason = 'ok' | 'consent_required' | 'consent_withdrawn' | 'age_restricted' | 'age_unknown' | 'not_available_to_juniors' | 'managed_by_parent';

export type WellnessDecision = { allowed: boolean; reason: WellnessReason; message: string | null };

export const WELLNESS_MESSAGES: Record<Exclude<WellnessReason, 'ok'>, string> = {
  consent_required: 'This needs a parent or guardian to say yes first. Ask them to confirm your account.',
  consent_withdrawn: 'A parent or guardian has paused consent, so this is switched off until they turn it back on.',
  age_restricted: 'This part of Wellness is not open to your age group yet.',
  age_unknown: 'Add your date of birth so we can show the right parts of Wellness.',
  not_available_to_juniors: 'This is not available on junior accounts.',
  managed_by_parent: 'Your parent manages My Routine, recovery and fitness for you.',
};

/** Juniors keep Overview, Mental Skills and Support. Routine, recovery and fitness sit with the parent. */
export const PARENT_MANAGED_FEATURES: ReadonlySet<WellnessFeature> = new Set([
  'routine', 'recovery_education', 'recovery_log', 'fitness_bands', 'fitness_programme', 'warmup_general',
]);

const deny = (reason: Exclude<WellnessReason, 'ok'>): WellnessDecision => ({ allowed: false, reason, message: WELLNESS_MESSAGES[reason] });

/** Age and consent for a junior, used when a verified parent manages the child's routine. */
export function wellnessDecisionForChild(feature: WellnessFeature, s: WellnessSubject): WellnessDecision {
  if (!s.junior || POLICY[feature].essential) return { allowed: true, reason: 'ok', message: null };
  if (s.consent === 'withdrawn') return deny('consent_withdrawn');
  if (s.consent !== 'granted') return deny('consent_required');
  const rule = POLICY[feature].junior;
  if (rule.minAge === null) return deny('not_available_to_juniors');
  if (rule.minAge > 0) {
    if (s.age === null) return deny('age_unknown');
    if (s.age < rule.minAge) return deny('age_restricted');
  }
  return { allowed: true, reason: 'ok', message: null };
}

/** Pure. Adults are allowed; a junior needs consent, then the feature's age rule. Order matters: consent is checked first. */
export function wellnessDecision(feature: WellnessFeature, s: WellnessSubject): WellnessDecision {
  const child = wellnessDecisionForChild(feature, s);
  if (!child.allowed) return child;
  if (s.junior && PARENT_MANAGED_FEATURES.has(feature)) return deny('managed_by_parent');
  return child;
}

/** Navigation: which Wellness sections a junior's menu may list. Derived from the table, not a separate list. */
export const SECTION_FEATURE: Record<'overview' | 'skills' | 'routine' | 'recovery' | 'fitness' | 'support', WellnessFeature> = {
  overview: 'overview',
  skills: 'mental_skills',
  routine: 'routine',
  recovery: 'recovery_education',
  fitness: 'fitness_programme',
  support: 'support',
};

export const sectionVisibleToJunior = (section: keyof typeof SECTION_FEATURE): boolean =>
  juniorsCanEverUse(SECTION_FEATURE[section]) && !PARENT_MANAGED_FEATURES.has(SECTION_FEATURE[section]);
