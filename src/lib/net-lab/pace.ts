// Pace: what the tracker can say about it, how it is stored, and how it is worded.
//
// The Python service estimates speed at an ASSUMED release point as a low to high range with a confidence, from the pitch
// calibration and the video tracking (netlab/netlab/metrics.py). Older tracker replies and stored balls carry one number only.
// This module carries the real range when there is one and never builds one when there is not.
//
// Rules kept here:
//  - nothing is derived or widened: a single stored number stays a single number;
//  - "high" confidence is accepted only when the reading says it was validated against radar; otherwise it is capped at "medium"
//    (the service keeps high off until validation, and the web does not undo that);
//  - the wording says it depends on video tracking and pitch calibration, and that it is not validated against radar.

/** Whether the pace range column exists and should be read and written. Off by default so the app is safe before the migration. */
export function paceStorageOn(env: Record<string, string | undefined> = process.env as Record<string, string | undefined>): boolean {
  return env.NET_LAB_PACE_STORED === 'true';
}

export type PaceKind = 'release' | 'first_detection';
export type PaceConfidence = 'low' | 'medium' | 'high';
export type PaceValidation = 'not_validated' | 'radar_validated';

export type PaceEstimate = {
  kind: PaceKind;
  lowKph: number;
  highKph: number;
  midKph: number | null;
  confidence: PaceConfidence;
  /** What the speed is measured from, as the service states it, for example "assumed_release_point". */
  reference: string | null;
  calibration: { points: number | null; rmsM: number | null; cameraEnd: string | null } | null;
  validation: PaceValidation;
  methodVersion: string | null;
};

export const PACE_LABEL_RELEASE = 'Estimated release pace';
export const PACE_LABEL_FIRST_DETECTION = 'Estimated pace at first detection';
/** Used for a single stored number whose kind was never recorded. It is not called release pace and no range is made for it. */
export const PACE_LABEL_UNSPECIFIED = 'Estimated pace';
export const PACE_NOT_VALIDATED = 'Not validated against radar measurements.';
export const PACE_DEPENDS_ON = 'The estimate depends on video tracking and pitch calibration.';

const isKind = (v: unknown): v is PaceKind => v === 'release' || v === 'first_detection';
const isConfidence = (v: unknown): v is PaceConfidence => v === 'low' || v === 'medium' || v === 'high';
const kph = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 250 ? Math.round(v * 10) / 10 : null);
const text = (v: unknown, max = 60): string | null => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const count = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 100 ? v : null);

/**
 * Accepts a pace object from the tracker or from storage. Anything that is not a coherent range returns null: no range is invented,
 * and a stored value is never trusted. Unknown fields are dropped.
 */
export function parsePace(raw: unknown): PaceEstimate | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const low = kph(r.lowKph);
  const high = kph(r.highKph);
  if (low === null || high === null || low > high || !isKind(r.kind) || !isConfidence(r.confidence)) return null;
  const mid = kph(r.midKph);
  const validation: PaceValidation = r.validation === 'radar_validated' ? 'radar_validated' : 'not_validated';
  // High confidence stays off until validated against radar
  const confidence: PaceConfidence = r.confidence === 'high' && validation !== 'radar_validated' ? 'medium' : r.confidence;
  const cal = r.calibration && typeof r.calibration === 'object' && !Array.isArray(r.calibration) ? (r.calibration as Record<string, unknown>) : null;
  const rms = cal && typeof cal.rmsM === 'number' && Number.isFinite(cal.rmsM) && cal.rmsM >= 0 && cal.rmsM < 100 ? cal.rmsM : null;
  return {
    kind: r.kind,
    lowKph: low,
    highKph: high,
    midKph: mid !== null && mid >= low && mid <= high ? mid : null,
    confidence,
    reference: text(r.reference),
    calibration: cal ? { points: count(cal.points), rmsM: rms, cameraEnd: text(cal.cameraEnd) } : null,
    validation,
    methodVersion: text(r.methodVersion, 40),
  };
}

export type PaceView = {
  label: string;
  /** "118 to 124 km/h" for a range, "123 km/h" for a single number. */
  value: string;
  /** Plain words for the confidence, or null when none was recorded. */
  confidence: string | null;
  /** True when the range is shown. A single stored number never is. */
  isRange: boolean;
  /** Short notes shown with it, in order. */
  notes: string[];
};

const CONFIDENCE_WORDS: Record<PaceConfidence, string> = { low: 'Low confidence', medium: 'Medium confidence', high: 'High confidence' };

/**
 * What to show for one ball. `pace` is the stored range when the tracker supplied one; `singleKph` is the older single number.
 * A range wins. A single number is shown as it is, under a label that does not claim to be release pace.
 */
export function paceView(pace: PaceEstimate | null | undefined, singleKph: number | null | undefined): PaceView | null {
  if (pace) {
    const notes = [PACE_DEPENDS_ON, PACE_NOT_VALIDATED];
    if (pace.confidence === 'low') notes.unshift('Low confidence: treat this as a rough guide only.');
    const rounded = (n: number) => Math.round(n);
    return {
      label: pace.kind === 'release' ? PACE_LABEL_RELEASE : PACE_LABEL_FIRST_DETECTION,
      value: pace.lowKph === pace.highKph ? `${rounded(pace.lowKph)} km/h` : `${rounded(pace.lowKph)} to ${rounded(pace.highKph)} km/h`,
      confidence: CONFIDENCE_WORDS[pace.confidence],
      isRange: pace.lowKph !== pace.highKph,
      notes,
    };
  }
  if (typeof singleKph === 'number' && Number.isFinite(singleKph) && singleKph >= 0 && singleKph <= 250) {
    return {
      label: PACE_LABEL_UNSPECIFIED,
      value: `${Math.round(singleKph)} km/h`,
      confidence: null,
      isRange: false,
      notes: [PACE_DEPENDS_ON, PACE_NOT_VALIDATED, 'A range and confidence were not recorded for this ball.'],
    };
  }
  return null;
}
