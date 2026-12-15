// The "Your one fix" card. Coach AI answers in a small fixed shape and the card shows only that shape, so a card can
// never show a paragraph, raw markdown or a pile of numbers. Anything that does not fit falls back to a short safe line.

import { z } from 'zod';

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const hasDigit = (s: string) => /\d/.test(s);
const hasMarkup = (s: string) => /[*_#`>[\]]|->|→|=>/.test(s);

const clean = (max: number, noNumbers = false) =>
  z.string().trim().min(1).refine((s) => words(s) <= max, { message: `at most ${max} words` })
    .refine((s) => !hasMarkup(s), { message: 'plain text only' })
    .refine((s) => !noNumbers || !hasDigit(s), { message: 'no numbers' });

export const oneFixSchema = z.object({
  /** At most 4 words */
  title: clean(4),
  /** One sentence, at most 18 words, plain English, no numbers */
  why: clean(18, true).refine((s) => (s.match(/[.!?](\s|$)/g) ?? []).length <= 1, { message: 'one sentence' }),
  /** At most 6 words, shown in quotes */
  cue: clean(6).transform((s) => s.replace(/^["'“”]+|["'“”]+$/g, '')),
  /** One short line */
  drill: clean(16),
});

export type OneFix = z.infer<typeof oneFixSchema>;

/** The card when there is no valid answer: the weakest measure's name and a calm line. Never raw Coach AI text. */
export function defaultOneFix(label?: string | null): OneFix {
  const title = (label ?? '').trim().split(/\s+/).slice(0, 4).join(' ').replace(/[^A-Za-z' -]/g, '') || 'Your next clip';
  return { title, why: 'This is the part of your technique with most to gain.', cue: 'Slow and smooth', drill: 'Ten slow shadow reps before you bat.' };
}

/** Parses what Coach AI sent (an object or a JSON string, with or without a code fence). Null when it does not fit. */
export function parseOneFix(raw: unknown): OneFix | null {
  let value = raw;
  if (typeof raw === 'string') {
    const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    try { value = JSON.parse(text); } catch { return null; }
  }
  const out = oneFixSchema.safeParse(value);
  return out.success ? out.data : null;
}

/** What the card shows: a valid answer, else the safe default. */
export function oneFixFor(saved: unknown, label?: string | null): OneFix {
  return parseOneFix(saved) ?? defaultOneFix(label);
}

/** Plain text for any Coach AI line on a card: markdown symbols and arrows removed, whitespace tidied. */
export function plainText(s: string): string {
  return s
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_`#>]+/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\s*(->|→|=>)\s*/g, ' to ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Three or four short bullets for the "Why?" sheet, from plain sentences. At most 4, each at most 20 words. */
export function whyBullets(fix: OneFix, extra?: string | null): string[] {
  const bullets = [fix.why];
  if (extra) {
    for (const sentence of plainText(extra).split(/(?<=[.!?])\s+/)) {
      const t = sentence.trim();
      if (t && words(t) <= 20 && !hasDigit(t) && bullets.length < 3) bullets.push(t);
    }
  }
  bullets.push(`Try this: ${fix.drill}`);
  return bullets.slice(0, 4);
}

/** The request sent to Coach AI for the card. JSON only. */
export function oneFixPrompt(input: { discipline: 'batting' | 'bowling'; shot: string | null; weakest: string; strongest: string }): string {
  return `You are a cricket coach writing one tiny card for a grassroots ${input.discipline === 'batting' ? 'batter' : 'bowler'}${input.shot ? ` after a ${input.shot}` : ''}.
Their weakest measure is "${input.weakest}". Their strongest is "${input.strongest}".
Answer with ONLY a JSON object, no other text, with exactly these keys:
{"title": at most 4 words naming the one thing to fix,
 "why": one sentence of at most 18 words, plain English, no numbers, saying why it matters,
 "cue": at most 6 words to say to yourself while you do it,
 "drill": one short line, one simple drill}
No markdown, no numbers, no arrows, no emojis.`;
}
