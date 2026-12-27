import { Brain, CircleDot, Dumbbell, Hand, PersonStanding, Star, Target, type LucideIcon } from 'lucide-react';
import type { CoachingType } from '@/lib/types/coaching';

const ICONS: Record<CoachingType, LucideIcon> = {
  batting: Target,
  bowling: CircleDot,
  fielding: PersonStanding,
  wicketkeeping: Hand,
  fitness: Dumbbell,
  allround: Star,
  mental: Brain,
};

/** Calm monochrome mark for a coaching type. Colour follows the surrounding text. */
export function CoachingTypeIcon({ type, size = 18 }: { type: CoachingType; size?: number }) {
  const Icon = ICONS[type];
  return <Icon size={size} strokeWidth={1.8} color="#94A3B8" aria-hidden />;
}
