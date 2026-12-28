import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/server';
import { ClosureShell } from '@/components/features/ClosureShell';
import { JoinWithCode } from '@/components/club/JoinWithCode';

export const metadata: Metadata = { title: 'Join your club' };

// Enter a club join code, or ask the club to approve you.
export default async function JoinPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-up?next=%2Fjoin');
  return (
    <ClosureShell>
      <section className="fx-s fx-dark cl-top">
        <div className="cl-in" style={{ maxWidth: 560 }}>
          <p className="fx-eyebrow"><i />Club code</p>
          <h1 className="fx-h2">Join your club</h1>
          <p className="fx-lede" style={{ marginTop: 16 }}>Enter the code your club gave you. It verifies you straight away and unlocks the 20% club saving on individual plans while your club plan is active.</p>
          <div className="cl-panel"><JoinWithCode /></div>
        </div>
      </section>
    </ClosureShell>
  );
}
