// Pure rules for coach verification of a practice plan. No database here, so the transitions can be tested on their own.
//
//   draft ---------------- submit ---------> pending_review
//   changes_requested ---- submit ---------> pending_review
//   pending_review ------- verify ---------> verified
//   pending_review ------- request changes > changes_requested   (a short note is required)
//   (a coach's own plan) - approve --------> verified

import type { Plan, PlanDay } from '@/lib/academy/logic';

export const VERIFICATION_STATUSES = ['draft', 'pending_review', 'verified', 'changes_requested'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const NOTE_MAX = 500;
export const DAY_TITLE_MAX = 60;
export const DAY_ACTIVITY_MAX = 500;

export const isVerificationStatus = (v: unknown): v is VerificationStatus => VERIFICATION_STATUSES.includes(v as VerificationStatus);

export type PlanEvent =
  | { type: 'submit' }
  | { type: 'verify' }
  | { type: 'request_changes'; note: string }
  | { type: 'approve' };

export type Transition = { ok: true; to: VerificationStatus } | { ok: false; error: string };

/** What an event does to a plan in a given state. Anything else is refused. */
export function transition(from: VerificationStatus, event: PlanEvent): Transition {
  switch (event.type) {
    case 'submit':
      if (from === 'draft' || from === 'changes_requested') return { ok: true, to: 'pending_review' };
      return { ok: false, error: from === 'pending_review' ? 'This plan is already waiting for your coach.' : 'This plan has already been verified.' };
    case 'verify':
      return from === 'pending_review' ? { ok: true, to: 'verified' } : { ok: false, error: 'Only a plan that is waiting for review can be verified.' };
    case 'request_changes':
      if (from !== 'pending_review') return { ok: false, error: 'Only a plan that is waiting for review can be sent back.' };
      if (cleanNote(event.note).length < 3) return { ok: false, error: 'Say what to change, in a few words.' };
      return { ok: true, to: 'changes_requested' };
    case 'approve':
      return { ok: true, to: 'verified' };
  }
}

export function cleanNote(value: unknown): string {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, NOTE_MAX) : '';
}

const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '');

export type DayEdit = { day: number; title?: unknown; activity?: unknown };

/** A coach's changes to day titles and activities. Anything else in the plan stays as it was. Bad edits are ignored. */
export function applyDayEdits(plan: Plan, edits: unknown): Plan {
  if (!Array.isArray(edits)) return plan;
  const days: PlanDay[] = plan.days.map((d) => {
    const edit = (edits as DayEdit[]).find((e) => e && typeof e === 'object' && e.day === d.day);
    if (!edit) return d;
    const title = clip(edit.title, DAY_TITLE_MAX);
    const activity = clip(edit.activity, DAY_ACTIVITY_MAX);
    return { ...d, title: title || d.title, activity: activity.length >= 20 ? activity : d.activity };
  });
  return { ...plan, days };
}

export type PillTone = 'lime' | 'cream' | 'pink' | 'plain';

/** The words and colour for the status pill on a player's plan. */
export function statusPill(status: VerificationStatus, coachName?: string | null): { label: string; tone: PillTone; detail: string | null } {
  switch (status) {
    case 'pending_review':
      return { label: 'Waiting for coach', tone: 'cream', detail: coachName ? `Sent to ${coachName}` : null };
    case 'verified':
      return { label: 'Coach Verified', tone: 'lime', detail: coachName ? `Verified by ${coachName}` : null };
    case 'changes_requested':
      return { label: 'Changes requested', tone: 'pink', detail: coachName ? `${coachName} asked for changes` : null };
    default:
      return { label: 'AI Draft', tone: 'plain', detail: null };
  }
}

/** Whether the player may send this plan to a coach. */
export const canSubmit = (status: VerificationStatus) => transition(status, { type: 'submit' }).ok;
