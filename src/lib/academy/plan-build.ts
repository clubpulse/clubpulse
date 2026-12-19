// Server-only. Reads the coach plan builder form. Kept apart from plan-status.ts so the browser bundle does not pull in the lesson content.

// ── Coach plan builder input ─────────────────────────────────────────────────

import { parsePlanRequest, type PlanRequest } from '@/lib/academy/logic';
import { cleanNote } from '@/lib/academy/plan-status';

export const EXPERIENCE = ['beginner', 'improving', 'experienced'] as const;
export type Experience = (typeof EXPERIENCE)[number];

export type CoachBuildInput = {
  target: { playerId: string } | { squadId: string };
  request: PlanRequest;
  experience: Experience;
  guidance: string;
};

/** Reads the coach builder form. Returns a short message when something is missing. */
export function parseCoachBuild(body: unknown): CoachBuildInput | string {
  const b = (body ?? {}) as Record<string, unknown>;
  const request = parsePlanRequest(body);
  if (typeof request === 'string') return request;
  const playerId = typeof b.playerId === 'string' && b.playerId ? b.playerId : null;
  const squadId = typeof b.squadId === 'string' && b.squadId ? b.squadId : null;
  if (!playerId && !squadId) return 'Pick a player or a squad.';
  if (playerId && squadId) return 'Pick a player or a squad, not both.';
  const experience = EXPERIENCE.includes(b.experience as Experience) ? (b.experience as Experience) : 'improving';
  const guidance = cleanNote(b.guidance);
  return { target: playerId ? { playerId } : { squadId: squadId! }, request, experience, guidance };
}

/** The one line passed to the AI so it knows who the plan is for. */
export function guidanceLine(experience: Experience, guidance: string): string {
  const level = `Player experience: ${experience}.`;
  return guidance ? `${level} ${guidance}` : level;
}
