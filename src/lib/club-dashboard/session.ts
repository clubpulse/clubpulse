// Server-only. The signed-in person's active club roles, read the way the menu reads them (service role, own user id only).
import { createAdminClient } from '@/lib/supabase/admin';

export async function getMemberRoles(userId: string): Promise<string[]> {
  const { data } = await createAdminClient().from('club_members').select('role, is_active').eq('user_id', userId);
  return (data ?? []).filter((m) => m.is_active !== false).map((m) => m.role as string);
}
