import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/server';
import { PublicShell, Band, Wrap, Display, Eyebrow, Lede } from '@/components/public';
import '@/components/public/pages/system/system.css';
import { JoinWithCode } from '@/components/club/JoinWithCode';

export const metadata: Metadata = { title: 'Join your club' };

// Enter a club join code, or ask the club to approve you.
export default async function JoinPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-up?next=%2Fjoin');
  return (
    <PublicShell>
      <Band tone="carbon" pad="l">
        <Wrap>
          <div className="pg-token">
            <div>
              <Eyebrow>Club code</Eyebrow>
              <Display as="h1" size="l">Join your club</Display>
              <Lede style={{ marginTop: 20 }}>Enter the code your club gave you. It verifies you straight away and unlocks the 20% club saving on individual plans while your club plan is active.</Lede>
            </div>
            <div style={{ maxWidth: 560 }}><JoinWithCode /></div>
          </div>
        </Wrap>
      </Band>
    </PublicShell>
  );
}
