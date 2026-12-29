import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { getAgeInfo } from '@/lib/academy-v1/age';
import { W } from '@/lib/wellness/v1';
import { wellnessAccessFor } from '@/lib/wellness/eligibility-server';
import { WellnessNotice } from '@/components/wellness/v1/WellnessNotice';
import { WellnessFrame } from '@/components/wellness/v1/WellnessFrame';
import { SupportSignposts } from '@/components/support/SupportSignposts';

export const metadata: Metadata = { title: 'Support | Wellness' };

// Essential support signposting. The policy table marks `support` as essential, so it is never refused for consent,
// age or a withdrawn parent. The same list is public at /support and shown on the locked-account screen.
export default async function SupportPage() {
  const user = await requireUser();
  const access = await wellnessAccessFor(user.id, 'support');
  if (!access.allowed) return <WellnessFrame current="support"><WellnessNotice decision={access} /></WellnessFrame>;
  let age: number | null = null;
  try { age = (await getAgeInfo(user.id)).age; } catch { age = null; }
  return (
    <WellnessFrame current="support">
      <p style={{ margin: 0, color: 'rgba(255,255,255,0.8)' }}>{W.support.intro}</p>
      <SupportSignposts age={age} />
    </WellnessFrame>
  );
}
