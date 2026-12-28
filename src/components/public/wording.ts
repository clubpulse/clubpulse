/**
 * Shared public wording for statements that must read identically wherever they appear.
 * Every line is registered in docs/design-v7/phase-3/PRODUCT_CLAIMS_REGISTER.md.
 */

/**
 * Wellness privacy as verified in source (Phase 3).
 * - Parent progress reads no wellness data (src/app/(dashboard)/parent/progress/page.tsx).
 * - get_consented_readiness returns averages only, never notes, never under-18s, and needs two check-ins.
 * - The database supports opt-in sharing of averages by adults with club coaches, but no screen or app code that
 *   lets a player switch it on was found. It is therefore NOT described as available.
 */
export const WELLNESS_PRIVACY = {
  /** Safe public statement for every page. */
  public: 'Your individual wellness check-ins and personal notes remain private. Junior players’ wellness responses are not shared with parents or coaches.',
  /** The owner-approved wording, held until an opt-in screen exists and can be verified. */
  heldFull: 'Your individual wellness check-ins and personal notes remain private. Adults can choose to share weekly wellness averages with their club coaches. Junior players’ wellness responses are not shared with parents or coaches.',
  coachNote: 'Coaches cannot see individual check-ins or personal notes. The platform supports weekly averages for adult players who choose to share them with their club coaches, but this is not yet available in the app.',
} as const;

export const COMMUNITY_STATUS = 'Community is for adult players. It is not open to under-18s.';

/** Parent Pass price is written from the checkout plan table, never typed into marketing copy. */
export const SIGN_UP = '/auth/sign-up';
