// V1: +5 for each player on a completed scorecard, once for each match. Server-only. Never throws.
import { createAdminClient } from '@/lib/supabase/admin';
import { awardV1, ref } from '@/lib/scores/v1';

export async function awardMatchLogged(scorecardId: string): Promise<{ paid: number }> {
  try {
    const admin = createAdminClient();
    const { data: card } = await admin.from('match_scorecards').select('id, status, club_id').eq('id', scorecardId).maybeSingle();
    if (!card || (card as { status: string }).status !== 'completed') return { paid: 0 };
    const { data: rows } = await admin.from('match_player_scores').select('user_id').eq('scorecard_id', scorecardId);
    const players = [...new Set(((rows ?? []) as Array<{ user_id: string | null }>).map((r) => r.user_id).filter((id): id is string => !!id))];
    let paid = 0;
    for (const userId of players) {
      const r = await awardV1(userId, 'v1_match_logged', ref.match(scorecardId), (card as { club_id: string | null }).club_id ?? undefined);
      if (r.ok) paid += 1;
    }
    return { paid };
  } catch (e) {
    console.error('[scores/match-logged] failed', e instanceof Error ? e.message : e);
    return { paid: 0 };
  }
}
