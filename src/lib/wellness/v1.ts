// Typed view of the Wellness content (content v1). The words live in src/content/v1/wellness.json, generated from
// content/academy-wellness-v1.md. Nothing in a component is hard-coded copy.
import wellness from '@/content/v1/wellness.json';
import type { TipKey } from '@/lib/academy-v1/rules';

export const W = wellness;
export type WellnessContent = typeof wellness;

export type SectionKey = 'overview' | 'skills' | 'routine' | 'recovery' | 'fitness' | 'support';
/** The six sections, in order. The Wellness list, the web tabs and the phone rows are all this array. */
export const SECTIONS: Array<{ key: SectionKey; title: string; href: string; icon: string; note: string }> = [
  { key: 'overview', title: 'Overview', href: '/wellness', icon: 'heart', note: W.home[0].note },
  { key: 'skills', title: 'Mental Skills', href: '/wellness/skills', icon: 'brain', note: W.home[1].note },
  { key: 'routine', title: 'My Routine', href: '/wellness/routine', icon: 'repeat', note: W.home[2].note },
  { key: 'recovery', title: 'Recovery and workload', href: '/wellness/recovery', icon: 'moon', note: W.home[3].note },
  { key: 'fitness', title: 'Fitness', href: '/wellness/fitness', icon: 'dumbbell', note: W.home[4].note },
  { key: 'support', title: 'Support', href: '/wellness/support', icon: 'support', note: W.home[5].note },
];

export const tipText = (k: TipKey): string => (W.overview.tips as Record<string, string>)[k];
export const routineBlockId = (title: string): string => `routine.${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
export const ROUTINE_BLOCKS = W.routine.blocks.map((b) => ({ id: routineBlockId(b.title), ...b }));
