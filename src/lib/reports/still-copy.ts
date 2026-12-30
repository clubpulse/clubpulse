// Captions for phase stills. Pure. Ties the frame to the One Fix without inventing a finding.

import type { StillKey } from './stills';
import { phaseLabel } from './stills';
import { endSentence, focusClause, joinSentences } from './meaning';

export function stillCaption(key: StillKey, oneFix: string | null, contactKind?: 'ball' | 'estimated' | null): string {
  const phase = phaseLabel(key, contactKind);
  const moment: Record<StillKey, string> = {
    stance: 'Set position before the trigger.',
    lift: 'Top of the bat-lift or trigger.',
    contact: contactKind === 'ball' ? 'The ball meets the bat.' : 'Contact frame, estimated from the hands.',
    runup: 'Start of the run-up.',
    backfoot: 'Back foot lands.',
    frontfoot: 'Front foot lands.',
    release: 'The ball leaves the hand.',
    follow: 'Follow-through after release.',
  };
  if (oneFix) return joinSentences(`${phase}. ${moment[key]}`, `Fault shows here: ${focusClause(oneFix)}`);
  return joinSentences(`${phase}. ${moment[key]}`);
}

export function lookForLine(oneFix: string | null, highlight: string | null): string {
  if (highlight && oneFix) return joinSentences(`What to look for: ${focusClause(highlight)}`, oneFix);
  if (oneFix) return endSentence(`What to look for: ${focusClause(oneFix)}`);
  return 'What to look for: the body position at this phase.';
}

export function highlightName(metricLabel: string | null | undefined): string | null {
  return metricLabel && metricLabel.trim() ? metricLabel.trim() : null;
}
