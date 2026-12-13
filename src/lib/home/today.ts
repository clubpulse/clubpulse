// Pure. What the Today view needs that is not a database read: the Cricket Quote of the Day and the momentum line.
// The quotes are SHIFTUP's own short lines, not borrowed from anyone, so they can be shown without attribution to a person.

export const QUOTES: string[] = [
  'Watch the ball, then trust your hands.',
  'One clear fix beats ten good intentions.',
  'A calm head scores more runs than a fast bat.',
  'Practise the boring ball. It is the one that wins matches.',
  'Good length is a habit, not a hope.',
  'Fielding is the part of cricket you can always control.',
  'Nets are where the match is won quietly.',
  'Small gains, every session, add up by summer.',
  'Bowl to your plan, not to the scoreboard.',
  'Balance first. Power follows.',
  'Take your time to the crease. The game will wait.',
  'Every dot ball is a small win for the bowler.',
  'Warm up like it matters, because it does.',
  'Ask for feedback while the ball is still fresh in your mind.',
  'The best net is the one you turn up to.',
  'Keep your head still and let the ball come to you.',
  'Learn from the one that got you out, then let it go.',
  'Rest is part of training.',
  'Back your basics when the pressure is on.',
  'A good partnership starts with a good call.',
];

/** The same line all day for everyone, changing at midnight UK time. */
export function quoteFor(dateIso: string): string {
  const day = Math.floor(Date.UTC(Number(dateIso.slice(0, 4)), Number(dateIso.slice(5, 7)) - 1, Number(dateIso.slice(8, 10))) / 86_400_000);
  return QUOTES[((day % QUOTES.length) + QUOTES.length) % QUOTES.length];
}

export type Momentum = { clips: number; scores: number; label: string };

/** "This Week's Momentum": built only from what happened this week. */
export function momentumLine(clips: number, scores: number): Momentum {
  const label = clips === 0 && scores <= 0
    ? 'A quiet week so far. One clip gets it moving.'
    : clips === 0
      ? `${scores} Scores earned this week. Film a clip to add to it.`
      : `${clips} ${clips === 1 ? 'clip' : 'clips'} and ${Math.max(0, scores)} Scores this week. Keep it going.`;
  return { clips, scores, label };
}
