// Server only. A join code or invite link verifies a member, which is what the 20% club saving reads.
// A member a club has removed stays removed: the shared link and code must not put them back.

import { createAdminClient } from '@/lib/supabase/admin';

type Admin = ReturnType<typeof createAdminClient>;
export type JoinVia = 'join_code' | 'invite_link';
export type JoinResult = 'verified' | 'removed' | 'error';

export async function membershipStatus(admin: Admin, clubId: string, userId: string): Promise<string | null> {
  const { data } = await admin.from('club_memberships').select('status').eq('club_id', clubId).eq('user_id', userId).maybeSingle();
  return (data?.status as string | undefined) ?? null;
}

/** Verifies this person at the club. Never changes a removed row back to verified. */
export async function grantVerifiedMembership(admin: Admin, clubId: string, userId: string, via: JoinVia): Promise<JoinResult> {
  const status = await membershipStatus(admin, clubId, userId);
  if (status === 'removed') return 'removed';
  if (status === 'verified') return 'verified';

  const row = { club_id: clubId, user_id: userId, status: 'verified', verified_via: via, verified_at: new Date().toISOString() };
  if (status) {
    const { data, error } = await admin.from('club_memberships').update(row).eq('club_id', clubId).eq('user_id', userId).neq('status', 'removed').select('status').maybeSingle();
    if (error) return 'error';
    return data ? 'verified' : 'removed';
  }

  const { error } = await admin.from('club_memberships').insert(row);
  if (!error) return 'verified';
  const again = await membershipStatus(admin, clubId, userId);
  if (again === 'removed') return 'removed';
  if (again === 'verified') return 'verified';
  if (again === 'pending') {
    const { data, error: updateError } = await admin.from('club_memberships').update(row).eq('club_id', clubId).eq('user_id', userId).neq('status', 'removed').select('status').maybeSingle();
    if (updateError) return 'error';
    return data ? 'verified' : 'removed';
  }
  return 'error';
}
