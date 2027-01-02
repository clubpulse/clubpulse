import { readFileSync } from 'fs';
import { join } from 'path';
import {
  ADULT_CHECKIN_NOTICE,
  ADULT_RECOVERY_NOTICE,
  JUNIOR_CHECKIN_NOTICE,
  JUNIOR_RECOVERY_NOTICE,
  WELLNESS_PRIVACY_LOADING,
  WELLNESS_PRIVACY_SIGNED_OUT,
  WELLNESS_PRIVACY_UNCONFIRMED,
} from '@/lib/wellness/privacy-copy';
import {
  INITIAL_ROLES_SESSION,
  beginRolesLoad,
  finishRolesLoadFailure,
  finishRolesLoadSuccess,
  rolesForCurrentUser,
} from '../../expo/lib/rolesSession';
import {
  canSubmitWellness,
  checkinNoticeFor,
  recoveryNoticeFor,
  wellnessPrivacyStatus,
} from '../../expo/lib/wellnessPrivacy';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

const adultNotice = ADULT_CHECKIN_NOTICE;
const juniorNotice = JUNIOR_CHECKIN_NOTICE;

describe('roles session junior knowledge', () => {
  it('starts unknown, so a junior is not treated as an adult', () => {
    expect(INITIAL_ROLES_SESSION.isJunior).toBe(false);
    expect(INITIAL_ROLES_SESSION.juniorKnown).toBe(false);
    expect(INITIAL_ROLES_SESSION.loading).toBe(true);
  });

  it('stays unknown while auth is uninitialised', () => {
    const next = rolesForCurrentUser(INITIAL_ROLES_SESSION, { loading: true, userId: null });
    expect(next.juniorKnown).toBe(false);
    expect(next.loading).toBe(true);
    expect(wellnessPrivacyStatus({ ...next, signedIn: false })).toBe('loading');
    expect(checkinNoticeFor('loading')).toBe(WELLNESS_PRIVACY_LOADING);
    expect(checkinNoticeFor('loading')).not.toBe(adultNotice);
    expect(canSubmitWellness('loading')).toBe(false);
  });

  it('does not treat a signed-out session as an adult', () => {
    const signedOut = beginRolesLoad(INITIAL_ROLES_SESSION, null, false);
    const current = rolesForCurrentUser(signedOut, { loading: false, userId: null });
    expect(current.juniorKnown).toBe(false);
    expect(wellnessPrivacyStatus({ ...current, signedIn: false })).toBe('signed-out');
    expect(checkinNoticeFor('signed-out')).toBe(WELLNESS_PRIVACY_SIGNED_OUT);
    expect(checkinNoticeFor('signed-out')).not.toContain('private to you');
    expect(canSubmitWellness('signed-out')).toBe(false);
  });

  it('keeps status unknown while the first roles request is in flight', () => {
    const started = beginRolesLoad(INITIAL_ROLES_SESSION, 'junior-1', false);
    expect(started.loading).toBe(true);
    expect(started.juniorKnown).toBe(false);
    const current = rolesForCurrentUser(started, { loading: false, userId: 'junior-1' });
    expect(wellnessPrivacyStatus({ ...current, signedIn: true })).toBe('loading');
    expect(checkinNoticeFor('loading')).not.toBe(adultNotice);
    expect(canSubmitWellness(wellnessPrivacyStatus({ ...current, signedIn: true }))).toBe(false);
  });

  it('shows the junior notice after a successful junior load, and allows save', () => {
    const loaded = finishRolesLoadSuccess('junior-1', true);
    const current = rolesForCurrentUser(loaded, { loading: false, userId: 'junior-1' });
    const status = wellnessPrivacyStatus({ ...current, signedIn: true });
    expect(status).toBe('junior');
    expect(checkinNoticeFor(status)).toBe(juniorNotice);
    expect(recoveryNoticeFor(status)).toBe(JUNIOR_RECOVERY_NOTICE);
    expect(canSubmitWellness(status)).toBe(true);
  });

  it('shows the adult notice after a successful adult load, and allows save', () => {
    const loaded = finishRolesLoadSuccess('adult-1', false);
    const current = rolesForCurrentUser(loaded, { loading: false, userId: 'adult-1' });
    const status = wellnessPrivacyStatus({ ...current, signedIn: true });
    expect(status).toBe('adult');
    expect(checkinNoticeFor(status)).toBe(adultNotice);
    expect(recoveryNoticeFor(status)).toBe(ADULT_RECOVERY_NOTICE);
    expect(canSubmitWellness(status)).toBe(true);
  });

  it('does not fall back to the adult notice when the first roles request fails', () => {
    const started = beginRolesLoad(INITIAL_ROLES_SESSION, 'junior-1', false);
    const failed = finishRolesLoadFailure(started, 'junior-1');
    const current = rolesForCurrentUser(failed, { loading: false, userId: 'junior-1' });
    const status = wellnessPrivacyStatus({ ...current, signedIn: true });
    expect(current.juniorKnown).toBe(false);
    expect(status).toBe('error');
    expect(checkinNoticeFor(status)).toBe(WELLNESS_PRIVACY_UNCONFIRMED);
    expect(checkinNoticeFor(status)).not.toBe(adultNotice);
    expect(recoveryNoticeFor(status)).not.toBe(ADULT_RECOVERY_NOTICE);
    expect(canSubmitWellness(status)).toBe(false);
  });

  it('keeps a confirmed adult notice if a later refresh fails', () => {
    const loaded = finishRolesLoadSuccess('adult-1', false);
    const refreshing = beginRolesLoad(loaded, 'adult-1', false);
    const failed = finishRolesLoadFailure(refreshing, 'adult-1');
    const current = rolesForCurrentUser(failed, { loading: false, userId: 'adult-1' });
    const status = wellnessPrivacyStatus({ ...current, signedIn: true });
    expect(status).toBe('adult');
    expect(checkinNoticeFor(status)).toBe(adultNotice);
    expect(canSubmitWellness(status)).toBe(true);
  });

  it('clears a previous adult result as soon as the signed-in account changes', () => {
    const adult = finishRolesLoadSuccess('adult-1', false);
    const switched = rolesForCurrentUser(adult, { loading: false, userId: 'junior-1' });
    expect(switched.juniorKnown).toBe(false);
    expect(switched.isJunior).toBe(false);
    const status = wellnessPrivacyStatus({ ...switched, signedIn: true });
    expect(status).toBe('loading');
    expect(checkinNoticeFor(status)).not.toBe(adultNotice);
    expect(canSubmitWellness(status)).toBe(false);
  });

  it('clears a previous junior result when the account signs out', () => {
    const junior = finishRolesLoadSuccess('junior-1', true);
    const signedOut = rolesForCurrentUser(junior, { loading: false, userId: null });
    expect(signedOut.juniorKnown).toBe(false);
    expect(wellnessPrivacyStatus({ ...signedOut, signedIn: false })).toBe('signed-out');
    expect(canSubmitWellness('signed-out')).toBe(false);
  });
});

describe('Expo Wellness screens wait for a known junior status', () => {
  it('does not choose the adult notice from the default isJunior flag', () => {
    for (const file of ['expo/app/checkin.tsx', 'expo/app/warmup/readiness.tsx', 'expo/app/warmup/recovery.tsx']) {
      const src = read(file);
      expect(src).toContain('juniorKnown');
      expect(src).toContain('wellnessPrivacyStatus');
      expect(src).toContain('canSubmitWellness');
      expect(src).not.toMatch(/isJunior \?/);
      expect(src).not.toContain('ADULT_CHECKIN_NOTICE');
      expect(src).not.toContain('ADULT_RECOVERY_NOTICE');
    }
  });

  it('blocks the automatic check-in save until the notice is accurate', () => {
    const src = read('expo/app/checkin.tsx');
    expect(src).toContain('if (!ready) return');
    expect(src).toContain('WellnessPrivacyHold');
    expect(src.indexOf('checkinNoticeFor')).toBeLessThan(src.indexOf('pick'));
  });

  it('offers a retry when roles fail, and does not submit recovery first', () => {
    expect(read('expo/components/WellnessPrivacyHold.tsx')).toContain('onRetry');
    expect(read('expo/app/warmup/recovery.tsx')).toContain('if (!privacyReady) return');
    expect(read('expo/app/warmup/readiness.tsx')).toContain('if (!privacyReady || !complete || busy) return');
    expect(read('expo/hooks/useRoles.ts')).toContain('juniorKnown');
    expect(read('expo/hooks/useRoles.ts')).toContain('rolesForCurrentUser');
  });
});
