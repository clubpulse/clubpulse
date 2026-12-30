// Captions for phase stills. Pure. Ties the frame to the One Fix without inventing a finding.

import type { StillKey } from './stills';
import { phaseLabel } from './stills';

export function stillCaption(key: StillKey, oneFix: string | null, contactKind?: 'ball' | 'estimated' | null): string {
  const phase = phaseLabel(key, contactKind);
  if (oneFix) return `${phase}. ${oneFix}`;
  return `${phase}. Look at this moment on the clip.`;
}

export function lookForLine(oneFix: string | null, highlight: string | null): string {
  if (highlight && oneFix) return `What to look for: ${highlight}. ${oneFix}`;
  if (oneFix) return `What to look for: ${oneFix}`;
  return 'What to look for: the body position at this phase.';
}

export function highlightName(metricLabel: string | null | undefined): string | null {
  return metricLabel && metricLabel.trim() ? metricLabel.trim() : null;
}
