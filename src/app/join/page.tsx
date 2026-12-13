import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/server';
import MarketingNav from '@/components/marketing/MarketingNav';
import { JoinWithCode } from '@/components/club/JoinWithCode';

export const metadata: Metadata = { title: 'Join your club' };

// Enter a club join code, or ask the club to approve you.
export default async function JoinPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-up?next=%2Fjoin');
  return (
    <div style={{ minHeight: '100vh', background: '#0A1024', color: '#fff' }}>
      <MarketingNav />
      <main style={{ maxWidth: 520, margin: '0 auto', padding: '120px 24px' }}>
        <h1 style={{ fontFamily: 'var(--font-syne)', fontSize: 38, fontWeight: 800, margin: 0 }}>Join your club</h1>
        <p style={{ marginTop: 12, color: 'rgba(255,255,255,.85)', lineHeight: 1.55 }}>Enter the code your club gave you. It verifies you straight away and unlocks the 20% club saving on individual plans while your club plan is active.</p>
        <JoinWithCode />
      </main>
    </div>
  );
}
