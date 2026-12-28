import { requireClubAdminPage } from '@/lib/auth/admin-page';
import { createAdminClient } from '@/lib/supabase/admin';
import { JoinView } from '@/components/club/JoinView';

export const dynamic = 'force-dynamic';

// Club Admin: join code, invite link, and one-tap approval of members. A verified member gets the 20% club saving
// (it applies while the club's plan is live), so approving is a real decision: remove ends the saving at once.
export default async function ClubJoinPage() {
  const { clubId } = await requireClubAdminPage();
  const admin = createAdminClient();
  const [{ data: club }, { data: rows }] = await Promise.all([
    admin.from('clubs').select('name, join_code, invite_token').eq('id', clubId).maybeSingle(),
    admin.from('club_memberships').select('user_id, status').eq('club_id', clubId).in('status', ['pending', 'verified']).order('created_at', { ascending: false }).limit(300),
  ]);
  const ids = (rows ?? []).map((r) => r.user_id as string);
  const { data: people } = ids.length ? await admin.from('profiles').select('id, full_name, display_name').in('id', ids) : { data: [] as Array<{ id: string; full_name: string | null; display_name: string | null }> };
  const nameOf = (id: string) => { const p = (people ?? []).find((x) => x.id === id); return p?.display_name || p?.full_name || 'Member'; };
  const site = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://shiftup.club').replace(/\/$/, '');
  const link = club?.invite_token ? `${site}/join/${club.invite_token}` : null;
  const pending = (rows ?? []).filter((r) => r.status === 'pending');
  const verified = (rows ?? []).filter((r) => r.status === 'verified');

  const person = (r: { user_id: unknown }) => ({ userId: r.user_id as string, name: nameOf(r.user_id as string) });

  return (
    <JoinView
      clubId={clubId}
      clubName={(club?.name as string | null) ?? null}
      code={(club?.join_code as string | null) ?? null}
      link={link}
      pending={pending.map(person)}
      verified={verified.map(person)}
    />
  );
}
