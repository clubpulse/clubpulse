// Parent fixture check-in and matchday support. Server-only.
// A verified parent confirms they are at the fixture, or that they are helping with transport.
// Each confirmation is saved once per fixture, then Scores are awarded through awardV1.
import { createAdminClient } from '@/lib/supabase/admin';
import { awardV1, ref as v1ref } from '@/lib/scores/v1';
import { onlyClubAdmin, rolesOf } from '@/lib/scores/eligibility';
import { isUuid } from '@/lib/utils/validate';

type Admin = ReturnType<typeof createAdminClient>;
type Failure = { ok: false; error: string; status: number };

export type ParentFixtureKind = 'checkin' | 'transport';

export type ParentFixture = {
  id: string;
  match_date: string;
  opponent: string | null;
  venue: string | null;
  checkedIn: boolean;
  transport: boolean;
};

const one = <T,>(value: T | T[] | null | undefined): T | null => (Array.isArray(value) ? value[0] ?? null : value ?? null);

const isMissing = (error: { code?: string; message?: string } | null) =>
  !!error && (error.code === '42P01' || error.code === 'PGRST205' || /does not exist|schema cache|could not find the table/i.test(error.message ?? ''));

async function parentClubIds(admin: Admin, userId: string): Promise<string[]> {
  const { data } = await admin
    .from('parent_child_links')
    .select('verified_at, child_profiles ( club_id )')
    .eq('parent_id', userId)
    .not('verified_at', 'is', null);
  const ids = new Set<string>();
  for (const link of data ?? []) {
    const child = one((link as { child_profiles?: { club_id?: string } | Array<{ club_id?: string }> | null }).child_profiles);
    if (child?.club_id) ids.add(child.club_id);
  }
  return [...ids];
}

async function requireParent(admin: Admin, userId: string): Promise<Failure | null> {
  const roles = await rolesOf(admin, userId);
  if (onlyClubAdmin(roles) || !roles.includes('parent')) {
    return { ok: false, error: 'Only a parent can do this.', status: 403 };
  }
  return null;
}

/** Upcoming fixtures at the clubs of this parent's verified juniors, with check-in and transport already saved. */
export async function listParentFixtures(userId: string): Promise<ParentFixture[]> {
  const admin = createAdminClient();
  const clubs = await parentClubIds(admin, userId);
  if (!clubs.length) return [];
  const today = new Date().toISOString().slice(0, 10);
  const { data: fixtures } = await admin
    .from('fixtures')
    .select('id, match_date, opponent, venue')
    .in('club_id', clubs)
    .gte('match_date', today)
    .order('match_date')
    .limit(20);
  const rows = (fixtures ?? []) as Array<{ id: string; match_date: string; opponent: string | null; venue: string | null }>;
  if (!rows.length) return [];

  const saved = new Map<string, { checkedIn: boolean; transport: boolean }>();
  const { data: support, error } = await admin
    .from('parent_fixture_support')
    .select('fixture_id, kind')
    .eq('parent_id', userId)
    .in('fixture_id', rows.map((f) => f.id));
  if (!error) {
    for (const row of (support ?? []) as Array<{ fixture_id: string; kind: string }>) {
      const cur = saved.get(row.fixture_id) ?? { checkedIn: false, transport: false };
      if (row.kind === 'checkin') cur.checkedIn = true;
      if (row.kind === 'transport') cur.transport = true;
      saved.set(row.fixture_id, cur);
    }
  }

  return rows.map((f) => ({
    ...f,
    checkedIn: saved.get(f.id)?.checkedIn ?? false,
    transport: saved.get(f.id)?.transport ?? false,
  }));
}

/** Saves a parent fixture check-in or matchday support, then pays the matching V1 rule once for that fixture. */
export async function confirmParentFixture(
  userId: string,
  fixtureId: unknown,
  kind: unknown,
): Promise<{ ok: true; kind: ParentFixtureKind; already: boolean } | Failure> {
  if (!isUuid(fixtureId)) return { ok: false, error: 'Fixture not found.', status: 404 };
  if (kind !== 'checkin' && kind !== 'transport') return { ok: false, error: 'Choose check-in or matchday support.', status: 400 };

  const admin = createAdminClient();
  const refused = await requireParent(admin, userId);
  if (refused) return refused;

  const clubs = await parentClubIds(admin, userId);
  if (!clubs.length) return { ok: false, error: 'Link a junior before you check in for a fixture.', status: 403 };

  const { data: fixture } = await admin.from('fixtures').select('id, club_id').eq('id', fixtureId).maybeSingle();
  if (!fixture || !clubs.includes(fixture.club_id as string)) return { ok: false, error: 'Fixture not found.', status: 404 };

  const { data: existing, error: readError } = await admin
    .from('parent_fixture_support')
    .select('id')
    .eq('parent_id', userId)
    .eq('fixture_id', fixtureId)
    .eq('kind', kind)
    .maybeSingle();
  if (readError && isMissing(readError)) return { ok: false, error: 'Fixture check-in is not switched on yet.', status: 503 };
  if (readError) return { ok: false, error: 'Could not save that. Please try again.', status: 500 };

  let already = !!existing;
  if (!existing) {
    const { error } = await admin.from('parent_fixture_support').insert({ parent_id: userId, fixture_id: fixtureId, kind });
    if (error) {
      if (error.code === '23505') already = true;
      else if (isMissing(error)) return { ok: false, error: 'Fixture check-in is not switched on yet.', status: 503 };
      else return { ok: false, error: 'Could not save that. Please try again.', status: 500 };
    }
  }

  const source = kind === 'checkin' ? 'v1_parent_checkin' : 'v1_parent_transport';
  const reference = kind === 'checkin' ? v1ref.parentCheckin(fixtureId) : v1ref.transport(fixtureId);
  await awardV1(userId, source, reference, fixture.club_id as string);
  return { ok: true, kind, already };
}
