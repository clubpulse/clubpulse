// Scores earned from The XI. Locked tight scale (27 December 2026), no weekly cap, each award once per reference:
//   xi_account_linked +5 (once) · xi_contest_entered +2 · xi_contest_top_25 +4 · xi_contest_top_3 +8 · xi_contest_winner +12
//   xi_match_sync +3 for each match, plus xi_match_pom +5 when the player was player of the match
//
// Server-only. Never throws: a Scores failure must not break the flow that earned it. The database function
// award_xi_scores (migration 20261227000001) holds the amounts; until it is applied every award reports an error.
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor, isLocked } from '@/lib/account/lock';
import { getPrimaryClubId, isAdultPlayer } from '@/lib/scores/context';
import { ageOn } from '@/lib/community/age';

type Admin = ReturnType<typeof createAdminClient>;

export type XiSource =
  | 'xi_account_linked' | 'xi_contest_entered' | 'xi_contest_top_25' | 'xi_contest_top_3' | 'xi_contest_winner'
  | 'xi_match_sync' | 'xi_match_pom';

export const XI_POINTS: Record<XiSource, number> = {
  xi_account_linked: 5,
  xi_contest_entered: 2,
  xi_contest_top_25: 4,
  xi_contest_top_3: 8,
  xi_contest_winner: 12,
  xi_match_sync: 3,
  xi_match_pom: 5,
};

/** XI webhook event types → Scores source. */
export const XI_EVENT_SOURCES = {
  contest_entered: 'xi_contest_entered',
  contest_top_25: 'xi_contest_top_25',
  contest_top_3: 'xi_contest_top_3',
  contest_winner: 'xi_contest_winner',
} as const satisfies Record<string, XiSource>;
export type XiEventType = keyof typeof XI_EVENT_SOURCES;

export type XiAward = { ok: boolean; amount?: number; skipped?: string; error?: string };

/** True when every role this person holds is club_admin. Club Admins run the club and do not earn Scores. */
export function onlyClubAdmin(roles: string[]): boolean {
  const set = new Set(roles.filter(Boolean));
  return set.size > 0 && [...set].every((r) => r === 'club_admin');
}

export async function isClubAdminOnly(admin: Admin, userId: string): Promise<boolean> {
  const [{ data: ur }, { data: cm }] = await Promise.all([
    admin.from('user_roles').select('role').eq('user_id', userId),
    admin.from('club_members').select('role').eq('user_id', userId).eq('is_active', true),
  ]);
  const roles = [
    ...((ur ?? []) as Array<{ role: string }>).map((r) => r.role),
    ...((cm ?? []) as Array<{ role: string }>).map((r) => r.role),
  ];
  return onlyClubAdmin(roles);
}

/** 18 or over: the existing is_adult_player check when they have a club, else their date of birth. Fails closed. */
export async function isAdultForPrizes(admin: Admin, userId: string): Promise<boolean> {
  const clubId = await getPrimaryClubId(userId);
  if (clubId) return isAdultPlayer(userId, clubId);
  const { data } = await admin.from('profiles').select('date_of_birth').eq('id', userId).maybeSingle();
  const dob = (data as { date_of_birth?: string | null } | null)?.date_of_birth;
  const age = dob ? ageOn(dob) : null;
  return age !== null && age >= 18;
}

/**
 * Pays one XI award. Skips (ok:false, skipped) for Club Admin-only accounts and locked under-18 accounts; the database
 * refuses a repeat of the same (player, source, reference) with already_awarded.
 */
export async function awardXi(userId: string, source: XiSource, reference: string, opts: { adultOnly?: boolean } = {}): Promise<XiAward> {
  try {
    const admin = createAdminClient();
    if (await isClubAdminOnly(admin, userId)) return { ok: false, skipped: 'club_admin' };
    if (await isLocked(userId)) return { ok: false, skipped: 'account_locked' };
    if (opts.adultOnly && !(await isAdultForPrizes(admin, userId))) return { ok: false, skipped: 'adults_only' };
    const clubId = await getPrimaryClubId(userId);
    const { data, error } = await admin.rpc('award_xi_scores', { p_user_id: userId, p_source: source, p_reference: reference, p_club_id: clubId });
    if (error) {
      console.error('[xi/scores] award failed', source, error.message);
      return { ok: false, error: error.message };
    }
    const r = data as { ok?: boolean; amount?: number; error?: string } | null;
    return r?.ok ? { ok: true, amount: r.amount } : { ok: false, error: r?.error ?? 'failed' };
  } catch (e) {
    console.error('[xi/scores] award error', e instanceof Error ? e.message : e);
    return { ok: false, error: e instanceof Error ? e.message : 'failed' };
  }
}

/** Whether the person is an under-18 (by lock state, which reads date of birth and club marks). */
export async function isJunior(userId: string): Promise<boolean> {
  try {
    return (await accountLockFor(createAdminClient(), userId)).junior;
  } catch {
    return true; // fail closed
  }
}
