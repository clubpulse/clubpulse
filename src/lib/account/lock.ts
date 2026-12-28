// The under-18 account lock. An under-18 (by date of birth, or marked junior by a club) is locked until a parent or
// guardian consents, and locked again if that consent is withdrawn. A locked account cannot use Analysis, Academy,
// Wellness, Community, chat or Scores. Independent juniors (no club) are locked the same way: the parent is mandatory.
// Someone with no date of birth is locked too, until they add one, unless a club has marked them adult.
//
// Off until UNDER_18_LOCK_ENABLED=true is set on the server. With it off nothing here queries the database or blocks.
//
// Consent is either a parent who is linked to the child and verified, or the guardian's emailed confirmation
// (guardian_consents), and it counts only while the parent has not withdrawn "general participation".
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ageOn } from '@/lib/community/age';
import { parentsOf } from '@/lib/community/service';

type Admin = ReturnType<typeof createAdminClient>;

export const underEighteenLockEnabled = (): boolean => process.env.UNDER_18_LOCK_ENABLED === 'true';

/** Who looks after an independent junior's safeguarding. Shown on the locked screen and the parent pages. */
export const SHIFTUP_SAFEGUARDING = {
  organisation: 'SHIFTUP',
  lead: 'Ishwar Suresh',
  deputy: 'Harinarayanan J ("Hari")',
} as const;

export type LockReason = 'needs_parent' | 'consent_withdrawn' | 'needs_dob';
export type LockState = { locked: boolean; reason: LockReason | null; junior: boolean; message: string | null };

export const LOCK_MESSAGES: Record<LockReason, string> = {
  needs_parent: 'Your account is waiting for a parent or guardian to say yes. We have sent them a message. Until they do, you cannot use SHIFTUP yet.',
  consent_withdrawn: 'A parent or guardian has paused consent, so your account is locked. It opens again when they switch consent back on.',
  needs_dob: 'Add your date of birth to carry on.',
};

/** Fallback when a lock state has no message of its own. Actions use the lock state's message. */
export const LOCKED_ACTION_ERROR = 'Your account is waiting for a parent to confirm.';

export type LockInput = {
  /** Any active club membership is marked junior. One junior mark wins. */
  clubJunior: boolean;
  /** Every club membership is marked adult. A missing date of birth does not lock them. */
  clubAdult?: boolean;
  dob: string | null;
  hasVerifiedParent: boolean;
  guardianConfirmed: boolean;
  /** The parent's latest "general participation" decision for this child, if any */
  latestParentDecision: 'granted' | 'withdrawn' | null;
};

/**
 * Pure. No date of birth locks the account, so the person can enter one and carry on. A club that has marked
 * them adult is the exception: the club has already said they are 18 or over.
 */
export function lockStatus(i: LockInput, today: Date = new Date()): LockState {
  const age = i.dob ? ageOn(i.dob, today) : null;
  if (age === null) {
    if (i.clubAdult) return { locked: false, reason: 'needs_dob', junior: false, message: LOCK_MESSAGES.needs_dob };
    return { locked: true, reason: 'needs_dob', junior: i.clubJunior, message: LOCK_MESSAGES.needs_dob };
  }
  const junior = i.clubJunior || age < 18;
  if (!junior) return { locked: false, reason: null, junior: false, message: null };
  if (i.latestParentDecision === 'withdrawn') return { locked: true, reason: 'consent_withdrawn', junior: true, message: LOCK_MESSAGES.consent_withdrawn };
  if (!i.hasVerifiedParent && !i.guardianConfirmed) return { locked: true, reason: 'needs_parent', junior: true, message: LOCK_MESSAGES.needs_parent };
  return { locked: false, reason: null, junior: true, message: null };
}

/** Reads what the lock rules need. Not cached across requests: a parent's yes or withdrawal must take effect at once. */
export async function loadLockInput(admin: Admin, userId: string): Promise<LockInput> {
  const [{ data: rows }, { data: profileRows }, parents, { data: consent }, { data: children }] = await Promise.all([
    admin.from('club_members').select('is_junior').eq('user_id', userId).eq('is_active', true),
    admin.from('profiles').select('date_of_birth').eq('id', userId).limit(1),
    parentsOf(admin, userId),
    admin.from('guardian_consents').select('confirmed_at').eq('user_id', userId).maybeSingle(),
    admin.from('child_profiles').select('id').eq('linked_user_id', userId),
  ]);
  const mine = (rows ?? []) as Array<{ is_junior?: boolean | null }>;
  const childIds = ((children ?? []) as Array<{ id: string }>).map((c) => c.id);
  let latest: 'granted' | 'withdrawn' | null = null;
  if (childIds.length > 0) {
    const { data: records } = await admin.from('consent_records').select('action, created_at').in('child_id', childIds).eq('consent_type', 'general_participation');
    const sorted = ((records ?? []) as Array<{ action: string; created_at: string }>).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    const action = sorted[0]?.action;
    latest = action === 'withdrawn' ? 'withdrawn' : action === 'granted' ? 'granted' : null;
  }
  return {
    clubJunior: mine.some((m) => m.is_junior === true),
    clubAdult: mine.length > 0 && mine.every((m) => m.is_junior === false),
    dob: ((profileRows ?? [])[0] as { date_of_birth?: string | null } | undefined)?.date_of_birth ?? null,
    hasVerifiedParent: parents.length > 0,
    guardianConfirmed: !!(consent as { confirmed_at?: string | null } | null)?.confirmed_at,
    latestParentDecision: latest,
  };
}

/** Looks the person up. Not cached across requests: a parent's yes or withdrawal must take effect at once. */
export async function accountLockFor(admin: Admin, userId: string): Promise<LockState> {
  return lockStatus(await loadLockInput(admin, userId));
}

/** Whether this person is locked out right now. False, with no query, while the flag is off. */
export async function isLocked(userId: string): Promise<boolean> {
  if (!underEighteenLockEnabled()) return false;
  return (await accountLockFor(createAdminClient(), userId)).locked;
}

/** The refusal a server action returns when this person is locked. Null when they are not, and when the flag is off. */
export async function lockedAction(userId: string): Promise<{ success: false; error: string } | null> {
  if (!underEighteenLockEnabled()) return null;
  const s = await accountLockFor(createAdminClient(), userId);
  if (!s.locked) return null;
  return { success: false, error: s.message ?? LOCKED_ACTION_ERROR };
}

/** For API routes: a 403 to return when the signed-in person is locked, else null. */
export async function refuseIfLocked(userId: string): Promise<NextResponse | null> {
  if (!underEighteenLockEnabled()) return null;
  const state = await accountLockFor(createAdminClient(), userId);
  return state.locked ? NextResponse.json({ error: state.message, locked: true, reason: state.reason }, { status: 403 }) : null;
}
