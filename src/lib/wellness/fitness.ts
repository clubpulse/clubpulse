// Fitness basics for the Wellness pillar. Simple strength, mobility and speed, by age group.
// This is general preparation for cricket, not a medical programme and not a personal training plan.
//
// A qualified coach reviews this before it is used with a group or treated as ready for public launch.

export const FITNESS_NEEDS_QUALIFIED_COACH_REVIEW = true;

export const AGE_BANDS = ['under11', '11-13', '14-17', '18plus'] as const;
export type AgeBand = (typeof AGE_BANDS)[number];

export const AGE_BAND_LABEL: Record<AgeBand, string> = {
  under11: 'Under 11',
  '11-13': '11 to 13',
  '14-17': '14 to 17',
  '18plus': 'Senior players',
};

export type FitnessBlock = {
  key: 'strength' | 'mobility' | 'speed';
  title: string;
  /** One short session. No equipment beyond a soft ball or a line on the ground. */
  steps: string[];
};

export type FitnessBand = {
  key: AgeBand;
  label: string;
  /** One line under the age, so the page stays short. */
  note: string;
  blocks: [FitnessBlock, FitnessBlock, FitnessBlock];
};

const strength = (steps: string[]): FitnessBlock => ({ key: 'strength', title: 'Strength', steps });
const mobility = (steps: string[]): FitnessBlock => ({ key: 'mobility', title: 'Mobility', steps });
const speed = (steps: string[]): FitnessBlock => ({ key: 'speed', title: 'Speed', steps });

export const FITNESS: FitnessBand[] = [
  {
    key: 'under11',
    label: AGE_BAND_LABEL.under11,
    note: 'Play-based. An adult stays with them. Stop if anything hurts.',
    blocks: [
      strength([
        'Animal walks for 20 metres: bear crawl, then crab walk. Two goes of each.',
        'Squat to a bench or a low step, 6 times. Stand up tall in between.',
        'A straight plank on hands and knees, 10 seconds, twice. Hips level.',
      ]),
      mobility([
        'Arm circles, 8 each way, small then a little bigger.',
        'Hip openers: knee to chest, then out to the side, 5 each leg.',
        'Ankle rocks: hands on a wall, heel down, 8 each side.',
      ]),
      speed([
        '5 short runs of about 10 metres. Walk back. Smooth, not a sprint from cold.',
        'Throw and catch a soft ball on the move, 10 throws.',
        'Finish with an easy jog of one minute.',
      ]),
    ],
  },
  {
    key: '11-13',
    label: AGE_BAND_LABEL['11-13'],
    note: 'Body weight only. A coach or adult is with the group. Stop if anything hurts.',
    blocks: [
      strength([
        'Squats, 2 sets of 8. Knees travel over the toes, chest up.',
        'Press-ups on a bench or from the knees, 2 sets of 6.',
        'A side plank on the knee, 15 seconds each side.',
        'Single-leg balance, 15 seconds each foot. Eyes forward.',
      ]),
      mobility([
        'World\'s greatest stretch: lunge, elbow toward the instep, reach up. 4 each side.',
        'Thoracic openers: on all fours, hand behind the head, rotate 6 each side.',
        'Hip flexor stretch in a half kneel, 20 seconds each side. Glute on, no lean from the lower back.',
      ]),
      speed([
        '4 runs of 15 metres, walking back. Build over the first 5 metres, do not start flat out.',
        '5 sideways shuffles of 8 metres, low and quiet feet.',
        'A soft-ball pick-up and throw at a stump, 8 goes.',
      ]),
    ],
  },
  {
    key: '14-17',
    label: AGE_BAND_LABEL['14-17'],
    note: 'Still body weight. Add a little load only with a coach who has seen your movement. Stop if anything hurts.',
    blocks: [
      strength([
        'Squats, 3 sets of 8. Pause for a second at the bottom.',
        'Press-ups, 3 sets of 6 to 8. Full range if the hips stay level, otherwise from the knees.',
        'A reverse lunge, 6 each leg. Front knee quiet.',
        'A forearm plank, 20 to 30 seconds, twice. Breathe.',
        'Single-leg calf raise, 8 each side, holding a wall for balance.',
      ]),
      mobility([
        'Hip 90/90 sits, 30 seconds each side, then a gentle rotation.',
        'Half-kneeling hip flexor stretch, 30 seconds each side.',
        'Open the chest: hands clasped behind the back, 20 seconds, shoulders down.',
        'Ankle dorsiflexion against a wall, knee to the wall, 8 each side.',
      ]),
      speed([
        '4 runs of 20 metres. The first two at three-quarter effort.',
        '6 bounds of about 15 metres, tall and quiet on landing.',
        'A rolling pick-up and throw, 8 goes, at a single stump.',
      ]),
    ],
  },
  {
    key: '18plus',
    label: AGE_BAND_LABEL['18plus'],
    note: 'A simple base for cricket. This is not rehab. Pain, dizziness or a current injury means stop and speak to a physio or GP.',
    blocks: [
      strength([
        'Squat or goblet squat, 3 sets of 8. If you add a weight, keep it light enough that the last two reps are still tidy.',
        'Press-ups or a bench press pattern, 3 sets of 6 to 10.',
        'Split squat, 8 each leg. Front heel stays down.',
        'A side plank, 20 to 40 seconds each side.',
        'Single-leg Romanian deadlift with no weight, or a light one, 6 each side. Hips square.',
      ]),
      mobility([
        'Half-kneeling hip flexor, 40 seconds each side, glute switched on.',
        'Thoracic rotation, 8 each side.',
        'Hamstring reach with a flat back, 8 each side. Do not bounce.',
        'Ankle rocks, 10 each side, knee over the toes.',
      ]),
      speed([
        '4 builds of 30 metres. Stride out, do not strain.',
        '6 short accelerations of 15 metres from a standing start.',
        'A pick-up, crow hop and throw, 8 goes, at the top of the stumps.',
      ]),
    ],
  },
];

/** The band for a known age. Null when there is no date of birth, so the person picks. */
export function bandForAge(age: number | null): AgeBand | null {
  if (age === null || !Number.isFinite(age) || age < 0) return null;
  if (age < 11) return 'under11';
  if (age <= 13) return '11-13';
  if (age <= 17) return '14-17';
  return '18plus';
}

export function bandByKey(key: string): FitnessBand | undefined {
  return FITNESS.find((b) => b.key === key);
}

/**
 * Juniors see only their own age group, never an older group's loaded work. Adults are not filtered.
 * A junior marked by a club who is already 18 or over gets the oldest junior group, not the senior one.
 * Pure. An unknown age for a junior returns null so the caller can refuse rather than guess.
 */
export function bandsFor(subject: { junior: boolean; age: number | null }): FitnessBand[] | null {
  if (!subject.junior) return FITNESS;
  const own = bandForAge(subject.age);
  if (own === null) return null;
  const key: AgeBand = own === '18plus' ? '14-17' : own;
  return FITNESS.filter((b) => b.key === key);
}
