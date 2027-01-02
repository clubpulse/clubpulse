// Shared Wellness privacy wording. Keep junior, adult, parent and coach statements consistent
// across the website, Expo and downloadable reports.

/** Shown before a junior saves a check-in. The Wellness PDF summarises these four scales. */
export const JUNIOR_CHECKIN_NOTICE =
  'Before you save: your verified parent or guardian can download a summary of your sleep, mood, soreness and stress. Free-text notes are never printed. Coaches and clubs do not see your check-in.';

/** Shown before a recovery entry is saved. The Wellness PDF counts recovery days and soreness. */
export const JUNIOR_RECOVERY_NOTICE =
  'Before you save: your verified parent or guardian can download a summary that includes recovery days and soreness. Free-text notes are never printed.';

/** Adult check-in: still private to the player. */
export const ADULT_CHECKIN_NOTICE =
  'Your check-in stays private to you. Coaches only see weekly averages if you choose to share. Free-text notes are never printed.';

/** Adult recovery log: still private to the player. */
export const ADULT_RECOVERY_NOTICE =
  'Only you can see this log. Free-text notes are never printed.';

/** Shown while junior or adult status is still unknown. Never claims the answers are private. */
export const WELLNESS_PRIVACY_LOADING =
  'Checking who can see this Wellness data. For a junior, a verified parent or guardian can download a summary.';

/** Shown when roles could not be loaded, so junior or adult status is unknown. */
export const WELLNESS_PRIVACY_UNCONFIRMED =
  'We could not confirm who can see this Wellness data. For a junior, a verified parent or guardian can download a summary. Try again before you save.';

/** Shown when nobody is signed in, so junior or adult status cannot be confirmed. */
export const WELLNESS_PRIVACY_SIGNED_OUT =
  'Sign in to continue. We confirm whether a verified parent or guardian can download a summary before you save.';

export const JUNIOR_TREND_EMPTY =
  'Your trend will appear here once you have checked in. Your verified parent or guardian can download a summary of sleep, mood, soreness and stress. Notes are never printed.';

export const ADULT_TREND_EMPTY =
  'Your trend will appear here once you have checked in. It is private to you.';

export const PARENT_ROUTINE_NOTE =
  'Pre-match and pre-net checklists, recovery and workload, ECB under-18 bowling limits, and fitness by age band. You can download a Wellness summary of sleep, mood, soreness, stress and recovery. Free-text notes are never printed.';

export const PARENT_PROGRESS_NOTE =
  'Technique clips and marks. This page does not show Wellness check-ins. You can download a Wellness summary from My Routine. Free-text notes are never printed.';

export const PARENT_TECHNIQUE_SUMMARY_NOTE =
  'This summary is for the verified parent or guardian. It does not include Wellness check-ins. You can download a separate Wellness summary from My Routine. Notes are never printed.';

export const SQUAD_JUNIOR_WELLNESS_NOTE =
  'Coaches do not see junior check-ins or mood. A verified parent or guardian can download a Wellness summary. Routine, recovery and bowling limits sit with the parent. Junior stills stay inside the club.';

export const PUBLIC_CHECKIN_PRIVACY =
  'Adults: only you can see your check-in. If you choose, you can share weekly averages with senior club coaches. For a junior, a verified parent or guardian can download a summary of sleep, mood, soreness and stress. Coaches and clubs never see a junior\'s check-in. Notes are never printed.';
