import { Brain, CircleDot, Dumbbell, Hand, Star, Target, type LucideIcon } from 'lucide-react';
import type { CoachingType } from '@/lib/types/coaching';

const ICONS: Record<Exclude<CoachingType, 'fielding'>, LucideIcon> = {
  batting: Target,
  bowling: CircleDot,
  wicketkeeping: Hand,
  fitness: Dumbbell,
  allround: Star,
  mental: Brain,
};

function FieldingMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="7.2" />
      <path d="M8.2 7.4c1.4 2.6 1.4 6.6 0 9.2M15.8 7.4c-1.4 2.6-1.4 6.6 0 9.2" />
    </svg>
  );
}

/** Calm monochrome mark for a coaching type. Colour follows the surrounding text. */
export function CoachingTypeIcon({ type, size = 18 }: { type: CoachingType; size?: number }) {
  if (type === 'fielding') return <FieldingMark size={size} />;
  const Icon = ICONS[type];
  return <Icon size={size} strokeWidth={1.8} color="currentColor" aria-hidden />;
}
