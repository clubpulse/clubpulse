// Plain-language figures for the private research screen. Only numbers that were measured belong here.

export type CompareSide = { label: string; value: string };

export type CompareRow = {
  id: string;
  title: string;
  detail: string;
  left?: CompareSide;
  right: CompareSide;
};

export const BEFORE_AFTER: CompareRow[] = [
  {
    id: 'bad-clips',
    title: 'Bad clips no longer get a score',
    detail: 'Earlier, bad or unusable clips were still given a score. Now they are caught and left unscored.',
    left: { label: 'Earlier', value: '3 out of 5 were wrongly scored' },
    right: { label: 'Now', value: '0 out of 31, caught and rejected cleanly' },
  },
  {
    id: 'moment',
    title: 'Finding the exact moment',
    detail: 'The release or the bat-ball contact, within 0.1 seconds.',
    right: { label: 'Now', value: '34 out of 34 clips' },
  },
  {
    id: 'consistency',
    title: 'The same action, scored again',
    detail: 'How far the score moves when the same action is scored again.',
    left: { label: 'Earlier', value: 'Swings up to 30 points' },
    right: { label: 'Now', value: 'A tight 2 to 6 point range' },
  },
  {
    id: 'checks',
    title: 'Accuracy checks',
    detail: 'Checks we run to make sure the scoring is right, including batting.',
    left: { label: 'Earlier', value: '72 of 81 passing' },
    right: { label: 'Now', value: '81 of 81 passing, including 16 of 16 batting checks' },
  },
  {
    id: 'angles',
    title: 'How close the joint angles are',
    detail: 'Average error in degrees. Lower means closer to the real body. The phone number comes from published tests, not from our earlier scoring.',
    left: { label: 'Published phone tests', value: 'About 8.6 degrees' },
    right: { label: 'Our lab', value: '1.7 to 5.6 degrees average error' },
  },
  {
    id: 'screen',
    title: 'What you see',
    detail: 'Earlier there was only a flat video view. Now the video and the 3D body sit together.',
    left: { label: 'Earlier', value: 'Basic 2D view only' },
    right: { label: 'Now', value: 'Side-by-side 2D overlay and 3D body models across 22 international bowling and batting clips, front-on and side-on' },
  },
];
