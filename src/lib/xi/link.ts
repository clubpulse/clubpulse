// Links a SHIFTUP account to The XI: finds or creates the XI account, stores xi_user_id on the profile, and pays the
// one-off xi_account_linked award. Used by the launch route and by sign-up. Never throws.
import { createAdminClient } from '@/lib/supabase/admin';
import { xiCreateUser } from '@/lib/xi/client';
import { awardXi } from '@/lib/xi/scores';

export type XiLink = { xiUserId: string; email: string; justLinked: boolean } | null;

export async function ensureXiLink(userId: string, fallbackEmail?: string | null): Promise<XiLink> {
  try {
    const admin = createAdminClient();
    const { data: profile, error } = await admin
      .from('profiles')
      .select('xi_user_id, full_name, display_name, email')
      .eq('id', userId)
      .maybeSingle();
    if (error || !profile) return null;
    const p = profile as { xi_user_id: string | null; full_name: string | null; display_name: string | null; email: string | null };
    const email = (p.email || fallbackEmail || '').trim();
    if (!email) return null;

    if (p.xi_user_id) return { xiUserId: p.xi_user_id, email, justLinked: false };

    const made = await xiCreateUser({ shiftup_user_id: userId, name: (p.full_name || p.display_name || email.split('@')[0]).trim(), email });
    if (!made) return null;

    const { error: saveErr } = await admin.from('profiles').update({ xi_user_id: made.xi_user_id }).eq('id', userId);
    if (saveErr) {
      console.error('[xi/link] could not save xi_user_id', saveErr.message);
      return null;
    }
    // Once, the first time the account is linked (the database refuses a repeat)
    await awardXi(userId, 'xi_account_linked', 'xi_link');
    return { xiUserId: made.xi_user_id, email, justLinked: true };
  } catch (e) {
    console.error('[xi/link] failed', e instanceof Error ? e.message : e);
    return null;
  }
}
