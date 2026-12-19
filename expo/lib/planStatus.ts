// Coach verification of a practice plan: the words and colours for the status pill. Mirrors src/lib/academy/plan-status.ts.

export type VerificationStatus = 'draft' | 'pending_review' | 'verified' | 'changes_requested';
export type PillTone = 'lime' | 'cream' | 'pink' | 'plain';

export type PlanVerification = {
  id: string | null;
  status: VerificationStatus;
  coachName: string | null;
  verifiedAt: string | null;
  coachNotes: string | null;
  madeByCoach: boolean;
};
export type LinkedCoach = { id: string; name: string };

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

export const canSubmit = (status: VerificationStatus) => status === 'draft' || status === 'changes_requested';

export const TONES: Record<PillTone, { bg: string; fg: string; border: string }> = {
  lime: { bg: 'rgba(198,255,26,0.14)', fg: '#C6FF1A', border: 'rgba(198,255,26,0.5)' },
  cream: { bg: 'rgba(240,226,190,0.14)', fg: '#F0E2BE', border: 'rgba(240,226,190,0.5)' },
  pink: { bg: 'rgba(248,80,154,0.14)', fg: '#F8509A', border: 'rgba(248,80,154,0.55)' },
  plain: { bg: 'rgba(255,255,255,0.08)', fg: '#FFFFFF', border: 'rgba(255,255,255,0.25)' },
};
