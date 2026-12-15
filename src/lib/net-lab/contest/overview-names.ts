import 'server-only';
// Names for the opponents a player has played, looked up by id (ids that came out of the player's own sessions).
import { createAdminClient } from '@/lib/supabase/admin';
import { shortName } from './overview';

export async function opponentNames(ids: string[]): Promise<Record<string, string>> {
  if (!ids.length) return {};
  const { data } = await createAdminClient().from('profiles').select('id, full_name').in('id', ids.slice(0, 100));
  return Object.fromEntries((data ?? []).map((p: { id: string; full_name: string | null }) => [p.id, shortName(p.full_name)]));
}
