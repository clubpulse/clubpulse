import fs from 'fs';
import path from 'path';
import { notes, parseAcademy, parseWellness } from '@/content/v1/build';
import academy from '@/content/v1/academy.json';
import wellness from '@/content/v1/wellness.json';

const root = path.join(__dirname, '../..');
const md = fs.readFileSync(path.join(root, 'content/academy-wellness-v1.md'), 'utf8');

type Lesson = {
  written: boolean; title: string; goal: string;
  theory: { scenarios: unknown[]; illustrationBrief: string } | null;
  practical: { points: unknown[]; bands: Record<string, unknown>; film: { analysis: string } } | null;
};
type Track = { lessons: Lesson[] };
type Level = { key: string; tracks: Track[] };
const levels = (academy as unknown as { levels: Level[] }).levels;
const sections = (wellness as unknown as { home: { title: string }[] }).home;

describe('content v1', () => {
  it('committed JSON matches a fresh parse of the markdown', () => {
    expect(JSON.parse(JSON.stringify(parseAcademy(md)))).toEqual(academy);
    expect(JSON.parse(JSON.stringify(parseWellness(md)))).toEqual(wellness);
    expect(fs.readFileSync(path.join(root, 'content/NOTES-unverified.md'), 'utf8').trim()).toBe(notes(md).trim());
  });
  it('has 20 written Foundation lessons and locked Club and Performance placeholders', () => {
        const lessons = (k: string): Lesson[] => levels.find((l) => l.key === k)!.tracks.flatMap((t) => t.lessons);
    expect(lessons('foundation')).toHaveLength(20);
    expect(lessons('foundation').every((l) => l.written && l.theory && l.practical)).toBe(true);
    for (const k of ['club', 'performance']) {
      expect(lessons(k)).toHaveLength(20);
      expect(lessons(k).every((l) => !l.written && l.title && l.goal && !l.theory)).toBe(true);
    }
  });
  it('gives every written lesson scenarios, a drill, three age bands and a film type', () => {
    const lessons = levels[0].tracks.flatMap((t) => t.lessons);
    for (const l of lessons) {
      expect(l.theory!.scenarios.length).toBeGreaterThanOrEqual(2);
      expect(l.practical!.points).toHaveLength(3);
      expect(Object.keys(l.practical!.bands).sort()).toEqual(['adult', 'u11_u13', 'u14_u17']);
      expect(['batting', 'bowling', 'throw', 'catch', 'ground_fielding']).toContain(l.practical!.film.analysis);
      expect(l.theory!.illustrationBrief.length).toBeGreaterThan(10);
    }
  });
  it('keeps UNVERIFIED notes and source tags out of player copy', () => {
    const all = JSON.stringify(academy) + JSON.stringify(wellness);
    expect(all).not.toMatch(/UNVERIFIED/);
    expect(all).not.toMatch(/\(S\d/);
  });
  it('has exactly six Wellness sections', () => {
    expect(sections.map((h) => h.title)).toEqual(['Overview', 'Mental Skills', 'My Routine', 'Recovery', 'Fitness', 'Support']);
  });
  it('keeps the wording "shoulders closed" where the markdown has it', () => {
    expect(md).toMatch(/shoulders closed/);
    expect(JSON.stringify(academy)).toMatch(/shoulders closed/);
  });
  it('has no emoji or em dashes in player copy', () => {
    const all = JSON.stringify(academy) + JSON.stringify(wellness);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toMatch(/—/);
  });
});
