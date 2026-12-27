// Who may earn Scores. Shared by the V1 rules and The XI. Pure helpers plus one server lookup.
// A Club Admin account (club admin and nothing else) runs the club and does not earn Scores.
import type { createAdminClient } from '@/lib/supabase/admin';

type Admin = ReturnType<typeof createAdminClient>;

/** True when every role this person holds is club_admin. */
export function onlyClubAdmin(roles: string[]): boolean {
  const set = new Set(roles.filter(Boolean));
  return set.size > 0 && [...set].every((r) => r === 'club_admin');
}

/** The roles a person holds: their user_roles plus the role on each active club membership. */
export async function rolesOf(admin: Admin, userId: string): Promise<string[]> {
  const [{ data: ur }, { data: cm }] = await Promise.all([
    admin.from('user_roles').select('role').eq('user_id', userId),
    admin.from('club_members').select('role').eq('user_id', userId).eq('is_active', true),
  ]);
  return [
    ...((ur ?? []) as Array<{ role: string }>).map((r) => r.role),
    ...((cm ?? []) as Array<{ role: string }>).map((r) => r.role),
  ];
}

export async function isClubAdminOnly(admin: Admin, userId: string): Promise<boolean> {
  return onlyClubAdmin(await rolesOf(admin, userId));
}
