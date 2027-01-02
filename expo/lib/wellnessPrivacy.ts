// Choose the Wellness privacy notice only after junior or adult status is known.
// Unknown status must never fall through to the adult notice, and must not allow a save.

import {
  ADULT_CHECKIN_NOTICE,
  ADULT_RECOVERY_NOTICE,
  JUNIOR_CHECKIN_NOTICE,
  JUNIOR_RECOVERY_NOTICE,
  WELLNESS_PRIVACY_LOADING,
  WELLNESS_PRIVACY_SIGNED_OUT,
  WELLNESS_PRIVACY_UNCONFIRMED,
} from '../../src/lib/wellness/privacy-copy';

export type WellnessPrivacyStatus = 'loading' | 'signed-out' | 'error' | 'junior' | 'adult';

export function wellnessPrivacyStatus(input: {
  loading: boolean;
  error: boolean;
  juniorKnown: boolean;
  isJunior: boolean;
  signedIn: boolean;
}): WellnessPrivacyStatus {
  if (input.juniorKnown && input.signedIn) return input.isJunior ? 'junior' : 'adult';
  if (input.loading) return 'loading';
  if (!input.signedIn) return 'signed-out';
  if (!input.juniorKnown) return input.error ? 'error' : 'loading';
  return input.isJunior ? 'junior' : 'adult';
}

export function canSubmitWellness(status: WellnessPrivacyStatus): boolean {
  return status === 'junior' || status === 'adult';
}

export function checkinNoticeFor(status: WellnessPrivacyStatus): string {
  if (status === 'junior') return JUNIOR_CHECKIN_NOTICE;
  if (status === 'adult') return ADULT_CHECKIN_NOTICE;
  if (status === 'error') return WELLNESS_PRIVACY_UNCONFIRMED;
  if (status === 'signed-out') return WELLNESS_PRIVACY_SIGNED_OUT;
  return WELLNESS_PRIVACY_LOADING;
}

export function recoveryNoticeFor(status: WellnessPrivacyStatus): string {
  if (status === 'junior') return JUNIOR_RECOVERY_NOTICE;
  if (status === 'adult') return ADULT_RECOVERY_NOTICE;
  if (status === 'error') return WELLNESS_PRIVACY_UNCONFIRMED;
  if (status === 'signed-out') return WELLNESS_PRIVACY_SIGNED_OUT;
  return WELLNESS_PRIVACY_LOADING;
}
