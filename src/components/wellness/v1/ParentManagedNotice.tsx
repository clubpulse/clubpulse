import { WellnessFrame } from './WellnessFrame';
import type { SectionKey } from '@/lib/wellness/v1';

export function ParentManagedNotice({ current }: { current: SectionKey }) {
  return (
    <WellnessFrame current={current}>
      <p role="status" style={{ margin: 0, lineHeight: 1.5 }}>Your parent manages My Routine, recovery and fitness for you. Mental Skills and Support stay here.</p>
    </WellnessFrame>
  );
}
