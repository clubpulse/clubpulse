// RC1-C: junior Wellness policy. Pure decision table, navigation derived from it, and the copy of the refusals.
import { WELLNESS_FEATURES, WELLNESS_MESSAGES, SECTION_FEATURE, juniorsCanEverUse, sectionVisibleToJunior, wellnessDecision, type WellnessFeature, type WellnessSubject } from '@/lib/wellness/eligibility';
import { tabsFor } from '@/lib/nav/hubs';
import { tabsFor as appTabsFor } from '../../expo/lib/hubs';
import { tabsFor as appRoleTabs } from '../../expo/lib/roleTabs';

const adult: WellnessSubject = { junior: false, age: null, consent: 'granted' };
const kid = (age: number | null, consent: WellnessSubject['consent']): WellnessSubject => ({ junior: true, age, consent });
const ok = (f: WellnessFeature, s: WellnessSubject) => wellnessDecision(f, s).allowed;

describe('Wellness eligibility', () => {
  it('lets an adult use every feature, whatever the age or consent fields say', () => {
    for (const f of WELLNESS_FEATURES) expect(ok(f, adult)).toBe(true);
  });

  it('a junior aged 14 to 17 with consent keeps overview, mental skills, check-in and support; routine, recovery and fitness sit with the parent', () => {
    for (const age of [14, 15, 17]) {
      for (const f of ['overview', 'mental_skills', 'checkin', 'support'] as WellnessFeature[]) expect(ok(f, kid(age, 'granted'))).toBe(true);
      for (const f of ['routine', 'recovery_education', 'recovery_log', 'fitness_bands', 'fitness_programme', 'warmup_general'] as WellnessFeature[]) {
        expect(wellnessDecision(f, kid(age, 'granted')).reason).toBe('managed_by_parent');
      }
      for (const f of ['sensitive_notes', 'health_integrations'] as WellnessFeature[]) expect(ok(f, kid(age, 'granted'))).toBe(false);
    }
  });

  it('a junior under 14 with consent keeps overview, mental skills and support; parent-managed features stay with the parent', () => {
    for (const f of ['overview', 'mental_skills', 'support'] as WellnessFeature[]) expect(ok(f, kid(10, 'granted'))).toBe(true);
    for (const f of ['routine', 'recovery_education', 'fitness_bands', 'warmup_general'] as WellnessFeature[]) expect(wellnessDecision(f, kid(10, 'granted')).reason).toBe('managed_by_parent');
    for (const f of ['checkin', 'recovery_log', 'fitness_programme'] as WellnessFeature[]) expect(wellnessDecision(f, kid(10, 'granted')).reason).toBe('age_restricted');
  });

  it('fails safe when the age is unknown: age-gated features are closed, consent-only ones open', () => {
    expect(wellnessDecision('checkin', kid(null, 'granted')).reason).toBe('age_unknown');
    expect(ok('mental_skills', kid(null, 'granted'))).toBe(true);
  });

  it('a junior without consent gets nothing except essential support signposting, and is told to ask a parent', () => {
    for (const f of WELLNESS_FEATURES.filter((x) => x !== 'support')) {
      const d = wellnessDecision(f, kid(16, 'missing'));
      expect(d.allowed).toBe(false);
      expect(d.reason).toBe('consent_required');
    }
  });

  it('revoked consent closes everything straight away, even for a 17 year old', () => {
    for (const f of WELLNESS_FEATURES.filter((x) => x !== 'support')) expect(wellnessDecision(f, kid(17, 'withdrawn')).reason).toBe('consent_withdrawn');
  });

  it('checks consent before age so the reason is the one a parent can act on', () => {
    expect(wellnessDecision('checkin', kid(9, 'missing')).reason).toBe('consent_required');
  });

  it('every refusal carries plain UK copy with no emoji or em dash', () => {
    for (const m of Object.values(WELLNESS_MESSAGES)) {
      expect(m.length).toBeGreaterThan(10);
      expect(m).not.toMatch(/\u2014|[\u{1F300}-\u{1FAFF}]/u);
    }
  });
});

describe('Navigation is derived from the policy, never the other way round', () => {
  it('the web and phone junior tab bars both keep Wellness and drop the senior Community', () => {
    const web = tabsFor('player', { junior: true }).map((t) => t.key);
    const app = appTabsFor('player', { junior: true }).map((t) => t.key);
    const role = appRoleTabs('player', { junior: true }).map((t) => t.name);
    expect(web).toContain('wellness');
    expect(app).toContain('wellness');
    expect(role).toContain('wellness');
    for (const l of [web, app, role]) expect(l).not.toContain('community');
  });

  it('every Wellness segment maps to a feature, and a segment a junior can never use is not listed for them', () => {
    const segs = tabsFor('player', { junior: true }).find((t) => t.key === 'wellness')!.segments;
    for (const s of segs) {
      expect(Object.keys(SECTION_FEATURE)).toContain(s.key);
      expect(sectionVisibleToJunior(s.key as keyof typeof SECTION_FEATURE)).toBe(true);
    }
    expect(segs.map((s) => s.key).sort()).toEqual(['overview', 'skills', 'support']);
  });

  it('features closed to every junior are never reachable from a section', () => {
    const closed = WELLNESS_FEATURES.filter((f) => !juniorsCanEverUse(f));
    expect(closed.sort()).toEqual(['health_integrations', 'sensitive_notes']);
    for (const f of Object.values(SECTION_FEATURE)) expect(closed).not.toContain(f);
  });
});
