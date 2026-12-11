// One cricket line a day, the same for everyone, changing at midnight on the device's own calendar.
// Every line is something that person said, kept short enough for the Home hero (about three lines).
// The phone (expo/lib/quotes.ts) uses the same day count for its wellness thought.

export type CricketQuote = { text: string; author: string };

/**
 * Short lines, checked against a published source:
 * Warne — The Guardian, 28 Feb 2009.
 * Bradman — the 1931 film That's Cricket (National Film and Sound Archive).
 * Benaud — On Reflection (1984); the line is quoted in The Guardian, 17 Nov 2015.
 * Dhoni, crowd — post-match, Nagpur, 13 Mar 2011 (BCCI).
 * Dhoni, process — his own words, reported by The Indian Express, 6 Aug 2019.
 * Imran Khan — Wisden Cricketer interview, May 2010 (ESPNcricinfo).
 * Dravid — Ed Smith, ESPNcricinfo, 13 Mar 2012, reporting Dravid's answer that evening.
 * Sangakkara — post-match, Mirpur, 6 Apr 2014 (Press Trust of India).
 * McGrath — Rediff interview, 19 Sep 2002.
 * Kumble — on bowling with a broken jaw, ESPNcricinfo.
 */
export const CRICKET_QUOTES: readonly CricketQuote[] = [
  { text: 'To me, cricket is a simple game. Keep it simple and just go out and play.', author: 'Shane Warne' },
  { text: "Play the game for the game's sake, is my advice for the youngsters coming on, and keep your eyes on the ball.", author: 'Sir Donald Bradman' },
  { text: "Captaincy is 90% luck and 10% skill, but, for heaven's sake, don't try it without that little 10%.", author: 'Richie Benaud' },
  { text: "You don't play for the crowd, you play for your country.", author: 'MS Dhoni' },
  { text: 'The process is more important than the result. The result is just a by-product of the process.', author: 'MS Dhoni' },
  { text: "Do not be scared of losing, you'll never know how to win.", author: 'Imran Khan' },
  { text: 'I owe it to all those who wish it had been them to give of my best, every day.', author: 'Rahul Dravid' },
  { text: "I don't think the game owes us, or any player, anything.", author: 'Kumar Sangakkara' },
  { text: 'I just try to bowl every ball where I want to bowl it.', author: 'Glenn McGrath' },
  { text: 'At least I can now go home with the thought that I tried my best.', author: 'Anil Kumble' },
];

/** Days since a fixed date, counted on this calendar, so the line changes at local midnight. */
export function dayNumber(now: Date): number {
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
}

/** Today's quote. Everyone gets the same one on the same date. */
export function quoteFor(now: Date = new Date()): CricketQuote {
  const n = CRICKET_QUOTES.length;
  const i = ((dayNumber(now) % n) + n) % n;
  return CRICKET_QUOTES[i];
}

/** The quote for a calendar date in a time zone, so the website matches that place rather than the server clock. */
export function quoteForZone(timeZone: string, now: Date = new Date()): CricketQuote {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const num = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  return quoteFor(new Date(num('year'), num('month') - 1, num('day'), 12));
}
