/**
 * Gift-card face value validation (RC1, owner decision: explicit catalogue values only).
 * No face value is ever inferred from a Scores cost, so a missing or malformed value rejects the redemption
 * before any Scores are debited and before any order is placed.
 */
export const MAX_GIFT_FACE_VALUE_GBP = 500;

export function parseFaceValueGbp(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '' || typeof raw === 'boolean') return null;
  const n = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw.trim()) : NaN;
  if (!Number.isFinite(n) || n <= 0 || n > MAX_GIFT_FACE_VALUE_GBP) return null;
  // Whole pence only
  if (Math.abs(n * 100 - Math.round(n * 100)) > 1e-6) return null;
  return n;
}
