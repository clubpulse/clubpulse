import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { grantVerifiedMembership } from '@/lib/club/join';
import MarketingNav from '@/components/marketing/MarketingNav';

export const metadata = { title: 'Join your club' };

// A club invite link. Opening it while signed in verifies the member (and so the 20% club saving).
export default async function JoinClub({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/sign-up?next=${encodeURIComponent(`/join/${token}`)}`);
  const admin = createAdminClient();
  const { data: club } = await admin.from('clubs').select('id, name').eq('invite_token', token).maybeSingle();
  const result = club ? await grantVerifiedMembership(admin, club.id, user.id, 'invite_link') : 'error';
  const heading = result === 'verified' ? `You are in, ${club?.name}.` : result === 'removed' ? 'You are not in this club.' : 'That link is not valid.';
  const detail = result === 'verified'
    ? 'Your 20% club saving applies to individual plans while your club plan is active.'
    : result === 'removed'
      ? 'This club has removed you, so this link cannot put you back. Ask a club admin if you should rejoin.'
      : 'Ask your club for a new invite link.';
  return (
    <div style={{ minHeight: '100vh', background: '#0A1024', color: '#fff' }}>
      <MarketingNav />
      <main style={{ maxWidth: 560, margin: '0 auto', padding: '120px 24px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 40, fontWeight: 800, margin: 0 }}>{heading}</h1>
        <p style={{ marginTop: 16, color: 'rgba(255,255,255,.85)', lineHeight: 1.55 }}>{detail}</p>
        <a href="/dashboard" style={{ display: 'inline-block', marginTop: 24, padding: '14px 24px', borderRadius: 12, background: '#C6FF1A', color: '#0A1024', fontWeight: 700, textDecoration: 'none' }}>Go to the app</a>
      </main>
    </div>
  );
}
