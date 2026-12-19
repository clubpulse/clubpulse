// Shapes returned by the Academy API (see src/lib/academy on the server).

import type { LinkedCoach, PlanVerification } from './planStatus';

export type AcademyLessonRow = { id: string; title: string; minutes: number; passed: boolean; bestScore: number | null };
export type AcademyTrack = {
  key: string;
  icon: string;
  title: string;
  blurb: string;
  done: number;
  total: number;
  lessons: AcademyLessonRow[];
};
export type PlanDay = { day: number; title: string; minutes: number; activity: string; lessonId: string | null; lessonTitle: string | null };
export type AcademyPlan = { summary: string; days: PlanDay[]; focus: string; createdAt: string; fromCoachAi: boolean; verification: PlanVerification };
export type NextAction = { kicker: string; title: string; detail: string; href: string; button: string };
export type PathwayStep = { tier: string; tierLabel: string; title: string; lessonId: string; lessonTitle: string; drill: string; status: 'open' | 'learning' | 'secure' };
export type Academy = {
  unavailable: string | null;
  level: { title: string; passed: number; total: number; next: { title: string; at: number } | null };
  tracks: AcademyTrack[];
  scores: { lesson: number; track: number };
  plan: AcademyPlan | null;
  plansLeftThisWeek: number;
  linkedCoaches?: LinkedCoach[];
  next?: NextAction;
  fix?: { label: string; score: number; lessonId: string; lessonTitle: string; drill: string } | null;
  trend?: string | null;
  pathways?: Array<{ key: string; title: string; blurb: string; currentLabel: string; secure: boolean; steps: PathwayStep[] }>;
  assignments?: Array<{ id: string; kind: 'lesson' | 'plan'; title: string; lessonId: string | null }>;
  feedback?: Array<{ lessonId: string; note: string; focus: string }>;
  coach?: boolean;
  juniors?: Array<{ childId: string; userId: string; name: string }>;
};
export type AcademyLesson = {
  id: string;
  trackTitle: string;
  title: string;
  minutes: number;
  intro: string;
  points: string[];
  tryIt: string;
  questions: Array<{ q: string; options: string[] }>;
  passed: boolean;
  bestScore: number | null;
  feedback?: { note: string; focus: string } | null;
  clip?: { title: string | null; url: string | null } | null;
};
export type LessonResult = {
  results: Array<{ correct: boolean; answer: number; why: string }>;
  score: number;
  passed: boolean;
  firstPass: boolean;
  amount: number;
  trackBonus: number;
  trackDone: string | null;
};
