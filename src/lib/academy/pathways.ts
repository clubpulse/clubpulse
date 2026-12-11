// Skill pathways. Each one has three steps: Beginner, Club, Advanced.
// A step points at a real Academy lesson and uses that lesson's drill.
// Wicketkeeping lessons were added because the skills track had none.

import { getLesson } from '@/lib/academy/content';

export const TIERS = ['beginner', 'club', 'advanced'] as const;
export type Tier = (typeof TIERS)[number];
export const TIER_LABEL: Record<Tier, string> = { beginner: 'Beginner', club: 'Club', advanced: 'Advanced' };

export const PATHWAY_KEYS = ['batting', 'bowling', 'fielding', 'wicketkeeping'] as const;
export type PathwayKey = (typeof PATHWAY_KEYS)[number];

export type PathwayStep = {
  tier: Tier;
  title: string;
  lessonId: string;
  /** One line on what this step is for. The drill itself is the lesson's Try it. */
  summary: string;
};

export type Pathway = {
  key: PathwayKey;
  title: string;
  blurb: string;
  steps: [PathwayStep, PathwayStep, PathwayStep];
};

export const PATHWAYS: Pathway[] = [
  {
    key: 'batting',
    title: 'Batting',
    blurb: 'Set up, drive, then build an innings.',
    steps: [
      { tier: 'beginner', title: 'Set-up and head position', lessonId: 'skills-grip-stance', summary: 'A still head and a simple stance before any shot.' },
      { tier: 'club', title: 'The front-foot drive', lessonId: 'skills-front-foot-drive', summary: 'Play a full ball along the ground, under your eyes.' },
      { tier: 'advanced', title: 'Build and chase', lessonId: 'game-building-an-innings', summary: 'Decisions over a whole innings, not one big shot.' },
    ],
  },
  {
    key: 'bowling',
    title: 'Bowling',
    blurb: 'A repeatable action, then line and length, then changes.',
    steps: [
      { tier: 'beginner', title: 'A repeatable action', lessonId: 'skills-bowling-action', summary: 'The same smooth action, aimed at the top of off stump.' },
      { tier: 'club', title: 'Line and length', lessonId: 'skills-line-length', summary: 'Hit a mark often enough that the batter has to play.' },
      { tier: 'advanced', title: 'Bowling changes', lessonId: 'game-bowling-changes', summary: 'When to change bowler, end or pace.' },
    ],
  },
  {
    key: 'fielding',
    title: 'Fielding',
    blurb: 'Catch, stop and throw, then set a field.',
    steps: [
      { tier: 'beginner', title: 'Catching', lessonId: 'skills-catching', summary: 'Watch the ball in and use soft hands.' },
      { tier: 'club', title: 'Ground fielding and throwing', lessonId: 'skills-ground-fielding', summary: 'Attack the ball, barrier when you must, throw at the stumps.' },
      { tier: 'advanced', title: 'Setting a field', lessonId: 'game-field-settings', summary: 'Put fielders where the plan needs them.' },
    ],
  },
  {
    key: 'wicketkeeping',
    title: 'Wicketkeeping',
    blurb: 'Take the ball, stand up, then catches and stumpings.',
    steps: [
      { tier: 'beginner', title: 'Taking the ball', lessonId: 'skills-keeping-take', summary: 'Low stance, gloves together, soft hands.' },
      { tier: 'club', title: 'Standing up', lessonId: 'skills-keeping-up', summary: 'Close to the stumps for spin, ball before bails.' },
      { tier: 'advanced', title: 'Standing back', lessonId: 'skills-keeping-stumping', summary: 'Edges, byes and a stumping only once the ball is in the gloves.' },
    ],
  },
];

export const isPathwayKey = (v: string): v is PathwayKey => (PATHWAY_KEYS as readonly string[]).includes(v);
export const isTier = (v: string): v is Tier => (TIERS as readonly string[]).includes(v);

export function pathwayByKey(key: string): Pathway | undefined {
  return PATHWAYS.find((p) => p.key === key);
}

export type StepMark = { tier: Tier; status: 'learning' | 'secure' };

/** A step the player can open: the lesson title and the one drill (the lesson's Try it). */
export function stepDetail(step: PathwayStep) {
  const lesson = getLesson(step.lessonId);
  return {
    ...step,
    tierLabel: TIER_LABEL[step.tier],
    lessonTitle: lesson?.title ?? step.title,
    drill: lesson?.tryIt ?? '',
  };
}

/** True when every step in the pathway is marked secure. That is the pathway certificate. */
export function pathwaySecure(marks: readonly StepMark[]): boolean {
  return TIERS.every((tier) => marks.some((m) => m.tier === tier && m.status === 'secure'));
}

export const pathwayBadge = (key: PathwayKey) => `academy-path-${key}`;

/** Where the player is: the first step that is not secure, or the last step if all are. */
export function currentStep(marks: readonly StepMark[]): Tier {
  return TIERS.find((tier) => !marks.some((m) => m.tier === tier && m.status === 'secure')) ?? 'advanced';
}
