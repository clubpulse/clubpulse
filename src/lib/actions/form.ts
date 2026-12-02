'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isClubAdmin, isPlatformAdmin } from '@/lib/auth/admin';
import { isActiveMember } from '@/lib/scores/context';
import { clubNameCards } from '@/lib/profile/lookup';
import type { ActionResult } from '@/lib/types/action';
import type { FormRating, ClubFormGuideEntry } from '@/lib/types/form';

export async function getMyFormRating(
  userId: string,
  clubId: string,
): Promise<ActionResult<FormRating | null>> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('form_ratings')
      .select('*')
      .eq('user_id', userId)
      .eq('club_id', clubId)
      .maybeSingle();

    if (error) return { success: false, error: error.message };
    return { success: true, data };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

export async function getClubFormGuide(
  clubId: string,
): Promise<ActionResult<ClubFormGuideEntry[]>> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('form_ratings')
      .select('*')
      .eq('club_id', clubId)
      .order('rating', { ascending: false });

    if (error) return { success: false, error: error.message };

    const cards = await clubNameCards(clubId, (data ?? []).map((r: Record<string, unknown>) => r.user_id));
    const entries: ClubFormGuideEntry[] = (data ?? []).map((row: Record<string, unknown>) => {
      const profile = cards.get(row.user_id as string);
      return {
        user_id:        row.user_id as string,
        club_id:        row.club_id as string,
        rating:         row.rating as number,
        trend:          row.trend as ClubFormGuideEntry['trend'],
        last_5_scores:  (row.last_5_scores as number[]) ?? [],
        last_5_wickets: (row.last_5_wickets as number[]) ?? [],
        matches_played: row.matches_played as number,
        updated_at:     row.updated_at as string,
        full_name:      profile?.full_name ?? 'Unknown',
        display_name:   profile?.display_name ?? 'Unknown',
      };
    });

    return { success: true, data: entries };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

export async function triggerFormRecalc(
  userId: string,
  clubId: string,
): Promise<ActionResult<void>> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: 'Not authenticated' };
    // The database function does not check the caller. A player may run this for themselves only at a
    // club they actively belong to. A platform admin, or a club admin of that club, may run it for any player.
    const ownActiveClub = user.id === userId && (await isActiveMember(user.id, clubId));
    if (!ownActiveClub && !isPlatformAdmin(user.id) && !(await isClubAdmin(user.id, clubId))) {
      return { success: false, error: 'Not allowed' };
    }
    // The signed-in client is only used for the auth check above. The function is service-role only.
    const { error } = await createAdminClient().rpc('recalculate_form', {
      p_user_id: userId,
      p_club_id: clubId,
    });
    if (error) return { success: false, error: error.message };
    return { success: true, data: undefined };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}
