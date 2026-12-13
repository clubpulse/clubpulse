// Pure. The pre-upload safeguarding consent: which boxes each uploader must tick, and the rules for a
// consent being valid. The server checks these, never the browser. Keep expo/lib/uploadConsent.ts in step
// (a test compares the two).

export const UPLOADER_ROLES = ['parent', 'coach', 'player', 'club_admin'] as const;
export type UploaderRole = (typeof UPLOADER_ROLES)[number];

export const UPLOAD_SURFACES = ['analyse', 'netlab', 'balltrack', 'community', 'highlights'] as const;
export type UploadSurface = (typeof UPLOAD_SURFACES)[number];

export const CONSENT_VERSION = 'v1';
/** A consent is good for one hour. After that the gate asks again. */
export const CONSENT_TTL_MS = 60 * 60 * 1000;
/** Header carrying the recorded consent on every upload and analysis request. */
export const CONSENT_HEADER = 'x-upload-consent';

export type ConsentBox = { key: string; label: string };

const POLICIES: ConsentBox = { key: 'policies', label: "I agree to SHIFTUP's Safeguarding Policy and Privacy Policy." };
const REVIEW: ConsentBox = { key: 'safeguarding_review', label: 'I understand this clip is subject to SHIFTUP safeguarding review and only approved content will proceed.' };

const PARENT: ConsentBox[] = [
  { key: 'own_child_only', label: 'I confirm I am uploading footage of my own child (or a child I hold parental responsibility for) only.' },
  { key: 'no_other_children', label: "I confirm no other children are identifiable in this clip without their parent or guardian's permission." },
  REVIEW,
  POLICIES,
];

const COACH: ConsentBox[] = [
  { key: 'parental_consent_on_file', label: 'I confirm I hold valid, verifiable parental or guardian consent on file for every player, and especially every under-18 player, shown in this clip.' },
  { key: 'coaching_use_only', label: 'I confirm this footage is uploaded strictly for coaching and player development within SHIFTUP.' },
  { key: 'no_redistribution', label: 'I confirm I will not share or redistribute this clip outside authorised player and parent accounts.' },
  REVIEW,
  POLICIES,
];

const PLAYER: ConsentBox[] = [
  { key: 'adult_self_only', label: 'I confirm I am 18 or older and this footage features only myself or consenting adults.' },
  { key: 'no_under18_identifiable', label: 'I confirm no under-18 players are identifiable without parental consent.' },
  POLICIES,
];

/** Club officials upload on the same terms as coaches. */
export const CONSENT_BOXES: Record<UploaderRole, ConsentBox[]> = { parent: PARENT, coach: COACH, player: PLAYER, club_admin: COACH };

export const ROLE_LABELS: Record<UploaderRole, string> = {
  parent: 'Parent or guardian',
  coach: 'Coach',
  club_admin: 'Club official',
  player: 'Adult player',
};

export const isUploaderRole = (v: unknown): v is UploaderRole => typeof v === 'string' && (UPLOADER_ROLES as readonly string[]).includes(v);
export const isUploadSurface = (v: unknown): v is UploadSurface => typeof v === 'string' && (UPLOAD_SURFACES as readonly string[]).includes(v);

/** The box keys this role has not ticked. Anything other than a real `true` counts as not ticked. */
export function missingBoxes(role: UploaderRole, accepted: unknown): string[] {
  const map = accepted && typeof accepted === 'object' && !Array.isArray(accepted) ? (accepted as Record<string, unknown>) : {};
  return CONSENT_BOXES[role].filter((b) => map[b.key] !== true).map((b) => b.key);
}

/** The exact map stored: every key of the role, each true. */
export const acceptedMap = (role: UploaderRole): Record<string, true> => Object.fromEntries(CONSENT_BOXES[role].map((b) => [b.key, true as const]));

export const isFresh = (createdAtIso: string, now = Date.now()): boolean => {
  const t = Date.parse(createdAtIso);
  return Number.isFinite(t) && now - t >= 0 && now - t <= CONSENT_TTL_MS;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isConsentId = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);
