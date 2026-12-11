// Clubhouse and the Points Table. Server only. The Points Table lists known adults at the
// caller's club. Juniors, under-18s, people with no date of birth, and linked child accounts
// are left off. A junior who opens the page is told it is for adults and sees no names.

import { createAdminClient } from '@/lib/supabase/admin';
import { ageStatus } from '@/lib/community/age';

export type Clubhouse = { name: string; members: number; admin: boolean };

export async function clubhouseFor(userId: string): Promise<Clubhouse | null> {
  const admin = createAdminClient();
  const { data: mine } = await admin
    .from('club_members')
    .select('club_id, role, joined_at')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('joined_at', { ascending: true });
  const rows = mine ?? [];
  if (rows.length === 0) return null;
  const primary = rows.find((m) => m.role === 'club_admin') ?? rows[0];
  const clubId = primary.club_id as string;
  const [{ data: club }, { count }] = await Promise.all([
    admin.from('clubs').select('name').eq('id', clubId).maybeSingle(),
    admin.from('club_members').select('id', { count: 'exact', head: true }).eq('club_id', clubId).eq('is_active', true),
  ]);
  return {
    name: (club?.name as string | undefined) ?? 'Your club',
    members: count ?? 0,
    admin: rows.some((m) => m.role === 'club_admin' && m.club_id === clubId),
  };
}

export type PointsTable =
  | { ok: false; reason: 'junior' | 'none' | 'error' }
  | { ok: true; clubName: string; rows: { name: string; scores: number }[] };

/** Known adults at the caller's club, highest Scores first. A junior caller sees nobody. */
export async function pointsTable(userId: string): Promise<PointsTable> {
  const admin = createAdminClient();
  const [{ data: mine, error: mineError }, { data: profile, error: viewerError }] = await Promise.all([
    admin.from('club_members').select('club_id, role, is_junior, joined_at').eq('user_id', userId).eq('is_active', true).order('joined_at', { ascending: true }),
    admin.from('profiles').select('date_of_birth').eq('id', userId).maybeSingle(),
  ]);
  if (mineError || viewerError) return { ok: false, reason: 'error' };
  const memberships = mine ?? [];
  const age = ageStatus({
    clubJunior: memberships.some((m) => m.is_junior === true),
    dob: (profile?.date_of_birth as string | null | undefined) ?? null,
    hasVerifiedParent: true,
  });
  if (age.junior) return { ok: false, reason: 'junior' };
  if (memberships.length === 0) return { ok: false, reason: 'none' };

  const clubId = (memberships.find((m) => m.role === 'club_admin') ?? memberships[0]).club_id as string;
  const [{ data: club, error: clubError }, { data: members, error: memberError }] = await Promise.all([
    admin.from('clubs').select('name').eq('id', clubId).maybeSingle(),
    admin.from('club_members').select('user_id').eq('club_id', clubId).eq('is_active', true),
  ]);
  if (clubError || memberError) return { ok: false, reason: 'error' };
  const ids = [...new Set((members ?? []).map((m) => m.user_id as string))];
  if (ids.length === 0) return { ok: true, clubName: (club?.name as string | undefined) ?? 'Your club', rows: [] };

  const [{ data: marks, error: markError }, { data: profiles, error: profileError }, { data: children, error: childError }, { data: wallets, error: walletError }] = await Promise.all([
    admin.from('club_members').select('user_id').in('user_id', ids).eq('is_junior', true),
    admin.from('profiles').select('id, full_name, date_of_birth').in('id', ids),
    admin.from('child_profiles').select('linked_user_id').in('linked_user_id', ids),
    admin.from('creds_wallet').select('user_id, flexi_balance, reward_balance').in('user_id', ids),
  ]);
  if (markError || profileError || childError || walletError) return { ok: false, reason: 'error' };
  const junior = new Set((marks ?? []).map((m) => m.user_id as string));
  const linked = new Set((children ?? []).map((c) => c.linked_user_id as string).filter(Boolean));
  const scores = new Map((wallets ?? []).map((w) => [w.user_id as string, Number(w.flexi_balance ?? 0) + Number(w.reward_balance ?? 0)]));
  const cutoff = new Date();
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 18);
  const adultOn = cutoff.toISOString().slice(0, 10);

  const rows = (profiles ?? [])
    .filter((p) => {
      const id = p.id as string;
      const dob = p.date_of_birth as string | null;
      if (junior.has(id) || linked.has(id)) return false;
      return !!dob && dob <= adultOn;
    })
    .map((p) => ({ name: ((p.full_name as string | null) ?? '').trim() || 'Member', scores: scores.get(p.id as string) ?? 0 }))
    .sort((a, b) => b.scores - a.scores || a.name.localeCompare(b.name))
    .slice(0, 20);

  return { ok: true, clubName: (club?.name as string | undefined) ?? 'Your club', rows };
}
