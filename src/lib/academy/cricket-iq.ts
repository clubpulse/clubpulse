// Cricket IQ: twelve short, original knowledge bites in four pillars. Each is a 30 to 45 second read: one rule, a few
// on-field habits, a five-minute drill and a ten-second match check. All wording is SHIFTUP's own. A bite may link to a
// public clip on another site (credited, opens in a new tab); nothing from a broadcaster is hosted here.
//
// Pure data and pure helpers, so the browser bundle can use it. Safe for every age.

export const IQ_PILLARS = ['fielding', 'batting', 'bowling', 'game-awareness'] as const;
export type IqPillar = (typeof IQ_PILLARS)[number];

export const PILLAR_LABEL: Record<IqPillar, string> = {
  fielding: 'Fielding',
  batting: 'Batting',
  bowling: 'Bowling',
  'game-awareness': 'Game Awareness',
};
export const PILLAR_TITLE: Record<IqPillar, string> = {
  fielding: 'Fielding Mindset',
  batting: 'Batting IQ',
  bowling: 'Bowling Plans',
  'game-awareness': 'Game Awareness',
};

export type IqBite = {
  id: string;
  pillar: IqPillar;
  title: string;
  /** Seconds to read the whole bite, 30 to 45. */
  readSeconds: number;
  /** The one sharp takeaway. */
  rule: string;
  /** Two or three concrete on-field habits. */
  cues: string[];
  drill: { title: string; minutes: number; steps: string[] };
  check: { scenario: string; options: [string, string, string]; correctIndex: 0 | 1 | 2; explanation: string };
  /** An optional public clip on another site. Left out when there is none. */
  externalExample?: { label: string; credit: string; url: string };
  /** Reserved for a future SHIFTUP coach clip. */
  videoUrl?: string | null;
};

export const IQ_BITES: IqBite[] = [
  // ── Fielding Mindset ───────────────────────────────────────────────────────
  {
    id: 'own-your-patch',
    pillar: 'fielding',
    title: 'Own Your Patch (1-0 Contest)',
    readSeconds: 35,
    rule: 'Treat every ball that comes near you as a small contest, and win it: one ball, one patch, one point to you.',
    cues: [
      'Learn your patch: the ground you can reach before anyone else, and call "mine" early when the ball is in it.',
      'Walk in as the bowler runs up so you start moving before the ball is hit.',
      'Finish every stop with eyes on the target, ready to throw, not looking at the ball in your hand.',
    ],
    drill: {
      title: 'Patch contest',
      minutes: 5,
      steps: [
        'Mark a patch about five big strides wide with two cones.',
        'A partner rolls or throws ten balls into and around the patch, mixing pace and angle.',
        'Score yourself 1-0: a clean stop and return inside the patch is a point to you, a miss is a point to the ball.',
        'Swap over, then try to beat your own score.',
      ],
    },
    check: {
      scenario: 'The ball is hit slowly between you and the fielder next to you. You both go for it. What helps most?',
      options: ['Call "mine" early and loudly, and go', 'Stop and let the other fielder take it', 'Wait to see who gets there first'],
      correctIndex: 0,
      explanation: 'An early, loud call stops two fielders colliding and gives the nearer one the whole ball.',
    },
  },
  {
    id: 'active-power-position',
    pillar: 'fielding',
    title: 'Active Power Position Every Ball',
    readSeconds: 35,
    rule: 'Be on your toes, balanced and ready as the bowler delivers, so your first step is already moving.',
    cues: [
      'Feet about shoulder width, weight slightly forward on the balls of your feet, hands loose in front.',
      'Take a small step in as the ball is bowled, then be still and balanced when the batter plays.',
      'Keep your eyes on the batter\'s bat, not on the bowler.',
    ],
    drill: {
      title: 'Ready, step, react',
      minutes: 5,
      steps: [
        'Stand ten metres from a partner holding a ball at chest height.',
        'Take your small in-step as they pretend to bowl, then freeze balanced.',
        'They point left or right with the ball and you move that way two steps and back.',
        'Do twelve reps, then swap.',
      ],
    },
    check: {
      scenario: 'A fielder is standing flat-footed with weight back when the bowler lets go. What is the problem?',
      options: ['Nothing, it saves energy', 'Their first step will be slow, so they will reach fewer balls', 'They are too close to the bat'],
      correctIndex: 1,
      explanation: 'A fielder who is not moving as the ball is bowled loses a step before the ball is even hit.',
    },
  },
  {
    id: 'moving-early-run-out',
    pillar: 'fielding',
    title: 'Moving Early for Run-Out Angles',
    readSeconds: 40,
    rule: 'Move towards the ball and the stumps at the same time, so you can throw from a side that gives you the best line.',
    cues: [
      'Pick up the ball on the move, side-on to the stumps you are throwing at if you can.',
      'Know where the stumps are before the ball reaches you: look once, then trust it.',
      'Throw at the stumps, not at the keeper, unless a hit is unlikely and a backed-up throw is safer.',
    ],
    drill: {
      title: 'Pick up and hit',
      minutes: 5,
      steps: [
        'Set one stump or a cone target ten to fifteen metres away.',
        'A partner rolls the ball to your left or right and you run in, pick up and throw at the target.',
        'Count hits out of ten and keep your score.',
        'Do ten more from the other side.',
      ],
    },
    check: {
      scenario: 'A quick single is on and the ball is rolling to your left. Which approach gives the better throw?',
      options: ['Stop completely, pick up, then turn and throw', 'Dive in front of it every time', 'Run through the ball and throw from a balanced stop'],
      correctIndex: 2,
      explanation: 'Moving through the ball keeps your momentum towards the stumps and saves the time a full stop costs.',
    },
  },

  // ── Batting IQ ─────────────────────────────────────────────────────────────
  {
    id: 'breaking-dot-ball-pressure',
    pillar: 'batting',
    title: 'Breaking Dot-Ball Pressure',
    readSeconds: 40,
    rule: 'Pressure builds from dot balls, so take the safe single early to reset it rather than waiting for a boundary.',
    cues: [
      'After two dots in a row, look for a risk-free single: a push into a gap or a nudge off your pads.',
      'Rotate the strike to get a fresh batter and a fresh angle on the bowler.',
      'Stay calm after a dot: take a breath, tap the bat, and play the next ball on its merit.',
    ],
    drill: {
      title: 'Singles game',
      minutes: 5,
      steps: [
        'Set cones as a gap on each side of the pitch, about ten metres out.',
        'A partner throws underarm twenty balls and you try to place each one into a gap.',
        'Count it as a single when it goes past the cones, and a dot when it does not.',
        'Try to stop two dots in a row.',
      ],
    },
    check: {
      scenario: 'You have played three dot balls in a row. What is usually the smartest next scoring option?',
      options: ['Look for a safe single to change the batter and the pressure', 'Slog the next ball for six', 'Leave every ball alone'],
      correctIndex: 0,
      explanation: 'A single costs very little risk and breaks the run of dots, which often relaxes both batters.',
    },
  },
  {
    id: 'picking-length-early',
    pillar: 'batting',
    title: 'Picking Length Early',
    readSeconds: 40,
    rule: 'Read the length from the bowler\'s hand as the ball lands, then commit to front foot or back foot early.',
    cues: [
      'Watch the ball out of the hand, then the spot where it pitches.',
      'Short or full is easy to see: it is the in-between ball that causes trouble, so decide fast.',
      'A small trigger movement helps: a quiet step back or forward before you play.',
    ],
    drill: {
      title: 'Call the length',
      minutes: 5,
      steps: [
        'A partner throws underarm from ten metres, landing the ball on three marked zones: full, good and short.',
        'Say "forward" or "back" out loud as soon as it pitches.',
        'Then shadow the matching shot without the bat.',
        'Do fifteen balls and aim to be right at least twelve times.',
      ],
    },
    check: {
      scenario: 'The ball is pitched up full on a straight line. Which approach is better?',
      options: ['Rock back and pull', 'Get forward and play it with a straight bat', 'Step right back and cut'],
      correctIndex: 1,
      explanation: 'A full ball is best met with a front-foot shot, so you can get to the pitch of it and play with control.',
    },
  },
  {
    id: 'playing-match-situation',
    pillar: 'batting',
    title: 'Playing the Match Situation',
    readSeconds: 45,
    rule: 'Check the score, the overs left and the wickets in hand, then choose the shot the situation needs.',
    cues: [
      'Ask three questions between balls: how many to win or set, how many overs, how many wickets.',
      'With wickets in hand and overs left, build. Late and behind the rate, take more risk.',
      'Talk to your partner at the end of the over about the plan, and keep it short.',
    ],
    drill: {
      title: 'Scenario batting',
      minutes: 5,
      steps: [
        'Write four situations on cards: needing six an over with eight wickets, needing eight an over with two wickets, and two others.',
        'Draw one card and bat six balls with that plan, thrown by a partner.',
        'After each ball say aloud which choice you made and why.',
        'Swap and discuss which plan fitted best.',
      ],
    },
    check: {
      scenario: 'Your team needs 24 off 36 balls with seven wickets in hand. What is the sensible approach?',
      options: ['Wild hitting from the first ball', 'Block everything until the last over', 'Stay calm, take singles, and hit the loose balls'],
      correctIndex: 2,
      explanation: 'With plenty of wickets and balls left, steady scoring and punishing bad balls keeps the required rate easy.',
    },
  },

  // ── Bowling Plans ──────────────────────────────────────────────────────────
  {
    id: 'bowling-to-your-field',
    pillar: 'bowling',
    title: 'Bowling to Your Field',
    readSeconds: 40,
    rule: 'Bowl where your fielders are: the field is part of the plan, so aim the ball to match it.',
    cues: [
      'Look at where your fielders stand before you run in and know which side is covered.',
      'If the leg side is packed, keep the ball on or outside off stump so the batter has to hit into the traffic.',
      'If a shot is leaving a gap open, tell your captain and change the field or your line.',
    ],
    drill: {
      title: 'Target and field',
      minutes: 5,
      steps: [
        'Lay a cone or marker on a good length just outside off stump.',
        'Set two cones as fielders, one for each side, and bowl six balls at the marker.',
        'Move one cone to change the field, then bowl six more to the new plan.',
        'Count how many land within a bat length of the marker.',
      ],
    },
    check: {
      scenario: 'Your captain sets a packed leg side. Where should most of your balls go?',
      options: ['Just outside off stump', 'Straight at the leg stump', 'Wide of the tramlines'],
      correctIndex: 0,
      explanation: 'Bowling outside off stump makes the batter hit towards the fielders you have placed, or leave.',
    },
  },
  {
    id: 'six-ball-over-plan',
    pillar: 'bowling',
    title: 'Building a 6-Ball Over Plan',
    readSeconds: 40,
    rule: 'Think of the over as six linked balls with a plan, not six separate deliveries.',
    cues: [
      'Open with your most reliable ball to set a line and settle the first ball nerves.',
      'Use the middle balls to move the batter: change pace, length or angle slightly.',
      'Know your finishing ball before you start the over, and keep a safe ball in reserve.',
    ],
    drill: {
      title: 'Over in your head',
      minutes: 5,
      steps: [
        'Write a plan for one over on a card: six short notes, for example "good length, good length, slower, fuller, good length, yorker length".',
        'Bowl the over at a target or a net with a partner counting.',
        'After each ball say whether you hit the plan.',
        'Do two overs and compare how many balls matched.',
      ],
    },
    check: {
      scenario: 'You have bowled four good-length balls to the same spot. What can help the plan?',
      options: ['Bowl the exact same ball again and again', 'Change the pace or length slightly to disturb the batter\'s rhythm', 'Bowl wide so they cannot hit it'],
      correctIndex: 1,
      explanation: 'Small changes in pace or length stop the batter settling into one shot, while you stay accurate.',
    },
  },
  {
    id: 'resetting-after-boundary',
    pillar: 'bowling',
    title: 'Resetting After a Boundary',
    readSeconds: 35,
    rule: 'A boundary is one ball. Reset your routine, take your time, and bowl the next ball to your plan.',
    cues: [
      'Take a slow breath and walk back to your mark without rushing the run-up.',
      'Do not change everything: change the next ball only if the plan needs it.',
      'Say a short reset word to yourself and then focus only on your target.',
    ],
    drill: {
      title: 'Reset routine',
      minutes: 5,
      steps: [
        'Choose a three-step routine: breathe out, look at the target, say your word.',
        'A partner shouts "four" at random after a ball to pretend a boundary was hit.',
        'On the shout, walk back and use your routine before the next ball.',
        'Bowl ten balls and check you reset every time.',
      ],
    },
    check: {
      scenario: 'The batter hits you for four off a good ball. What is the best response?',
      options: ['Bowl the next ball much quicker to get revenge', 'Ask the captain to take you off straight away', 'Reset your routine and aim at your target'],
      correctIndex: 2,
      explanation: 'A calm reset keeps your control. Bowling angry usually leads to another loose ball.',
    },
  },

  // ── Game Awareness ─────────────────────────────────────────────────────────
  {
    id: 'surviving-first-ten-balls',
    pillar: 'game-awareness',
    title: 'Surviving the First 10 Balls',
    readSeconds: 35,
    rule: 'The first ten balls are for getting your eye in: play straight, watch the ball closely and leave what you do not need.',
    cues: [
      'Take guard, look at the field and set a simple aim: get through the first ten balls.',
      'Play with a straight bat and avoid the shot that is hardest to control early.',
      'Run your first few singles hard and call loudly to settle your nerves.',
    ],
    drill: {
      title: 'First ten',
      minutes: 5,
      steps: [
        'A partner throws ten balls underarm at a stump from ten metres.',
        'Your only aim is to play each ball safely with a straight bat or leave it.',
        'Count how many balls you could have been out to and what you did well.',
        'Repeat with a new ten and try to improve.',
      ],
    },
    check: {
      scenario: 'You are on your second ball and a wide one is outside off stump. What is the smart choice?',
      options: ['Leave it alone', 'Drive hard at it', 'Run down the pitch to hit it'],
      correctIndex: 0,
      explanation: 'Leaving a wide ball early costs nothing and keeps you in while your eye settles.',
    },
  },
  {
    id: 'closing-out-last-five-overs',
    pillar: 'game-awareness',
    title: 'Closing Out the Last 5 Overs',
    readSeconds: 45,
    rule: 'The last five overs are won with a clear plan: know the target, the bowlers left and the match-up you want.',
    cues: [
      'Know exactly how many you need or how many you are defending, and say it to your partner.',
      'Pick the over you will attack and the one you will take singles from.',
      'In the field, bring your best bowler back for the overs where wickets or tight lines matter most.',
    ],
    drill: {
      title: 'Last five overs',
      minutes: 5,
      steps: [
        'Write a target on a card, such as "need 32 off 30 balls with four wickets".',
        'Bat or bowl six balls at a time as a mini-over with a partner as the umpire.',
        'After each mini-over update the target aloud and agree the next plan.',
        'Do five mini-overs, then talk about what you would change.',
      ],
    },
    check: {
      scenario: 'You are batting with three overs left and the weakest bowler has an over remaining. What is a good plan?',
      options: ['Ignore the bowler list and play the same each over', 'Target that over for most of your runs', 'Wait until the final over to score anything'],
      correctIndex: 1,
      explanation: 'Knowing the bowler list lets you pick the over where scoring is easiest and take less risk in the others.',
    },
  },
  {
    id: 'backing-up-body-language',
    pillar: 'game-awareness',
    title: 'Backing Up & Body Language',
    readSeconds: 35,
    rule: 'Back up every throw and keep your body language calm: it saves runs and keeps the team lifted.',
    cues: [
      'Move behind the stumps or the thrower on every throw, so a miss does not become overthrows.',
      'After a drop or a bad over, clap, pick your head up and get ready for the next ball.',
      'Talk to your teammates with short, positive words that help them focus.',
    ],
    drill: {
      title: 'Back up and bounce back',
      minutes: 5,
      steps: [
        'Three players stand in a triangle with one ball.',
        'One throws at the stumps while another sprints to back up behind them.',
        'Every time the ball is missed, the group says one positive phrase together and carries on.',
        'Rotate roles after every five throws.',
      ],
    },
    check: {
      scenario: 'A teammate drops an easy catch and puts their head down. What helps the team most?',
      options: ['Shout at them so they try harder', 'Ignore them for the rest of the match', 'Encourage them quickly and get ready for the next ball'],
      correctIndex: 2,
      explanation: 'A quick, positive word lifts a teammate faster than blame, and you are ready for the very next ball.',
    },
  },
];

export const IQ_TOTAL = IQ_BITES.length;

export const biteById = (id: string): IqBite | undefined => IQ_BITES.find((b) => b.id === id);
export const isBiteId = (id: unknown): id is string => typeof id === 'string' && IQ_BITES.some((b) => b.id === id);
export const isPillar = (v: unknown): v is IqPillar => IQ_PILLARS.includes(v as IqPillar);
export const bitesIn = (pillar: IqPillar | 'all'): IqBite[] => (pillar === 'all' ? IQ_BITES : IQ_BITES.filter((b) => b.pillar === pillar));

/** "35s" */
export const readLabel = (bite: Pick<IqBite, 'readSeconds'>) => `${bite.readSeconds}s`;

/**
 * Today's featured bite. Deterministic for a given UK date (so the same bite shows all day, on web and phone) and it rotates
 * through all twelve before it repeats. `date` is a YYYY-MM-DD string.
 */
export function featuredBite(date: string): IqBite {
  const [y, m, d] = date.split('-').map(Number);
  const day = Math.floor(Date.UTC(y || 1970, (m || 1) - 1, d || 1) / 86_400_000);
  return IQ_BITES[((day % IQ_TOTAL) + IQ_TOTAL) % IQ_TOTAL];
}

/** The Net Plan page, with the focus filled in from a bite's drill. */
export function practiseHref(bite: IqBite): string {
  return `/academy/plan?focus=${encodeURIComponent(`${bite.title}: ${bite.drill.title}`.slice(0, 200))}`;
}

/** Marks a check answer. Returns null for an answer that is not 0, 1 or 2. */
export function markCheck(bite: IqBite, answer: unknown): boolean | null {
  if (answer !== 0 && answer !== 1 && answer !== 2) return null;
  return answer === bite.check.correctIndex;
}

export type IqProgressRow = { biteId: string; completedAt: string; checkCorrect: boolean };
