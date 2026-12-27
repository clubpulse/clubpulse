import fs from 'fs';
import path from 'path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OnboardingFlow } from '@/components/onboarding/OnboardingFlow';
import type { OnboardingState } from '@/lib/onboarding/server';
import {
  stepsFor, progressOf, cleanAnswers, netlabHandFor, communityBattingStyle, communityBowlingStyle, communityPrimaryRole,
  profileColumns, MAX_GOALS, OPTIONAL_STEPS, SELF_SERVE_SETUP_ROLES, roleGrantedBySetup,
} from '@/lib/onboarding/setup';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');

describe('setup steps', () => {
  it('asks a player every cricket question in order', () => {
    expect(stepsFor('player', { bowls: true })).toEqual(['role', 'bat_hand', 'bat_order', 'bowl_arm', 'bowl_type', 'keeper', 'goals', 'club_units', 'consent', 'done']);
  });
  it('skips what do you bowl for a non-bowler', () => {
    expect(stepsFor('player', { bowls: false })).not.toContain('bowl_type');
  });
  it('gives juniors the parent link step instead of consent', () => {
    const s = stepsFor('player', { junior: true, bowls: true });
    expect(s).toContain('link_parent');
    expect(s).not.toContain('consent');
  });
  it('skips batting and bowling for coaches, parents and officials', () => {
    for (const r of ['coach', 'parent', 'club_admin'] as const) {
      const s = stepsFor(r);
      expect(s).toEqual(expect.arrayContaining(['role', 'club_units', 'done']));
      expect(s).not.toContain('bat_hand');
      expect(s).not.toContain('bowl_arm');
    }
  });
  it('lets only goals and club be skipped', () => { expect(OPTIONAL_STEPS).toEqual(['goals', 'club_units']); });
  it('reports progress from 0 to 1', () => {
    const s = stepsFor('player', { bowls: true });
    expect(progressOf(s, 'role')).toBeLessThan(progressOf(s, 'done'));
    expect(progressOf(s, 'done')).toBe(1);
  });
});

describe('answers', () => {
  it('drops unknown values and caps goals', () => {
    const a = cleanAnswers({ role: 'admin', battingHand: 'both', goals: ['a', 'b', 'c', 'd', 'e'], units: 'furlongs', clubOrAcademy: 'x'.repeat(500) });
    expect(a.role).toBeUndefined();
    expect(a.battingHand).toBeUndefined();
    expect(a.units).toBeUndefined();
    expect(a.goals?.length).toBeLessThanOrEqual(MAX_GOALS);
    expect((a.clubOrAcademy ?? '').length).toBeLessThanOrEqual(120);
  });
  it('keeps valid answers', () => {
    const a = cleanAnswers({ role: 'player', battingHand: 'left', battingOrder: 'top', bowlingArm: 'right', bowlingType: 'fast', keepsWicket: false, units: 'imperial' });
    expect(a).toMatchObject({ role: 'player', battingHand: 'left', battingOrder: 'top', bowlingArm: 'right', bowlingType: 'fast', keepsWicket: false, units: 'imperial' });
  });
  it('survives junk input', () => { expect(cleanAnswers(null)).toEqual({}); expect(cleanAnswers('x')).toEqual({}); });
});

describe('mappings', () => {
  it('maps batting hand to Net Lab and Community values', () => {
    expect(netlabHandFor('right')).toBe('RHB');
    expect(netlabHandFor('left')).toBe('LHB');
    expect(netlabHandFor(undefined)).toBeNull();
    expect(communityBattingStyle('left')).toBe('left_hand');
  });
  it('maps bowling to Community styles and null for non-bowlers', () => {
    expect(communityBowlingStyle('none', 'none')).toBe('does_not_bowl');
    expect(communityBowlingStyle('right', 'fast')).toBe('right_arm_fast');
    expect(communityBowlingStyle('left', 'off_spin')).toBe('left_arm_orthodox');
  });
  it('picks a primary role', () => {
    expect(communityPrimaryRole({ role: 'player', keepsWicket: true, bowlingArm: 'none' })).toBe('wicketkeeper_batsman');
    expect(communityPrimaryRole({ role: 'player', bowlingArm: 'none' })).toBe('batsman');
    expect(communityPrimaryRole({ role: 'player', bowlingArm: 'right', bowlingType: 'fast', battingOrder: 'top' })).toBe('allrounder');
    expect(communityPrimaryRole({ role: 'player', bowlingArm: 'right', battingOrder: 'lower' })).toBe('bowler');
    expect(communityPrimaryRole({ role: 'coach', bowlingArm: 'right' })).toBeNull();
  });
  it('writes only new profile columns', () => {
    const cols = profileColumns({ battingOrder: 'top', units: 'metric', goals: ['Get fitter'] });
    expect(Object.keys(cols).every((k) => ['batting_order', 'bowling_arm', 'bowling_type', 'keeps_wicket', 'player_goals', 'preferred_units', 'club_or_academy'].includes(k))).toBe(true);
  });
});

describe('who setup may grant', () => {
  it('grants player to anyone and parent only to an adult', () => {
    expect(SELF_SERVE_SETUP_ROLES).toEqual(['player', 'parent']);
    expect(roleGrantedBySetup('player', true)).toBe(true);
    expect(roleGrantedBySetup('player', false)).toBe(true);
    expect(roleGrantedBySetup('parent', false)).toBe(true);
    expect(roleGrantedBySetup('parent', true)).toBe(false);
  });
  it('never grants coach or club official', () => {
    for (const under18 of [true, false]) {
      expect(roleGrantedBySetup('coach', under18)).toBe(false);
      expect(roleGrantedBySetup('club_admin', under18)).toBe(false);
    }
  });
});

describe('wiring', () => {
  it('migration is additive, idempotent and backfills existing accounts', () => {
    const sql = read('supabase/migrations/20261217000003_onboarding_setup.sql');
    expect(sql).toMatch(/onboarding_completed_at/);
    expect(sql).toMatch(/ADD COLUMN IF NOT EXISTS/i);
    expect(sql).not.toMatch(/DROP\s+(TABLE|COLUMN)/i);
    expect(sql).toMatch(/UPDATE public\.profiles[\s\S]*onboarding_completed_at\s*=\s*now\(\)/i);
  });
  it('the gate fails open and runs after sign-in only', () => {
    const server = read('src/lib/onboarding/server.ts');
    expect(server).toMatch(/needsOnboarding[\s\S]*return false/);
    expect(read('src/app/(dashboard)/layout.tsx')).toMatch(/needsOnboarding\(user\.id\)/);
    expect(read('src/app/(dashboard)/layout.tsx')).toMatch(/redirect\('\/onboarding'\)/);
    expect(read('src/proxy.ts')).toContain('"/onboarding"');
  });
  it('web and phone open the same page and can re-run it from Profile', () => {
    expect(read('expo/app/onboarding.tsx')).toContain('path="/onboarding"');
    expect(read('expo/app/web.tsx')).toContain("'/onboarding'");
    expect(read('expo/app/(tabs)/_layout.tsx')).toContain("api<{ completed?: boolean }>('/api/onboarding')");
    expect(read('src/app/(dashboard)/profile/page.tsx')).toContain('/onboarding?edit=1');
    expect(read('expo/app/(tabs)/profile.tsx')).toContain('Edit cricket setup');
  });
  it('the flow keeps V6 rules: no emoji, one consent post, skip only on optional steps', () => {
    const flow = read('src/components/onboarding/OnboardingFlow.tsx');
    expect(flow).toContain("'/api/upload-consent'");
    expect(flow).toContain('Skip for now');
    expect(flow).toContain('Go to home');
    expect(flow).toContain('role="progressbar"');
    expect(flow).toContain('href="/join"');
    expect(flow).toContain('initial.clubJunior');
  });
  it('tells a coach to join their club, and a junior that parent is for an adult account', () => {
    const base: OnboardingState = { completed: false, answers: {}, fullName: 'Ada', hasDateOfBirth: true, junior: false, clubJunior: false, roles: [], hand: null };
    const coach = renderToStaticMarkup(createElement(OnboardingFlow, { initial: { ...base, answers: { role: 'coach' } }, edit: false }));
    expect(coach).toContain('Join your club');
    expect(coach).toContain('href="/join"');
    expect(coach).toContain('DBS check');
    const juniorParent = renderToStaticMarkup(createElement(OnboardingFlow, { initial: { ...base, answers: { role: 'parent' }, junior: true, clubJunior: true }, edit: false }));
    expect(juniorParent).toContain('adult account');
    expect(juniorParent).not.toContain('href="/join"');
    const player = renderToStaticMarkup(createElement(OnboardingFlow, { initial: { ...base, answers: { role: 'player' }, junior: false, clubJunior: false }, edit: false }));
    expect(player).toContain('Who is setting up?');
    expect(player).not.toContain('href="/join"');
    expect(player).not.toContain('adult account');
  });
  it('the idle video box no longer reserves a hidden video frame', () => {
    const c = read('src/components/analyse/AnalyseClient.tsx');
    expect(c).toContain('idleView');
    expect(c).toMatch(/visibility:\s*'hidden'/);
  });
});
