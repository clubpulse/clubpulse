// The short Coach AI read: went well, one fix, next drill, and an optional line on progress. Every screen shows this
// shape (or a clean cut of an older saved paragraph), never a wall of text and never a raw decimal measurement.
// Pure. Coach AI answers in JSON; anything that does not fit falls back to a calm deterministic line.

import { z } from 'zod';
import { plainText } from '@/lib/coach/one-fix';

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const hasMarkup = (s: string) => /[*_#`>[\]{}]|->|→|=>/.test(s);
const hasDecimal = (s: string) => /\d+\.\d+/.test(s);

const line = (max: number) =>
  z.string().trim().min(1)
    .refine((s) => words(s) <= max, { message: `at most ${max} words` })
    .refine((s) => !hasMarkup(s), { message: 'plain text only' })
    .refine((s) => !hasDecimal(s), { message: 'no decimal measurements' });

export const simpleReadSchema = z.object({
  /** One short plain sentence, at most 12 words */
  wentWell: line(12),
  /** One short plain sentence, at most 14 words */
  oneFix: line(14),
  /** One concrete drill, at most 16 words */
  nextDrill: line(16),
  /** Optional, at most 12 words, how this compares with the last session */
  progress: line(12).optional(),
});

export type SimpleRead = z.infer<typeof simpleReadSchema>;

/** Parses what Coach AI sent (an object or JSON text, with or without a code fence). Null when it does not fit. */
export function parseSimpleRead(raw: unknown): SimpleRead | null {
  let value = raw;
  if (typeof raw === 'string') {
    const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    try { value = JSON.parse(text); } catch { return null; }
  }
  if (value && typeof value === 'object' && (value as { progress?: unknown }).progress === '') {
    value = { ...(value as object), progress: undefined };
  }
  const out = simpleReadSchema.safeParse(value);
  return out.success ? out.data : null;
}

const stop = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);

/** The two short lines saved as the paragraph: what went well, then the one fix. */
export function twoLines(read: SimpleRead): string {
  return `${stop(read.wentWell)}\n${stop(read.oneFix)}`;
}

/** First sentence of an older long paragraph, cut to at most `max` words. */
export function firstSentence(text: string | null | undefined, max = 22): string | null {
  const clean = plainText(text ?? '');
  if (!clean) return null;
  const sentence = clean.split(/(?<=[.!?])\s+/)[0] ?? clean;
  const list = sentence.split(/\s+/);
  const cut = list.length > max ? `${list.slice(0, max).join(' ').replace(/[,;:]$/, '')}...` : sentence;
  return stop(cut.replace(/\.\.\.$/, '')).replace(/\.\.$/, '.');
}

type SavedRow = { coaching_paragraph?: string | null; result_json?: unknown };

/** The structured read saved with a row, if any. */
export function savedRead(row: SavedRow): SimpleRead | null {
  const json = row.result_json && typeof row.result_json === 'object' ? (row.result_json as { summary?: unknown }) : null;
  return json ? parseSimpleRead(json.summary) : null;
}

/** What a list or card shows for one saved row: a clean two-line summary, or null when there is nothing to say. */
export function shortNote(row: SavedRow): string | null {
  const read = savedRead(row);
  if (read) return twoLines(read);
  const json = row.result_json && typeof row.result_json === 'object' ? (row.result_json as { oneFix?: { why?: unknown; drill?: unknown } }) : null;
  const card = json?.oneFix;
  if (card && typeof card.why === 'string' && card.why.trim()) return stop(card.why);
  return firstSentence(row.coaching_paragraph);
}

/** The one thing to work on, as a short sentence, for a row. */
export function oneFixOf(row: SavedRow): string | null {
  const read = savedRead(row);
  if (read) return stop(read.oneFix);
  const json = row.result_json && typeof row.result_json === 'object' ? (row.result_json as { oneFix?: { why?: unknown } }) : null;
  if (typeof json?.oneFix?.why === 'string' && json.oneFix.why.trim()) return stop(json.oneFix.why);
  return firstSentence(row.coaching_paragraph, 16);
}

const label = (s?: string | null) => (s ?? '').replace(/[^A-Za-z' -]/g, '').trim().toLowerCase();

/** Used when Coach AI sends nothing usable. Built from the weakest and strongest measure names only. */
export function fallbackSimpleRead(weakest?: string | null, strongest?: string | null): SimpleRead {
  const weak = label(weakest).split(/\s+/).slice(0, 4).join(' ');
  const strong = label(strongest).split(/\s+/).slice(0, 4).join(' ');
  return {
    wentWell: strong ? `Your ${strong} looked solid.` : 'Good effort. Your clip was clear to read.',
    oneFix: weak ? `Work on your ${weak} next.` : 'Pick one thing and keep it simple.',
    nextDrill: 'Ten slow shadow reps before your next session.',
  };
}

type PromptInput = {
  who: string;
  /** What this is: a batting shot, a bowling action, a delivery */
  what: string;
  /** Plain facts the coach may use, already free of decimals */
  facts: string;
  progress?: string;
};

/** The request for the short read. JSON only. */
export function simpleReadPrompt(input: PromptInput): string {
  return `You are a friendly cricket coach talking to ${input.who} after ${input.what}.

${input.facts}
${input.progress ? `\n${input.progress}\n` : ''}
Answer with ONLY a JSON object, no other text, with exactly these keys:
{"wentWell": one short plain sentence, at most 12 words, naming what looked good,
 "oneFix": one short plain sentence, at most 14 words, the single most useful thing to change,
 "nextDrill": one concrete drill for the next session, at most 16 words${input.progress ? ',\n "progress": one short line, at most 12 words, how this compares with last time (leave it out if nothing clearly changed)' : ''}}

Rules: about 40 words in total. Plain English a club player understands. Speak to them as "you". British spelling.
No numbers with decimals, no measurements, no jargon, no bullet points, no markdown. Do not repeat the measure names word for word; say what it means in the game.`;
}
