import { CRICKET_QUOTES, dayNumber, quoteFor, quoteForZone } from '@/lib/cricket/quotes';
import { thoughtFor } from '../../expo/lib/quotes';

describe('cricket quote of the day', () => {
  it('keeps every line short, attributed, and free of a made-up dash', () => {
    expect(CRICKET_QUOTES.length).toBeGreaterThanOrEqual(8);
    const authors = new Set<string>();
    for (const q of CRICKET_QUOTES) {
      expect(q.text.length).toBeGreaterThan(40);
      expect(q.text.length).toBeLessThanOrEqual(120);
      expect(q.author.length).toBeGreaterThan(3);
      expect(q.text).not.toMatch(/—|–/);
      authors.add(q.author);
    }
    expect(authors.size).toBeGreaterThanOrEqual(8);
  });

  it('is the same quote for everyone on a given date, and moves on the next day', () => {
    const a = quoteFor(new Date(2026, 5, 1, 9));
    const b = quoteFor(new Date(2026, 5, 1, 23));
    expect(a).toEqual(b);
    expect(CRICKET_QUOTES).toContainEqual(a);
    const next = quoteFor(new Date(2026, 5, 2, 9));
    expect(dayNumber(new Date(2026, 5, 2)) - dayNumber(new Date(2026, 5, 1))).toBe(1);
    expect(next).not.toEqual(a);
  });

  it('uses the London calendar on the website', () => {
    const late = new Date('2026-06-01T23:30:00Z');
    expect(quoteForZone('Europe/London', late)).toEqual(quoteFor(new Date(2026, 5, 2, 12)));
  });

  it('shares its day count with the wellness thought', () => {
    const day = new Date(2026, 0, 1);
    expect(thoughtFor(day)).toBeTruthy();
    expect(quoteFor(day).text).not.toBe(thoughtFor(day));
  });
});
