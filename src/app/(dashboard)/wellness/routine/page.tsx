import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { getMyRoutine } from '@/lib/actions/wellness';
import { wellnessAccessFor } from '@/lib/wellness/eligibility-server';
import { WellnessNotice } from '@/components/wellness/v1/WellnessNotice';
import { RoutineBuilder } from '@/components/wellness/v1/RoutineBuilder';
import { WellnessFrame } from '@/components/wellness/v1/WellnessFrame';
import { W } from '@/lib/wellness/v1';

export const metadata: Metadata = { title: 'My Routine | Wellness' };

export default async function RoutinePage() {
  const user = await requireUser();
  const access = await wellnessAccessFor(user.id, 'routine');
  if (!access.allowed) {
    if (access.reason === 'managed_by_parent') {
      const { ParentManagedNotice } = await import('@/components/wellness/v1/ParentManagedNotice');
      return <ParentManagedNotice current="routine" />;
    }
    return <WellnessFrame current="routine"><WellnessNotice decision={access} /></WellnessFrame>;
  }
  const r = await getMyRoutine();
  return (
    <WellnessFrame current="routine">
      <p style={{ margin: 0, color: '#3d4440' }}>{W.routine.intro}</p>
      {r.success ? <RoutineBuilder initialIds={r.data.itemIds} initialTicks={r.data.ticks} /> : <p role="alert">{r.error}</p>}
    </WellnessFrame>
  );
}
