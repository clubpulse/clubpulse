// The lesson and the one drill for a low Analyse mark. Server-side: the drill is the lesson's Try it.

import { getLesson } from '@/lib/academy/content';
import type { Mode } from '@/lib/analysis/pose-metrics';
import { lessonIdForMark } from '@/lib/academy/fixit-map';

export type FixIt = {
  metricKey: string;
  label: string;
  score: number;
  mode: Mode;
  lessonId: string;
  lessonTitle: string;
  drill: string;
};

export function fixForMark(metricKey: string, mode: Mode, label: string, score: number): FixIt {
  const lesson = getLesson(lessonIdForMark(metricKey, mode))!;
  return {
    metricKey,
    label,
    score: Math.round(score),
    mode,
    lessonId: lesson.id,
    lessonTitle: lesson.title,
    drill: lesson.tryIt,
  };
}
