// Pure rules for the launch tab designs: coach access, chat limits, consent actions, challenge scores.

export type DbsRow = { status: string; expiry_date: string | null };

/** A coach has full access once a DBS check is valid and in date. Until then they are limited: no under-18 students. */
export function coachAccess(rows: DbsRow[], today: string): 'full' | 'limited' {
  return rows.some((r) => r.status === 'valid' && (!r.expiry_date || r.expiry_date >= today)) ? 'full' : 'limited';
}

export const MAX_CHAT = 1000;
export function cleanMessage(input: unknown): { ok: true; body: string } | { ok: false; error: string } {
  const body = typeof input === 'string' ? input.trim() : '';
  if (!body) return { ok: false, error: 'Write a message first.' };
  if (body.length > MAX_CHAT) return { ok: false, error: `Keep it under ${MAX_CHAT} characters.` };
  return { ok: true, body };
}

/** Whether this coach may chat with this student. */
export function mayChat(i: { hasBooking: boolean; studentJunior: boolean; coachAccess: 'full' | 'limited' }): { ok: true } | { ok: false; error: string } {
  if (!i.hasBooking) return { ok: false, error: 'You can chat with a coach once you have booked a session.' };
  if (i.studentJunior && i.coachAccess === 'limited') return { ok: false, error: 'This coach is waiting for their DBS check, so they cannot message under-18s yet.' };
  return { ok: true };
}

export type ConsentChoice = 'pause' | 'withdraw' | 'resume';
export function isConsentChoice(v: unknown): v is ConsentChoice { return v === 'pause' || v === 'withdraw' || v === 'resume'; }
/** Pause and withdraw both stop the child's account; resume starts it again. The note keeps which was meant. */
export function consentRecord(choice: ConsentChoice): { action: 'granted' | 'withdrawn'; notes: string } {
  if (choice === 'resume') return { action: 'granted', notes: 'resumed' };
  return { action: 'withdrawn', notes: choice === 'pause' ? 'paused' : 'withdrawn' };
}

export function cleanChallengeScore(v: unknown): number | null {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1000 ? v : null;
}

export const INCIDENT_CATEGORIES = ['welfare_concern', 'bullying', 'discrimination', 'code_of_conduct', 'injury', 'other'] as const;
export type IncidentCategoryKey = (typeof INCIDENT_CATEGORIES)[number];
export const isIncidentCategory = (v: unknown): v is IncidentCategoryKey => typeof v === 'string' && (INCIDENT_CATEGORIES as readonly string[]).includes(v);
/** The person reporting does not pick the severity; the club's safeguarding lead adjusts it. Welfare and bullying start higher. */
export const severityFor = (c: IncidentCategoryKey): 'low' | 'medium' => (c === 'welfare_concern' || c === 'bullying' || c === 'discrimination' ? 'medium' : 'low');
export const QUEUE_STATUSES = ['reported', 'under_review', 'escalated', 'resolved', 'closed'] as const;
export type QueueStatus = (typeof QUEUE_STATUSES)[number];
export const isQueueStatus = (v: unknown): v is QueueStatus => typeof v === 'string' && (QUEUE_STATUSES as readonly string[]).includes(v);
export const isClosedStatus = (s: QueueStatus): boolean => s === 'resolved' || s === 'closed';
export const MAX_CONCERN = 2000;
export function cleanConcern(input: unknown): { ok: true; text: string } | { ok: false; error: string } {
  const text = typeof input === 'string' ? input.trim() : '';
  if (text.length < 10) return { ok: false, error: 'Tell us a little more, at least a sentence.' };
  if (text.length > MAX_CONCERN) return { ok: false, error: `Keep it under ${MAX_CONCERN} characters.` };
  return { ok: true, text };
}
