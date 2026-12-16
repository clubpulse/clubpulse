'use client';

// The ground in 3D from a broadcast camera: real turf, the pitch, lit fielders, and shots as tubes with a ball and its shadow. Used for the shot replay, the batter's view of the field, the wagon wheel and the profiles.
// Everything is drawn from data: the field, the real simulated flights and where each ended.

import { BOUNDARY_RADIUS } from '@/lib/net-lab/contest/constants';
import type { Field, Outcome } from '@/lib/net-lab/contest/types';
import { Scene3D } from './Scene3D';

export type Shot3D = { points: Array<{ x: number; y: number; z: number }>; runs: number; outcome: Outcome; label?: string };
const wicket = (o: Outcome) => o === 'bowled' || o === 'caught' || o === 'lbw';
export const shotColour = (s: { runs: number; outcome: Outcome }) => (wicket(s.outcome) ? '#D0112B' : s.runs >= 4 ? '#F8509A' : s.runs > 0 ? '#C6FF1A' : '#F0E2BE');


export function Ground3D({ field, shots = [], boundary = BOUNDARY_RADIUS, labels = false, highlightId, label, single = false, seek, hand }: {
  hand?: 'RHB' | 'LHB'; field?: Field | null; shots?: Shot3D[]; boundary?: number; labels?: boolean; highlightId?: string; /** Kept for old callers: the scene sets its own shape. */ height?: number; label: string; single?: boolean; seek?: number;
}) {
  return <Scene3D mode="ground" label={label} field={field} shots={shots} boundary={boundary} labels={labels} highlightId={highlightId} single={single} seek={seek} hand={hand} />;
}
