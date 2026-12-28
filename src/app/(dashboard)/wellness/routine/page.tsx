import type { Metadata } from 'next';
import { restrictedFeatureScreen } from '@/components/safeguarding/RestrictedFeature';
import { requireUser } from '@/lib/auth/server';
import { getMyRoutine } from '@/lib/actions/wellness';
import { RoutineBuilder } from '@/components/wellness/v1/RoutineBuilder';
import { WellnessFrame } from '@/components/wellness/v1/WellnessFrame';
import { W } from '@/lib/wellness/v1';

export const metadata: Metadata = { title: 'My Routine | Wellness' };

export default async function RoutinePage() {
  const user = await requireUser();
  { const restricted = await restrictedFeatureScreen(user.id, 'Wellness'); if (restricted) return restricted; }
  const r = await getMyRoutine();
  return (
    <WellnessFrame current="routine">
      <p style={{ margin: 0, color: 'rgba(255,255,255,0.8)' }}>{W.routine.intro}</p>
      {r.success ? <RoutineBuilder initialIds={r.data.itemIds} initialTicks={r.data.ticks} /> : <p role="alert">{r.error}</p>}
    </WellnessFrame>
  );
}
