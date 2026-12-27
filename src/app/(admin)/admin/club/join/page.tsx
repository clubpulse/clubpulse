import { requireClubAdminPage } from '@/lib/auth/admin-page';
import { createAdminClient } from '@/lib/supabase/admin';
import { CodeCard, MemberRow } from '@/components/club/JoinManager';

export const dynamic = 'force-dynamic';

const card = { background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.08)', borderRadius: 18, padding: 18 } as const;
const h2 = { fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 20, margin: '0 0 10px' } as const;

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

  return (
    <div style={{ display: 'grid', gap: 16, fontFamily: "'Inter', sans-serif", color: '#fff' }}>
      <div>
        <h1 style={{ fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 26, margin: 0 }}>Join &amp; invites</h1>
        <p style={{ margin: '4px 0 0', color: 'rgba(255,255,255,.7)' }}>Share the code or link with members of {club?.name ?? 'your club'}. Anyone who uses it is verified and gets the 20% club saving on individual plans.</p>
      </div>
      <section style={card} aria-label="Join code and invite link"><CodeCard clubId={clubId} code={(club?.join_code as string | null) ?? null} link={link} /></section>
      <section style={card} aria-label="Waiting for approval">
        <h2 style={h2}>Waiting for approval ({pending.length})</h2>
        {pending.length === 0 ? <p style={{ margin: 0, color: 'rgba(255,255,255,.7)' }}>Nobody is waiting.</p> : <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{pending.map((r) => <MemberRow key={r.user_id as string} clubId={clubId} userId={r.user_id as string} name={nameOf(r.user_id as string)} status="pending" />)}</ul>}
      </section>
      <section style={card} aria-label="Verified members">
        <h2 style={h2}>Verified members ({verified.length})</h2>
        {verified.length === 0 ? <p style={{ margin: 0, color: 'rgba(255,255,255,.7)' }}>No verified members yet.</p> : <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{verified.map((r) => <MemberRow key={r.user_id as string} clubId={clubId} userId={r.user_id as string} name={nameOf(r.user_id as string)} status="verified" />)}</ul>}
      </section>
    </div>
  );
}
