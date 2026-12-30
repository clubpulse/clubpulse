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
  lime: { bg: 'rgba(198,255,26,0.22)', fg: '#10251E', border: 'rgba(16,37,30,0.35)' },
  cream: { bg: '#F0E2BE', fg: '#0A1024', border: 'rgba(16,18,17,0.18)' },
  pink: { bg: 'rgba(248,80,154,0.14)', fg: '#9D174D', border: 'rgba(157,23,77,0.35)' },
  plain: { bg: '#F5F4EF', fg: '#101211', border: 'rgba(16,18,17,0.18)' },
};
