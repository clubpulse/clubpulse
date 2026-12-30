import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { grantVerifiedMembership } from '@/lib/club/join';
import { MessagePage } from '@/components/public/pages/system/TokenFrame';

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
    <MessagePage eyebrow="Club invite" title={heading} cta={{ href: '/dashboard', label: 'Go to the app' }}>
      <p>{detail}</p>
    </MessagePage>
  );
}
