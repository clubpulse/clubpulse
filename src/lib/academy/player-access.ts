// Who a coach or club admin may open. Shared by Academy and the player report.
// A person may see another player when they are a coach or club admin of a club
// that player actively belongs to, or they have a confirmed coaching booking.
// Several club memberships are all read: one row per club, so a single-row
// lookup refuses a coach who helps at more than one club.

import type { createAdminClient } from '@/lib/supabase/admin';
import { coachMayWorkWith } from '@/lib/academy/access';

type Admin = ReturnType<typeof createAdminClient>;
type DbError = { code?: string; message?: string } | null;

async function readRows<T>(query: PromiseLike<{ data: T[] | null; error: DbError }>): Promise<T[]> {
  try {
    const { data, error } = await query;
    if (error) return [];
    return data ?? [];
  } catch {
    return [];
  }
}

/** False for the same person. Callers that allow a player to see themselves decide that first. */
export async function playerAllowed(admin: Admin, coachId: string, playerId: string): Promise<boolean> {
  if (playerId === coachId) return false;
  const [coachClubs, playerClubs, bookings] = await Promise.all([
    readRows<{ club_id: string; role: string }>(admin.from('club_members').select('club_id, role').eq('user_id', coachId).eq('is_active', true)),
    readRows<{ club_id: string }>(admin.from('club_members').select('club_id').eq('user_id', playerId).eq('is_active', true)),
    readRows<{ id: string }>(admin.from('coaching_bookings').select('id').eq('coach_user_id', coachId).eq('player_user_id', playerId).in('status', ['confirmed', 'completed'])),
  ]);
  const coachClubIds = new Set(coachClubs.filter((c) => c.role === 'coach' || c.role === 'club_admin').map((c) => c.club_id));
  const shared = playerClubs.some((c) => coachClubIds.has(c.club_id));
  return coachMayWorkWith({ sharedClubCoach: shared, confirmedBooking: bookings.length > 0 });
}
