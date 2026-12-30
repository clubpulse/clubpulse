// Small shared pieces of the Cricket IQ screens. V6: Ink page, Lime accent, Teal for the Academy. No emoji; icons are Glyph.
import type { CSSProperties } from 'react';
import { Glyph } from '@/components/icons/Glyph';
import { PILLAR_LABEL, type IqPillar } from '@/lib/academy/cricket-iq';

export const PILLAR_GLYPH: Record<IqPillar, string> = { fielding: 'gloves', batting: 'cricket-bat-and-ball', bowling: 'direct-hit', 'game-awareness': 'brain' };

export const iqCard: CSSProperties = { background: '#ffffff', border: '1px solid rgba(16,18,17,0.18)', borderRadius: 0, padding: 16 };

export function PillarBadge({ pillar }: { pillar: IqPillar }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 999, background: 'rgba(45,212,191,0.16)', color: '#0B5E57', fontSize: 12, fontWeight: 700, letterSpacing: '0.04em' }}>
      <Glyph e={PILLAR_GLYPH[pillar]} size={14} motion="none" colour="#0B5E57" />
      {PILLAR_LABEL[pillar]}
    </span>
  );
}

export function DoneMark({ done }: { done: boolean }) {
  return done ? (
    <span aria-label="Done" role="img" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#10251E' }}>
      <Glyph e="white-heavy-check-mark" size={16} motion="none" colour="#10251E" />Done
    </span>
  ) : null;
}
