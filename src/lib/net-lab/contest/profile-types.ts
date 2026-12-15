// What the Home and Profile screens show. The screens take this as a prop and never hold numbers of their own:
// with null they show their empty state. Reading it from the database is a separate, approved step.
import type { Outcome } from './types';

export type StatRow = { label: string; value: string };
export type PitchedBall = { x: number; y: number; outcome: Outcome };
export type ShotRow = { points: Array<{ x: number; y: number; z: number }>; runs: number; outcome: Outcome };
export type BestRow = { title: string; detail: string };

export type NetLabProfileData = {
  bowler: { stats: StatRow[]; pitched: PitchedBall[]; best: BestRow[] };
  batter: { stats: StatRow[]; shots: ShotRow[]; best: BestRow[] };
  headToHead: Array<{ opponent: string; record: string }>;
  recent: Array<{ id: string; opponent: string; won: boolean; detail: string }>;
};
