// Parent fixture check-in and matchday support. Server-only.
// A Parent with a verified junior can check in for a fixture and confirm matchday support
// (transport or other help). Each confirmation is stored as the V1 Scores award for that fixture,
// so a second tap pays nothing more. Club Admin-only accounts never earn.
import { createAdminClient } from '@/lib/supabase/admin';
import { awardV1, mayEarnV1, ref as v1ref, type V1Source } from '@/lib/scores/v1';
import { rolesOf } from '@/lib/scores/eligibility';
import { getMemberClubIds, isUuid } from '@/lib/mobile/club-data';

export type ParentFixture = {
  id: string;
  match_date: string;
  opponent: string | null;
  venue: string | null;
  checkedIn: boolean;
  transportConfirmed: boolean;
};

export type ParentFixtureAction = 'checkin' | 'transport';

type Failure = { ok: false; error: string; status: number };

const SOURCE: Record<ParentFixtureAction, V1Source> = {
  checkin: 'v1_parent_checkin',
  transport: 'v1_parent_transport',
};

const referenceOf = (action: ParentFixtureAction, fixtureId: string) =>
  action === 'checkin' ? v1ref.parentCheckin(fixtureId) : v1ref.transport(fixtureId);

const one = <T>(value: T | T[] | null | undefined): T | null => (Array.isArray(value) ? (value[0] ?? null) : (value ?? null));

async function isParent(userId: string): Promise<boolean> {
  return mayEarnV1('v1_parent_checkin', await rolesOf(createAdminClient(), userId));
}

/** Clubs this parent may see fixtures for: their own memberships, plus clubs of verified juniors. */
export async function parentClubIds(userId: string): Promise<string[]> {
  const ids = new Set(await getMemberClubIds(userId));
  const { data } = await createAdminClient()
    .from('parent_child_links')
    .select('verified_at, child_profiles ( club_id )')
    .eq('parent_id', userId)
    .not('verified_at', 'is', null);
  for (const row of data ?? []) {
    const child = one(row.child_profiles as { club_id?: string } | Array<{ club_id?: string }> | null);
    if (child?.club_id) ids.add(child.club_id);
  }
  return [...ids];
}

async function confirmedRefs(userId: string): Promise<Set<string>> {
  const { data } = await createAdminClient()
    .from('scores_ledger')
    .select('source, reference')
    .eq('user_id', userId)
    .in('source', ['v1_parent_checkin', 'v1_parent_transport']);
  return new Set((data ?? []).map((r) => `${r.source}|${r.reference}`));
}

export async function listParentFixtures(userId: string): Promise<ParentFixture[]> {
  const clubIds = await parentClubIds(userId);
  if (clubIds.length === 0) return [];
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await createAdminClient()
    .from('fixtures')
    .select('id, match_date, opponent, venue')
    .in('club_id', clubIds)
    .gte('match_date', today)
    .order('match_date')
    .limit(20);
  const done = await confirmedRefs(userId);
  return (data ?? []).map((f) => ({
    id: f.id as string,
    match_date: f.match_date as string,
    opponent: (f.opponent as string | null) ?? null,
    venue: (f.venue as string | null) ?? null,
    checkedIn: done.has(`v1_parent_checkin|${v1ref.parentCheckin(f.id as string)}`),
    transportConfirmed: done.has(`v1_parent_transport|${v1ref.transport(f.id as string)}`),
  }));
}

async function fixtureClub(fixtureId: string): Promise<string | null> {
  const { data } = await createAdminClient().from('fixtures').select('club_id').eq('id', fixtureId).maybeSingle();
  return (data?.club_id as string | undefined) ?? null;
}

/** Records a fixture check-in or matchday support and pays the V1 award once for that fixture. */
export async function confirmParentFixture(
  userId: string,
  fixtureId: unknown,
  action: unknown,
): Promise<{ ok: true; action: ParentFixtureAction; already: boolean } | Failure> {
  if (action !== 'checkin' && action !== 'transport') return { ok: false, error: 'Choose check-in or matchday support.', status: 400 };
  if (!isUuid(fixtureId)) return { ok: false, error: 'That fixture was not found.', status: 404 };
  if (!(await isParent(userId))) return { ok: false, error: 'Only a parent can do this.', status: 403 };

  const clubs = await parentClubIds(userId);
  const clubId = await fixtureClub(fixtureId);
  if (!clubId || !clubs.includes(clubId)) return { ok: false, error: 'That fixture was not found.', status: 404 };

  const source = SOURCE[action];
  const reference = referenceOf(action, fixtureId);
  const paid = await awardV1(userId, source, reference, clubId);
  if (paid.ok || paid.error === 'already_awarded') return { ok: true, action, already: paid.error === 'already_awarded' };
  if (paid.skipped === 'club_admin' || paid.skipped === 'role') return { ok: false, error: 'Only a parent can do this.', status: 403 };
  if (paid.skipped === 'account_locked') return { ok: false, error: 'Your account is waiting for a parent to confirm.', status: 403 };
  return { ok: false, error: 'Could not save that. Please try again.', status: 500 };
}
