// Phone copy of the Cricket IQ bite list (id, pillar and title only), used by the coach to set a bite.
// The reading content itself is the website page shown inside the app. A test keeps this in step with
// src/lib/academy/cricket-iq.ts.

export const IQ_PILLAR_TITLES: Record<string, string> = {
  fielding: 'Fielding Mindset',
  batting: 'Batting IQ',
  bowling: 'Bowling Plans',
  'game-awareness': 'Game Awareness',
};

export const IQ_LIST: Array<{ id: string; pillar: string; title: string }> = [
  { id: 'own-your-patch', pillar: 'fielding', title: 'Own Your Patch (1-0 Contest)' },
  { id: 'active-power-position', pillar: 'fielding', title: 'Active Power Position Every Ball' },
  { id: 'moving-early-run-out', pillar: 'fielding', title: 'Moving Early for Run-Out Angles' },
  { id: 'breaking-dot-ball-pressure', pillar: 'batting', title: 'Breaking Dot-Ball Pressure' },
  { id: 'picking-length-early', pillar: 'batting', title: 'Picking Length Early' },
  { id: 'playing-match-situation', pillar: 'batting', title: 'Playing the Match Situation' },
  { id: 'bowling-to-your-field', pillar: 'bowling', title: 'Bowling to Your Field' },
  { id: 'six-ball-over-plan', pillar: 'bowling', title: 'Building a 6-Ball Over Plan' },
  { id: 'resetting-after-boundary', pillar: 'bowling', title: 'Resetting After a Boundary' },
  { id: 'surviving-first-ten-balls', pillar: 'game-awareness', title: 'Surviving the First 10 Balls' },
  { id: 'closing-out-last-five-overs', pillar: 'game-awareness', title: 'Closing Out the Last 5 Overs' },
  { id: 'backing-up-body-language', pillar: 'game-awareness', title: 'Backing Up & Body Language' },
];
