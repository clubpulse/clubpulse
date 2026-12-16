// Typed access to the versioned Academy content (src/content/v1/academy.json). No copy lives in components.
import academy from '@/content/v1/academy.json';
import type { AnalysisType, LevelKey, LevelShape } from '@/lib/academy-v1/rules';

export type Lesson = {
  id: string; title: string; goal: string; why?: string; written: boolean;
  theory?: {
    howItWorks: string; whenToUse: string; law: { label: string | null; url: string | null; text: string } | null;
    whatTheBestDo: string; illustrationBrief: string; deeper: string[]; scenarios: { q: string; a: string }[];
  };
  practical?: {
    points: string[]; fault: string; fix: string; illustrationBrief: string;
    drill: { setup: string; reps: string; progression: string };
    bands: { u11_u13: string; u14_u17: string; adult: string };
    film: { instruction: string; analysis: AnalysisType; options?: string[] };
    passedWhen: string;
  };
};
export type Track = { id: string; key: string; title: string; lessons: Lesson[] };
export type Level = { id: string; key: LevelKey; title: string; tracks: Track[] };

export const CONTENT_VERSION: string = academy.content_version;
export const LEVELS = academy.levels as unknown as Level[];

export const allLessons = (): Lesson[] => LEVELS.flatMap((l) => l.tracks.flatMap((t) => t.lessons));
export const lessonById = (id: string): Lesson | undefined => allLessons().find((l) => l.id === id);
export const levelByKey = (key: string): Level | undefined => LEVELS.find((l) => l.key === key);
export const trackOf = (lessonId: string): { level: Level; track: Track; index: number } | undefined => {
  for (const level of LEVELS) for (const track of level.tracks) {
    const index = track.lessons.findIndex((l) => l.id === lessonId);
    if (index >= 0) return { level, track, index };
  }
  return undefined;
};
/** A level with no written lesson yet. It shows a calm "Coming soon" state, never placeholder lesson content, even when it is unlocked. */
export const levelComingSoon = (level: Level): boolean => !level.tracks.some((t) => t.lessons.some((l) => l.written));
export const levelShapes = (): LevelShape[] => LEVELS.map((l) => ({ key: l.key, lessonIds: l.tracks.flatMap((t) => t.lessons.filter((x) => x.written).map((x) => x.id)) }));

/** The lesson after this one: next in the track, else the first lesson of the next track in the level, else null. */
export function nextLesson(lessonId: string): Lesson | null {
  const at = trackOf(lessonId);
  if (!at) return null;
  const sameTrack = at.track.lessons[at.index + 1];
  if (sameTrack) return sameTrack;
  const tracks = at.level.tracks;
  const ti = tracks.findIndex((t) => t.id === at.track.id);
  return tracks[ti + 1]?.lessons[0] ?? null;
}
