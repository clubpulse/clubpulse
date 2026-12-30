// RC2-B: essential support signposting is never gated; general warm-up is separate from the strength programme.
import fs from 'fs';
import path from 'path';
import { wellnessDecision, isEssential, juniorsCanEverUse, type WellnessSubject } from '@/lib/wellness/eligibility';
import { SIGNPOSTS, orderedSignposts } from '@/lib/support/signposts';
import { generalWarmup } from '@/lib/wellness/warmup-general';
import { bandsFor, FITNESS } from '@/lib/wellness/fitness';

const kid = (age: number | null, consent: WellnessSubject['consent']): WellnessSubject => ({ junior: true, age, consent });
const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

describe('Essential support is never gated', () => {
  it('is allowed for every junior state: no consent, withdrawn, under 13, unknown age, adult', () => {
    expect(isEssential('support')).toBe(true);
    for (const s of [kid(9, 'missing'), kid(null, 'missing'), kid(12, 'withdrawn'), kid(16, 'granted'), { junior: false, age: null, consent: 'granted' as const }]) {
      expect(wellnessDecision('support', s).allowed).toBe(true);
    }
  });
  it('does not open anything else: sensitive features stay closed without consent', () => {
    for (const f of ['checkin', 'recovery_log', 'fitness_programme', 'warmup_general', 'mental_skills'] as const) {
      expect(isEssential(f)).toBe(false);
      expect(wellnessDecision(f, kid(16, 'missing')).reason).toBe('consent_required');
    }
  });
  it('the public page and the locked-account screen need no account and read no private record', () => {
    const page = read('src/app/support/page.tsx');
    expect(page).not.toMatch(/requireUser|createClient|createAdminClient|supabase/);
    const locked = read('src/components/layout/LockedAccount.tsx');
    expect(locked).toContain('SupportSignposts');
    expect(read('src/components/support/SupportSignposts.tsx')).not.toMatch(/supabase|requireUser/);
    expect(read('src/components/support/SupportSignposts.tsx')).toContain('Childline and your club welfare officer');
    expect(read('src/components/support/SupportSignposts.tsx')).toContain('childline.how');
    expect(read('src/components/support/SupportSignposts.tsx')).toContain('welfare.how');
    expect(read('src/components/v8/v8-ivory.css')).toContain('[data-support-lead]');
  });
  it('/support is not in any protected path list', () => {
    expect(read('src/proxy.ts')).not.toMatch(/"\/support"/);
  });
});

describe('Signposts', () => {
  it('carry the verified numbers and plain copy', () => {
    const by = Object.fromEntries(SIGNPOSTS.map((p) => [p.id, p]));
    expect(by.emergency.how).toBe('Call 999');
    expect(by.childline.how).toBe('Call 0800 1111');
    expect(by.childline.href).toBe('tel:08001111');
    expect(by.nspcc.how).toBe('Call 0808 800 5000');
    expect(by.samaritans.href).toBe('tel:116123');
    expect(by.shout.how).toBe('Text SHOUT to 85258');
    for (const p of SIGNPOSTS) {
      expect(JSON.stringify(p)).not.toMatch(/\u2014|[\u{1F300}-\u{1FAFF}]/u);
      if (p.source) expect(p.source).toMatch(/^https:\/\//);
    }
  });
  it('puts Childline and the welfare officer first for under 13s, emergency always first', () => {
    const ids = orderedSignposts(10).map((p) => p.id);
    expect(ids[0]).toBe('emergency');
    expect(ids.slice(1, 3).sort()).toEqual(['childline', 'club_welfare']);
    expect(orderedSignposts(null).map((p) => p.id)).toEqual(SIGNPOSTS.map((p) => p.id));
  });
});

describe('General warm-up', () => {
  it('is open with consent at any age; the strength programme stays closed under 14', () => {
    expect(wellnessDecision('warmup_general', kid(10, 'granted')).reason).toBe('managed_by_parent');
    expect(wellnessDecision('warmup_general', kid(null, 'granted')).reason).toBe('managed_by_parent');
    expect(wellnessDecision('warmup_general', kid(10, 'missing')).reason).toBe('consent_required');
    expect(wellnessDecision('fitness_programme', kid(10, 'granted')).reason).toBe('age_restricted');
    expect(juniorsCanEverUse('warmup_general')).toBe(true);
  });
  it('contains only lines already in the Fitness content, with no sets, reps, loads or session titles', () => {
    const g = generalWarmup();
    const content = read('src/content/v1/wellness.json');
    for (const line of [...g.warmups, ...g.cooldowns]) expect(content).toContain(line);
    expect(g.warmups.length).toBeGreaterThan(0);
    const all = [...g.warmups, ...g.cooldowns].join(' ');
    expect(all).not.toMatch(/\d+ x \d+|\bsets\b|\breps\b|\bweights?\b|sprint|Strength for bowlers/i);
  });
});

describe('Age-banded fitness reference for juniors', () => {
  it('gives a junior their own band only, never an older one, and refuses to guess an unknown age', () => {
    expect(bandsFor({ junior: true, age: 9 })!.map((b) => b.key)).toEqual(['under11']);
    expect(bandsFor({ junior: true, age: 12 })!.map((b) => b.key)).toEqual(['11-13']);
    expect(bandsFor({ junior: true, age: 16 })!.map((b) => b.key)).toEqual(['14-17']);
    expect(bandsFor({ junior: true, age: 19 })!.map((b) => b.key)).toEqual(['14-17']);
    expect(bandsFor({ junior: true, age: null })).toBeNull();
    expect(bandsFor({ junior: false, age: 30 })).toEqual(FITNESS);
  });
});
